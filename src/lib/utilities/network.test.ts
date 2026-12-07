import { describe, expect, test } from 'vitest';
import {
  balance,
  cannonHasUtilities,
  junctions,
  liftCapacity,
  planLine,
  removeSource,
  serviceWorks,
  type UtilityWorld,
} from './network';
import type { UtilitySource } from '../types';

const src = (
  id: number,
  kind: 'water' | 'power',
  x: number,
  builtIn = true,
  capacity = 1000,
): UtilitySource => ({ id, kind, name: 's', x, y: 0, capacity, builtIn, cost: 0 });
const world = (): UtilityWorld => ({
  sources: [src(-1, 'water', 0, true, 360), src(-2, 'power', 20, true, 1050)],
  lines: [],
  lifts: [],
  cannons: [],
  services: [],
});
const cannon = (x: number) => ({
  id: 1,
  name: 'c',
  kind: 'fan' as const,
  x,
  y: 0,
  radius: 100,
  cost: 0,
});

describe('connectivity', () => {
  test('built-in reach is 112 units (strictly less)', () => {
    const w = world();
    w.cannons.push(cannon(100));
    expect(cannonHasUtilities(w, w.cannons[0]!)).toBe(true);
    w.cannons[0]!.x = 112; // water at distance 112: not < 112
    expect(cannonHasUtilities(w, w.cannons[0]!)).toBe(false);
    w.cannons[0]!.x = 140;
    expect(cannonHasUtilities(w, w.cannons[0]!)).toBe(false);
  });
  test('built (non built-in) source reach is 78', () => {
    const w = world();
    w.sources.push(src(7, 'water', 1000, false), src(8, 'power', 1000, false));
    w.cannons.push(cannon(1077));
    expect(cannonHasUtilities(w, w.cannons[0]!)).toBe(true);
    w.cannons[0]!.x = 1079;
    expect(cannonHasUtilities(w, w.cannons[0]!)).toBe(false);
  });
  test('lines extend reach and need a feeding source', () => {
    const w = world();
    const pts = [
      { x: 50, y: 0 },
      { x: 300, y: 0 },
    ];
    const p = planLine(w, 'water', pts);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    w.lines.push({
      id: 5,
      kind: 'water',
      points: pts,
      lengthKm: p.lengthKm,
      cost: p.cost,
      sourceId: p.sourceId,
    });
    expect(
      planLine(w, 'water', [
        { x: 320, y: 20 },
        { x: 400, y: 0 },
      ]).ok,
    ).toBe(true);
    expect(
      planLine(w, 'power', [
        { x: 300, y: 0 },
        { x: 400, y: 0 },
      ]).ok,
    ).toBe(false);
  });
  test('removing a source removes its lines; built-in is protected', () => {
    const w = world();
    w.sources.push(src(9, 'power', 1000, false, 6000));
    w.lines.push({
      id: 6,
      kind: 'power',
      points: [
        { x: 1000, y: 0 },
        { x: 1200, y: 0 },
      ],
      lengthKm: 0,
      cost: 0,
      sourceId: 9,
    });
    expect(removeSource(w, -1)).toBe(false);
    expect(removeSource(w, 9)).toBe(true);
    expect(w.lines).toHaveLength(0);
  });
});

describe('balance', () => {
  test('services need water where required; lifts scale with supply', () => {
    const w = world();
    w.services.push({ id: 1, name: 'r', kind: 'restaurant', x: 10, y: 0, cost: 0 });
    w.lifts.push({
      id: 2,
      name: 'l',
      kind: 'chair',
      points: [
        { x: 10, y: 0 },
        { x: 500, y: 0 },
      ],
      lengthKm: 1,
      capacity: 1800,
      cost: 0,
    });
    expect(serviceWorks(w, w.services[0]!)).toBe(true);
    const b = balance(w);
    expect(b.power).toBe(210 + 390);
    expect(b.water).toBe(95);
    expect(liftCapacity(w, [], b)).toBe(1800);
    w.sources[1]!.capacity = 300; // power ratio 0.5
    expect(liftCapacity(w, [], balance(w))).toBe(900);
    expect(liftCapacity(w, ['lift_control'], balance(w))).toBe(Math.floor(1800 * 0.5 * 1.12));
  });
});

describe('junctions', () => {
  test('a line that starts on another line gets a pole on the parent; a line from a source does not', () => {
    const s: UtilitySource = {
      id: 1,
      kind: 'power',
      name: 'substation',
      x: 100,
      y: 100,
      capacity: 100,
      builtIn: false,
      cost: 0,
    };
    const main = {
      id: 2,
      kind: 'power' as const,
      points: [
        { x: 120, y: 100 },
        { x: 400, y: 100 },
      ],
      lengthKm: 3,
      cost: 0,
      sourceId: 1,
    };
    const branch = {
      id: 3,
      kind: 'power' as const,
      points: [
        { x: 300, y: 120 },
        { x: 300, y: 400 },
      ],
      lengthKm: 3,
      cost: 0,
      sourceId: 1,
    };
    const w: UtilityWorld = {
      sources: [s],
      lines: [main, branch],
      lifts: [],
      cannons: [],
      services: [],
    };
    const js = junctions(w);
    expect(js).toHaveLength(1);
    expect(js[0]!.pole).toEqual({ x: 300, y: 100 });
    expect(js[0]!.branch).toEqual({ x: 300, y: 120 });
  });
});
