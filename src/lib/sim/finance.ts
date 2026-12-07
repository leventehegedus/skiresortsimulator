import { CONFIG } from '../config';
import { clamp } from '../util';
import type {
  Budgets,
  Cannon,
  Lift,
  ResortEvent,
  Service,
  Park,
  UtilitySource,
  UtilityLine,
  BusSettings,
} from '../types';
import type { UtilityBalance } from '../utilities/network';

export interface FinanceInput {
  visitors: number;
  capacity: number;
  satisfaction: number;
  budgets: Budgets;
  funds: number;
  pisteKm: number;
  pisteCount: number;
  lifts: Lift[];
  poweredLifts: Lift[];
  cannons: Cannon[];
  activeCannons: number;
  cold: boolean;
  services: Service[];
  workingServices: Service[];
  parks: Park[];
  activeEvents: ResortEvent[];
  bus: BusSettings;
  sources: UtilitySource[];
  lines: UtilityLine[];
  utility: UtilityBalance;
  unlocked?: readonly string[];
}

export interface Revenue {
  tickets: number;
  services: number;
  bus: number;
  events: number;
  parks: number;
  total: number;
}
export interface Costs {
  lifts: number;
  pistes: number;
  snow: number;
  staff: number;
  services: number;
  marketing: number;
  admin: number;
  water: number;
  electricity: number;
  generation: number;
  utilityUpkeep: number;
  snowparks: number;
  events: number;
  bus: number;
  total: number;
}

export const pct = (slider: number): number => clamp(slider / 100, 0, CONFIG.budgets.pctMax);
const sum = <T>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);

export function computeRevenue(i: FinanceInput): Revenue {
  const r = CONFIG.revenue,
    v = i.visitors,
    b = i.budgets;
  const svcIncome = sum(i.workingServices, (s) => CONFIG.services[s.kind].income);
  const [lo, hi] = r.servicesPct;
  const perGuest = Math.min(
    r.servicesCap,
    svcIncome * clamp(pct(b.services), lo, hi) * (r.satBase + i.satisfaction / r.satDiv),
  );
  const tickets = v * b.ticket;
  const services = v * perGuest;
  const bus = i.bus.enabled ? v * r.bus * i.bus.fare : 0;
  const events = sum(i.activeEvents, (e) => v * CONFIG.eventTypes[e.kind].income * r.event);
  const parks = v * Math.min(r.parkCap, i.parks.length * r.parkPer);
  return {
    tickets,
    services,
    bus,
    events,
    parks,
    total: tickets + services + bus + events + parks,
  };
}

export function computeCosts(i: FinanceInput, revenueTotal: number): Costs {
  const c = CONFIG.costs,
    b = i.budgets,
    u = i.utility;
  const use = clamp(i.visitors / (i.capacity * c.flex.useDiv || 1), c.flex.useMin, 1);
  const flex = c.flex.base + c.flex.span * use;
  const poweredIds = new Set(i.poweredLifts.map((l) => l.id));
  const lifts =
    sum(i.lifts, (l) => {
      const on = poweredIds.has(l.id);
      return (
        (on ? c.liftPowered : c.liftUnpowered) +
        l.lengthKm * (on ? c.liftKmPowered : c.liftKmUnpowered)
      );
    }) *
    pct(b.lift) *
    flex;
  const pistes = (c.pisteBase + i.pisteKm * c.pisteKm) * pct(b.piste) * flex;
  const standby = i.cannons.length - i.activeCannons;
  const snow =
    (standby * c.snowStandby + i.activeCannons * (i.cold ? c.snowActiveCold : c.snowActiveWarm)) *
    pct(b.snow) *
    flex;
  const staff =
    (c.staffBase +
      i.poweredLifts.length * c.staffLift +
      i.workingServices.length * c.staffService +
      i.activeCannons * c.staffCannon) *
    pct(b.staff) *
    flex;
  const services =
    sum(i.services, (s) => CONFIG.services[s.kind].daily) * c.serviceShare * pct(b.services) * flex;
  const marketing = b.marketing * c.marketing;
  const admin =
    c.admin.base +
    i.pisteCount * c.admin.piste +
    i.lifts.length * c.admin.lift +
    i.services.length * c.admin.service +
    i.cannons.length * c.admin.cannon;
  const util = pct(b.utility);
  const water = u.water * c.water * util;
  const electricity = Math.max(0, u.power - u.plantCapacity) * c.electricity * util;
  const plants = i.sources.filter((s) => s.plant).map((s) => CONFIG.utilities.plants[s.plant!]);
  const generation = sum(plants, (p) => p.daily * c.genDaily + p.fuel * c.genFuel) * util;
  const built = i.sources.filter((s) => !s.builtIn);
  const k = CONFIG.utilities.upkeep;
  const lineKm = (kind: 'water' | 'power') =>
    sum(
      i.lines.filter((l) => l.kind === kind),
      (l) => l.lengthKm,
    );
  const utilityUpkeep =
    (built.filter((s) => s.kind === 'water').length * k.waterSource +
      built.filter((s) => s.kind === 'power').length * k.powerSource +
      lineKm('water') * k.waterLineKm +
      lineKm('power') * k.powerLineKm) *
    util;
  const snowparks =
    sum(i.parks, (p) => CONFIG.parks[p.kind].daily) *
    c.park *
    pct(b.park) *
    flex *
    (i.unlocked?.includes('park_maintenance') ? CONFIG.upgrades.parkMaintenance : 1);
  const events =
    sum(i.activeEvents, (e) => CONFIG.eventTypes[e.kind].cost) * c.event * pct(b.event) * flex;
  const bus = i.bus.enabled
    ? (i.bus.buses * c.bus.perBus +
        (CONFIG.bus.tripsBase / Math.max(8, i.bus.interval)) * i.bus.buses * c.bus.perTrip) *
      pct(b.transport) *
      flex
    : 0;
  const lines = {
    lifts,
    pistes,
    snow,
    staff,
    services,
    marketing,
    admin,
    water,
    electricity,
    generation,
    utilityUpkeep,
    snowparks,
    events,
    bus,
  };
  for (const key of Object.keys(lines) as (keyof typeof lines)[]) lines[key] *= c.scale;
  let total = Object.values(lines).reduce((a, x) => a + x, 0);
  // Stabiliser: low funds and costs above 80% of revenue scale every cost line down to 80% of revenue.
  const cap = c.stabiliser.costShare * revenueTotal;
  if (i.funds < c.stabiliser.fundsBelow && total > cap && total > 0) {
    const k2 = cap / total;
    for (const key of Object.keys(lines) as (keyof typeof lines)[]) lines[key] *= k2;
    total = cap;
  }
  return { ...lines, total };
}
