import { CONFIG } from '../config';
import type { Rng } from '../util';
import {
  balance,
  cannonHasUtilities,
  liftConnected,
  liftCapacity,
  missingConnections,
  serviceWorks,
} from '../utilities/network';
import { eventActiveOn } from '../progress/events';
import { evaluateMilestones } from '../progress/milestones';
import type { DayResult, GameState, Weather } from '../types';
import { drawAuto, repay } from './credit';
import { conditionsProblem, hoursFactor } from './clock';
import { computeDemand, type DemandInput } from './demand';
import { computeCosts, computeRevenue, type FinanceInput } from './finance';
import { applyPenalties, baseSatisfaction, satisfactionTerms } from './satisfaction';
import { nextCondition, nextSnow, rollWeather } from './weather';

export interface Outcome {
  visitors: number;
  capacity: number;
  queueMin: number;
  crowding: number;
  revenue: ReturnType<typeof computeRevenue>;
  costs: ReturnType<typeof computeCosts>;
  profit: number;
}

/** Everything the day depends on, derived once from state. */
function snapshot(s: GameState) {
  const b = balance(s);
  const workingServices = s.services.filter((x) => serviceWorks(s, x));
  const poweredLifts = s.lifts.filter((l) => liftConnected(s, l));
  const workingCannons = s.cannons.filter((c) => cannonHasUtilities(s, c));
  return {
    b,
    workingServices,
    poweredLifts,
    workingCannons,
    liftCap: liftCapacity(s, s.unlocked, b),
  };
}

/** Outcome of a day for the given weather and satisfaction (also used for the forecast). */
export function dayOutcome(
  s: GameState,
  weather: Weather,
  satisfaction: number,
  day = s.day,
  closed = false,
): Outcome {
  const sn = snapshot(s);
  const active = s.events.filter((e) => eventActiveOn(e, day));
  const pisteKm = s.pistes.reduce((a, p) => a + p.lengthKm, 0);
  const input: DemandInput = {
    pisteKm,
    liftCap: sn.liftCap,
    liftBudget: s.budgets.lift,
    pisteBudget: s.budgets.piste,
    condition: s.condition,
    snowCm: s.snowCm,
    temp: weather.temp,
    wind: weather.wind,
    visibility: weather.visibility,
    day,
    ticket: s.budgets.ticket,
    satisfaction,
    marketing: s.budgets.marketing,
    serviceBoost:
      sn.workingServices.reduce((a, x) => a + CONFIG.services[x.kind].boost, 0) *
      (s.unlocked.includes('station_architecture') ? CONFIG.upgrades.stationAppeal : 1),
    capacityMult: s.unlocked.includes('grooming') ? CONFIG.upgrades.groomingCapacity : 1,
    parkQuality: s.parks.reduce((a, p) => a + CONFIG.parks[p.kind].quality, 0),
    buses: s.bus.enabled
      ? s.bus.buses * (s.unlocked.includes('electric_shuttles') ? CONFIG.upgrades.shuttleBus : 1)
      : 0,
    busInterval: s.bus.interval,
    eventAttraction: active.reduce((a, e) => a + CONFIG.eventTypes[e.kind].attraction, 0),
  };
  const d0 = computeDemand(input);
  // Closed (no snow, too warm, too windy) means no guests; opening hours scale the guest numbers.
  const f = closed ? 0 : hoursFactor({ day, hours: s.hours });
  const d =
    f === 1
      ? d0
      : {
          ...d0,
          visitors: Math.round(d0.visitors * f),
          queueMin: d0.queueMin * f,
          crowding: d0.crowding * f,
        };
  const fin: FinanceInput = {
    visitors: d.visitors,
    capacity: d.capacity,
    satisfaction,
    budgets: s.budgets,
    funds: s.funds,
    pisteKm,
    pisteCount: s.pistes.length,
    lifts: s.lifts,
    poweredLifts: sn.poweredLifts,
    cannons: s.cannons,
    activeCannons:
      weather.temp < CONFIG.cannons.tempMax && s.budgets.snow > 0 ? sn.workingCannons.length : 0,
    cold: weather.temp < CONFIG.cannons.tempMax,
    services: s.services,
    workingServices: sn.workingServices,
    parks: s.parks,
    activeEvents: active,
    bus: s.bus,
    sources: s.sources,
    lines: s.lines,
    utility: sn.b,
    unlocked: s.unlocked,
  };
  const revenue = computeRevenue(fin);
  const costs = computeCosts(fin, revenue.total);
  return {
    visitors: d.visitors,
    capacity: d.capacity,
    queueMin: d.queueMin,
    crowding: d.crowding,
    revenue,
    costs,
    profit: revenue.total - costs.total,
  };
}

/** Advances one day. Pure: returns the next state and the day's result. */
export function stepDay(
  s: GameState,
  rng: Rng,
): { state: GameState; result: DayResult; newMilestones: string[]; weather: Weather } {
  const day = s.day;
  const weather = rollWeather(day, rng);
  const sn = snapshot(s);
  const cold = weather.temp < CONFIG.cannons.tempMax && s.budgets.snow > 0;
  const { snowCm } = nextSnow({
    snowCm: s.snowCm,
    temp: weather.temp,
    snowfall: weather.snowfall,
    workingCannons: cold ? sn.workingCannons.length : 0,
    snowBudget: s.budgets.snow,
    automation: s.unlocked.includes('snowmaking_automation'),
    supplyRatio: Math.min(sn.b.waterRatio, sn.b.powerRatio),
  });
  const condition = nextCondition(s.condition, s.budgets.piste, s.unlocked, s.prevCrowding);
  const moved: GameState = { ...s, snowCm, condition };

  const closed = conditionsProblem(snowCm, weather) !== null;
  const first = dayOutcome(moved, weather, s.satisfaction, day, closed);
  const active = s.events.filter((e) => eventActiveOn(e, day));
  const boost = sn.workingServices.reduce((a, x) => a + CONFIG.services[x.kind].boost, 0);
  const baseSat = baseSatisfaction({
    anyServiceWorks: sn.workingServices.length > 0,
    serviceBoost: boost,
    servicesBudget: s.budgets.services,
    snowCm,
    hasSafety: s.unlocked.includes('mountain_safety'),
    staffBudget: s.budgets.staff,
    pisteBudget: s.budgets.piste,
    snowBudget: s.budgets.snow,
    queueMin: first.queueMin,
    crowding: first.crowding,
    temp: weather.temp,
  });
  const satisfaction = applyPenalties({
    sat: baseSat,
    missingConnections: missingConnections(sn.b),
    overDemand:
      (sn.b.power > sn.b.powerSupply && sn.b.power > 0) ||
      (sn.b.water > sn.b.waterSupply && sn.b.water > 0),
    eventMood: active.reduce((a, e) => a + CONFIG.eventTypes[e.kind].mood, 0),
    offlineServices: s.services.length - sn.workingServices.length,
  });
  // Second pass uses the new satisfaction (only the demand side depends on it).
  const out = dayOutcome(moved, weather, baseSat, day, closed);

  let credit = { funds: s.funds + out.profit, creditDrawn: s.creditDrawn };
  credit = repay(credit, out.profit);
  credit = drawAuto(credit);

  const events = s.events.map((e) => {
    if (!eventActiveOn(e, day)) return e;
    return { ...e, attended: e.attended + out.visitors, completed: day >= e.day + e.duration - 1 };
  });
  const result: DayResult = {
    day,
    visitors: out.visitors,
    revenue: out.revenue.total,
    costs: out.costs.total,
    profit: out.profit,
    satisfaction,
    queueMin: out.queueMin,
    crowding: out.crowding,
    snowCm,
    temp: weather.temp,
  };
  const next: GameState = {
    ...moved,
    day: day + 1,
    funds: credit.funds,
    creditDrawn: credit.creditDrawn,
    satisfaction,
    weather,
    prevCrowding: out.crowding,
    events,
    totalVisitors: s.totalVisitors + out.visitors,
    lifetimeProfit: s.lifetimeProfit + out.profit,
    profitStreak: out.profit > 0 ? s.profitStreak + 1 : 0,
    satStreak: satisfaction >= CONFIG.milestones.satisfaction ? s.satStreak + 1 : 0,
    bus: s.bus.enabled ? { ...s.bus, operatingDays: s.bus.operatingDays + 1 } : s.bus,
    history: [...s.history, result].slice(-CONFIG.history),
  };
  const m = evaluateMilestones(next);
  return { state: m.state, result, newMilestones: m.newly, weather };
}

/** Factors behind today's satisfaction, as signed contributions, for the current weather. */
export function satisfactionBreakdown(s: GameState): { id: string; value: number }[] {
  const sn = snapshot(s);
  const o = dayOutcome(s, s.weather, s.satisfaction);
  return satisfactionTerms({
    anyServiceWorks: sn.workingServices.length > 0,
    serviceBoost: sn.workingServices.reduce((a, x) => a + CONFIG.services[x.kind].boost, 0),
    servicesBudget: s.budgets.services,
    snowCm: s.snowCm,
    hasSafety: s.unlocked.includes('mountain_safety'),
    staffBudget: s.budgets.staff,
    pisteBudget: s.budgets.piste,
    snowBudget: s.budgets.snow,
    queueMin: o.queueMin,
    crowding: o.crowding,
    temp: s.weather.temp,
  });
}
