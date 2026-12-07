import { CONFIG } from '../config';
import { clamp } from '../util';
import type { GameState, Weather } from '../types';

const MS_DAY = 86_400_000;
const C = CONFIG.calendar,
  O = CONFIG.operation;

/** Calendar date of game day `day` (day 1 is the start date). */
export const dateOfDay = (day: number): Date =>
  new Date(Date.UTC(C.year, C.month - 1, C.day) + (day - 1) * MS_DAY);

export const formatDate = (day: number): string =>
  dateOfDay(day).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const formatHour = (hour: number): string => {
  const m = Math.floor(hour * 60 + 1e-6);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** Sunrise and sunset (hours, local solar time) at about 47 degrees north on game day `day`. */
export function sunTimes(day: number): { sunrise: number; sunset: number } {
  const d = dateOfDay(day);
  const doy = (d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 0)) / MS_DAY;
  const length = 12 + O.daylenSwing * Math.sin(((doy - 80) / 365) * 2 * Math.PI);
  return { sunrise: 12 - length / 2, sunset: 12 + length / 2 };
}

/** 1 in full daylight, 0 at night, fading over the twilight around sunrise and sunset. */
export function daylight(day: number, hour: number): number {
  const { sunrise, sunset } = sunTimes(day);
  const t = O.twilightH;
  return clamp(Math.min((hour - sunrise) / t + 0.5, (sunset - hour) / t + 0.5), 0, 1);
}

/** Opening and closing hour for the day: close defaults to sunset minus an hour. */
export function openingHours(s: Pick<GameState, 'day' | 'hours'>): { open: number; close: number } {
  const close = s.hours.close ?? sunTimes(s.day).sunset - O.closeBeforeSunset;
  return { open: s.hours.open, close: Math.max(s.hours.open, close) };
}

export type ClosedReason = 'hours' | 'snow' | 'warm' | 'wind';
/** Weather and snow part of the rule: enough snow, not too warm, not too windy. */
export const conditionsProblem = (snowCm: number, w: Weather): ClosedReason | null =>
  snowCm < O.minSnowCm ? 'snow' : w.temp > O.maxTemp ? 'warm' : w.wind > O.maxWind ? 'wind' : null;

/** Whether lifts run and skiers are out right now, and if not, why. */
export function operation(s: GameState): { open: boolean; reason: ClosedReason | null } {
  const { open, close } = openingHours(s);
  if (s.hour < open || s.hour >= close) return { open: false, reason: 'hours' };
  const bad = conditionsProblem(s.snowCm, s.weather);
  return { open: bad === null, reason: bad };
}

/** Guest factor for the opening hours: 1 for the default hours of that day, less when shorter, a little more when longer. */
export function hoursFactor(s: Pick<GameState, 'day' | 'hours'>): number {
  const { open, close } = openingHours(s);
  const normal = Math.max(1, sunTimes(s.day).sunset - O.closeBeforeSunset - O.openHour);
  return clamp((close - open) / normal, 0, O.maxHoursFactor);
}
