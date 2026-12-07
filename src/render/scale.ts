import { CONFIG } from '@/lib/config';
import { distanceOf, type Camera } from './camera';

const NICE_M = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];

/** Metres on the ground per canvas pixel at the camera target depth. */
export function metresPerPixel(cam: Camera, viewportH: number): number {
  const sceneUnitsPerPx =
    (2 * distanceOf(cam) * Math.tan((CONFIG.render.camera.fovDeg * Math.PI) / 360)) / viewportH;
  const metresPerSceneUnit =
    (CONFIG.world.width / CONFIG.render.sceneX) * CONFIG.world.metresPerUnit;
  return sceneUnitsPerPx * metresPerSceneUnit;
}

/** Longest "nice" bar that fits within `maxPx`, with its label (computed, never hardcoded). */
export function scaleBar(
  cam: Camera,
  viewportH: number,
  maxPx = 120,
): { px: number; label: string } {
  const mpp = metresPerPixel(cam, viewportH);
  let best = NICE_M[0]!;
  for (const m of NICE_M) if (m / mpp <= maxPx) best = m;
  return { px: best / mpp, label: best >= 1000 ? `${best / 1000} km` : `${best} m` };
}
