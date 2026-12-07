import { CONFIG, type MapId } from '@/lib/config';
import { clamp } from '@/lib/util';
import type { HeightField } from '@/lib/terrain/elevation';
import type { MapDef } from '@/lib/terrain/types';

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
const mix = (a: RGB, b: RGB, t: number): RGB => {
  const k = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};

export function forestStrength(map: MapDef, x: number, y: number): number {
  let best = 0;
  for (const f of map.forests) {
    const dx = (x / CONFIG.world.width - f.x) / Math.max(0.001, f.rx);
    const dy = (y / CONFIG.world.height - f.y) / Math.max(0.001, f.ry);
    best = Math.max(best, clamp((1.13 - Math.hypot(dx, dy)) / 0.3, 0, 1));
  }
  return best;
}

/** Ground colour from elevation band and forest cover (terrain layer). */
export function terrainColor(map: MapDef, e: number, forest: number): RGB {
  const floor = CONFIG.maps[map.id as MapId].floor;
  if (e > map.snowline) return hex(map.id === 'glacier' ? '#dcebf2' : '#eef3ef');
  if (e > map.snowline - 260) return mix(hex('#c8d3cf'), hex('#a8b7b2'), 0.34);
  if (e > floor + 1050) return mix(hex('#9a9787'), hex('#778b7a'), forest * 0.34);
  if (e > floor + 520) return mix(hex('#9eaa8b'), hex('#597c5a'), forest * 0.64);
  return mix(hex('#8eae84'), hex('#386b4d'), forest * 0.88);
}

export interface TerrainMesh {
  vertices: Float32Array; // pos3 normal3 color3
  indices: Uint32Array;
  /** Scene-space surface height at scene x, z, or null outside the map. */
  heightAt: (x: number, z: number) => number | null;
}

export function buildTerrainMesh(map: MapDef, f: HeightField): TerrainMesh {
  const R = CONFIG.render,
    { nx, ny } = f,
    w = nx + 1;
  const floor = CONFIG.maps[map.id as MapId].floor;
  const px = (i: number) => (i / nx - 0.5) * R.sceneX,
    pz = (j: number) => (j / ny - 0.5) * R.sceneZ;
  const hgt = (i: number, j: number) =>
    (f.values[clamp(j, 0, ny) * w + clamp(i, 0, nx)]! - floor) * R.heightScale;
  const vertices = new Float32Array(w * (ny + 1) * 9);
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const o = (j * w + i) * 9;
      const dx = px(Math.min(nx, i + 1)) - px(Math.max(0, i - 1)),
        dz = pz(Math.min(ny, j + 1)) - pz(Math.max(0, j - 1));
      const nxv = -(hgt(i + 1, j) - hgt(i - 1, j)) / dx,
        nzv = -(hgt(i, j + 1) - hgt(i, j - 1)) / dz;
      const l = Math.hypot(nxv, 1, nzv);
      const col = terrainColor(
        map,
        f.values[j * w + i]!,
        forestStrength(map, (i / nx) * CONFIG.world.width, (j / ny) * CONFIG.world.height),
      );
      vertices.set([px(i), hgt(i, j), pz(j), nxv / l, 1 / l, nzv / l, col[0], col[1], col[2]], o);
    }
  const indices = new Uint32Array(nx * ny * 6);
  let k = 0;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * w + i,
        b = a + 1,
        c = a + w,
        d = c + 1;
      indices.set([a, c, b, b, c, d], k);
      k += 6;
    }
  const heightAt = (x: number, z: number): number | null => {
    const gx = (x / R.sceneX + 0.5) * nx,
      gz = (z / R.sceneZ + 0.5) * ny;
    if (gx < 0 || gx > nx || gz < 0 || gz > ny) return null;
    const i0 = Math.min(nx - 1, Math.floor(gx)),
      j0 = Math.min(ny - 1, Math.floor(gz));
    const tx = gx - i0,
      tz = gz - j0;
    const h = (i: number, j: number) => vertices[(j * w + i) * 9 + 1]!;
    return (
      (h(i0, j0) * (1 - tx) + h(i0 + 1, j0) * tx) * (1 - tz) +
      (h(i0, j0 + 1) * (1 - tx) + h(i0 + 1, j0 + 1) * tx) * tz
    );
  };
  return { vertices, indices, heightAt };
}
