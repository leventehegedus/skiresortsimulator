import { z } from 'zod';
import { CONFIG } from '../config';
import { getMap } from '@/content/mapLookup';
import type { GameState } from '../types';

const keys = <T extends Record<string, unknown>>(o: T) =>
  Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const num = z.number().finite();
const pt = z.object({ x: num, y: num });
const named = { id: z.number().int(), name: z.string().max(60) };
const kindOf = (o: Record<string, unknown>) => z.enum(keys(o));

const budgets = z.object({
  ticket: num,
  lift: num,
  piste: num,
  snow: num,
  staff: num,
  services: num,
  marketing: num,
  park: num,
  event: num,
  transport: num,
  utility: num,
});

export const gameStateSchema = z.object({
  mapId: z.string().refine((id) => getMap(id) !== undefined, 'Unknown mountain'),
  day: z.number().int().min(1),
  hour: z.number().min(0).lt(24).default(CONFIG.calendar.startHour),
  hours: z
    .object({ open: z.number().min(0).max(24), close: z.number().min(0).max(24).nullable() })
    .default({ open: CONFIG.operation.openHour, close: null }),
  funds: num,
  creditDrawn: num.min(0).max(CONFIG.credit.limit),
  satisfaction: num.min(0).max(100),
  snowCm: num.min(0).max(CONFIG.weather.snowMax),
  condition: num.min(0).max(1),
  weather: z.object({ temp: num, wind: num, visibility: num, storm: z.boolean(), snowfall: num }),
  prevCrowding: num,
  budgets,
  pistes: z.array(
    z.object({
      ...named,
      points: z.array(pt).min(2).max(CONFIG.piste.maxPoints),
      lengthKm: num,
      segments: z.array(
        z.object({ length: num, difficulty: z.enum(['blue', 'red', 'black']), effective: num }),
      ),
      rating: z.enum(['blue', 'red', 'black']),
      cost: num,
    }),
  ),
  lifts: z.array(
    z.object({
      ...named,
      kind: kindOf(CONFIG.lifts),
      points: z.array(pt).min(2).max(CONFIG.piste.maxPoints),
      lengthKm: num,
      capacity: num,
      cost: num,
    }),
  ),
  cannons: z.array(
    z.object({
      ...named,
      kind: z.enum(['fan', 'lance', 'tower']),
      x: num,
      y: num,
      radius: num,
      cost: num,
    }),
  ),
  services: z.array(
    z.object({ ...named, kind: kindOf(CONFIG.services), x: num, y: num, cost: num }),
  ),
  parks: z.array(z.object({ ...named, kind: kindOf(CONFIG.parks), x: num, y: num, cost: num })),
  sources: z.array(
    z.object({
      ...named,
      kind: z.enum(['water', 'power']),
      x: num,
      y: num,
      capacity: num,
      builtIn: z.boolean(),
      plant: kindOf(CONFIG.utilities.plants).optional(),
      cost: num,
    }),
  ),
  lines: z.array(
    z.object({
      id: z.number().int(),
      name: z.string().optional(),
      kind: z.enum(['water', 'power']),
      points: z.array(pt).min(2).max(CONFIG.utilityLine.maxPoints),
      lengthKm: num,
      cost: num,
      sourceId: z.number().int(),
    }),
  ),
  events: z.array(
    z.object({
      id: z.number().int(),
      kind: kindOf(CONFIG.eventTypes),
      name: z.string(),
      day: z.number().int(),
      duration: z.number().int().min(1).max(3),
      completed: z.boolean(),
      attended: num,
    }),
  ),
  bus: z.object({ enabled: z.boolean(), buses: num, interval: num, fare: num, operatingDays: num }),
  unlocked: z.array(z.string()),
  devPoints: num.min(0),
  earned: z.array(z.string()),
  totalVisitors: num,
  lifetimeProfit: num,
  profitStreak: num,
  satStreak: num,
  history: z
    .array(
      z.object({
        day: num,
        visitors: num,
        revenue: num,
        costs: num,
        profit: num,
        satisfaction: num,
        queueMin: num,
        crowding: num,
        snowCm: num,
        temp: num,
      }),
    )
    .max(CONFIG.history),
  nextId: z.number().int(),
});

export const saveFileSchema = z.object({
  version: z.literal(CONFIG.save.version),
  savedAt: z.string(),
  state: gameStateSchema,
});
export type SaveFile = z.infer<typeof saveFileSchema>;

export const serialize = (state: GameState, now = new Date()): string =>
  JSON.stringify({
    version: CONFIG.save.version,
    savedAt: now.toISOString(),
    state,
  } satisfies SaveFile);

export type LoadResult = { ok: true; state: GameState } | { ok: false; error: string };
/** Never throws: a corrupt or foreign save yields an error message for the UI. */
export function parseSave(text: string): LoadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'The save file is not valid JSON.' };
  }
  const r = saveFileSchema.safeParse(raw);
  if (!r.success)
    return {
      ok: false,
      error: `The save file is damaged or from another version (${r.error.issues[0]?.path.join('.') || 'root'}).`,
    };
  return { ok: true, state: r.data.state as GameState };
}
