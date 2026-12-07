import { CONFIG, type CannonKey, type LiftKey } from '../config';
import type { UtilityKind } from '../types';

/** Price actually charged for a build (0 while CONFIG.freeBuilding). */
export const price = (c: number): number => (CONFIG.freeBuilding ? 0 : c);

export const liftCost = (kind: LiftKey, km: number): number => {
  const l = CONFIG.lifts[kind];
  return l.base + km * l.perKm;
};
export const utilityLineCost = (kind: UtilityKind, km: number): number =>
  Math.max(
    CONFIG.utilityLine.minCost,
    km * (kind === 'water' ? CONFIG.utilityLine.perKmWater : CONFIG.utilityLine.perKmPower),
  );

/** Radius of a newly placed cannon, scaled by owned snowmaking upgrades. */
export function cannonRadius(kind: CannonKey, unlocked: readonly string[]): number {
  const m = unlocked.includes('snowmaking_3')
    ? CONFIG.cannons.radiusMult.snowmaking_3
    : unlocked.includes('snowmaking_2')
      ? CONFIG.cannons.radiusMult.snowmaking_2
      : 1;
  return CONFIG.cannons[kind].radius * m;
}

export const isUnlocked = (unlock: string | null, unlocked: readonly string[]): boolean =>
  unlock === null || unlocked.includes(unlock);
