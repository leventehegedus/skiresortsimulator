import { expect, test } from 'vitest';
import { isSupportedViewport } from './device';

test('phones (portrait and landscape) blocked, tablets and desktops allowed', () => {
  expect(isSupportedViewport(390, 844)).toBe(false);
  expect(isSupportedViewport(844, 390)).toBe(false);
  expect(isSupportedViewport(932, 430)).toBe(false);
  expect(isSupportedViewport(744, 1133)).toBe(true); // iPad mini portrait
  expect(isSupportedViewport(1024, 768)).toBe(true);
  expect(isSupportedViewport(1440, 900)).toBe(true);
});
