import { CONFIG } from '@/lib/config';
import { add, scale, type V3 } from './math';

const P = CONFIG.render.pick;

/** Terrain surface height (scene units) at scene x, z; null outside the map. */
export type HeightAt = (x: number, z: number) => number | null;

/** Ray march against the terrain, then bisect the crossing. Returns scene-space hit or null. */
export function pickTerrain(origin: V3, dir: V3, heightAt: HeightAt): V3 | null {
  const above = (t: number): boolean => {
    const p = add(origin, scale(dir, t));
    const h = heightAt(p[0], p[2]);
    return h === null ? true : p[1] > h;
  };
  let prevT = 0.12,
    prevAbove = true;
  for (let t: number = P.step; t < P.maxDist; t += P.step) {
    const a = above(t);
    if (prevAbove && !a) {
      let lo = prevT,
        hi = t;
      for (let k = 0; k < P.bisect; k++) {
        const mid = (lo + hi) / 2;
        if (above(mid)) lo = mid;
        else hi = mid;
      }
      const hit = add(origin, scale(dir, (lo + hi) / 2));
      return heightAt(hit[0], hit[2]) === null ? null : hit;
    }
    prevAbove = a;
    prevT = t;
  }
  return null;
}

/** Scene units <-> map (world) units. */
export const sceneToMap = (x: number, z: number) => ({
  x: (x / CONFIG.render.sceneX + 0.5) * CONFIG.world.width,
  y: (z / CONFIG.render.sceneZ + 0.5) * CONFIG.world.height,
});
export const mapToScene = (mx: number, my: number): [number, number] => [
  (mx / CONFIG.world.width - 0.5) * CONFIG.render.sceneX,
  (my / CONFIG.world.height - 0.5) * CONFIG.render.sceneZ,
];
