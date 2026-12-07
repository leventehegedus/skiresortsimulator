import { CONFIG, type MapId } from '@/lib/config';
import { sampleRawElevation } from '@/lib/terrain/elevation';
import type { MapDef } from '@/lib/terrain/types';

const BANDS: [number, [number, number, number]][] = [
  [1300, [126, 162, 119]],
  [1700, [158, 173, 131]],
  [2100, [180, 184, 151]],
  [2450, [193, 204, 202]],
];

/** Shaded-relief preview of a mountain on a 2D canvas. */
export function drawPreview(canvas: HTMLCanvasElement, map: MapDef): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width,
    h = canvas.height;
  const e = new Float32Array(w * h);
  const { authoredW, authoredH } = CONFIG.world;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      e[y * w + x] = sampleRawElevation(map, (x / (w - 1)) * authoredW, (y / (h - 1)) * authoredH);
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        v = e[i]!;
      const west = e[y * w + Math.max(0, x - 1)]!,
        east = e[y * w + Math.min(w - 1, x + 1)]!;
      const north = e[Math.max(0, y - 1) * w + x]!,
        south = e[Math.min(h - 1, y + 1) * w + x]!;
      const shade = Math.min(
        1.3,
        Math.max(0.66, 1.02 - (east - west) * 0.002 - (south - north) * 0.0015),
      );
      let col: [number, number, number] = [231, 240, 240];
      for (const [limit, c] of BANDS)
        if (v < limit) {
          col = c;
          break;
        }
      if (v > map.snowline) col = [239, 245, 245];
      img.data.set([col[0] * shade, col[1] * shade, col[2] * shade, 255], i * 4);
    }
  ctx.putImageData(img, 0, 0);
}
export const mapIds = (maps: Record<string, MapDef>): MapId[] => Object.keys(maps) as MapId[];
