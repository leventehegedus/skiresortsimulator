import { describe, expect, test } from 'vitest';
import { MAPS } from '@/content/maps';
import { CONFIG } from '@/lib/config';
import { buildHeightField } from '@/lib/terrain/elevation';
import { buildTerrainMesh } from './terrainMesh';

describe('terrain mesh', () => {
  const f = buildHeightField(MAPS.waldtal!);
  const m = buildTerrainMesh(MAPS.waldtal!, f);
  test('sizes and finite values', () => {
    expect(m.vertices.length).toBe(211 * 146 * 9);
    expect(m.indices.length).toBe(210 * 145 * 6);
    expect(m.vertices.every(Number.isFinite)).toBe(true);
  });
  test('heightAt matches the field and is null outside the map', () => {
    const { sceneX, sceneZ, heightScale } = CONFIG.render;
    const floor = CONFIG.maps.waldtal.floor;
    const i = 100,
      j = 70;
    const x = (i / 210 - 0.5) * sceneX,
      z = (j / 145 - 0.5) * sceneZ;
    expect(m.heightAt(x, z)).toBeCloseTo((f.values[j * 211 + i]! - floor) * heightScale, 4);
    expect(m.heightAt(sceneX, 0)).toBeNull();
    expect(m.heightAt(0, -sceneZ)).toBeNull();
  });
});
