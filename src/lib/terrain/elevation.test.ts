import { describe, expect, test } from 'vitest';
import { MAPS } from '@/content/maps';
import { TERRAIN_GOLDEN } from '../__fixtures__/terrainGolden';
import { buildHeightField, elevationAt, sampleRawElevation, slopeAt } from './elevation';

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
