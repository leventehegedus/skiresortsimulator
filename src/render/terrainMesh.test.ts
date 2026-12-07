import { describe, expect, test } from 'vitest';
import { MAPS } from '@/content/maps';
import { CONFIG } from '@/lib/config';
import { buildHeightField, elevationAt } from '@/lib/terrain/elevation';
import { buildTerrainMesh } from './terrainMesh';

describe('terrain mesh', () => {
  const f = buildHeightField(MAPS.waldtal!);
  const m = buildTerrainMesh(MAPS.waldtal!, f);
  test('sizes and finite values', () => {
    const nx = Math.round(210 * CONFIG.render.meshDetail),
      ny = Math.round(145 * CONFIG.render.meshDetail);
    expect(m.vertices.length).toBe((nx + 1) * (ny + 1) * 9);
    expect(m.indices.length).toBe(nx * ny * 6);
    expect(m.vertices.every(Number.isFinite)).toBe(true);
  });
  test('heightAt matches the field and is null outside the map', () => {
    const { sceneX, sceneZ, heightScale } = CONFIG.render;
    const floor = CONFIG.maps.waldtal!.floor;
    const nx = Math.round(210 * CONFIG.render.meshDetail),
      ny = Math.round(145 * CONFIG.render.meshDetail);
    const i = 130,
      j = 90;
    const x = (i / nx - 0.5) * sceneX,
      z = (j / ny - 0.5) * sceneZ;
    const e = elevationAt(f, (i / nx) * CONFIG.world.width, (j / ny) * CONFIG.world.height);
    expect(m.heightAt(x, z)).toBeCloseTo((e - floor) * heightScale, 4);
    expect(m.heightAt(sceneX, 0)).toBeNull();
    expect(m.heightAt(0, -sceneZ)).toBeNull();
  });
});
