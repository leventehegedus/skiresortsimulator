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
