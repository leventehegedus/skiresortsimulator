import { CONFIG } from '../config';
import { getMap } from '@/content/mapLookup';
import { elevationAt, type HeightField } from '../terrain/elevation';
import { mapRange } from '../terrain/generate';
import { clamp } from '../util';
import { cannonHasUtilities } from '../utilities/network';
import type { GameState, Point } from '../types';

/** Snow depth (cm) at a spot: the mountain's snow, more up high, plus a boost inside a working cannon's range. */
export function snowDepthAt(s: GameState, field: HeightField, p: Point): number {
  const { lowFactor, highFactor, cannonCm, maxCm } = CONFIG.snowQuality;
  const { floor, ceiling } = mapRange(getMap(s.mapId)!);
  const high = clamp((elevationAt(field, p.x, p.y) - floor) / (ceiling - floor), 0, 1);
  let cm = s.snowCm * (lowFactor + (highFactor - lowFactor) * high);
  for (const c of s.cannons) {
    const d = Math.hypot(p.x - c.x, p.y - c.y);
    if (d < c.radius && cannonHasUtilities(s, c)) cm += cannonCm * (1 - d / c.radius / 2);
  }
  return Math.min(cm, maxCm);
}
