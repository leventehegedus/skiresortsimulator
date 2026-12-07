/** Money: €x.xxm from one million, €xk from one thousand, else €n. */
export function money(n: number): string {
  const sign = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${sign}€${(a / 1_000_000).toFixed(2)}m`;
  if (a >= 1_000) return `${sign}€${Math.round(a / 1_000)}k`;
  return `${sign}€${Math.round(a)}`;
}
export const km = (v: number): string => `${v.toFixed(1)} km`;
