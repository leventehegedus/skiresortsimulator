import { CONFIG } from '../config';
import type { BusSettings } from '../types';

export const defaultBus = (): BusSettings => ({
  enabled: false,
  ...CONFIG.bus.defaults,
  operatingDays: 0,
});
export function setBus(
  b: BusSettings,
  patch: Partial<Pick<BusSettings, 'buses' | 'interval' | 'fare' | 'enabled'>>,
): BusSettings {
  const n = { ...b, ...patch };
  if (!(CONFIG.bus.fleet as readonly number[]).includes(n.buses)) n.buses = b.buses;
  if (!(CONFIG.bus.interval as readonly number[]).includes(n.interval)) n.interval = b.interval;
  n.fare = Math.min(CONFIG.bus.fareMax, Math.max(CONFIG.bus.fareMin, Math.round(n.fare)));
  return n;
}
