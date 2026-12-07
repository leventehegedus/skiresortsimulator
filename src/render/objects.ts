import { DIFFICULTY_COLORS, SERVICE_COLORS } from '@/content/labels';
import { pisteJunctions, routeSteps } from '@/lib/build/piste';
import type { Ref } from '@/lib/build/select';
import { CONFIG } from '@/lib/config';
import { distToPath } from '@/lib/geometry';
import { junctions } from '@/lib/utilities/network';
import type { GameState, Point } from '@/lib/types';
import { Geo, rgb, type RGB } from './geo';
import type { V3 } from './math';
import { mapToScene } from './picking';
import type { Layer } from '@/store/game';

type HeightAt = (x: number, z: number) => number | null;
const SEL = rgb('#f0c77b'),
  DRAFT = rgb('#f5d36b');
const LIFT_COL = rgb('#2f3b46'),
  TOWER = rgb('#4b5560'),
  STATION = rgb('#d9e2e8');
const WATER_COL = rgb('#16a085'),
  POWER_COL = rgb('#e0b040');
const POLE = rgb('#6b4f3a');
const snowColor = (cm: number): RGB => {
  const q = CONFIG.snowQuality;
  return rgb(
    cm < q.thinCm ? '#e0604f' : cm < q.goodCm ? '#e0b040' : cm < q.deepCm ? '#4caf6e' : '#4aa3e8',
  );
};
/** How far (map units) a fork sign stands beside the piste line. */
const SIGN_SIDE = 30;
const NET = rgb('#e8742a'),
  POST = rgb('#3b3f45');
/** Piste edge protection, in scene units (the piste ribbon is 0.9 wide). */
const FENCE = {
  netGap: 0.12,
  netH: 0.3,
  postH: 0.4,
  postR: 0.025,
  postEvery: 3,
};
const ARROW = rgb('#ffd400'),
  PICKED = rgb('#ff2d2d');
const K = CONFIG.render.objectScale;
const STATION_H = 1.25 * K,
  TOWER_H = 1.5 * K,
  CABLE_GAP = 0.3 * K,
  CABLE_W = 0.07 * K;
const SNOW_COL = rgb('#eaf6fb'),
  CANNON_COL = rgb('#4a9fbf');

/** Builds the geometry of everything the player has built, the route draft and the selection. */
export function buildObjects(
  game: GameState,
  draft: Point[],
  selected: Ref | null,
  heightAt: HeightAt,
  layer: Layer = 'terrain',
  /** Spots that get a blinking arrow above them (where the player should start building). */
  arrows: Point[] = [],
  /** Snow depth (cm) at a map point, for the snow quality layer. */
  snowAt: (p: Point) => number = () => 0,
  /** The route point picked up while editing a lift or piste. */
  picked: Point | null = null,
): Geo {
  const g = new Geo();
  const at = (p: Point, off = 0.18): V3 => {
    const [x, z] = mapToScene(p.x, p.y);
    return [x, (heightAt(x, z) ?? 0) + off, z];
  };
  /** Terrain-following polyline sampled every ~16 map units. */
  const follow = (pts: Point[], off: number): V3[] =>
    routeSteps(pts).flatMap((s, i) => (i === 0 ? [at(s.a, off), at(s.b, off)] : [at(s.b, off)]));
  const toScene = (r: number) => (r / CONFIG.world.width) * CONFIG.render.sceneX;
  const isSel = (type: Ref['type'], id: number) => selected?.type === type && selected.id === id;

  /** Safety nets on posts along both piste edges, left out where another piste crosses or joins. */
  const drawFences = (pts: V3[], halfWidth: number, mapPts: Point[], others: Point[][]) => {
    if (pts.length < 2) return;
    const offset = (i: number, d: number): V3 => {
      const a = pts[Math.max(0, i - 1)]!,
        b = pts[Math.min(pts.length - 1, i + 1)]!;
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        l = Math.hypot(dx, dz) || 1;
      const p = pts[i]!;
      return [p[0] + (-dz / l) * d, p[1], p[2] + (dx / l) * d];
    };
    const net = halfWidth + FENCE.netGap;
    // Free where another piste's line is within ~2 piste widths of this one.
    const clear = ((2 * halfWidth + FENCE.netGap) * CONFIG.world.width) / CONFIG.render.sceneX;
    const open = mapPts.map((q) => !others.some((o) => distToPath(q, o) <= clear));
    for (const sign of [1, -1]) {
      const netLine = pts.map((_, i) => offset(i, net * sign));
      for (let i = 1; i < pts.length; i++) {
        if (open[i - 1] && open[i]) g.wall(netLine[i - 1]!, netLine[i]!, FENCE.netH, NET);
      }
      for (let i = 0; i < pts.length; i += FENCE.postEvery) {
        if (open[i]) g.cylinder(netLine[i]!, FENCE.postH, FENCE.postR, FENCE.postR, POST, 5);
      }
    }
  };

  const drawPiste = (p: (typeof game.pistes)[number]) => {
    const steps = routeSteps(p.points);
    // Crowding layer: the whole network is tinted by yesterday's crowding; difficulty layer draws pistes wider.
    const crowd = rgb(
      game.prevCrowding < 40 ? '#5fbf8a' : game.prevCrowding < 70 ? '#e0b040' : '#e0604f',
    );
    const width = layer === 'difficulty' || layer === 'snowQuality' ? 1.5 : 0.9;
    const mapPts = steps.flatMap((s, i) => (i === 0 ? [s.a, s.b] : [s.b]));
    drawFences(
      follow(p.points, 0.05),
      width / 2,
      mapPts,
      game.pistes.filter((o) => o.id !== p.id).map((o) => o.points),
    );
    steps.forEach((s, i) =>
      g.ribbon(
        [at(s.a, 0.14), at(s.b, 0.14)],
        width,
        layer === 'crowding'
          ? crowd
          : layer === 'snowQuality'
            ? snowColor(snowAt({ x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 }))
            : rgb(DIFFICULTY_COLORS[p.segments[i]?.difficulty ?? p.rating]),
      ),
    );
  };
  const drawLift = (l: (typeof game.lifts)[number]) => {
    // Every clicked point is a tower; both ends are stations.
    const path = l.points.map((p) => at(p, 0));
    const n = path.length;
    const idx = path.map((_, i) => i);
    const top = (i: number): V3 => [
      path[i]![0],
      path[i]![1] + (i === 0 || i === n - 1 ? STATION_H : TOWER_H),
      path[i]![2],
    ];
    const side = (i: number): V3 => {
      const a = path[Math.max(0, i - 1)]!,
        b = path[Math.min(n - 1, i + 1)]!;
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        len = Math.hypot(dx, dz) || 1;
      return [(-dz / len) * CABLE_GAP, 0, (dx / len) * CABLE_GAP];
    };
    const cable = (sign: 1 | -1): V3[] => {
      const pts: V3[] = [];
      idx.forEach((i, k) => {
        const t = top(i),
          s = side(i);
        const here: V3 = [t[0] + s[0] * sign, t[1], t[2] + s[2] * sign];
        if (k > 0) {
          // The cable sags a little between towers.
          const prev = pts[pts.length - 1]!;
          const span = Math.hypot(here[0] - prev[0], here[2] - prev[2]);
          const steps = Math.max(4, Math.ceil(span / (4 * K)));
          for (let m = 1; m < steps; m++) {
            const u = m / steps;
            pts.push([
              prev[0] + (here[0] - prev[0]) * u,
              prev[1] + (here[1] - prev[1]) * u - span * CONFIG.liftSpan.sagFrac * 4 * u * (1 - u),
              prev[2] + (here[2] - prev[2]) * u,
            ]);
          }
        }
        pts.push(here);
      });
      return pts;
    };
    const cableA = cable(1),
      cableB = cable(-1);
    g.ribbon(cableA, CABLE_W, LIFT_COL);
    g.ribbon(cableB, CABLE_W, LIFT_COL);
    // Towers carry a cross-arm that both cables are fixed to.
    idx.slice(1, -1).forEach((i) => {
      const p = path[i]!;
      g.cylinder([p[0], p[1], p[2]], TOWER_H, 0.12 * K, 0.07 * K, TOWER, 6);
      const t = top(i),
        s = side(i);
      g.ribbon(
        [
          [t[0] + s[0], t[1], t[2] + s[2]],
          [t[0] - s[0], t[1], t[2] - s[2]],
        ],
        0.09 * K,
        TOWER,
      );
    });
    // Chairs hang from the cables, evenly spaced.
    const car = rgb(l.kind.toLowerCase().includes('gondola') ? '#2f6fa8' : '#d9822b');
    for (const line of [cableA, cableB]) {
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1]!,
          b = line[i]!;
        const cars = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / (0.5 * K * 4)));
        for (let c = 0; c < cars; c++) {
          const u = (c + 0.5) / cars;
          g.box(
            [
              a[0] + (b[0] - a[0]) * u,
              a[1] + (b[1] - a[1]) * u - 0.16 * K,
              a[2] + (b[2] - a[2]) * u,
            ],
            [0.2 * K, 0.16 * K, 0.12 * K],
            car,
          );
        }
      }
    }
    for (const e of [path[0]!, path[n - 1]!]) {
      g.box([e[0], e[1] + 0.5 * K, e[2]], [1.6 * K, K, 1.1 * K], STATION);
      g.box([e[0], e[1] + 1.08 * K, e[2]], [1.9 * K, 0.16 * K, 1.4 * K], TOWER); // roof
    }
  };
  for (const p of game.pistes) if (!isSel('piste', p.id)) drawPiste(p);
  for (const l of game.lifts) if (!isSel('lift', l.id)) drawLift(l);
  for (const c of game.cannons) {
    const p = at(c, 0);
    g.cylinder(p, 0.9 * K, 0.22 * K, 0.14 * K, CANNON_COL, 8);
    g.cylinder([p[0], p[1] + 0.9 * K, p[2]], 0.35 * K, 0.3 * K, 0.05 * K, SNOW_COL, 8);
    if (isSel('cannon', c.id))
      ring(g, c, (c.radius / CONFIG.world.width) * CONFIG.render.sceneX, SEL, heightAt);
  }
  for (const s of game.services) {
    const p = at(s, 0),
      col = rgb(SERVICE_COLORS[s.kind]);
    g.box([p[0], p[1] + 0.55 * K, p[2]], [1.8 * K, 1.1 * K, 1.4 * K], col);
    g.cylinder([p[0], p[1] + 1.1 * K, p[2]], 0.5 * K, 1.3 * K, 0.1 * K, rgb('#5a4a42'), 4);
    if (isSel('service', s.id)) ring(g, s, 2.2, SEL, heightAt);
  }
  for (const l of game.lines) {
    const col = l.kind === 'water' ? WATER_COL : POWER_COL;
    const hot =
      (layer === 'water' && l.kind === 'water') || (layer === 'power' && l.kind === 'power');
    g.ribbon(follow(l.points, 0.2), hot ? 0.8 : 0.35, col);
    if (isSel('line', l.id)) g.ribbon(follow(l.points, 0.16), 1, SEL);
  }
  // Power poles where a line branches off another: the branch connects to the pole.
  for (const j of junctions(game)) {
    if (j.kind !== 'power') continue;
    const p = at(j.pole, 0);
    g.cylinder(p, 2.4 * K, 0.16 * K, 0.1 * K, POLE, 6);
    g.box([p[0], p[1] + 2.3 * K, p[2]], [1.1 * K, 0.1 * K, 0.16 * K], POLE); // cross-arm
    const top: V3 = [p[0], p[1] + 2.3 * K, p[2]];
    const b = at(j.branch, 0.2);
    g.ribbon([top, b], 0.3, POWER_COL);
  }
  for (const s of game.sources) {
    const p = at(s, 0);
    // The starting connections are large and bright so the player finds them at once.
    const big = s.builtIn ? 9 : 1;
    g.box(
      [p[0], p[1] + 0.4 * K * big, p[2]],
      [1.2 * K * big, 0.8 * K * big, 1.2 * K * big],
      s.kind === 'water' ? rgb('#16a085') : s.builtIn ? rgb('#d6249f') : rgb('#d0a34d'),
    );
  }
  // Trail signs at forks: a post with a board in the difficulty colour of the branching piste.
  for (const j of pisteJunctions(game.pistes)) {
    const side = { x: -j.dir.y * SIGN_SIDE, y: j.dir.x * SIGN_SIDE };
    const p = at({ x: j.at.x + side.x, y: j.at.y + side.y }, 0);
    g.cylinder(p, 0.9, 0.03, 0.03, POST, 5);
    g.box([p[0], p[1] + 0.8, p[2]], [0.34, 0.2, 0.04], rgb(DIFFICULTY_COLORS[j.rating]));
    g.box([p[0], p[1] + 0.58, p[2]], [0.34, 0.14, 0.04], rgb('#f3f5f6'));
  }
  // Layer overlays: coverage rings that show what each object reaches.
  if (layer === 'lifts')
    for (const l of game.lifts)
      for (const e of [l.points[0]!, l.points[l.points.length - 1]!])
        ring(g, e, toScene(CONFIG.layers.liftHalo), rgb('#9b7fd6'), heightAt);
  if (layer === 'services')
    for (const s of game.services)
      ring(g, s, toScene(CONFIG.services[s.kind].radius), rgb(SERVICE_COLORS[s.kind]), heightAt);
  if (layer === 'snowmaking')
    for (const c of game.cannons) ring(g, c, toScene(c.radius), rgb('#47b8dc'), heightAt);
  // Draft route and its points.
  if (draft.length) {
    if (draft.length > 1) g.ribbon(follow(draft, 0.3), 0.7, DRAFT);
    draft.forEach((p) => g.cylinder(at(p, 0), 1.1, 0.28, 0.28, DRAFT, 8));
  }
  if (picked) {
    // The picked point stands out: a tall red post on a red ring.
    g.cylinder(at(picked, 0), 3.2, 0.5, 0.5, PICKED, 8);
    ring(g, picked, 2.4, PICKED, heightAt);
  }
  // The selected piste or lift keeps its own colours and blinks (the renderer toggles this part).
  g.markBlink();
  for (const a of arrows) {
    const p = at(a, 0);
    const y = p[1] + 16 * K;
    g.cylinder([p[0], y + 5 * K, p[2]], 5 * K, 1.1 * K, 1.1 * K, ARROW, 6); // shaft
    g.cylinder([p[0], y, p[2]], 5 * K, 0.05 * K, 3.4 * K, ARROW, 8); // head, point down
  }
  for (const p of game.pistes) if (isSel('piste', p.id)) drawPiste(p);
  for (const l of game.lifts) if (isSel('lift', l.id)) drawLift(l);
  if (g.blinkFrom === g.count) g.blinkFrom = null;
  return g;
}

function ring(g: Geo, c: Point, r: number, col: RGB, heightAt: HeightAt): void {
  const pts: V3[] = [];
  const [cx, cz] = mapToScene(c.x, c.y);
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const x = cx + Math.cos(a) * r,
      z = cz + Math.sin(a) * r;
    pts.push([x, (heightAt(x, z) ?? 0) + 0.3, z]);
  }
  g.ribbon(pts, 0.25, col);
}
