import { describe, expect, test } from 'vitest';
import { defaultCamera, orbit, project, rayAt, zoomBy } from './camera';
import { pickTerrain } from './picking';

const W = 1000,
  H = 600;
describe('camera', () => {
  test('limits on pitch and zoom', () => {
    expect(orbit(defaultCamera(), 0, 1e6).pitch).toBeCloseTo(1.28);
    expect(orbit(defaultCamera(), 0, -1e6).pitch).toBeCloseTo(0.16);
    expect(zoomBy(defaultCamera(), 100).zoom).toBe(2.5);
    expect(zoomBy(defaultCamera(), 0.001).zoom).toBe(0.56);
  });
  test('target projects to screen centre', () => {
    const c = defaultCamera();
    const p = project(c, c.target, W, H)!;
    expect(p.x).toBeCloseTo(W / 2, 3);
    expect(p.y).toBeCloseTo(H / 2, 3);
  });
});
describe('picking', () => {
  test('ray through a projected ground point lands on it (flat and sloped terrain)', () => {
    const c = defaultCamera();
    for (const heightAt of [() => 5, (x: number, z: number) => 5 + 0.05 * x + 0.02 * z] as const) {
      const ground: [number, number, number] = [12, heightAt(12, -8), -8];
      const s = project(c, ground, W, H)!;
      const { origin, dir } = rayAt(c, s.x, s.y, W, H);
      const hit = pickTerrain(origin, dir, heightAt)!;
      expect(hit[0]).toBeCloseTo(12, 1);
      expect(hit[2]).toBeCloseTo(-8, 1);
    }
  });
  test('misses outside the map', () => {
    const c = defaultCamera();
    const { origin, dir } = rayAt(c, 500, 5, W, H); // sky
    expect(pickTerrain(origin, dir, () => null)).toBeNull();
    expect(pickTerrain(origin, dir, () => 5)).toBeNull();
  });
});
