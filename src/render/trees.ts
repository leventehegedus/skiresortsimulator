import { CONFIG } from '@/lib/config';
import { distToPath } from '@/lib/geometry';
import { elevationAt, type HeightField } from '@/lib/terrain/elevation';
import type { MapDef } from '@/lib/terrain/types';
import type { Point } from '@/lib/types';
import { Geo, rgb } from './geo';
import { mapToScene } from './picking';
import { forestStrength } from './terrainMesh';

const hash = (a: number, b: number): number => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const DARK = rgb('#2d5a45'),
  MID = rgb('#3b6e55'),
  SNOW = rgb('#f2f8fb');

/**
 * Small snow-dusted conifers on the forest areas of a map. Placement is deterministic (hashed grid),
 * stays below the snowline and keeps clear of pistes and lifts, so it only changes when they do.
 */
export function buildTrees(
  map: MapDef,
  field: HeightField,
  heightAt: (x: number, z: number) => number | null,
  routes: Point[][],
): Geo {
  const T = CONFIG.render.trees,
    g = new Geo();
  for (let y = T.step / 2; y < CONFIG.world.height; y += T.step)
    for (let x = T.step / 2; x < CONFIG.world.width; x += T.step) {
      const px = x + (hash(x, y) - 0.5) * T.step * 0.9,
        py = y + (hash(y, x) - 0.5) * T.step * 0.9;
      if (forestStrength(map, px, py) <= hash(x + 1, y + 7) * 0.9) continue;
      if (elevationAt(field, px, py) > map.snowline - T.snowlineGap) continue;
      const p = { x: px, y: py };
      if (routes.some((r) => distToPath(p, r) < T.clearance)) continue;
      const [sx, sz] = mapToScene(px, py);
      const h = heightAt(sx, sz);
      if (h === null) continue;
      const k = 0.7 + hash(x + 3, y + 5) * 0.5,
        H = T.height * k,
        R = T.radius * k;
      g.cone([sx, h, sz], H * 0.6, R, DARK);
      g.cone([sx, h + H * 0.3, sz], H * 0.5, R * 0.7, MID);
      g.cone([sx, h + H * 0.62, sz], H * 0.38, R * 0.38, SNOW);
    }
  return g;
}
