import { CONFIG } from '../config';
import type { Budgets } from '../types';
import { clamp } from '../util';

/** Clamps a slider value to its range; marketing moves in steps of 250, everything else is whole numbers. */
export function setBudget(b: Budgets, key: keyof Budgets, value: number): Budgets {
  const [lo, hi] = CONFIG.budgets.ranges[key]!;
  const step = key === 'marketing' ? CONFIG.budgets.marketingStep : 1;
  const v = clamp(Math.round(value / step) * step, lo, hi);
  return { ...b, [key]: v };
}
