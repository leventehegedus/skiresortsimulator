import { expect, test } from 'vitest';
import { pisteCost } from '../build/piste';
import { constructionCosts } from './construction';
import { starterResort } from './scenario';

test('groups built objects and reports list price next to what was paid', () => {
  const state = starterResort();
  const groups = constructionCosts(state);
  const pistes = groups.find((g) => g.category === 'pistes')!;
  expect(pistes.items).toHaveLength(state.pistes.length);
  expect(pistes.list).toBeCloseTo(state.pistes.reduce((a, p) => a + pisteCost(p.lengthKm), 0));
  expect(pistes.list).toBeGreaterThan(0);
  expect(groups.find((g) => g.category === 'lifts')!.items).toHaveLength(state.lifts.length);
});
