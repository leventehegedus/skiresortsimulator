import { expect, test } from 'vitest';
import { MAPS } from '@/content/maps';
import { buildHeightField } from '../terrain/elevation';
import { starterResort } from '../sim/scenario';
import { snowDepthAt } from './snow';

test('snow is deeper higher up and inside a working cannon range', () => {
  const s = starterResort('hochgrat');
  const field = buildHeightField(MAPS.hochgrat!);
  const c = s.cannons[0]!;
  const near = snowDepthAt(s, field, { x: c.x, y: c.y });
  const far = snowDepthAt({ ...s, cannons: [] }, field, { x: c.x, y: c.y });
  expect(near).toBeGreaterThan(far);
  expect(snowDepthAt({ ...s, cannons: [] }, field, { x: 3500, y: 800 })).not.toBe(far);
});
