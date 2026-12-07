import { CONFIG, type MapId } from '@/lib/config';
import { clamp } from '@/lib/util';
import { elevationAt, slopeAt, type HeightField } from '@/lib/terrain/elevation';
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
  // Winter landscape: snow everywhere, bluish shade in the forests and near the snowline.
  if (e > map.snowline) return hex(map.id === 'glacier' ? '#e3eff7' : '#f6f9fb');
  if (e > map.snowline - 260) return mix(hex('#eef3f6'), hex('#d3dde3'), 0.5);
  if (e > floor + 1050) return mix(hex('#eaf0f3'), hex('#9bb0b5'), forest * 0.55);
  if (e > floor + 520) return mix(hex('#e6edf0'), hex('#86a19f'), forest * 0.65);
  return mix(hex('#dfe8ec'), hex('#6f8f88'), forest * 0.7);
}

export type TerrainStyle =
  'terrain' | 'elevation' | 'slope' | 'aspect' | 'environment' | 'dim' | 'snow' | 'water' | 'power';

// Slope layer shows where a piste would be blue, red or black; purple cannot be built.
const SLOPE_COLORS = ['#3a9fe0', '#e0604f', '#26323c', '#8a3fb0'].map(hex) as RGB[];
const ASPECT_COLORS = [
  '#4a91b5',
  '#5ba98a',
  '#b2b74e',
  '#d49b48',
  '#c96c4b',
  '#9769aa',
  '#6678b5',
  '#4c83a5',
].map(hex) as RGB[];
const ELEVATION_COLORS = ['#4f8f6a', '#9bb36a', '#d8c77a', '#b9a58a', '#f2f4f2'].map(hex) as RGB[];

/** Colour of one terrain vertex for a layer style. Slope uses degrees (<6, <12, <18, 18+); aspect 8 compass sectors. */
export function vertexColor(
  map: MapDef,
  style: TerrainStyle,
  e: number,
  forest: number,
  slopeDeg: number,
  aspectDeg: number,
): RGB {
  const floor = CONFIG.maps[map.id as MapId].floor;
  const base = terrainColor(map, e, forest);
  const slopePct = Math.tan((slopeDeg * Math.PI) / 180) * 100;
  switch (style) {
    case 'elevation':
      return ELEVATION_COLORS[Math.min(4, Math.max(0, Math.floor((e - floor) / 400)))]!;
    case 'slope':
      return SLOPE_COLORS[
        slopePct <= CONFIG.piste.blueMax
          ? 0
          : slopePct <= CONFIG.piste.redMax
            ? 1
            : slopePct <= CONFIG.piste.maxEffective
              ? 2
              : 3
      ]!;
    case 'aspect':
      return ASPECT_COLORS[Math.floor(((aspectDeg + 22.5) % 360) / 45) % 8]!;
    case 'environment':
      return e > map.snowline ? hex('#e5eceb') : mix(hex('#c3b487'), hex('#326a4b'), forest * 0.9);
    case 'dim':
      return mix(base, hex('#dfe6ea'), 0.55);
    case 'snow':
      return mix(base, hex('#6fb9d8'), 0.22);
    case 'water':
      return mix(base, hex('#4a9fbf'), 0.2);
    case 'power':
      return mix(base, hex('#d0a34d'), 0.2);
    default:
      return base;
  }
}

export interface TerrainMesh {
  vertices: Float32Array; // pos3 normal3 color3
  indices: Uint32Array;
  /** Scene-space surface height at scene x, z, or null outside the map. */
  heightAt: (x: number, z: number) => number | null;
}

export function buildTerrainMesh(
  map: MapDef,
  f: HeightField,
  style: TerrainStyle = 'terrain',
): TerrainMesh {
  const R = CONFIG.render,
    // Render grid is finer than the gameplay field; heights are bilinear samples of it.
    nx = Math.round(f.nx * R.meshDetail),
    ny = Math.round(f.ny * R.meshDetail),
    w = nx + 1;
  const elev = (i: number, j: number) =>
    elevationAt(
      f,
      (clamp(i, 0, nx) / nx) * CONFIG.world.width,
      (clamp(j, 0, ny) / ny) * CONFIG.world.height,
    );
  const floor = CONFIG.maps[map.id as MapId].floor;
  const px = (i: number) => (i / nx - 0.5) * R.sceneX,
    pz = (j: number) => (j / ny - 0.5) * R.sceneZ;
  const hgt = (i: number, j: number) => (elev(i, j) - floor) * R.heightScale;
  const vertices = new Float32Array(w * (ny + 1) * 9);
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const o = (j * w + i) * 9;
      const dx = px(Math.min(nx, i + 1)) - px(Math.max(0, i - 1)),
        dz = pz(Math.min(ny, j + 1)) - pz(Math.max(0, j - 1));
      const nxv = -(hgt(i + 1, j) - hgt(i - 1, j)) / dx,
        nzv = -(hgt(i, j + 1) - hgt(i, j - 1)) / dz;
      const l = Math.hypot(nxv, 1, nzv);
      const xw = (i / nx) * CONFIG.world.width,
        yw = (j / ny) * CONFIG.world.height;
      const sl =
        style === 'slope' || style === 'aspect' ? slopeAt(f, xw, yw) : { angle: 0, aspect: 0 };
      const col = vertexColor(
        map,
        style,
        elev(i, j),
        forestStrength(map, xw, yw),
        sl.angle,
        sl.aspect,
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
