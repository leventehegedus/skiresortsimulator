import { CONFIG } from '../config';
import type { HeightField } from '../terrain/elevation';
import { rawElevationAt, slopeAt } from '../terrain/elevation';
import type { Difficulty, Piste, PisteSegment, Point } from '../types';

/** Weighted effective gradient: grade on raw elevation, surface on the smoothed field. */
export const effectiveGradient = (grade: number, surface: number): number =>
  CONFIG.piste.gradeWeight * grade + CONFIG.piste.surfaceWeight * surface;

export function classify(effective: number): Difficulty {
  return effective <= CONFIG.piste.blueMax
    ? 'blue'
    : effective <= CONFIG.piste.redMax
      ? 'red'
      : 'black';
}

export const routeLengthKm = (pts: Point[]): number => {
  let u = 0;
  for (let i = 1; i < pts.length; i++)
    u += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  return (u * CONFIG.world.metresPerUnit) / 1000;
};

/** Splits each leg into steps of at most 16 units and rates every step. */
export function rateRoute(pts: Point[], field: HeightField): PisteSegment[] {
  const out: PisteSegment[] = [];
  const m = CONFIG.world.metresPerUnit;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!,
      b = pts[i]!;
    const legLen = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(legLen / CONFIG.piste.maxStep));
    for (let k = 0; k < n; k++) {
      const p0 = { x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n };
      const p1 = { x: a.x + ((b.x - a.x) * (k + 1)) / n, y: a.y + ((b.y - a.y) * (k + 1)) / n };
      const horiz = (legLen / n) * m;
      if (horiz <= 0) continue;
      const grade =
        (Math.abs(rawElevationAt(field, p1.x, p1.y) - rawElevationAt(field, p0.x, p0.y)) / horiz) *
        100;
      const mid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
      const surface = slopeAt(field, mid.x, mid.y).tan * 100;
      const effective = effectiveGradient(grade, surface);
      out.push({ length: horiz / 1000, difficulty: classify(effective), effective });
    }
  }
  return out;
}

const ORDER: Difficulty[] = ['blue', 'red', 'black'];
/** A piste is as hard as its hardest step. */
export const overallRating = (segs: PisteSegment[]): Difficulty =>
  segs.reduce<Difficulty>(
    (w, s) => (ORDER.indexOf(s.difficulty) > ORDER.indexOf(w) ? s.difficulty : w),
    'blue',
  );

export const pisteCost = (km: number): number =>
  Math.max(CONFIG.piste.minCost, km * CONFIG.piste.perKm);

export function makePiste(id: number, name: string, pts: Point[], field: HeightField): Piste {
  const segments = rateRoute(pts, field);
  const lengthKm = routeLengthKm(pts);
  return {
    id,
    name,
    points: pts,
    lengthKm,
    segments,
    rating: overallRating(segments),
    cost: pisteCost(lengthKm),
  };
}
