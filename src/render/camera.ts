import { CONFIG } from '@/lib/config';
import { clamp } from '@/lib/util';
import {
  add,
  cross,
  lookAt,
  multiply,
  norm,
  perspective,
  scale,
  sub,
  type M4,
  type V3,
} from './math';

const C = CONFIG.render.camera;

export interface Camera {
  yaw: number;
  pitch: number;
  zoom: number;
  target: V3;
}
export const defaultCamera = (): Camera => ({
  yaw: C.yaw,
  pitch: C.pitch,
  zoom: C.defaultZoom,
  target: [...C.target],
});
export const resetCamera = (): Camera => ({ ...defaultCamera(), pitch: C.resetPitch });

export const distanceOf = (c: Camera): number => C.distance / c.zoom;

export function basis(c: Camera) {
  const d = distanceOf(c),
    cp = Math.cos(c.pitch);
  const eye: V3 = [
    c.target[0] + Math.sin(c.yaw) * cp * d,
    c.target[1] + Math.sin(c.pitch) * d,
    c.target[2] + Math.cos(c.yaw) * cp * d,
  ];
  const forward = norm(sub(c.target, eye)),
    right = norm(cross(forward, [0, 1, 0])),
    up = norm(cross(right, forward));
  return { eye, forward, right, up };
}
export function viewProjection(c: Camera, aspect: number): M4 {
  const { eye } = basis(c);
  return multiply(
    perspective((C.fovDeg * Math.PI) / 180, Math.max(0.1, aspect), C.near, C.far),
    lookAt(eye, c.target, [0, 1, 0]),
  );
}

export const orbit = (c: Camera, dx: number, dy: number): Camera => ({
  ...c,
  yaw: c.yaw - dx * 0.006,
  pitch: clamp(c.pitch + dy * 0.005, C.pitchMin, C.pitchMax),
});
export const zoomBy = (c: Camera, factor: number): Camera => ({
  ...c,
  zoom: clamp(c.zoom * factor, C.zoomMin, C.zoomMax),
});
/** Pan on the ground plane; `px` per screen pixel scales with distance. */
export function pan(c: Camera, dx: number, dy: number, viewportH: number): Camera {
  const { right, forward } = basis(c);
  const k = (2 * distanceOf(c) * Math.tan((C.fovDeg * Math.PI) / 360)) / viewportH;
  const flat = norm([forward[0], 0, forward[2]]);
  const move = add(scale(right, -dx * k), scale(flat, dy * k));
  return { ...c, target: [c.target[0] + move[0], c.target[1], c.target[2] + move[2]] };
}

/** Projects a scene-space point to canvas pixels, or null if behind the camera. */
export function project(
  c: Camera,
  p: V3,
  w: number,
  h: number,
): { x: number; y: number; depth: number } | null {
  const { eye, forward, right, up } = basis(c);
  const rel = sub(p, eye);
  const z = rel[0] * forward[0] + rel[1] * forward[1] + rel[2] * forward[2];
  if (z <= C.near) return null;
  const t = Math.tan((C.fovDeg * Math.PI) / 360),
    aspect = w / h;
  const nx = (rel[0] * right[0] + rel[1] * right[1] + rel[2] * right[2]) / (z * t * aspect);
  const ny = (rel[0] * up[0] + rel[1] * up[1] + rel[2] * up[2]) / (z * t);
  return { x: (nx * 0.5 + 0.5) * w, y: (0.5 - ny * 0.5) * h, depth: z };
}
/** World ray through a canvas pixel. */
export function rayAt(
  c: Camera,
  px: number,
  py: number,
  w: number,
  h: number,
): { origin: V3; dir: V3 } {
  const { eye, forward, right, up } = basis(c);
  const t = Math.tan((C.fovDeg * Math.PI) / 360),
    aspect = w / h;
  const nx = (px / w) * 2 - 1,
    ny = 1 - (py / h) * 2;
  return {
    origin: eye,
    dir: norm(add(forward, add(scale(right, nx * t * aspect), scale(up, ny * t)))),
  };
}
