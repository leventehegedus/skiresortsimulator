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
/** Each term of the satisfaction formula, for the factors panel. `base` is the fixed starting value. */
export function satisfactionTerms(i: SatInput): { id: string; value: number }[] {
  const services = i.anyServiceWorks
    ? Math.min(10, i.serviceBoost * 20) * clamp(i.servicesBudget / 100, 0.35, 1.12)
    : 0;
  return [
    { id: 'base', value: CONFIG.satisfaction.base },
    { id: 'services', value: services },
    { id: 'snow', value: Math.min(8, i.snowCm / 18) },
    { id: 'safety', value: i.hasSafety ? 3 : 0 },
    { id: 'staff', value: (i.staffBudget - 100) * 0.055 - Math.max(0, 95 - i.staffBudget) * 0.14 },
    { id: 'pistes', value: (i.pisteBudget - 100) * 0.035 },
    { id: 'serviceBudget', value: -Math.max(0, 90 - i.servicesBudget) * 0.09 },
    { id: 'snowBudget', value: -Math.max(0, 95 - i.snowBudget) * 0.1 },
    { id: 'queues', value: -i.queueMin * 0.48 },
    { id: 'crowding', value: -Math.max(0, i.crowding - 72) * 0.22 },
    { id: 'warmth', value: i.temp > 4 ? -2 : 0 },
  ];
}
export function baseSatisfaction(i: SatInput): number {
  const v = satisfactionTerms(i).reduce((a, t) => a + t.value, 0);
  return clamp(Math.round(v), CONFIG.satisfaction.min, CONFIG.satisfaction.max);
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
