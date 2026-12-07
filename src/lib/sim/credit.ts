import { CONFIG } from '../config';

export interface CreditState {
  funds: number;
  creditDrawn: number;
}
const C = CONFIG.credit;
export const creditAvailable = (s: CreditState): number => Math.max(0, C.limit - s.creditDrawn);

function draw(s: CreditState, want: number): CreditState {
  const amount = Math.min(Math.max(0, want), creditAvailable(s));
  return { funds: s.funds + amount, creditDrawn: s.creditDrawn + amount };
}

/** Manual draw: only when cash is under 5m, tops up to 5m. */
export function drawManual(s: CreditState): CreditState {
  return s.funds < C.manualFloor ? draw(s, C.manualFloor - s.funds) : s;
}
/** Automatic draw at end of day: cash under 1.5m tops up to 3m. */
export function drawAuto(s: CreditState): CreditState {
  return s.funds < C.autoTrigger ? draw(s, C.autoTarget - s.funds) : s;
}
/** A purchase above cash draws ceil(cost + 2m - funds). Returns null if credit cannot cover it. */
export function coverPurchase(s: CreditState, cost: number): CreditState | null {
  if (cost <= s.funds) return s;
  const need = Math.ceil(cost + C.purchaseBuffer - s.funds);
  if (need > creditAvailable(s)) return null;
  return draw(s, need);
}
/** 8% of each positive daily profit repays the credit. */
export function repay(s: CreditState, profit: number): CreditState {
  if (profit <= 0 || s.creditDrawn <= 0) return s;
  const pay = Math.min(profit * C.repayShare, s.creditDrawn);
  return { funds: s.funds - pay, creditDrawn: s.creditDrawn - pay };
}
