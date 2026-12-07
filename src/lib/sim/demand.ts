import { CONFIG } from '../config';
import { clamp } from '../util';

export interface DemandInput {
  pisteKm: number;
  /** Operating lift capacity per hour (already scaled by power supply). */
  liftCap: number;
  liftBudget: number;
  pisteBudget: number;
  condition: number;
  snowCm: number;
  temp: number;
  wind: number;
  visibility: number;
  day: number;
  ticket: number;
  satisfaction: number;
  marketing: number;
  /** Sum of boost of working services. */
  serviceBoost: number;
  /** Sum of quality of snowparks. */
  parkQuality: number;
  /** Buses running (0 when the service is off) and their interval in minutes. */
  buses: number;
  busInterval: number;
  /** Sum of attraction of events active today. */
  eventAttraction: number;
  /** Capacity multiplier from upgrades (grooming fleet). Defaults to 1. */
  capacityMult?: number;
}

export interface DemandResult {
  capacity: number;
  visitors: number;
  queueMin: number;
  crowding: number;
  reliability: number;
}

export const priceFactor = (ticket: number): number => {
  const p = CONFIG.demand.price;
  return clamp(Math.exp(-p.k * (ticket - p.ref)), p.min, p.max);
};
/** 1-based day within the 160-day season, as in the reference. */
export const seasonDay = (day: number): number => ((day - 1) % CONFIG.demand.season.length) + 1;
export function seasonFactor(day: number): number {
  const phase = seasonDay(day);
  for (const [limit, f] of CONFIG.demand.season.phases) if (phase <= limit) return f;
  return CONFIG.demand.season.last;
}

export function computeDemand(i: DemandInput): DemandResult {
  const d = CONFIG.demand;
  const zero = { capacity: 0, visitors: 0, queueMin: 0, crowding: 0, reliability: 0 };
  if (i.pisteKm <= 0 || i.liftCap <= 0) return zero;
  const reliability = clamp(
    d.reliability.base + i.liftBudget * d.reliability.perPct,
    d.reliability.min,
    d.reliability.max,
  );
  const pisteEff =
    clamp(d.pisteEff.base + i.pisteBudget * d.pisteEff.perPct, d.pisteEff.min, d.pisteEff.max) *
    clamp(d.condition.base + i.condition * d.condition.mult, d.condition.min, d.condition.max);
  const liftDay = i.liftCap * d.liftHourToDay;
  const kmCap = i.pisteKm * d.kmCapacity;
  const capacity = Math.max(
    1,
    Math.round(Math.min(liftDay, kmCap) * reliability * pisteEff * (i.capacityMult ?? 1)),
  );
  const snowF = clamp(
    d.snow.base + (i.snowCm / d.snow.divisor) * d.snow.span,
    d.snow.min,
    d.snow.max,
  );
  const t = i.temp;
  const tempF = t > 8 ? 0.72 : t > 5 ? 0.82 : t > 2 ? 0.9 : t > 0 ? 0.95 : t < -17 ? 0.9 : 0.99;
  const w = i.wind;
  const windF = w > 80 ? 0.58 : w > 62 ? 0.75 : w > 45 ? 0.88 : 1;
  const v = i.visibility;
  const visF = v < 450 ? 0.8 : v < 1100 ? 0.9 : 1;
  const serviceF = 1 + Math.min(d.service.cap, i.serviceBoost * d.service.mult);
  const parkF = 1 + Math.min(d.park.cap, i.parkQuality * d.park.mult);
  const marketingF = 1 + Math.min(d.marketing.cap, i.marketing / d.marketing.div);
  const satF = clamp(d.sat.base + i.satisfaction / d.sat.div, d.sat.min, d.sat.max);
  const demand =
    capacity *
    d.baseFactor *
    snowF *
    tempF *
    windF *
    visF *
    seasonFactor(i.day) *
    priceFactor(i.ticket) *
    serviceF *
    parkF *
    marketingF *
    satF;
  let visitors = Math.min(capacity, Math.round(demand));
  if (i.buses > 0)
    visitors = Math.min(
      capacity,
      visitors +
        (i.buses * CONFIG.bus.paxPerTrip * CONFIG.bus.tripsBase) / Math.max(8, i.busInterval),
    );
  visitors = Math.min(capacity, visitors + i.parkQuality * d.parkVisitors);
  visitors = Math.min(capacity, visitors + capacity * i.eventAttraction * d.attraction);
  visitors = Math.round(visitors);
  const queueMin = clamp(
    (visitors / (liftDay * reliability) - d.queue.offset) * d.queue.mult,
    0,
    d.queue.max,
  );
  const crowding = clamp((visitors / kmCap) * 100, 0, 100);
  return { capacity, visitors, queueMin, crowding, reliability };
}
