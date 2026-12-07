import { CONFIG } from '../config';
import { liftCost, utilityLineCost } from '../build/costs';
import { pisteCost } from '../build/piste';
import type { GameState } from '../types';

export type CostCategory = 'pistes' | 'lifts' | 'cannons' | 'services' | 'parks' | 'utilities';
export interface CostItem {
  category: CostCategory;
  name: string;
  /** What the player actually paid (0 while CONFIG.freeBuilding). */
  paid: number;
  /** What it costs at list price. */
  list: number;
}
export interface CostGroup {
  category: CostCategory;
  items: CostItem[];
  paid: number;
  list: number;
}
export const COST_CATEGORIES: CostCategory[] = [
  'pistes',
  'lifts',
  'cannons',
  'services',
  'parks',
  'utilities',
];

/** Every built object with what it cost, grouped by category. Built-in sources are not listed. */
export function constructionCosts(g: GameState): CostGroup[] {
  const u = CONFIG.utilities;
  const items: CostItem[] = [
    ...g.pistes.map((p) => ({
      category: 'pistes' as const,
      name: p.name,
      paid: p.cost,
      list: pisteCost(p.lengthKm),
    })),
    ...g.lifts.map((l) => ({
      category: 'lifts' as const,
      name: l.name,
      paid: l.cost,
      list: liftCost(l.kind, l.lengthKm),
    })),
    ...g.cannons.map((c) => ({
      category: 'cannons' as const,
      name: c.name,
      paid: c.cost,
      list: CONFIG.cannons[c.kind].cost,
    })),
    ...g.services.map((s) => ({
      category: 'services' as const,
      name: s.name,
      paid: s.cost,
      list: CONFIG.services[s.kind].cost,
    })),
    ...g.parks.map((p) => ({
      category: 'parks' as const,
      name: p.name,
      paid: p.cost,
      list: CONFIG.parks[p.kind].cost,
    })),
    ...g.sources
      .filter((s) => !s.builtIn)
      .map((s) => ({
        category: 'utilities' as const,
        name: s.name,
        paid: s.cost,
        list: s.plant
          ? u.plants[s.plant].cost
          : s.kind === 'water'
            ? u.reservoir.cost
            : u.substation.cost,
      })),
    ...g.lines.map((l) => ({
      category: 'utilities' as const,
      name: l.name ?? (l.kind === 'water' ? 'Water pipe' : 'Power line'),
      paid: l.cost,
      list: utilityLineCost(l.kind, l.lengthKm),
    })),
  ];
  return COST_CATEGORIES.map((category) => {
    const its = items.filter((i) => i.category === category);
    return {
      category,
      items: its,
      paid: its.reduce((a, i) => a + i.paid, 0),
      list: its.reduce((a, i) => a + i.list, 0),
    };
  });
}
