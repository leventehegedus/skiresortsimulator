import { CONFIG } from '../config';
import type { Point } from '../types';

export const inWorld = (p: Point): boolean =>
  p.x >= 0 && p.x <= CONFIG.world.width && p.y >= 0 && p.y <= CONFIG.world.height;

export type RouteCheck = { ok: true } | { ok: false; reason: string };

export function validateRoute(pts: Point[], max: number = CONFIG.piste.maxPoints): RouteCheck {
  if (pts.length < CONFIG.piste.minPoints)
    return { ok: false, reason: 'A route needs at least 2 points.' };
  if (pts.length > max) return { ok: false, reason: `A route can have at most ${max} points.` };
  if (!pts.every(inWorld)) return { ok: false, reason: 'Route leaves the map.' };
  return { ok: true };
}
