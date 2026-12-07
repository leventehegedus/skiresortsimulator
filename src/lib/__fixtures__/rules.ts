// Computed from the spec formulas with a separate script. Never edit to make a test pass.
// Rating rows re-derived by hand when the owner moved the limits to blue <= 15, red <= 30 (2026-12), and again to blue <= 20, red <= 40, build limit 50 (2026-12).
export const PISTE_RATING: [grade: number, surface: number, effective: number, rating: string][] = [
  [15, 15, 15.0, 'blue'],
  [20, 20, 20.0, 'blue'],
  [25, 25, 25.0, 'red'],
  [30, 30, 30.0, 'red'],
  [31, 31, 31.0, 'red'],
  [40, 40, 40.0, 'red'],
  [41, 41, 41.0, 'black'],
  [42, 30, 40.56, 'black'],
  [24, 45, 26.52, 'red'],
];
export const PISTE_COSTS: [km: number, cost: number][] = [
  [0.1, 18000],
  [0.25, 18000],
  [2.0, 144000],
  [5.5, 396000],
];
export const LIFT_COSTS: [kind: string, km: number, cost: number][] = [
  ['chair', 2, 820000],
  ['drag', 2, 370000],
  ['gondola', 2, 2170000],
];
export const PRICE_FACTOR: [ticket: number, factor: number][] = [
  [25, 1.18],
  [40, 1.1614],
  [62, 1.0],
  [90, 0.8266],
  [130, 0.72],
];
export interface DemandCase {
  name: string;
  pisteKm: number;
  liftCap: number;
  snowCm: number;
  temp: number;
  wind: number;
  vis: number;
  day: number;
  ticket: number;
  satisfaction: number;
  condition: number;
  liftBudget: number;
  pisteBudget: number;
  capacity: number;
  visitors: number;
  queueMin: number;
  crowding: number;
}
export const DEMAND_CASES: DemandCase[] = [
  {
    name: 'A',
    pisteKm: 2,
    liftCap: 1800,
    snowCm: 78,
    temp: -5,
    wind: 10,
    vis: 5000,
    day: 1,
    ticket: 62,
    satisfaction: 64,
    condition: 0.92,
    liftBudget: 85,
    pisteBudget: 85,
    capacity: 2910,
    visitors: 1785,
    queueMin: 0,
    crowding: 57.58,
  },
  {
    name: 'B',
    pisteKm: 6,
    liftCap: 3600,
    snowCm: 150,
    temp: -8,
    wind: 20,
    vis: 6000,
    day: 60,
    ticket: 62,
    satisfaction: 80,
    condition: 1.0,
    liftBudget: 85,
    pisteBudget: 85,
    capacity: 8882,
    visitors: 7168,
    queueMin: 0,
    crowding: 77.08,
  },
  {
    name: 'C',
    pisteKm: 6,
    liftCap: 1800,
    snowCm: 40,
    temp: 6,
    wind: 70,
    vis: 400,
    day: 150,
    ticket: 90,
    satisfaction: 40,
    condition: 0.6,
    liftBudget: 85,
    pisteBudget: 85,
    capacity: 7069,
    visitors: 1200,
    queueMin: 0,
    crowding: 12.9,
  },
  {
    name: 'D',
    pisteKm: 10,
    liftCap: 1800,
    snowCm: 200,
    temp: -5,
    wind: 10,
    vis: 5000,
    day: 10,
    ticket: 40,
    satisfaction: 90,
    condition: 1.0,
    liftBudget: 130,
    pisteBudget: 130,
    capacity: 8585,
    visitors: 8585,
    queueMin: 19.25,
    crowding: 55.39,
  },
];
