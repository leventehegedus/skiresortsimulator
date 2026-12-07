import { CONFIG } from '@/lib/config';
import type { MapDef } from '@/lib/terrain/types';
import { mapRange } from '@/lib/terrain/generate';
import { distanceOf, project, type Camera } from './camera';
import type { V3 } from './math';
import { mapToScene } from './picking';

/** Draws summit labels and the compass on the 2D overlay canvas. `heightAt` gives scene height at a scene x,z. */
export function drawOverlay(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  map: MapDef,
  heightAt: (x: number, z: number) => number | null,
  w: number,
  h: number,
  offline: V3[] = [],
): void {
  ctx.clearRect(0, 0, w, h);
  const floor = mapRange(map).floor,
    dist = distanceOf(cam);
  ctx.font = '600 12px Inter Variable, system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const p of map.peaks) {
    const [sx, sz] = mapToScene(p.x * CONFIG.world.terrainScale, p.y * CONFIG.world.terrainScale);
    const sy = heightAt(sx, sz) ?? (p.h - floor) * CONFIG.render.heightScale;
    const q = project(cam, [sx, sy + 1.2, sz], w, h);
    if (!q) continue;
    // Labels fade with distance relative to the camera distance, so zooming keeps them readable.
    const alpha = Math.max(0, Math.min(1, 1.6 - q.depth / dist));
    if (alpha <= 0.05) continue;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(248,252,250,.88)';
    const label = `${p.label} ${p.h.toLocaleString('en')} m`;
    const tw = ctx.measureText(label).width + 12;
    ctx.beginPath();
    ctx.roundRect(q.x - tw / 2, q.y - 18, tw, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#294354';
    ctx.fillText(label, q.x, q.y - 5);
  }
  ctx.globalAlpha = 1;
  // Offline markers: amber badge above anything missing power or water.
  for (const p of offline) {
    const q = project(cam, p, w, h);
    if (!q) continue;
    ctx.fillStyle = '#f0c77b';
    ctx.beginPath();
    ctx.arc(q.x, q.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#294354';
    ctx.font = '700 12px Inter Variable, system-ui, sans-serif';
    ctx.fillText('!', q.x, q.y + 4);
  }
  // Compass: north is -z in scene space.
  const cx = w - 44,
    cy = 44,
    a = cam.yaw;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(248,252,250,.88)';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(a);
  ctx.fillStyle = '#e9785d';
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(5, 2);
  ctx.lineTo(-5, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#294354';
  ctx.fillText('N', 0, -19 + 0);
  ctx.restore();
}
