import { expect, test } from 'vitest';
import { defaultCamera, zoomBy } from './camera';
import { scaleBar } from './scale';

test('scale bar follows zoom and fits the budget', () => {
  const a = scaleBar(defaultCamera(), 600);
  const b = scaleBar(zoomBy(defaultCamera(), 2.5), 600);
  expect(a.px).toBeLessThanOrEqual(120);
  expect(b.px).toBeLessThanOrEqual(120);
  expect(a.label).not.toBe(b.label);
});
