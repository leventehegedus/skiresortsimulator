import { describe, expect, test } from 'vitest';
import { seededRng } from '../util';
import { moodLabel, nextCondition, nextSnow, rollWeather, seasonLabel } from './weather';

describe('weather', () => {
  test('ranges hold over many rolls', () => {
    const rng = seededRng(5);
    for (let d = 1; d <= 480; d++) {
      const w = rollWeather(d, rng);
      if (w.storm) {
        expect(w.wind).toBeGreaterThanOrEqual(28);
        expect(w.visibility).toBeLessThanOrEqual(1300);
      } else {
        expect(w.wind).toBeLessThanOrEqual(29);
        expect(w.visibility).toBeGreaterThanOrEqual(1800);
      }
      if (w.temp >= 1) expect(w.snowfall).toBe(0);
    }
  });
  test('snow: production only when cold, melt when warm, clamped', () => {
    const base = {
      snowCm: 100,
      snowfall: 0,
      workingCannons: 10,
      snowBudget: 100,
      automation: false,
      supplyRatio: 1,
    };
    expect(nextSnow({ ...base, temp: -5 }).snowCm).toBeCloseTo(103, 5);
    expect(nextSnow({ ...base, temp: -1 }).snowCm).toBeCloseTo(103 - 0.06, 5);
    expect(nextSnow({ ...base, temp: 5 }).snowCm).toBeCloseTo(100 - 2.4, 5);
    expect(nextSnow({ ...base, temp: -5, snowCm: 219, snowfall: 19 }).snowCm).toBe(220);
    expect(nextSnow({ ...base, temp: 20, snowCm: 1 }).snowCm).toBe(0);
  });
  test('condition clamps and labels', () => {
    expect(nextCondition(0.33, 50, [], 100)).toBe(0.32);
    expect(nextCondition(1, 160, ['grooming', 'advanced_grooming'], 0)).toBe(1);
    expect([88, 78, 65, 50, 35, 34].map(moodLabel)).toEqual([
      'Excellent',
      'Very good',
      'Positive',
      'Mixed',
      'Poor',
      'Critical',
    ]);
    expect([1, 42, 104, 137].map(seasonLabel)).toEqual([
      'Deep winter',
      'Winter',
      'Late winter',
      'Spring conditions',
    ]);
  });
});
