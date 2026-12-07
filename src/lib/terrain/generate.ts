import { CONFIG } from '../config';
import { clamp, seededRng } from '../util';
import type { MapDef, Pt } from './types';

/** Custom mountains are described by their id alone, so saves need no extra data. */
export interface CustomParams {
  seed: number;
  /** 0 (rolling hills) .. 100 (sharp alpine peaks). */
  rugged: number;
  /** 0 (open slopes) .. 100 (dense forest). */
  forest: number;
}
export const customId = (p: CustomParams): string =>
  `custom-${p.seed}-${Math.round(p.rugged)}-${Math.round(p.forest)}`;

export function parseCustomId(id: string): CustomParams | null {
  const m = /^custom-(\d{1,9})-(\d{1,3})-(\d{1,3})$/.exec(id);
  if (!m) return null;
  const [seed, rugged, forest] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return rugged <= 100 && forest <= 100 ? { seed, rugged, forest } : null;
}

/** Elevation range (m) of a mountain: from CONFIG for presets, the shared custom range otherwise. */
export const mapRange = (map: MapDef): { floor: number; ceiling: number } =>
  CONFIG.maps[map.id] ?? CONFIG.customMap;

/** Builds a mountain from a seed and two sliders. Same params give the same mountain. */
export function generateMap(p: CustomParams): MapDef {
  const rng = seededRng(p.seed * 7919 + p.rugged * 131 + p.forest * 17);
  const r = p.rugged / 100,
    f = p.forest / 100;
  const { floor, ceiling } = CONFIG.customMap;
  const between = (a: number, b: number) => a + (b - a) * rng();
  const W = CONFIG.world.width / CONFIG.world.terrainScale,
    H = CONFIG.world.height / CONFIG.world.terrainScale;

  const count = 3 + Math.round(r * 2 + rng());
  const peaks = Array.from({ length: count }, (_, i) => ({
    x: Math.round(W * (0.15 + (0.7 * (i + rng() * 0.6)) / count)),
    y: Math.round(between(0.14, 0.62) * H),
    // Tall and narrow when rugged, low and broad when not.
    h: Math.round(floor + (ceiling - floor) * between(0.45 + 0.3 * r, 0.62 + 0.38 * r)),
    s: Math.round(between(190, 250) - 70 * r),
    label: `Peak ${i + 1}`,
  }));
  const spine: Pt[] = [...peaks].sort((a, b) => a.x - b.x).map((q) => [q.x, q.y]);
  const forests = Array.from({ length: Math.round(f * 9) }, () => ({
    x: between(0.08, 0.92),
    y: between(0.45, 0.9),
    rx: between(0.08, 0.14) + 0.1 * f,
    ry: between(0.06, 0.1) + 0.06 * f,
  }));
  const y0 = 0.91;
  return {
    id: customId(p),
    name: `Custom #${p.seed}`,
    region: 'Generated mountain',
    summary: `A generated mountain, ${p.rugged}% rugged with ${p.forest}% forest.`,
    difficulty: r < 0.34 ? 'Gentle' : r < 0.67 ? 'Balanced' : 'Demanding',
    altitude: `${floor.toLocaleString('en')}–${Math.round(Math.max(...peaks.map((q) => q.h))).toLocaleString('en')} m`,
    terrainLabel: 'Generated',
    challenge: 'Random terrain, built to your settings',
    peaks,
    forests,
    lakes: [{ x: between(0.1, 0.9), y: between(0.66, 0.8), rx: 0.07, ry: 0.042, name: 'Lake' }],
    roads: [
      [
        [0, y0],
        [0.3, y0 - 0.03],
        [0.65, y0 - 0.01],
        [1, y0 - 0.06],
      ],
    ],
    villages: [{ x: 0.48, y: y0, name: 'Base Village' }],
    utilityBase: { x: 0.5, y: y0 },
    seed: p.seed,
    snowline: Math.round(ceiling - 260 - 220 * (1 - r)),
    roughness: Math.round(clamp(25 + 70 * r, 0, 100)),
    ridges: [{ points: spine, width: Math.round(110 - 45 * r), height: Math.round(500 + 800 * r) }],
    valleys: [],
    streams: [],
  };
}
