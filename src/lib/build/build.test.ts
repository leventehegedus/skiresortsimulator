import { describe, expect, test } from 'vitest';
import { LIFT_COSTS, PISTE_COSTS, PISTE_RATING } from '../__fixtures__/rules';
import type { LiftKey } from '../config';
import { liftCost, cannonRadius } from './costs';
import { classify, effectiveGradient, pisteCost, rateRoute, overallRating } from './piste';
import { validateRoute } from './placement';
import { buildHeightField } from '../terrain/elevation';
import { MAPS } from '@/content/maps';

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
    expect(validateRoute(p(19)).ok).toBe(false);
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
