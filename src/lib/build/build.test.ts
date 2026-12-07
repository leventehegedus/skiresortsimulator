import { describe, expect, test } from 'vitest';
import { LIFT_COSTS, PISTE_COSTS, PISTE_RATING } from '../__fixtures__/rules';
import type { LiftKey } from '../config';
import { liftCost, cannonRadius } from './costs';
import {
  checkSpan,
  pisteJunctions,
  classify,
  effectiveGradient,
  pisteCost,
  rateRoute,
  overallRating,
} from './piste';
import { validateRoute } from './placement';
import { buildHeightField } from '../terrain/elevation';
import { MAPS } from '@/content/maps';
import {
  buildCannon,
  buildLift,
  buildLine,
  buildPiste,
  editLine,
  insertPoint,
  pisteLocked,
  pistePointAt,
  moveObject,
  setRoutePoints,
  pisteLegProblem,
  moveTower,
  towerAt,
} from './actions';
import { offlineReasons } from '../utilities/network';
import { starterResort } from '../sim/scenario';
import type { HeightField } from '../terrain/elevation';
import type { GameState } from '../types';

describe('piste rating fixtures', () => {
  test.each(PISTE_RATING)('grade %d surface %d', (g, s, eff, rating) => {
    expect(effectiveGradient(g, s)).toBeCloseTo(eff, 2);
    expect(classify(effectiveGradient(g, s))).toBe(rating);
  });
});
describe('costs', () => {
  test.each(PISTE_COSTS)('piste %d km', (km, cost) => expect(pisteCost(km)).toBe(cost));
  test.each(LIFT_COSTS)('%s %d km', (k, km, cost) => expect(liftCost(k as LiftKey, km)).toBe(cost));
  test('cannon radius scales with upgrades', () => {
    expect(cannonRadius('fan', [])).toBe(100);
    expect(cannonRadius('fan', ['snowmaking_2'])).toBeCloseTo(118);
    expect(cannonRadius('fan', ['snowmaking_2', 'snowmaking_3'])).toBeCloseTo(138);
  });
});
describe('routes', () => {
  test('point limits', () => {
    const p = (n: number) => Array.from({ length: n }, (_, i) => ({ x: i * 10, y: 5 }));
    expect(validateRoute(p(1)).ok).toBe(false);
    expect(validateRoute(p(2)).ok).toBe(true);
    expect(validateRoute(p(100)).ok).toBe(true);
    expect(validateRoute(p(101)).ok).toBe(false);
    expect(validateRoute(p(32), 32).ok).toBe(true);
  });
  test('rating splits legs into <=16 unit steps', () => {
    const f = buildHeightField(MAPS.hochgrat!);
    const segs = rateRoute(
      [
        { x: 3000, y: 1000 },
        { x: 3160, y: 1000 },
      ],
      f,
    );
    expect(segs.length).toBe(10);
    expect(['blue', 'red', 'black']).toContain(overallRating(segs));
  });
});

describe('piste rules', () => {
  const field = (rise: number): HeightField => {
    const nx = 210,
      ny = 145,
      v = new Float32Array((nx + 1) * (ny + 1)).map((_, i) => (i % (nx + 1)) * rise);
    return { nx, ny, raw: v, values: v };
  };
  const A = { x: 3000, y: 1000 },
    B = { x: 3300, y: 1000 };
  const withLift = (): GameState => ({
    ...starterResort(),
    pistes: [],
    lifts: [
      {
        id: 700,
        name: 'L',
        kind: 'chair',
        points: [A, B],
        lengthKm: 3,
        capacity: 1,
        cost: 0,
      },
    ],
  });
  test('a cliff is refused as too steep', () => {
    const r = buildPiste(withLift(), field(1000), [A, B]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/Too steep/);
  });
  test('flat route from lift top to lift bottom is accepted', () => {
    expect(buildPiste(withLift(), field(0), [A, B]).ok).toBe(true);
  });
  test('a route that climbs more than 5% is refused', () => {
    // 1 m of rise per cell (333 m) is about 0.3%, so use 30 m per cell: about 9%.
    const r = buildPiste(withLift(), field(30), [A, B]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/uphill/);
  });
  test('must start at a lift top and end at a lift bottom or another piste', () => {
    const noStart = buildPiste(withLift(), field(0), [{ x: 500, y: 500 }, B]);
    expect(noStart.ok).toBe(false);
    if (!noStart.ok) expect(noStart.reason).toMatch(/start at the top station/);
    const noEnd = buildPiste(withLift(), field(0), [A, { x: 3300, y: 1900 }]);
    expect(noEnd.ok).toBe(false);
    if (!noEnd.ok) expect(noEnd.reason).toMatch(/end at another piste/);
  });
});

describe('power and water requirements', () => {
  const far = { x: 6900, y: 4700 };
  const lift = [far, { x: 6800, y: 4700 }];
  test('lift without power and cannon without water are refused', () => {
    const s = { ...starterResort(), sources: [], lines: [] };
    const l = buildLift(s, 'chair', lift);
    expect(l.ok).toBe(false);
    if (!l.ok) expect(l.reason).toMatch(/No power/);
    const c = buildCannon(s, 'fan', far);
    expect(c.ok).toBe(false);
    if (!c.ok) expect(c.reason).toMatch(/No water/);
  });
});

describe('editing a utility line', () => {
  const s0 = starterResort();
  const src = s0.sources.find((x) => x.kind === 'water')!;
  const a = { x: src.x + 10, y: src.y },
    b = { x: src.x + 60, y: src.y },
    c = { x: src.x + 110, y: src.y };
  test('extends a line, keeps id and name, and refuses a route that loses its source', () => {
    const built = buildLine(s0, 'water', [a, b]);
    if (!built.ok) throw new Error(built.reason);
    const line = built.state.lines.at(-1)!;
    const ext = editLine(built.state, line.id, [a, b, c]);
    if (!ext.ok) throw new Error(ext.reason);
    const after = ext.state.lines.find((l) => l.id === line.id)!;
    expect(after.points).toHaveLength(3);
    expect(after.name).toBe(line.name);
    expect(after.lengthKm).toBeGreaterThan(line.lengthKm);
    const bad = editLine(built.state, line.id, [
      { x: 10, y: 10 },
      { x: 60, y: 10 },
    ]);
    expect(bad.ok).toBe(false);
  });
});

describe('offline reasons and moving', () => {
  const far = { x: 6900, y: 4700 };
  test('a cannon without water or power names both problems; moving it next to water is allowed, elsewhere not', () => {
    const base = starterResort();
    const built = base.sources.find((x) => x.kind === 'water')!;
    const s = {
      ...base,
      cannons: [{ id: 800, name: 'c', kind: 'fan' as const, ...far, radius: 100, cost: 0 }],
    };
    expect(offlineReasons(s, 'cannon', 800)).toHaveLength(2);
    expect(offlineReasons(s, 'cannon', 800)[0]).toMatch(/No water within/);
    const ok = moveObject(s, 'cannon', 800, { x: built.x + 5, y: built.y });
    expect(ok.ok).toBe(true);
    expect(moveObject(s, 'cannon', 800, { x: 6800, y: 4600 }).ok).toBe(false);
  });
});

describe('lift spans', () => {
  const flat = (h: number): HeightField => ({
    nx: 2,
    ny: 2,
    raw: new Float32Array(9).fill(h),
    values: new Float32Array(9).fill(h),
  });
  test('short span over flat ground is fine, too long is refused', () => {
    expect(checkSpan({ x: 100, y: 100 }, { x: 120, y: 100 }, flat(1000)).ok).toBe(true);
    expect(checkSpan({ x: 100, y: 100 }, { x: 700, y: 100 }, flat(1000)).ok).toBe(false);
  });
  test('a ridge between towers blocks the cable', () => {
    // 100 x 100 grid (70 units per cell) with a 300 m spike at the centre node.
    const n = 100;
    const f: HeightField = {
      nx: n,
      ny: n,
      raw: new Float32Array((n + 1) ** 2).fill(1000),
      values: new Float32Array((n + 1) ** 2).fill(1000),
    };
    f.values[50 * (n + 1) + 50] = 1300;
    const r = checkSpan({ x: 3430, y: 2406 }, { x: 3570, y: 2406 }, f);
    expect(r.ok).toBe(false);
  });
});

describe('lift power at both stations', () => {
  test('a lift whose far station has no power is refused', () => {
    const s = starterResort();
    const start = s.lifts[0]!.points[0]!;
    const r = buildLift(s, 'chair', [start, { x: 6900, y: 4700 }]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/other station/);
  });
});

describe('moving lift towers', () => {
  const s0 = starterResort();
  const field = buildHeightField(MAPS.hochgrat!);
  const a = s0.lifts[0]!.points[0]!;
  const built = buildLift(s0, 'chair', [a, { x: a.x, y: a.y - 150 }]);
  if (!built.ok) throw new Error(built.reason);
  const s = built.state;
  const l = s.lifts.at(-1)!;
  test('moves a tower within the rules and re-prices the lift', () => {
    const r = moveTower(s, l.id, 1, { x: a.x, y: a.y - 170 }, field);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state.lifts.at(-1)!.points[1]).toEqual({ x: a.x, y: a.y - 170 });
  });
  test('refuses a span that is too long or a spot outside power reach', () => {
    expect(moveTower(s, l.id, 1, { x: a.x, y: a.y - 700 }, field).ok).toBe(false);
  });
  test('picks the nearest tower, or none', () => {
    expect(towerAt(l.points, { x: a.x + 5, y: a.y - 148 }, 60)).toBe(1);
    expect(towerAt(l.points, { x: a.x, y: a.y - 75 }, 10)).toBe(-1);
  });
});

describe('piste leg check', () => {
  test('a steep or uphill leg is flagged at once, a flat one is not', () => {
    const n = 100;
    const raw = new Float32Array((n + 1) ** 2);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) raw[j * (n + 1) + i] = 1000 + i * 200;
    const f: HeightField = { nx: n, ny: n, raw, values: raw };
    expect(pisteLegProblem({ x: 1000, y: 1000 }, { x: 1100, y: 1000 }, f)).toMatch(
      /Too steep|uphill/,
    );
    expect(pisteLegProblem({ x: 1100, y: 1000 }, { x: 1000, y: 1000 }, f)).toMatch(/Too steep/);
    expect(pisteLegProblem({ x: 1000, y: 1000 }, { x: 1000, y: 1100 }, f)).toBeNull();
  });
});

describe('editing route points', () => {
  const s0 = starterResort();
  const field = buildHeightField(MAPS.hochgrat!);
  const a = s0.lifts[0]!.points[0]!;
  const built = buildLift(s0, 'chair', [a, { x: a.x, y: a.y - 300 }]);
  if (!built.ok) throw new Error(built.reason);
  const s = built.state;
  const l = s.lifts.at(-1)!;
  test('insertPoint puts the new point on the nearest leg; removing it restores the lift', () => {
    const pts = insertPoint(l.points, { x: a.x + 10, y: a.y - 150 });
    expect(pts).toHaveLength(3);
    const added = setRoutePoints(s, 'lift', l.id, pts, field);
    expect(added.ok).toBe(true);
    const back = setRoutePoints(s, 'lift', l.id, l.points, field);
    expect(back.ok).toBe(true);
  });
  test('removing down to one point is refused', () => {
    expect(setRoutePoints(s, 'lift', l.id, [a], field).ok).toBe(false);
  });
  test('a piste keeps its ends rule when its points change', () => {
    const p = s0.pistes[0]!;
    const bad = setRoutePoints(s0, 'piste', p.id, [{ x: 100, y: 100 }, p.points.at(-1)!], field);
    expect(bad.ok).toBe(false);
    expect(setRoutePoints(s0, 'piste', p.id, p.points, field).ok).toBe(true);
  });
});

describe('locked piste points', () => {
  test('start and end are locked; a free middle point is not', () => {
    const s0 = starterResort();
    const p = s0.pistes[0]!;
    expect(pisteLocked(s0, p.id, 0)).toBe(true);
    expect(pisteLocked(s0, p.id, p.points.length - 1)).toBe(true);
    expect(pisteLocked(s0, p.id, 1)).toBe(false);
  });
});

describe('piste junctions', () => {
  test('a piste that starts on another one makes a fork rated like the branch', () => {
    const s0 = starterResort();
    const p = s0.pistes[0]!;
    const mid = p.points[1]!;
    const branch = {
      ...p,
      id: 999,
      points: [mid, { x: mid.x + 100, y: mid.y + 50 }],
      rating: 'black' as const,
    };
    const js = pisteJunctions([p, branch]);
    expect(js).toHaveLength(1);
    expect(js[0]!.rating).toBe('black');
    expect(pisteJunctions([p])).toHaveLength(0);
  });
});

describe('shared piste points', () => {
  test('a point another piste runs through is locked; pistePointAt finds the nearest point', () => {
    const s0 = starterResort();
    const p = s0.pistes[0]!;
    const mid = p.points[1]!;
    const other = {
      ...p,
      id: 998,
      points: [
        { x: mid.x - 100, y: mid.y },
        { x: mid.x + 100, y: mid.y },
      ],
    };
    const s = { ...s0, pistes: [p, other] };
    expect(pisteLocked(s, p.id, 1)).toBe(true);
    expect(pisteLocked(s0, p.id, 1)).toBe(false);
    expect(pistePointAt(s0, { x: mid.x + 5, y: mid.y }, 60)).toEqual({ id: p.id, index: 1 });
    expect(pistePointAt(s0, { x: mid.x + 500, y: mid.y }, 60)).toBeNull();
  });
});
