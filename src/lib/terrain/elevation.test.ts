import { describe, expect, test } from 'vitest';
import { MAPS } from '@/content/maps';
import { TERRAIN_GOLDEN } from '../__fixtures__/terrainGolden';
import { buildHeightField, elevationAt, sampleRawElevation, slopeAt } from './elevation';
import { customId, generateMap, parseCustomId } from './generate';

describe('raw elevation matches reference golden values (±2 m)', () => {
  for (const [id, pts] of Object.entries(TERRAIN_GOLDEN)) {
    test(id, () => {
      for (const [x, y, e] of pts)
        expect(Math.abs(sampleRawElevation(MAPS[id]!, x, y) - e)).toBeLessThanOrEqual(2);
    });
  }
});

describe('height field', () => {
  const f = buildHeightField(MAPS.hochgrat!);
  test('stays within map bounds and is finite', () => {
    for (const v of f.values) {
      expect(v).toBeGreaterThanOrEqual(1120 - 1e-3);
      expect(v).toBeLessThanOrEqual(2840);
    }
  });
  test('bilinear sample at a node equals the node', () => {
    const w = f.nx + 1;
    expect(elevationAt(f, (10 / f.nx) * 7000, (20 / f.ny) * 4813)).toBeCloseTo(
      f.values[20 * w + 10]!,
      3,
    );
  });
  test('slope is finite', () => {
    const s = slopeAt(f, 3500, 2000);
    expect(Number.isFinite(s.angle)).toBe(true);
  });
});

describe('generated mountains', () => {
  const f = (rugged: number) => {
    const m = generateMap({ seed: 5, rugged, forest: 50 });
    const field = buildHeightField(m);
    return Math.max(...field.values) - Math.min(...field.values);
  };
  test('same params give the same mountain; ruggedness raises relief; id round-trips', () => {
    expect(generateMap({ seed: 5, rugged: 50, forest: 50 })).toEqual(
      generateMap({ seed: 5, rugged: 50, forest: 50 }),
    );
    expect(f(100)).toBeGreaterThan(f(0));
    expect(parseCustomId(customId({ seed: 9, rugged: 30, forest: 70 }))).toEqual({
      seed: 9,
      rugged: 30,
      forest: 70,
    });
    expect(generateMap({ seed: 5, rugged: 50, forest: 100 }).forests.length).toBeGreaterThan(
      generateMap({ seed: 5, rugged: 50, forest: 0 }).forests.length,
    );
  });
});
