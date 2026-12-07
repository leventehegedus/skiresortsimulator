import { CONFIG } from '../config';
import type { HeightField } from '../terrain/elevation';
import { elevationAt, rawElevationAt, slopeAt } from '../terrain/elevation';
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

export interface RouteStep {
  a: Point;
  b: Point;
  horizontalM: number;
}
/** Splits each leg into steps of at most 16 units. Shared by rating and rendering so colours line up. */
export function routeSteps(pts: Point[]): RouteStep[] {
  const out: RouteStep[] = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!,
      b = pts[i]!;
    const legLen = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(legLen / CONFIG.piste.maxStep));
    for (let k = 0; k < n; k++) {
      const horizontalM = (legLen / n) * CONFIG.world.metresPerUnit;
      if (horizontalM <= 0) continue;
      out.push({
        a: { x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n },
        b: { x: a.x + ((b.x - a.x) * (k + 1)) / n, y: a.y + ((b.y - a.y) * (k + 1)) / n },
        horizontalM,
      });
    }
  }
  return out;
}

/** Rates every step of a route (grade on raw elevation, surface on the smoothed field). */
export function rateRoute(pts: Point[], field: HeightField): PisteSegment[] {
  return routeSteps(pts).map(({ a, b, horizontalM }) => {
    const grade =
      (Math.abs(rawElevationAt(field, b.x, b.y) - rawElevationAt(field, a.x, a.y)) / horizontalM) *
      100;
    const surface = slopeAt(field, (a.x + b.x) / 2, (a.y + b.y) / 2).tan * 100;
    const effective = effectiveGradient(grade, surface);
    return { length: horizontalM / 1000, difficulty: classify(effective), effective };
  });
}

/** Steepest effective gradient (%) over all steps of a route. */
export const steepest = (segs: PisteSegment[]): number =>
  segs.reduce((m, s) => Math.max(m, s.effective), 0);

/** Steepest climb (%) along the drawn direction; 0 for a route that only goes down. */
export function maxUphill(pts: Point[], field: HeightField): number {
  let worst = 0;
  for (const { a, b, horizontalM } of routeSteps(pts)) {
    // Smoothed field: the raw terrain is too noisy to judge a drawn line by.
    const rise = elevationAt(field, b.x, b.y) - elevationAt(field, a.x, a.y);
    worst = Math.max(worst, (rise / horizontalM) * 100);
  }
  return worst;
}

/** The upper and lower station of a lift. On level ground (under 1 m apart) either end counts as both. */
export function liftEnds(pts: Point[], field: HeightField): { tops: Point[]; bottoms: Point[] } {
  const a = pts[0]!,
    b = pts[pts.length - 1]!;
  const d = elevationAt(field, a.x, a.y) - elevationAt(field, b.x, b.y);
  if (Math.abs(d) < 1) return { tops: [a, b], bottoms: [a, b] };
  return d > 0 ? { tops: [a], bottoms: [b] } : { tops: [b], bottoms: [a] };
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

export type SpanCheck =
  { ok: true } | { ok: false; kind: 'long'; m: number } | { ok: false; kind: 'ground'; m: number };

/** Cable height (m) above the line joining two tower tops: a parabola sagging sagFrac of the span. */
export const cableSag = (spanM: number, u: number): number =>
  spanM * CONFIG.liftSpan.sagFrac * 4 * u * (1 - u);

/** Checks the cable between two towers: not too long, and clear of the terrain between them. */
export function checkSpan(a: Point, b: Point, field: HeightField): SpanCheck {
  const { maxM, towerM, clearanceM } = CONFIG.liftSpan;
  const m = Math.hypot(b.x - a.x, b.y - a.y) * CONFIG.world.metresPerUnit;
  if (m > maxM) return { ok: false, kind: 'long', m: Math.round(m) };
  const za = elevationAt(field, a.x, a.y) + towerM,
    zb = elevationAt(field, b.x, b.y) + towerM;
  for (let i = 1; i < 16; i++) {
    const u = i / 16;
    const cable = za + (zb - za) * u - cableSag(m, u);
    if (cable - clearanceM < elevationAt(field, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u))
      return { ok: false, kind: 'ground', m: Math.round(m * u) };
  }
  return { ok: true };
}
