import { expect, test } from 'vitest';
import { buildPiste } from '../build/actions';
import { pisteCost } from '../build/piste';
import { constructionCosts } from './construction';
import { starterResort } from './scenario';
import { buildHeightField } from '../terrain/elevation';
import { MAPS } from '@/content/maps';

test('groups built objects and reports list price next to what was paid', () => {
  const field = buildHeightField(MAPS.hochgrat!);
  const r = buildPiste(starterResort(), field, [
    { x: 3000, y: 1000 },
    { x: 3100, y: 1000 },
  ]);
  if (!r.ok) throw new Error(r.reason);
  const groups = constructionCosts(r.state);
  const pistes = groups.find((g) => g.category === 'pistes')!;
  expect(pistes.items).toHaveLength(r.state.pistes.length);
  expect(pistes.list).toBeCloseTo(r.state.pistes.reduce((a, p) => a + pisteCost(p.lengthKm), 0));
  expect(pistes.list).toBeGreaterThan(0);
  expect(groups.find((g) => g.category === 'lifts')!.items).toHaveLength(r.state.lifts.length);
});
