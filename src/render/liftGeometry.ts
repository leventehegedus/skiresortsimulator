import { CONFIG } from '@/lib/config';
import type { V3 } from './math';

const K = CONFIG.render.objectScale;
export const STATION_H = 1.25 * K,
  TOWER_H = 1.5 * K,
  CABLE_GAP = 0.3 * K;

/** Cable top at tower i: stations are a little lower than towers. */
export const towerTop = (path: V3[], i: number): V3 => [
  path[i]![0],
  path[i]![1] + (i === 0 || i === path.length - 1 ? STATION_H : TOWER_H),
  path[i]![2],
];
/** Sideways offset (to the left of the travel direction) of the two cables at tower i. */
export const cableSide = (path: V3[], i: number): V3 => {
  const a = path[Math.max(0, i - 1)]!,
    b = path[Math.min(path.length - 1, i + 1)]!;
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    len = Math.hypot(dx, dz) || 1;
  return [(-dz / len) * CABLE_GAP, 0, (dx / len) * CABLE_GAP];
};
/** One cable (sign +1 or -1 for the two sides) through all tower tops, sagging between them. */
export function liftCable(path: V3[], sign: 1 | -1): V3[] {
  const pts: V3[] = [];
  path.forEach((_, i) => {
    const t = towerTop(path, i),
      s = cableSide(path, i);
    const here: V3 = [t[0] + s[0] * sign, t[1], t[2] + s[2] * sign];
    if (i > 0) {
      const prev = pts[pts.length - 1]!;
      const span = Math.hypot(here[0] - prev[0], here[2] - prev[2]);
      const steps = Math.max(4, Math.ceil(span / (4 * K)));
      for (let m = 1; m < steps; m++) {
        const u = m / steps;
        pts.push([
          prev[0] + (here[0] - prev[0]) * u,
          prev[1] + (here[1] - prev[1]) * u - span * CONFIG.liftSpan.sagFrac * 4 * u * (1 - u),
          prev[2] + (here[2] - prev[2]) * u,
        ]);
      }
    }
    pts.push(here);
  });
  return pts;
}
/** Point at fraction s (0..1) of a polyline's length. */
export function along(pts: V3[], s: number): { p: V3; dir: V3 } {
  let total = 0;
  const len: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![2] - pts[i - 1]![2]);
    len.push(total);
  }
  const target = Math.min(Math.max(s, 0), 1) * total;
  let i = 1;
  while (i < pts.length - 1 && len[i]! < target) i++;
  const a = pts[i - 1]!,
    b = pts[i]!,
    seg = len[i]! - len[i - 1]! || 1,
    u = (target - len[i - 1]!) / seg;
  const dir: V3 = [(b[0] - a[0]) / seg, (b[1] - a[1]) / seg, (b[2] - a[2]) / seg];
  return {
    p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u],
    dir,
  };
}
export const polyLength = (pts: V3[]): number => {
  let t = 0;
  for (let i = 1; i < pts.length; i++)
    t += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![2] - pts[i - 1]![2]);
  return t;
};
