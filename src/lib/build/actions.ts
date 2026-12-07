import {
  CONFIG,
  type CannonKey,
  type LiftKey,
  type ParkKey,
  type PlantKey,
  type ServiceKey,
} from '../config';
import type { HeightField } from '../terrain/elevation';
import { coverPurchase } from '../sim/credit';
import {
  canStartLift,
  cannonConnected,
  liftUnpoweredEnds,
  planLine,
  removeSource,
} from '../utilities/network';
import type { GameState, Point, UtilityKind } from '../types';
import { cannonRadius, isUnlocked, liftCost, price } from './costs';
import { inWorld, validateRoute } from './placement';
import { distToPath, distToSegment } from '../geometry';
import {
  checkSpan,
  liftEnds,
  makePiste,
  rateRoute,
  maxUphill,
  routeLengthKm,
  steepest,
} from './piste';

export type Result = { ok: true; state: GameState } | { ok: false; reason: string };
const fail = (reason: string): Result => ({ ok: false, reason });

/** Pays `cost`, drawing recovery credit if needed. */
function pay(s: GameState, cost: number): GameState | null {
  const c = coverPurchase(s, cost);
  return c ? { ...s, funds: c.funds - cost, creditDrawn: c.creditDrawn } : null;
}
export const defaultLineName = (kind: UtilityKind, n: number): string =>
  `${kind === 'water' ? 'Water pipe' : 'Power line'} ${n}`;
export const PISTE_START =
  'A piste must start at the top station of a lift or on another piste. Start the route next to the upper end of a lift, or on an existing piste.';
export const PISTE_END =
  'A piste must end at another piste or at the bottom station of a lift. Finish the route next to one of them.';

/** True when p is at the top station of a lift or on an existing piste. */
export const startsAtLift = (s: GameState, field: HeightField, p: Point): boolean =>
  s.lifts.some((l) =>
    liftEnds(l.points, field).tops.some(
      (t) => Math.hypot(p.x - t.x, p.y - t.y) <= CONFIG.piste.connectReach,
    ),
  ) || s.pistes.some((o) => distToPath(p, o.points) <= CONFIG.piste.connectReach);
const endsAtLiftOrPiste = (s: GameState, field: HeightField, p: Point): boolean =>
  s.lifts.some((l) =>
    liftEnds(l.points, field).bottoms.some(
      (b) => Math.hypot(p.x - b.x, p.y - b.y) <= CONFIG.piste.connectReach,
    ),
  ) || s.pistes.some((o) => distToPath(p, o.points) <= CONFIG.piste.connectReach);

export const NO_POWER =
  'No power here. A lift station must be built close to a power source or power line. Build a substation or power line first.';
export const NO_POWER_END =
  'No power at the other station. Both the bottom and the top station of a lift must be close to a power source or power line. Extend a power line there first.';
export const NO_WATER =
  'No water here. A snow cannon must be placed close to a water pipe or reservoir. Build a water pipe first.';
const NOPAY = 'Not enough funds, even with the recovery credit.';

const tooSteep = (worst: number) =>
  `Too steep to build: a section reaches ${Math.round(worst)}% gradient and the limit is ${CONFIG.piste.maxEffective}%. Move the route to gentler ground.`;
const tooUphill = (climb: number) =>
  `Too much uphill: a section climbs ${Math.round(climb)}% and the limit is ${CONFIG.piste.maxUphill}%. Draw the piste downhill, starting at the top of a lift or on another piste.`;

/** Why the leg between two piste points cannot be built, or null when it can. */
export function pisteLegProblem(a: Point, b: Point, field: HeightField): string | null {
  const worst = steepest(rateRoute([a, b], field));
  if (worst > CONFIG.piste.maxEffective) return tooSteep(worst);
  const climb = maxUphill([a, b], field);
  return climb > CONFIG.piste.maxUphill ? tooUphill(climb) : null;
}

export function buildPiste(s: GameState, field: HeightField, pts: Point[], name?: string): Result {
  const v = validateRoute(pts);
  if (!v.ok) return fail(v.reason);
  const p0 = makePiste(s.nextId, name ?? `Piste ${s.pistes.length + 1}`, pts, field);
  const worst = steepest(p0.segments);
  if (worst > CONFIG.piste.maxEffective) return fail(tooSteep(worst));
  const p = { ...p0, cost: price(p0.cost) };
  const climb = maxUphill(pts, field);
  if (climb > CONFIG.piste.maxUphill) return fail(tooUphill(climb));
  if (!startsAtLift(s, field, pts[0]!)) return fail(PISTE_START);
  if (!endsAtLiftOrPiste(s, field, pts[pts.length - 1]!)) return fail(PISTE_END);
  const paid = pay(s, p.cost);
  return paid
    ? { ok: true, state: { ...paid, pistes: [...s.pistes, p], nextId: s.nextId + 1 } }
    : fail(NOPAY);
}
/** Why the cable between towers a and b cannot be built, or null when it can. */
export function spanProblem(a: Point, b: Point, field: HeightField): string | null {
  const c = checkSpan(a, b, field);
  if (c.ok) return null;
  return c.kind === 'long'
    ? `Towers are ${c.m} m apart and the limit is ${CONFIG.liftSpan.maxM} m. Place the tower closer to the last one.`
    : `The cable would touch the mountain about ${c.m} m from the last tower. Pick a spot where the cable clears the ground.`;
}
export function buildLift(
  s: GameState,
  kind: LiftKey,
  pts: Point[],
  name?: string,
  field?: HeightField,
): Result {
  if (!isUnlocked(CONFIG.lifts[kind].unlock, s.unlocked))
    return fail('Unlock this lift in the development tree first.');
  const v = validateRoute(pts, CONFIG.liftSpan.maxPoints);
  if (!v.ok) return fail(v.reason);
  if (!canStartLift(s, pts[0]!)) return fail(NO_POWER);
  if (liftUnpoweredEnds(s, pts).length) return fail(NO_POWER_END);
  if (field)
    for (let i = 1; i < pts.length; i++) {
      const bad = spanProblem(pts[i - 1]!, pts[i]!, field);
      if (bad) return fail(bad);
    }
  const km = routeLengthKm(pts),
    cost = price(liftCost(kind, km));
  const paid = pay(s, cost);
  if (!paid) return fail(NOPAY);
  const lift = {
    id: s.nextId,
    name: name ?? `Lift ${s.lifts.length + 1}`,
    kind,
    points: pts,
    lengthKm: km,
    capacity: CONFIG.lifts[kind].capacity,
    cost,
  };
  return { ok: true, state: { ...paid, lifts: [...s.lifts, lift], nextId: s.nextId + 1 } };
}
export function buildCannon(s: GameState, kind: CannonKey, at: Point, name?: string): Result {
  if (!inWorld(at)) return fail('Outside the map.');
  if (!cannonConnected(s, { ...at, id: 0, name: '', kind, radius: 0, cost: 0 }, 'water'))
    return fail(NO_WATER);
  const cost = price(CONFIG.cannons[kind].cost),
    paid = pay(s, cost);
  if (!paid) return fail(NOPAY);
  const c = {
    id: s.nextId,
    name: name ?? `Cannon ${s.cannons.length + 1}`,
    kind,
    ...at,
    radius: cannonRadius(kind, s.unlocked),
    cost,
  };
  return { ok: true, state: { ...paid, cannons: [...s.cannons, c], nextId: s.nextId + 1 } };
}
export function buildService(s: GameState, kind: ServiceKey, at: Point, name?: string): Result {
  if (!inWorld(at)) return fail('Outside the map.');
  const d = CONFIG.services[kind];
  if (!isUnlocked(d.unlock, s.unlocked))
    return fail('Unlock this facility in the development tree first.');
  const cost = price(d.cost),
    paid = pay(s, cost);
  if (!paid) return fail(NOPAY);
  const x = {
    id: s.nextId,
    name: name ?? `${kind} ${s.services.length + 1}`,
    kind,
    ...at,
    cost,
  };
  return { ok: true, state: { ...paid, services: [...s.services, x], nextId: s.nextId + 1 } };
}
export function buildPark(s: GameState, kind: ParkKey, at: Point): Result {
  if (!inWorld(at)) return fail('Outside the map.');
  const d = CONFIG.parks[kind];
  if (!isUnlocked(d.unlock, s.unlocked)) return fail('Unlock this snowpark first.');
  const cost = price(d.cost),
    paid = pay(s, cost);
  if (!paid) return fail(NOPAY);
  return {
    ok: true,
    state: {
      ...paid,
      parks: [...s.parks, { id: s.nextId, name: `Park ${s.parks.length + 1}`, kind, ...at, cost }],
      nextId: s.nextId + 1,
    },
  };
}
export function buildSource(
  s: GameState,
  kind: 'reservoir' | 'substation' | PlantKey,
  at: Point,
): Result {
  if (!inWorld(at)) return fail('Outside the map.');
  const u = CONFIG.utilities;
  const plant = kind in u.plants ? u.plants[kind as PlantKey] : null;
  if (plant && !isUnlocked(plant.unlock, s.unlocked))
    return fail('Unlock this plant in the development tree first.');
  const def = plant ?? (kind === 'reservoir' ? u.reservoir : u.substation);
  const paid = pay(s, price(def.cost));
  if (!paid) return fail(NOPAY);
  const src = {
    id: s.nextId,
    kind: (kind === 'reservoir' ? 'water' : 'power') as UtilityKind,
    name: kind,
    ...at,
    capacity: def.capacity,
    builtIn: false,
    cost: price(def.cost),
    ...(plant ? { plant: kind as PlantKey } : {}),
  };
  return { ok: true, state: { ...paid, sources: [...s.sources, src], nextId: s.nextId + 1 } };
}
export function buildLine(s: GameState, kind: UtilityKind, pts: Point[], name?: string): Result {
  const plan = planLine(s, kind, pts);
  if (!plan.ok) return fail(plan.reason);
  const paid = pay(s, price(plan.cost));
  if (!paid) return fail(NOPAY);
  const line = {
    id: s.nextId,
    name: name ?? defaultLineName(kind, s.lines.filter((l) => l.kind === kind).length + 1),
    kind,
    points: pts,
    lengthKm: plan.lengthKm,
    cost: price(plan.cost),
    sourceId: plan.sourceId,
  };
  return { ok: true, state: { ...paid, lines: [...s.lines, line], nextId: s.nextId + 1 } };
}

/**
 * Replaces the route of an existing water pipe or power line. The new route is planned as if the
 * line did not exist; only an increase in price is charged.
 */
export function editLine(s: GameState, id: number, pts: Point[]): Result {
  const old = s.lines.find((l) => l.id === id);
  if (!old) return fail('That line no longer exists.');
  const plan = planLine({ ...s, lines: s.lines.filter((l) => l.id !== id) }, old.kind, pts);
  if (!plan.ok) return fail(plan.reason);
  const cost = price(plan.cost);
  const paid = pay(s, Math.max(0, cost - old.cost));
  if (!paid) return fail(NOPAY);
  const line = { ...old, points: pts, lengthKm: plan.lengthKm, cost, sourceId: plan.sourceId };
  return { ok: true, state: { ...paid, lines: s.lines.map((l) => (l.id === id ? line : l)) } };
}

/** Index of the lift tower within `reach` map units of p, or -1. */
export function towerAt(pts: Point[], p: Point, reach: number): number {
  let best = -1,
    bd = reach;
  pts.forEach((q, i) => {
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d <= bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

export const POINT_LOCKED =
  'This point is where the piste connects to a lift or another piste, so it cannot be moved or removed. Edit the points next to it instead.';
/** True when a piste point is a connection: its start or end, where another piste starts or ends, or where another piste runs through it. */
export function pisteLocked(s: GameState, id: number, index: number): boolean {
  const p = s.pistes.find((x) => x.id === id);
  if (!p) return false;
  if (index === 0 || index === p.points.length - 1) return true;
  const q = p.points[index]!;
  if (s.pistes.some((o) => o.id !== id && distToPath(q, o.points) <= CONFIG.routeEdit.sharedReach))
    return true;
  return s.pistes.some(
    (o) =>
      o.id !== id &&
      [o.points[0]!, o.points[o.points.length - 1]!].some(
        (e) => Math.hypot(e.x - q.x, e.y - q.y) <= CONFIG.piste.connectReach,
      ),
  );
}

/** The existing piste point within reach of p (nearest), or null. */
export function pistePointAt(
  s: GameState,
  p: Point,
  reach: number,
): { id: number; index: number } | null {
  let best: { id: number; index: number } | null = null,
    bd = reach;
  for (const o of s.pistes)
    o.points.forEach((q, index) => {
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d <= bd) {
        bd = d;
        best = { id: o.id, index };
      }
    });
  return best;
}

/** Inserts p into the route, between the two points of the nearest leg. */
export function insertPoint(pts: Point[], p: Point): Point[] {
  let best = 1,
    bd = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const d = distToSegment(p, pts[i - 1]!, pts[i]!);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return [...pts.slice(0, best), p, ...pts.slice(best)];
}

/**
 * Replaces the points of a lift or piste (move, add or remove one). The whole new route must
 * pass the same rules as a new build, and the price follows the new length (no refund).
 */
export function setRoutePoints(
  s: GameState,
  type: 'lift' | 'piste',
  id: number,
  pts: Point[],
  field: HeightField,
): Result {
  if (!pts.every(inWorld)) return fail('Outside the map.');
  if (type === 'lift') {
    const old = s.lifts.find((l) => l.id === id);
    if (!old) return fail('That lift no longer exists.');
    const v = validateRoute(pts, CONFIG.liftSpan.maxPoints);
    if (!v.ok) return fail(v.reason);
    for (let i = 1; i < pts.length; i++) {
      const bad = spanProblem(pts[i - 1]!, pts[i]!, field);
      if (bad) return fail(bad);
    }
    if (liftUnpoweredEnds(s, pts).length) return fail(NO_POWER_END);
    const km = routeLengthKm(pts),
      cost = price(liftCost(old.kind, km));
    const paid = pay(s, Math.max(0, cost - old.cost));
    if (!paid) return fail(NOPAY);
    const lift = { ...old, points: pts, lengthKm: km, cost };
    return { ok: true, state: { ...paid, lifts: s.lifts.map((l) => (l.id === id ? lift : l)) } };
  }
  const old = s.pistes.find((x) => x.id === id);
  if (!old) return fail('That piste no longer exists.');
  const v = validateRoute(pts);
  if (!v.ok) return fail(v.reason);
  for (let i = 1; i < pts.length; i++) {
    const bad = pisteLegProblem(pts[i - 1]!, pts[i]!, field);
    if (bad) return fail(bad);
  }
  // Judge the ends against everything except the piste itself.
  const rest = { ...s, pistes: s.pistes.filter((x) => x.id !== id) };
  if (!startsAtLift(rest, field, pts[0]!)) return fail(PISTE_START);
  if (!endsAtLiftOrPiste(rest, field, pts[pts.length - 1]!)) return fail(PISTE_END);
  const made = makePiste(id, old.name, pts, field);
  const piste = { ...made, cost: price(made.cost) };
  const paid = pay(s, Math.max(0, piste.cost - old.cost));
  if (!paid) return fail(NOPAY);
  return { ok: true, state: { ...paid, pistes: s.pistes.map((x) => (x.id === id ? piste : x)) } };
}

/** Moves one tower of a lift. */
export function moveTower(
  s: GameState,
  id: number,
  index: number,
  at: Point,
  field: HeightField,
): Result {
  const old = s.lifts.find((l) => l.id === id);
  if (!old || index < 0 || index >= old.points.length) return fail('That lift no longer exists.');
  return setRoutePoints(
    s,
    'lift',
    id,
    old.points.map((q, i) => (i === index ? at : q)),
    field,
  );
}

/** Moves a cannon, service or park for free. A cannon must still be placed next to water. */
export function moveObject(
  s: GameState,
  type: 'cannon' | 'service' | 'park',
  id: number,
  at: Point,
): Result {
  if (!inWorld(at)) return fail('Outside the map.');
  const put = <T extends { id: number }>(xs: T[]) =>
    xs.map((x) => (x.id === id ? { ...x, x: at.x, y: at.y } : x));
  if (type === 'cannon') {
    const c = s.cannons.find((x) => x.id === id);
    if (!c) return fail('That object no longer exists.');
    if (!cannonConnected(s, { ...c, ...at }, 'water')) return fail(NO_WATER);
    return { ok: true, state: { ...s, cannons: put(s.cannons) } };
  }
  if (type === 'service') return { ok: true, state: { ...s, services: put(s.services) } };
  return { ok: true, state: { ...s, parks: put(s.parks) } };
}

export type ObjectKind = 'piste' | 'lift' | 'cannon' | 'service' | 'park' | 'source' | 'line';
/** Demolish without refund. Removing a source removes its lines; built-in sources stay. */
export function demolish(s: GameState, type: ObjectKind, id: number): Result {
  const without = <T extends { id: number }>(xs: T[]) => xs.filter((x) => x.id !== id);
  switch (type) {
    case 'piste':
      return { ok: true, state: { ...s, pistes: without(s.pistes) } };
    case 'lift':
      return { ok: true, state: { ...s, lifts: without(s.lifts) } };
    case 'cannon':
      return { ok: true, state: { ...s, cannons: without(s.cannons) } };
    case 'service':
      return { ok: true, state: { ...s, services: without(s.services) } };
    case 'park':
      return { ok: true, state: { ...s, parks: without(s.parks) } };
    case 'line':
      return { ok: true, state: { ...s, lines: without(s.lines) } };
    case 'source': {
      const w = { ...s, sources: [...s.sources], lines: [...s.lines] };
      return removeSource(w, id)
        ? { ok: true, state: w }
        : fail('Built-in sources cannot be removed.');
    }
  }
}
