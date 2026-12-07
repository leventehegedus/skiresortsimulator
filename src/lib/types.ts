import type { CannonKey, EventKey, LiftKey, ParkKey, PlantKey, ServiceKey, MapId } from './config';

export interface Point {
  x: number;
  y: number;
}
export type Difficulty = 'blue' | 'red' | 'black';
export type UtilityKind = 'water' | 'power';

export interface PisteSegment {
  length: number;
  difficulty: Difficulty;
  effective: number;
}
export interface Piste {
  id: number;
  name: string;
  points: Point[];
  lengthKm: number;
  segments: PisteSegment[];
  rating: Difficulty;
  cost: number;
}
export interface Lift {
  id: number;
  name: string;
  kind: LiftKey;
  points: Point[];
  lengthKm: number;
  capacity: number;
  cost: number;
}
export interface Cannon extends Point {
  id: number;
  name: string;
  kind: CannonKey;
  radius: number;
  cost: number;
}
export interface Service extends Point {
  id: number;
  name: string;
  kind: ServiceKey;
  cost: number;
}
export interface Park extends Point {
  id: number;
  name: string;
  kind: ParkKey;
  cost: number;
}
export interface UtilitySource extends Point {
  id: number;
  kind: UtilityKind;
  name: string;
  capacity: number;
  builtIn: boolean;
  plant?: PlantKey;
  cost: number;
}
export interface UtilityLine {
  id: number;
  /** Optional: lines made before naming existed have none. */
  name?: string;
  kind: UtilityKind;
  points: Point[];
  lengthKm: number;
  cost: number;
  /** The source this line is (transitively) fed from. */
  sourceId: number;
}
export interface ResortEvent {
  id: number;
  kind: EventKey;
  name: string;
  day: number;
  duration: number;
  completed: boolean;
  attended: number;
}
export interface BusSettings {
  enabled: boolean;
  buses: number;
  interval: number;
  fare: number;
  operatingDays: number;
}

export interface Budgets {
  ticket: number;
  lift: number;
  piste: number;
  snow: number;
  staff: number;
  services: number;
  marketing: number;
  park: number;
  event: number;
  transport: number;
  utility: number;
}

export interface Weather {
  temp: number;
  wind: number;
  visibility: number;
  storm: boolean;
  snowfall: number;
}

export interface DayResult {
  day: number;
  visitors: number;
  revenue: number;
  costs: number;
  profit: number;
  satisfaction: number;
  queueMin: number;
  crowding: number;
  snowCm: number;
  temp: number;
}

export interface OpeningHours {
  /** Hour of day (0-24) the lifts open. */
  open: number;
  /** Closing hour, or null to close one hour before sunset. */
  close: number | null;
}

export interface GameState {
  mapId: MapId;
  day: number;
  /** Time of day, 0 <= hour < 24. */
  hour: number;
  hours: OpeningHours;
  funds: number;
  creditDrawn: number;
  satisfaction: number;
  snowCm: number;
  condition: number;
  weather: Weather;
  prevCrowding: number;
  budgets: Budgets;
  pistes: Piste[];
  lifts: Lift[];
  cannons: Cannon[];
  services: Service[];
  parks: Park[];
  sources: UtilitySource[];
  lines: UtilityLine[];
  events: ResortEvent[];
  bus: BusSettings;
  unlocked: string[];
  devPoints: number;
  earned: string[];
  totalVisitors: number;
  lifetimeProfit: number;
  profitStreak: number;
  satStreak: number;
  history: DayResult[];
  nextId: number;
}
