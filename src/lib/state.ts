import { CONFIG, type MapId } from './config';
import { getMap } from '@/content/mapLookup';
import { defaultBus } from './progress/bus';
import type { GameState } from './types';

export function newGame(mapId: MapId): GameState {
  const map = getMap(mapId)!;
  const { width, height } = CONFIG.world;
  const bx = map.utilityBase.x * width,
    by = map.utilityBase.y * height;
  const d = CONFIG.budgets.defaults;
  const s = CONFIG.start;
  return {
    mapId,
    day: s.day,
    hour: CONFIG.calendar.startHour,
    hours: { open: CONFIG.operation.openHour, close: null },
    funds: s.funds,
    creditDrawn: 0,
    satisfaction: s.satisfaction,
    snowCm: s.snowCm,
    condition: s.condition,
    weather: { temp: s.temp, wind: 10, visibility: 5000, storm: false, snowfall: 0 },
    prevCrowding: 0,
    budgets: { ...d },
    pistes: [],
    lifts: [],
    cannons: [],
    services: [],
    parks: [],
    sources: [
      {
        id: -1,
        kind: 'water',
        name: 'Valley water intake',
        x: bx - 18,
        y: by,
        capacity: CONFIG.utilities.builtIn.water,
        builtIn: true,
        cost: 0,
      },
      {
        id: -2,
        kind: 'power',
        name: 'Valley grid connection',
        x: bx + 18,
        y: by,
        capacity: CONFIG.utilities.builtIn.power,
        builtIn: true,
        cost: 0,
      },
    ],
    lines: [],
    events: [],
    bus: defaultBus(),
    unlocked: [],
    devPoints: 0,
    earned: [],
    totalVisitors: 0,
    lifetimeProfit: 0,
    profitStreak: 0,
    satStreak: 0,
    history: [],
    nextId: 1,
  };
}
