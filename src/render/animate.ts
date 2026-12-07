import { routeSteps } from '@/lib/build/piste';
import { CONFIG } from '@/lib/config';
import type { GameState, Point } from '@/lib/types';
import { Geo, rgb } from './geo';
import { along, liftCable, polyLength } from './liftGeometry';
import type { V3 } from './math';
import { mapToScene } from './picking';

type HeightAt = (x: number, z: number) => number | null;
const K = CONFIG.render.objectScale;
/** Skiers are drawn a bit larger than true scale so they can be seen. */
const SK = 1.5;
const JACKETS = ['#d6402f', '#2f6fd6', '#e8b92a', '#2fa86a', '#8a3fc4', '#f07c2a'].map(rgb);
const DARK = rgb('#2b2f36'),
  SKIN = rgb('#e8c39e'),
  SEAT = rgb('#d9822b'),
  GONDOLA = rgb('#2f6fa8');

const hash = (a: number, b: number): number => {
  let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};

export interface Motion {
  /** Accumulated motion of the lifts and of the skiers (advance only while the resort runs). */
  chair: number;
  skier: number;
}

/** Skiers out on the pistes: more guests yesterday, more skiers; shared out by piste length. */
export function skierCount(game: GameState): number {
  const A = CONFIG.anim;
  const guests = game.history.at(-1)?.visitors ?? 400;
  return Math.max(A.minSkiers, Math.min(A.maxSkiers, Math.round(guests / A.guestsPerSkier)));
}

/** Moving parts: chairs on the lift cables, and (when `skiersOut`) skiers on the pistes. */
export function buildAnimated(
  game: GameState,
  heightAt: HeightAt,
  m: Motion,
  skiersOut: boolean,
): Geo {
  const g = new Geo();
  const at = (p: Point, off: number): V3 => {
    const [x, z] = mapToScene(p.x, p.y);
    return [x, (heightAt(x, z) ?? 0) + off, z];
  };

  for (const l of game.lifts) {
    const path = l.points.map((p) => at(p, 0));
    // The "up" cable runs from the lower station to the higher one.
    const flip = path[0]![1] > path[path.length - 1]![1];
    const A = liftCable(path, 1),
      B = liftCable(path, -1);
    const up = flip ? A.slice().reverse() : A,
      down = flip ? B : B.slice().reverse();
    const n = Math.max(4, Math.min(60, Math.round(polyLength(up) / (3 * K))));
    const seat = l.kind.toLowerCase().includes('gondola') ? GONDOLA : SEAT;
    for (let k = 0; k < n; k++) {
      const s = (m.chair + k / n) % 1;
      for (const [line, goingUp] of [
        [up, true],
        [down, false],
      ] as const) {
        const { p } = along(line, s);
        g.box([p[0], p[1] - 0.09 * K, p[2]], [0.03 * K, 0.18 * K, 0.03 * K], DARK);
        g.box([p[0], p[1] - 0.21 * K, p[2]], [0.22 * K, 0.07 * K, 0.16 * K], seat);
        // Some guests ride up.
        if (goingUp && hash(l.id * 131 + k, 7) < 0.7)
          g.box(
            [p[0], p[1] - 0.1 * K, p[2]],
            [0.09 * K, 0.14 * K, 0.08 * K],
            JACKETS[Math.floor(hash(l.id + k, 3) * JACKETS.length)]!,
          );
      }
    }
  }

  if (skiersOut && game.pistes.length) {
    const total = skierCount(game);
    const lines = game.pistes.map((p) => {
      const pts = routeSteps(p.points).flatMap((s, i) =>
        i === 0 ? [at(s.a, 0.14), at(s.b, 0.14)] : [at(s.b, 0.14)],
      );
      return { id: p.id, pts, len: p.lengthKm };
    });
    const km = lines.reduce((a, x) => a + x.len, 0) || 1;
    for (const line of lines) {
      const count = Math.max(1, Math.round((total * line.len) / km));
      for (let k = 0; k < count; k++) {
        const speed = 0.7 + hash(line.id, k) * 0.6;
        const s = (m.skier * speed + hash(k, line.id * 7)) % 1;
        const { p, dir } = along(line.pts, s);
        // Weave a little across the piste (perpendicular to the heading).
        const h = Math.hypot(dir[0], dir[2]) || 1;
        const side = (hash(line.id + 3, k) - 0.5) * 0.45 + Math.sin(s * 60 + k) * 0.06;
        const x = p[0] + (-dir[2] / h) * side,
          z = p[2] + (dir[0] / h) * side;
        const y = p[1];
        const alongX = Math.abs(dir[0]) > Math.abs(dir[2]);
        const jacket = JACKETS[(k + line.id) % JACKETS.length]!;
        g.box(
          [x, y + 0.01 * K * SK, z],
          alongX ? [0.6 * K * SK, 0.02 * K, 0.1 * K * SK] : [0.1 * K * SK, 0.02 * K, 0.6 * K * SK],
          DARK,
        );
        g.box([x, y + 0.14 * K * SK, z], [0.12 * K * SK, 0.2 * K * SK, 0.09 * K * SK], DARK);
        g.box([x, y + 0.36 * K * SK, z], [0.16 * K * SK, 0.24 * K * SK, 0.1 * K * SK], jacket);
        g.box([x, y + 0.54 * K * SK, z], [0.1 * K * SK, 0.1 * K * SK, 0.1 * K * SK], SKIN);
      }
    }
  }
  return g;
}
