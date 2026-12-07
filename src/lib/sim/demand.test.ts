import { describe, expect, test } from 'vitest';
import { DEMAND_CASES, PRICE_FACTOR } from '../__fixtures__/rules';
import { computeDemand, priceFactor, seasonFactor, type DemandInput } from './demand';

const input = (c: (typeof DEMAND_CASES)[number]): DemandInput => ({
  pisteKm: c.pisteKm,
  liftCap: c.liftCap,
  liftBudget: c.liftBudget,
  pisteBudget: c.pisteBudget,
  condition: c.condition,
  snowCm: c.snowCm,
  temp: c.temp,
  wind: c.wind,
  visibility: c.vis,
  day: c.day,
  ticket: c.ticket,
  satisfaction: c.satisfaction,
  marketing: 1000,
  serviceBoost: 0,
  parkQuality: 0,
  buses: 0,
  busInterval: 20,
  eventAttraction: 0,
});

describe('demand fixtures', () => {
  test.each(DEMAND_CASES)('case $name', (c) => {
    const r = computeDemand(input(c));
    expect(r.capacity).toBe(c.capacity);
    expect(r.visitors).toBe(c.visitors);
    expect(r.queueMin).toBeCloseTo(c.queueMin, 2);
    expect(r.crowding).toBeCloseTo(c.crowding, 2);
  });
  test.each(PRICE_FACTOR)('price %d', (t, f) => expect(priceFactor(t)).toBeCloseTo(f, 4));
});

describe('edge cases', () => {
  const a = input(DEMAND_CASES[0]!);
  test('zero without piste or lift', () => {
    expect(computeDemand({ ...a, pisteKm: 0 }).visitors).toBe(0);
    expect(computeDemand({ ...a, liftCap: 0 }).visitors).toBe(0);
  });
  test('extras never exceed capacity', () => {
    const r = computeDemand({
      ...a,
      buses: 6,
      busInterval: 10,
      parkQuality: 24,
      eventAttraction: 0.5,
    });
    expect(r.visitors).toBeLessThanOrEqual(r.capacity);
  });
  test('season phases', () => {
    expect([1, 42, 43, 104, 105, 137, 138, 160, 161].map(seasonFactor)).toEqual([
      1, 1, 0.98, 0.98, 0.91, 0.91, 0.84, 0.84, 1,
    ]);
  });
});
