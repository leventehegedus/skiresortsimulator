import { describe, expect, test } from 'vitest';
import { money } from '../format';
import { starterResort } from '../sim/scenario';
import { demolish } from './actions';
import { findObjectAt, rename } from './select';

describe('selection and rename', () => {
  const s = starterResort();
  const lift = s.lifts[0]!;
  test('finds lines within 17 units and points within 24', () => {
    const mid = {
      x: (lift.points[0]!.x + lift.points[1]!.x) / 2 + 10,
      y: (lift.points[0]!.y + lift.points[1]!.y) / 2,
    };
    expect(findObjectAt(s, mid)?.type).toBe('lift');
    expect(findObjectAt(s, { x: mid.x + 200, y: mid.y })).toBeNull();
    const c = s.cannons[1]!;
    expect(findObjectAt(s, { x: c.x - 20, y: c.y })).toEqual({ type: 'cannon', id: c.id });
  });
  test('rename trims, caps at 28 chars, ignores empty', () => {
    const r = rename(s, { type: 'lift', id: lift.id }, `  ${'x'.repeat(40)} `);
    expect(r.lifts[0]!.name).toHaveLength(28);
    expect(rename(s, { type: 'lift', id: lift.id }, '   ')).toBe(s);
  });
  test('water pipes, power lines and sources can be renamed', () => {
    const line = {
      id: 900,
      kind: 'water' as const,
      points: [
        { x: 1, y: 1 },
        { x: 2, y: 2 },
      ],
      lengthKm: 1,
      cost: 0,
      sourceId: s.sources[0]!.id,
    };
    const withLine = { ...s, lines: [line] };
    const a = rename(withLine, { type: 'line', id: 900 }, ' Main feed ');
    expect(a.lines[0]!.name).toBe('Main feed');
    const b = rename(s, { type: 'source', id: s.sources[0]!.id }, 'North tank');
    expect(b.sources[0]!.name).toBe('North tank');
  });
  test('demolish gives no refund and removes the object', () => {
    const r = demolish(s, 'lift', lift.id);
    expect(r.ok && r.state.lifts).toHaveLength(0);
    expect(r.ok && r.state.funds).toBe(s.funds);
  });
});
describe('money', () => {
  test('format', () => {
    expect([15_000_000, 1_234_567, 18_000, 950, -2_500_000].map(money)).toEqual([
      '€15.00m',
      '€1.23m',
      '€18k',
      '€950',
      '-€2.50m',
    ]);
  });
});
