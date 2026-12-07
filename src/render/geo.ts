import { CONFIG } from '@/lib/config';
import type { V3 } from './math';

export type RGB = [number, number, number];
export const rgb = (hex: string): RGB =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;

/** Non-indexed triangle soup in the renderer's vertex format: position, normal, colour. */
export class Geo {
  private data: number[] = [];
  /** Vertex index where geometry that should blink starts (everything after it), or null. */
  blinkFrom: number | null = null;
  markBlink(): void {
    this.blinkFrom = this.count;
  }
  get vertices(): Float32Array {
    return new Float32Array(this.data);
  }
  get count(): number {
    return this.data.length / 9;
  }

  private v(p: V3, n: V3, c: RGB) {
    this.data.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2]);
  }
  tri(a: V3, b: V3, c: V3, n: V3, col: RGB) {
    this.v(a, n, col);
    this.v(b, n, col);
    this.v(c, n, col);
  }
  quad(a: V3, b: V3, c: V3, d: V3, n: V3, col: RGB) {
    this.tri(a, b, c, n, col);
    this.tri(a, c, d, n, col);
  }

  box(c: V3, size: V3, col: RGB) {
    const [x, y, z] = c,
      hx = size[0] / 2,
      hy = size[1] / 2,
      hz = size[2] / 2;
    const p = (sx: number, sy: number, sz: number): V3 => [x + sx * hx, y + sy * hy, z + sz * hz];
    this.quad(p(-1, 1, -1), p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), [0, 1, 0], col);
    this.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), [0, 0, 1], col);
    this.quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), [0, 0, -1], col);
    this.quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), [1, 0, 0], col);
    this.quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), [-1, 0, 0], col);
  }

  /** Vertical cylinder (or cone when r1 < r0). */
  cylinder(base: V3, height: number, r0: number, r1: number, col: RGB, segments = 8) {
    const seg = Math.ceil(segments * CONFIG.render.roundDetail);
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2,
        a1 = ((i + 1) / seg) * Math.PI * 2;
      const p = (a: number, r: number, h: number): V3 => [
        base[0] + Math.cos(a) * r,
        base[1] + h,
        base[2] + Math.sin(a) * r,
      ];
      const am = (a0 + a1) / 2,
        n: V3 = [Math.cos(am), 0.3, Math.sin(am)];
      this.quad(p(a0, r0, 0), p(a1, r0, 0), p(a1, r1, height), p(a0, r1, height), n, col);
      this.tri(
        p(a0, r1, height),
        p(a1, r1, height),
        [base[0], base[1] + height, base[2]],
        [0, 1, 0],
        col,
      );
    }
  }

  /** Cone with a `seg`-sided base: a low-poly conifer layer. */
  cone(base: V3, height: number, r: number, col: RGB, seg = 6) {
    const apex: V3 = [base[0], base[1] + height, base[2]];
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2,
        a1 = ((i + 1) / seg) * Math.PI * 2,
        am = (a0 + a1) / 2;
      this.tri(
        [base[0] + Math.cos(a0) * r, base[1], base[2] + Math.sin(a0) * r],
        [base[0] + Math.cos(a1) * r, base[1], base[2] + Math.sin(a1) * r],
        apex,
        [Math.cos(am), 0.6, Math.sin(am)],
        col,
      );
    }
  }

  /** Thin vertical wall from a to b (both bottom edge points), `h` tall, visible from both sides. */
  wall(a: V3, b: V3, h: number, col: RGB) {
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dz) || 1;
    const n: V3 = [-dz / l, 0, dx / l],
      m: V3 = [dz / l, 0, -dx / l];
    const a2: V3 = [a[0], a[1] + h, a[2]],
      b2: V3 = [b[0], b[1] + h, b[2]];
    this.quad(a, b, b2, a2, n, col);
    this.quad(b, a, a2, b2, m, col);
  }

  /** Flat ribbon following 3D points, `width` wide, facing up. */
  ribbon(pts: V3[], width: number, col: RGB) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!,
        b = pts[i]!;
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        l = Math.hypot(dx, dz) || 1;
      const nx = (-dz / l) * (width / 2),
        nz = (dx / l) * (width / 2);
      this.quad(
        [a[0] - nx, a[1], a[2] - nz],
        [a[0] + nx, a[1], a[2] + nz],
        [b[0] + nx, b[1], b[2] + nz],
        [b[0] - nx, b[1], b[2] - nz],
        [0, 1, 0],
        col,
      );
    }
  }
}
