import { CONFIG } from '../config';
import { clamp } from '../util';

export interface SatInput {
  anyServiceWorks: boolean;
  serviceBoost: number;
  servicesBudget: number;
  snowCm: number;
  hasSafety: boolean;
  staffBudget: number;
  pisteBudget: number;
  snowBudget: number;
  queueMin: number;
  crowding: number;
  temp: number;
}
export function baseSatisfaction(i: SatInput): number {
  const s = CONFIG.satisfaction;
  const services = i.anyServiceWorks
    ? Math.min(10, i.serviceBoost * 20) * clamp(i.servicesBudget / 100, 0.35, 1.12)
    : 0;
  const v =
    s.base +
    services +
    Math.min(8, i.snowCm / 18) +
    (i.hasSafety ? 3 : 0) +
    (i.staffBudget - 100) * 0.055 +
    (i.pisteBudget - 100) * 0.035 -
    Math.max(0, 95 - i.staffBudget) * 0.14 -
    Math.max(0, 90 - i.servicesBudget) * 0.09 -
    Math.max(0, 95 - i.snowBudget) * 0.1 -
    i.queueMin * 0.48 -
    Math.max(0, i.crowding - 72) * 0.22 -
    (i.temp > 4 ? 2 : 0);
  return clamp(Math.round(v), s.min, s.max);
}

export interface PenaltyInput {
  sat: number;
  missingConnections: number;
  overDemand: boolean;
  eventMood: number;
  offlineServices: number;
}
export function applyPenalties(i: PenaltyInput): number {
  let v = i.sat - Math.min(4, i.missingConnections * 0.32);
  if (i.overDemand) v -= 2;
  v += i.eventMood * 0.4;
  v -= Math.min(2.4, i.offlineServices * 0.35);
  return clamp(v, CONFIG.satisfaction.min, CONFIG.satisfaction.max);
}
