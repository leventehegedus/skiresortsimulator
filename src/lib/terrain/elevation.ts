import { CONFIG } from '../config';
import { mapRange } from './generate';
import { clamp } from '../util';
import type { MapDef, Pt } from './types';

function hash(x: number, y: number, seed: number): number {
  let n =
    (Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 69069)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967295;
}
const smooth = (t: number) => t * t * (3 - 2 * t);

function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x),
    iy = Math.floor(y);
  const fx = smooth(x - ix),
    fy = smooth(y - iy);
  const a = hash(ix, iy, seed),
    b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed),
    d = hash(ix + 1, iy + 1, seed);
  const u = a + (b - a) * fx,
    v = c + (d - c) * fx;
  return u + (v - u) * fy;
}

function distanceToPath(x: number, y: number, pts: Pt[]): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!,
      b = pts[i]!;
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      den = dx * dx + dy * dy;
    const t = den ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / den, 0, 1) : 0;
    best = Math.min(best, Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t)));
  }
  return best;
}

/** Raw elevation in metres at a point in authored terrain space (1600 x 1100). Port of v5SampleElevation. */
export function sampleRawElevation(map: MapDef, x: number, y: number): number {
  const { floor, ceiling } = mapRange(map);
  const id = map.id;
  const H = CONFIG.world.height / CONFIG.world.terrainScale;
  let value = floor + (H - y) * (id === 'glacier' ? 0.075 : 0.1);
  for (const p of map.peaks) {
    const scale = id === 'waldtal' ? 1.02 : 0.82;
    const rx = p.s * scale * 1.13,
      ry = p.s * scale * 0.72 * 1.13;
    const dx = (x - p.x) / rx,
      dy = (y - p.y) / ry;
    const surface =
      floor + (p.h - floor) * Math.exp(-(dx * dx + dy * dy) * (id === 'waldtal' ? 0.9 : 1.28));
    if (surface > value) value = surface;
  }
  for (const r of map.ridges) {
    const d = distanceToPath(x, y, r.points);
    const surface = floor + r.height * Math.exp(-0.5 * (d / (r.width * 1.08)) ** 2);
    if (surface > value) value = surface;
  }
  for (const v of map.valleys) {
    const d = distanceToPath(x, y, v.points);
    value -= v.depth * Math.exp(-0.5 * (d / (v.width * 1.08)) ** 2);
  }
  const relief = clamp((value - floor) / 1250, 0.12, 1);
  const s = map.seed;
  const broad = (valueNoise(x / 118, y / 118, s) - 0.5) * 2;
  const medium = (valueNoise(x / 43, y / 43, s + 17) - 0.5) * 2;
  const fine = (valueNoise(x / 15, y / 15, s + 37) - 0.5) * 2;
  const ridged = 1 - Math.abs(valueNoise(x / 27, y / 27, s + 53) * 2 - 1) - 0.5;
  const micro = (valueNoise(x / 7.5, y / 7.5, s + 117) - 0.5) * 2;
  value +=
    map.roughness *
    0.62 *
    (broad * 0.6 + medium * 0.24 + fine * 0.08 + ridged * 0.14 + micro * 0.03) *
    relief;
  value -= Math.max(0, valueNoise(x / 76 + 4, y / 76 - 9, s + 91) - 0.72) * 44 * relief;
  return Math.round(clamp(value, floor, ceiling) / 2) * 2;
}

export interface HeightField {
  nx: number;
  ny: number;
  raw: Float32Array;
  values: Float32Array;
}

/** Builds the 210 x 145 gameplay field: 0.34 raw + 0.66 smoothed (5x5 [1,4,6,4,1] kernel). */
export function buildHeightField(map: MapDef): HeightField {
  const { nx, ny, rawWeight, smoothWeight, kernel } = CONFIG.field;
  const { width, height, terrainScale } = CONFIG.world;
  const w = nx + 1;
  const raw = new Float32Array(w * (ny + 1));
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++)
      raw[j * w + i] = sampleRawElevation(
        map,
        ((i / nx) * width) / terrainScale,
        ((j / ny) * height) / terrainScale,
      );
  const values = new Float32Array(raw.length);
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      let sum = 0,
        weight = 0;
      for (let oy = -2; oy <= 2; oy++)
        for (let ox = -2; ox <= 2; ox++) {
          const yy = clamp(j + oy, 0, ny),
            xx = clamp(i + ox, 0, nx);
          const k = kernel[oy + 2]! * kernel[ox + 2]!;
          sum += raw[yy * w + xx]! * k;
          weight += k;
        }
      values[j * w + i] = raw[j * w + i]! * rawWeight + (sum / weight) * smoothWeight;
    }
  return { nx, ny, raw, values };
}

/** Bilinear gameplay elevation at world coordinates (0..7000, 0..4813). */
export function elevationAt(f: HeightField, x: number, y: number): number {
  const { width, height } = CONFIG.world;
  const gx = clamp((x / width) * f.nx, 0, f.nx),
    gy = clamp((y / height) * f.ny, 0, f.ny);
  const x0 = Math.floor(gx),
    y0 = Math.floor(gy);
  const x1 = Math.min(f.nx, x0 + 1),
    y1 = Math.min(f.ny, y0 + 1);
  const tx = gx - x0,
    ty = gy - y0,
    w = f.nx + 1;
  const a = f.values[y0 * w + x0]!,
    b = f.values[y0 * w + x1]!;
  const c = f.values[y1 * w + x0]!,
    d = f.values[y1 * w + x1]!;
  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
}

/** Raw (unsmoothed) bilinear elevation from the same grid, used for piste grade. */
export function rawElevationAt(f: HeightField, x: number, y: number): number {
  return elevationAt({ ...f, values: f.raw }, x, y);
}

/** Terrain slope in degrees and aspect (deg, 0 = north-facing slope direction) via central difference. */
export function slopeAt(
  f: HeightField,
  x: number,
  y: number,
): { angle: number; aspect: number; tan: number } {
  const d = CONFIG.field.slopeD,
    m = CONFIG.world.metresPerUnit;
  const dzdx = (elevationAt(f, x + d, y) - elevationAt(f, x - d, y)) / (2 * d * m);
  const dzdy = (elevationAt(f, x, y + d) - elevationAt(f, x, y - d)) / (2 * d * m);
  const tan = Math.hypot(dzdx, dzdy);
  const aspect = (Math.atan2(-dzdx, dzdy) * 180) / Math.PI;
  return { angle: (Math.atan(tan) * 180) / Math.PI, aspect: (aspect + 360) % 360, tan };
}
