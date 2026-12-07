import { CONFIG } from '../config';
import { clamp, type Rng } from '../util';
import type { Weather } from '../types';
import { seasonDay } from './demand';

const range = (r: number, [lo, hi]: readonly [number, number]) => lo + r * (hi - lo);

/** Rolls the weather for `day`. Draw order is fixed so seeded runs replay identically. */
export function rollWeather(day: number, rng: Rng): Weather {
  const w = CONFIG.weather;
  const sd = seasonDay(day);
  const storm = rng() < w.stormP + (sd > w.stormLateDay ? w.stormLate : 0);
  let temp = w.tempBase + (sd / CONFIG.demand.season.length) * w.tempSpan;
  temp += (rng() - 0.5) * (storm ? w.swingStorm : w.swingCalm) + (storm ? w.stormBias : 0);
  const wind = Math.round(range(rng(), storm ? w.wind.storm : w.wind.calm));
  const visibility = Math.round(range(rng(), storm ? w.vis.storm : w.vis.calm));
  const chance = rng(),
    amount = rng();
  const snows = temp < w.snowfallTemp && chance < (storm ? w.snowP.storm : w.snowP.calm);
  const snowfall = snows ? Math.round(range(amount, storm ? w.snowCm.storm : w.snowCm.calm)) : 0;
  return { temp, wind, visibility, storm, snowfall };
}

export interface SnowInput {
  snowCm: number;
  temp: number;
  snowfall: number;
  workingCannons: number;
  snowBudget: number;
  automation: boolean;
  supplyRatio: number;
}
export function nextSnow(i: SnowInput): { snowCm: number; produced: number } {
  const w = CONFIG.weather;
  const produced =
    i.temp < CONFIG.cannons.tempMax
      ? i.workingCannons *
        w.snowPerCannon *
        (i.snowBudget / 100) *
        (i.automation ? w.automation : 1) *
        i.supplyRatio
      : 0;
  const melt = i.temp > 0 ? i.temp * w.meltWarm : Math.max(0, i.temp + 2) * w.meltCold;
  return { snowCm: clamp(i.snowCm + i.snowfall + produced - melt, 0, w.snowMax), produced };
}

export function nextCondition(
  c: number,
  pisteBudget: number,
  unlocked: readonly string[],
  prevCrowding: number,
): number {
  const k = CONFIG.condition;
  const recovery =
    (pisteBudget - k.base) / k.div +
    (unlocked.includes('grooming') ? k.groom : 0) +
    (unlocked.includes('advanced_grooming') ? k.advGroom : 0);
  const wear = Math.max(0, prevCrowding / 100 - k.crowdOver) * k.crowdMult;
  return clamp(c + recovery - k.decay - wear, k.min, k.max);
}

export const MOOD_LEVELS: [number, string][] = [
  [88, 'Excellent'],
  [78, 'Very good'],
  [65, 'Positive'],
  [50, 'Mixed'],
  [35, 'Poor'],
];
export const moodLabel = (sat: number): string =>
  MOOD_LEVELS.find(([min]) => sat >= min)?.[1] ?? 'Critical';
export const seasonLabel = (day: number): string => {
  const sd = seasonDay(day);
  return sd < 42
    ? 'Deep winter'
    : sd < 104
      ? 'Winter'
      : sd < 137
        ? 'Late winter'
        : 'Spring conditions';
};

/** Short weather description for the map chip. */
export function weatherLabel(w: {
  temp: number;
  wind: number;
  visibility: number;
  storm: boolean;
  snowfall: number;
}): string {
  if (w.storm) return w.snowfall > 0 ? 'Snowstorm' : 'Storm';
  if (w.snowfall > 0) return 'Snowfall';
  if (w.visibility < 1100) return 'Poor visibility';
  if (w.temp > 4) return 'Mild and thawing';
  if (w.temp < -12) return 'Bitterly cold';
  return 'Cold and clear';
}
