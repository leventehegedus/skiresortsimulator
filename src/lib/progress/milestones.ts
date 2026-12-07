import { CONFIG } from '../config';
import { MILESTONES } from '@/content/development';
import { pointAlong } from '../geometry';
import { distance } from './util';
import { cannonHasUtilities, serviceConnected, type UtilityWorld } from '../utilities/network';
import type { GameState } from '../types';

/** Percentage (0-100) of sampled piste points covered by a working cannon. */
export function snowCoverage(s: GameState): number {
  const working = s.cannons.filter((c) => cannonHasUtilities(s, c));
  let total = 0,
    covered = 0;
  for (const p of s.pistes) {
    const steps = Math.max(8, Math.ceil((p.lengthKm * 1000) / CONFIG.world.metresPerUnit / 12));
    for (let i = 0; i <= steps; i++) {
      const q = pointAlong(p.points, i / steps);
      total++;
      if (working.some((c) => distance(q, c) <= c.radius)) covered++;
    }
  }
  return total ? Math.round((covered / total) * 100) : 0;
}

type Check = (s: GameState) => boolean;
const M = CONFIG.milestones;
const pisteKm = (s: GameState) => s.pistes.reduce((a, p) => a + p.lengthKm, 0);
const CHECKS: Record<string, Check> = {
  first_piste: (s) => s.pistes.length >= 1,
  first_lift: (s) => s.lifts.length >= 1,
  first_cannon: (s) => s.cannons.length >= 1,
  first_open: (s) => s.day > 1,
  three_km: (s) => pisteKm(s) * 1000 >= M.threeKm,
  five_km: (s) => pisteKm(s) * 1000 >= M.fiveKm,
  three_lifts: (s) => s.lifts.length >= M.lifts,
  coverage: (s) => snowCoverage(s) >= M.coverage,
  first_service: (s) => s.services.length >= 1,
  visitors: (s) => s.totalVisitors >= M.visitors,
  twenty_k_visitors: (s) => s.totalVisitors >= M.bigVisitors,
  high_satisfaction: (s) => s.satStreak >= M.satDays,
  three_profit_days: (s) => s.profitStreak >= M.profitDays,
  profit: (s) => s.lifetimeProfit >= M.profit,
  first_park: (s) => s.parks.length >= 1,
  local_generation: (s) => s.sources.some((x) => x.plant),
  first_event: (s) => s.events.some((e) => e.completed),
  bus_service: (s) => s.bus.operatingDays >= M.busDays,
  power_network: (s) =>
    s.services.filter((x) => serviceConnected(s as UtilityWorld, x, 'power')).length >= M.powered,
  water_network: (s) => s.cannons.filter((c) => cannonHasUtilities(s, c)).length >= M.cannons,
  lift_control_milestone: (s) => s.unlocked.includes('lift_control'),
};
export const milestoneDone = (id: string, s: GameState): boolean => CHECKS[id]?.(s) ?? false;

/** Awards newly met milestones and their DP. */
export function evaluateMilestones(s: GameState): { state: GameState; newly: string[] } {
  const newly = MILESTONES.filter((m) => !s.earned.includes(m.id) && milestoneDone(m.id, s));
  if (!newly.length) return { state: s, newly: [] };
  return {
    state: {
      ...s,
      earned: [...s.earned, ...newly.map((m) => m.id)],
      devPoints: s.devPoints + newly.reduce((a, m) => a + m.points * CONFIG.milestonePointsMult, 0),
    },
    newly: newly.map((m) => m.id),
  };
}

export interface Progress {
  current: number;
  target: number;
  unit: string;
}
const bool = (v: boolean): Progress => ({ current: v ? 1 : 0, target: 1, unit: '' });
/** Progress toward every milestone, so each one can show text and a bar. */
export function milestoneProgress(id: string, s: GameState): Progress {
  const km = pisteKm(s);
  const powered = s.services.filter((x) => serviceConnected(s as UtilityWorld, x, 'power')).length;
  const cap = (cur: number, target: number, unit: string): Progress => ({
    current: Math.min(cur, target),
    target,
    unit,
  });
  switch (id) {
    case 'three_km':
      return cap(km, M.threeKm / 1000, 'km');
    case 'five_km':
      return cap(km, M.fiveKm / 1000, 'km');
    case 'three_lifts':
      return cap(s.lifts.length, M.lifts, 'lifts');
    case 'coverage':
      return cap(snowCoverage(s), M.coverage, '%');
    case 'visitors':
      return cap(s.totalVisitors, M.visitors, 'guests');
    case 'twenty_k_visitors':
      return cap(s.totalVisitors, M.bigVisitors, 'guests');
    case 'high_satisfaction':
      return cap(s.satStreak, M.satDays, 'days');
    case 'three_profit_days':
      return cap(s.profitStreak, M.profitDays, 'days');
    case 'profit':
      return cap(Math.max(0, s.lifetimeProfit), M.profit, '€');
    case 'bus_service':
      return cap(s.bus.operatingDays, M.busDays, 'days');
    case 'power_network':
      return cap(powered, M.powered, 'facilities');
    case 'water_network':
      return cap(s.cannons.filter((c) => cannonHasUtilities(s, c)).length, M.cannons, 'cannons');
    default:
      return bool(milestoneDone(id, s));
  }
}
