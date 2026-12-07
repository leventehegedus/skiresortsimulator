import { describe, expect, test } from 'vitest';
import { newGame } from '../state';
import {
  daylight,
  formatDate,
  formatHour,
  hoursFactor,
  openingHours,
  operation,
  sunTimes,
} from './clock';

describe('clock', () => {
  test('day 1 is 30 October 2026', () => {
    expect(formatDate(1)).toMatch(/30 Oct 2026/);
    expect(formatDate(3)).toMatch(/1 Nov 2026/);
    expect(formatHour(7.5)).toBe('07:30');
  });
  test('sunset is earlier in December than in October; default close is sunset minus an hour', () => {
    expect(sunTimes(60).sunset).toBeLessThan(sunTimes(1).sunset);
    const g = newGame('hochgrat');
    expect(openingHours(g).open).toBe(7);
    expect(openingHours(g).close).toBeCloseTo(sunTimes(1).sunset - 1, 5);
    expect(hoursFactor(g)).toBeCloseTo(1, 5);
    expect(hoursFactor({ ...g, hours: { open: 7, close: 10 } })).toBeLessThan(1);
  });
  test('daylight is 1 at noon and 0 at midnight', () => {
    expect(daylight(1, 12)).toBe(1);
    expect(daylight(1, 0)).toBe(0);
  });
  test('lifts run only in opening hours with enough snow, cold enough, and not too windy', () => {
    const g = { ...newGame('hochgrat'), snowCm: 60 };
    expect(operation({ ...g, hour: 12 }).open).toBe(true);
    expect(operation({ ...g, hour: 3 })).toEqual({ open: false, reason: 'hours' });
    expect(operation({ ...g, hour: 12, snowCm: 5 }).reason).toBe('snow');
    expect(operation({ ...g, hour: 12, weather: { ...g.weather, temp: 12 } }).reason).toBe('warm');
    expect(operation({ ...g, hour: 12, weather: { ...g.weather, wind: 90 } }).reason).toBe('wind');
  });
});
