import { describe, expect, test } from 'vitest';
import { seededRng } from '../util';
import { stepDay } from './day';
import { starterResort } from './scenario';
import { newGame } from '../state';

describe('day step', () => {
  test('empty resort has no visitors and still advances', () => {
    const { state, result } = stepDay(newGame('hochgrat'), seededRng(1));
    expect(result.visitors).toBe(0);
    expect(state.day).toBe(2);
  });

  test('seeded 160-day season stays in bounds, no NaN', () => {
    let s = starterResort();
    const rng = seededRng(2024);
    for (let i = 0; i < 160; i++) {
      s = stepDay(s, rng).state;
      for (const v of [s.funds, s.creditDrawn, s.satisfaction, s.snowCm, s.condition, s.devPoints])
        expect(Number.isFinite(v)).toBe(true);
      expect(s.snowCm).toBeGreaterThanOrEqual(0);
      expect(s.snowCm).toBeLessThanOrEqual(220);
      expect(s.satisfaction).toBeGreaterThanOrEqual(15);
      expect(s.satisfaction).toBeLessThanOrEqual(98);
      expect(s.condition).toBeGreaterThanOrEqual(0.32);
      expect(s.condition).toBeLessThanOrEqual(1);
    }
    expect(s.day).toBe(161);
    expect(s.history).toHaveLength(90);
  });

  test('same seed replays identically', () => {
    const run = () => {
      let s = starterResort();
      const rng = seededRng(7);
      for (let i = 0; i < 20; i++) s = stepDay(s, rng).state;
      return s.funds;
    };
    expect(run()).toBe(run());
  });

  test('event activity is judged on the simulated day (no off-by-one)', () => {
    let s = starterResort();
    s = {
      ...s,
      unlocked: [...s.unlocked, 'event_management'],
      events: [
        { id: 99, kind: 'family', name: 'f', day: 1, duration: 1, completed: false, attended: 0 },
      ],
    };
    const { state } = stepDay(s, seededRng(3));
    expect(state.events[0]!.completed).toBe(true);
    expect(state.events[0]!.attended).toBeGreaterThan(0);
  });
});

describe('upgrade effects', () => {
  test('mountain_festival gates festivals', async () => {
    const { canScheduleEvent } = await import('../progress/events');
    expect(canScheduleEvent(['event_management'], 'festival')).not.toBeNull();
    expect(canScheduleEvent(['event_management', 'mountain_festival'], 'festival')).toBeNull();
  });
  test('grooming raises capacity, resilience raises power supply', async () => {
    const { dayOutcome } = await import('./day');
    const { balance } = await import('../utilities/network');
    const s = starterResort();
    const a = dayOutcome(s, s.weather, s.satisfaction).capacity;
    const b = dayOutcome(
      { ...s, unlocked: [...s.unlocked, 'grooming'] },
      s.weather,
      s.satisfaction,
    ).capacity;
    expect(b).toBeGreaterThan(a);
    const p0 = balance(s).powerSupply;
    expect(balance({ ...s, unlocked: ['utility_resilience'] }).powerSupply).toBeCloseTo(p0 * 1.18);
  });
  test('operating costs are a meaningful share of revenue', async () => {
    const { dayOutcome } = await import('./day');
    const s = starterResort();
    const o = dayOutcome(s, s.weather, s.satisfaction);
    expect(o.costs.total / o.revenue.total).toBeGreaterThan(0.15);
    expect(o.profit).toBeGreaterThan(0);
  });
});
