import { CONFIG } from '../config';
import { closestOnPath, distToPath } from '../geometry';
import { utilityLineCost } from '../build/costs';
import { routeLengthKm } from '../build/piste';
import type {
  Cannon,
  Lift,
  Point,
  Service,
  UtilityKind,
  UtilityLine,
  UtilitySource,
} from '../types';

export interface UtilityWorld {
  sources: UtilitySource[];
  lines: UtilityLine[];
  lifts: Lift[];
  cannons: Cannon[];
  services: Service[];
  unlocked?: readonly string[];
}
const R = CONFIG.utilities.reach;

const sourceReach = (s: UtilitySource): number => (s.builtIn ? R.builtIn : R.built);
const d2 = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Id of the nearest source that feeds this point directly or through a line, else null. */
export function findSource(
  w: UtilityWorld,
  kind: UtilityKind,
  p: Point,
  lineReach: number = R.lineStart,
): number | null {
  let best: number | null = null,
    bd = Infinity;
  for (const s of w.sources) {
    if (s.kind !== kind) continue;
    const d = d2(p, s);
    if (d < sourceReach(s) && d < bd) {
      bd = d;
      best = s.id;
    }
  }
  if (best !== null) return best;
  for (const l of w.lines)
    if (l.kind === kind && distToPath(p, l.points) <= lineReach) return l.sourceId;
  return null;
}
export const isConnected = (w: UtilityWorld, kind: UtilityKind, p: Point, reach: number): boolean =>
  findSource(w, kind, p, reach) !== null;

/** A lift runs only when both stations (bottom and top) have power nearby. */
export const liftConnected = (w: UtilityWorld, l: Lift): boolean =>
  liftUnpoweredEnds(w, l.points).length === 0;
/** The end points of a lift route that have no power within reach. */
export const liftUnpoweredEnds = (w: UtilityWorld, pts: Point[]): Point[] =>
  [pts[0]!, pts[pts.length - 1]!].filter((p) => !isConnected(w, 'power', p, R.lift));
/** A lift may only start where power reaches. */
export const canStartLift = (w: UtilityWorld, p: Point): boolean =>
  isConnected(w, 'power', p, R.lift);
export const cannonConnected = (w: UtilityWorld, c: Cannon, kind: UtilityKind): boolean =>
  isConnected(w, kind, c, R.cannon);
export const serviceConnected = (w: UtilityWorld, s: Service, kind: UtilityKind): boolean =>
  isConnected(w, kind, s, R.service);

export const serviceWorks = (w: UtilityWorld, s: Service): boolean =>
  serviceConnected(w, s, 'power') &&
  (!CONFIG.waterServices.includes(s.kind) || serviceConnected(w, s, 'water'));
export const cannonHasUtilities = (w: UtilityWorld, c: Cannon): boolean =>
  cannonConnected(w, c, 'water') && cannonConnected(w, c, 'power');

export interface Junction {
  kind: UtilityKind;
  /** Where the pole stands: on the parent line. */
  pole: Point;
  /** Start of the branch line that connects to the pole. */
  branch: Point;
}
/** Lines that start on another line (not at a source) branch off it at a pole. */
export function junctions(w: UtilityWorld): Junction[] {
  const out: Junction[] = [];
  for (const l of w.lines) {
    const start = l.points[0]!;
    const fromSource = w.sources.some((s) => s.kind === l.kind && d2(start, s) < sourceReach(s));
    if (fromSource) continue;
    let parent: UtilityLine | null = null,
      bd = Infinity;
    for (const o of w.lines) {
      if (o.id === l.id || o.kind !== l.kind) continue;
      const d = distToPath(start, o.points);
      if (d <= R.lineStart && d < bd) {
        bd = d;
        parent = o;
      }
    }
    if (parent)
      out.push({ kind: l.kind, pole: closestOnPath(start, parent.points), branch: start });
  }
  return out;
}

const metres = (reach: number): number => Math.round(reach * CONFIG.world.metresPerUnit);
const NEED = (what: 'power' | 'water', reach: number): string =>
  `No ${what} within ${metres(reach)} m. Build a ${
    what === 'power' ? 'substation or power line' : 'reservoir or water pipe'
  } closer, or move it.`;

/** Why a lift, cannon or service is offline, one sentence per missing connection. Empty when it works. */
export function offlineReasons(
  w: UtilityWorld,
  type: 'lift' | 'cannon' | 'service',
  id: number,
): string[] {
  const out: string[] = [];
  if (type === 'lift') {
    const l = w.lifts.find((x) => x.id === id);
    if (l && !liftConnected(w, l)) out.push(NEED('power', R.lift));
  } else if (type === 'cannon') {
    const c = w.cannons.find((x) => x.id === id);
    if (c) {
      if (!cannonConnected(w, c, 'water')) out.push(NEED('water', R.cannon));
      if (!cannonConnected(w, c, 'power')) out.push(NEED('power', R.cannon));
    }
  } else {
    const s = w.services.find((x) => x.id === id);
    if (s) {
      if (!serviceConnected(w, s, 'power')) out.push(NEED('power', R.service));
      if (CONFIG.waterServices.includes(s.kind) && !serviceConnected(w, s, 'water'))
        out.push(NEED('water', R.service));
    }
  }
  return out;
}

export interface UtilityBalance {
  water: number;
  power: number;
  waterSupply: number;
  powerSupply: number;
  plantCapacity: number;
  waterAssets: number;
  powerAssets: number;
  connectedWaterAssets: number;
  connectedPowerAssets: number;
  /** min(1, supply / demand) per kind */
  waterRatio: number;
  powerRatio: number;
}

export function balance(w: UtilityWorld): UtilityBalance {
  let water = 0,
    power = 0,
    waterAssets = 0,
    powerAssets = 0,
    cWater = 0,
    cPower = 0;
  for (const s of w.services) {
    const def = CONFIG.services[s.kind];
    if (def.water) {
      waterAssets++;
      if (serviceConnected(w, s, 'water')) cWater++;
    }
    if (def.power) {
      powerAssets++;
      if (serviceConnected(w, s, 'power')) cPower++;
    }
    if (serviceWorks(w, s)) {
      water += def.water;
      power += def.power;
    }
  }
  for (const c of w.cannons) {
    waterAssets++;
    powerAssets++;
    if (cannonConnected(w, c, 'water')) cWater++;
    if (cannonConnected(w, c, 'power')) cPower++;
    if (cannonHasUtilities(w, c)) {
      water += CONFIG.cannons.water;
      power += CONFIG.cannons.power;
    }
  }
  for (const l of w.lifts) {
    powerAssets++;
    if (liftConnected(w, l)) {
      cPower++;
      power += CONFIG.lifts[l.kind].power;
    }
  }
  const sum = (k: UtilityKind) =>
    w.sources.filter((s) => s.kind === k).reduce((a, s) => a + s.capacity, 0);
  const waterSupply = sum('water');
  const powerSupply =
    sum('power') *
    (w.unlocked?.includes('utility_resilience') ? CONFIG.upgrades.resiliencePower : 1);
  return {
    water,
    power,
    waterSupply,
    powerSupply,
    plantCapacity: w.sources.filter((s) => s.plant).reduce((a, s) => a + s.capacity, 0),
    waterAssets,
    powerAssets,
    connectedWaterAssets: cWater,
    connectedPowerAssets: cPower,
    waterRatio: water > 0 ? Math.min(1, waterSupply / water) : 1,
    powerRatio: power > 0 ? Math.min(1, powerSupply / power) : 1,
  };
}

/** Disconnected water and power attachments (for the satisfaction penalty). */
export const missingConnections = (b: UtilityBalance): number =>
  b.waterAssets - b.connectedWaterAssets + (b.powerAssets - b.connectedPowerAssets);

/** Operating lift capacity per hour: powered lifts, scaled by power supply, +12% with lift_control. */
export function liftCapacity(
  w: UtilityWorld,
  unlocked: readonly string[],
  b: UtilityBalance = balance(w),
): number {
  const sum = w.lifts.reduce(
    (s, l) => s + (liftConnected(w, l) ? CONFIG.lifts[l.kind].capacity : 0),
    0,
  );
  return Math.floor(
    sum * b.powerRatio * (unlocked.includes('lift_control') ? CONFIG.satisfaction.liftControl : 1),
  );
}

export type LineCheck =
  { ok: true; sourceId: number; cost: number; lengthKm: number } | { ok: false; reason: string };

/** A line must start near a source or line of the same kind. */
export function planLine(w: UtilityWorld, kind: UtilityKind, pts: Point[]): LineCheck {
  if (pts.length < 2 || pts.length > CONFIG.utilityLine.maxPoints)
    return { ok: false, reason: `A line needs 2 to ${CONFIG.utilityLine.maxPoints} points.` };
  const sourceId = findSource(w, kind, pts[0]!);
  if (sourceId === null)
    return {
      ok: false,
      reason:
        kind === 'water'
          ? 'No water source here. A water pipe must start close to a reservoir or an existing water pipe. Build a reservoir first.'
          : 'No power source here. A power line must start close to a substation, power plant or an existing power line. Build a substation first.',
    };
  const lengthKm = routeLengthKm(pts);
  return { ok: true, sourceId, lengthKm, cost: utilityLineCost(kind, lengthKm) };
}

/** Removes a built source and every line fed from it. Built-in sources cannot be removed. */
export function removeSource(w: UtilityWorld, id: number): boolean {
  const s = w.sources.find((x) => x.id === id);
  if (!s || s.builtIn) return false;
  w.sources.splice(w.sources.indexOf(s), 1);
  for (let i = w.lines.length - 1; i >= 0; i--)
    if (w.lines[i]!.sourceId === id) w.lines.splice(i, 1);
  return true;
}
