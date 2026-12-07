import { CONFIG } from '../config';
import { distToPath } from '../geometry';
import type { GameState, Point } from '../types';
import type { ObjectKind } from './actions';

export interface Ref {
  type: ObjectKind;
  id: number;
}

/** Nearest object within the pick thresholds (24 units for points, 17 for lines); points win ties. */
export function findObjectAt(s: GameState, p: Point): Ref | null {
  const { point, line } = CONFIG.render.pick;
  let best: { ref: Ref; d: number } | null = null;
  const consider = (ref: Ref, d: number, limit: number) => {
    if (d <= limit && (!best || d < best.d)) best = { ref, d };
  };
  const at = (o: Point) => Math.hypot(o.x - p.x, o.y - p.y);
  for (const c of s.cannons) consider({ type: 'cannon', id: c.id }, at(c), point);
  for (const x of s.services) consider({ type: 'service', id: x.id }, at(x), point);
  for (const x of s.parks) consider({ type: 'park', id: x.id }, at(x), point);
  for (const x of s.sources) consider({ type: 'source', id: x.id }, at(x), point);
  for (const l of s.lifts) consider({ type: 'lift', id: l.id }, distToPath(p, l.points), line);
  for (const l of s.pistes) consider({ type: 'piste', id: l.id }, distToPath(p, l.points), line);
  for (const l of s.lines) consider({ type: 'line', id: l.id }, distToPath(p, l.points), line);
  return (best as { ref: Ref } | null)?.ref ?? null;
}

export const NAME_MAX = 28;
/** Renames a piste, lift, cannon, service, park, utility source or line. Trims and caps the name at 28 characters; empty names are ignored. */
export function rename(s: GameState, ref: Ref, raw: string): GameState {
  const name = raw.trim().slice(0, NAME_MAX);
  if (!name) return s;
  const map = <T extends { id: number; name: string }>(xs: T[]) =>
    xs.map((x) => (x.id === ref.id ? { ...x, name } : x));
  switch (ref.type) {
    case 'piste':
      return { ...s, pistes: map(s.pistes) };
    case 'lift':
      return { ...s, lifts: map(s.lifts) };
    case 'cannon':
      return { ...s, cannons: map(s.cannons) };
    case 'service':
      return { ...s, services: map(s.services) };
    case 'park':
      return { ...s, parks: map(s.parks) };
    case 'source':
      return { ...s, sources: map(s.sources) };
    case 'line':
      return {
        ...s,
        lines: s.lines.map((x) => (x.id === ref.id ? { ...x, name } : x)),
      };
    default:
      return s;
  }
}
