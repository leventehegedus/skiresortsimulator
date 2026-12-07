import { describe, expect, test } from 'vitest';
import { starterResort } from '../sim/scenario';
import { stepDay } from '../sim/day';
import { seededRng } from '../util';
import { parseSave, serialize } from './schema';

describe('save', () => {
  test('round trip keeps state exactly', () => {
    let s = starterResort('silver');
    const rng = seededRng(9);
    for (let i = 0; i < 12; i++) s = stepDay(s, rng).state;
    const r = parseSave(serialize(s));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state).toEqual(s);
  });
  test('corrupt input returns an error and never throws', () => {
    expect(parseSave('{nope').ok).toBe(false);
    expect(parseSave('{"version":1,"state":{}}').ok).toBe(false);
    expect(parseSave('{"version":99}').ok).toBe(false);
    expect(parseSave('null').ok).toBe(false);
  });
  test('rejects out-of-range credit', () => {
    const s = starterResort();
    const bad = JSON.parse(serialize({ ...s, creditDrawn: 9e9 }));
    expect(parseSave(JSON.stringify(bad)).ok).toBe(false);
  });
});
