import { create } from 'zustand';
import { COPY } from '@/content/copy';
import { CANNON_LABELS, LIFT_LABELS, SERVICE_LABELS } from '@/content/labels';
import {
  buildCannon,
  buildLift,
  buildLine,
  buildPiste,
  buildService,
  buildSource,
  editLine,
  insertPoint,
  pistePointAt,
  pisteLocked,
  POINT_LOCKED,
  setRoutePoints,
  towerAt,
  moveObject,
  NO_POWER,
  spanProblem,
  pisteLegProblem,
  PISTE_START,
  startsAtLift,
  demolish,
  type ObjectKind,
  type Result,
} from '@/lib/build/actions';
import { utilityLineCost } from '@/lib/build/costs';
import { routeLengthKm } from '@/lib/build/piste';
import { rename, type Ref } from '@/lib/build/select';
import {
  CONFIG,
  type CannonKey,
  type LiftKey,
  type MapId,
  type PlantKey,
  type ServiceKey,
} from '@/lib/config';
import { money } from '@/lib/format';
import { purchaseNode } from '@/lib/progress/devtree';
import { drawManual } from '@/lib/sim/credit';
import { setBudget } from '@/lib/sim/budgets';
import { stepDay } from '@/lib/sim/day';
import { newGame } from '@/lib/state';
import type { Budgets, GameState, OpeningHours, Point } from '@/lib/types';
import { canStartLift, findSource } from '@/lib/utilities/network';
import { distToPath } from '@/lib/geometry';
import { MILESTONES } from '@/content/development';
import { loadResort, newResortId, renameResort, saveResort } from './persist';
import { getTerrain } from './terrain';

export type Tool =
  | 'select'
  | 'layers'
  | 'piste'
  | 'lift'
  | 'cannon'
  | 'service'
  | 'waterLine'
  | 'powerLine'
  | 'reservoir'
  | 'substation'
  | 'plant';
export const UTILITY_TOOLS: Tool[] = ['waterLine', 'powerLine', 'reservoir', 'substation', 'plant'];
const ROUTE_TOOLS: Tool[] = ['piste', 'lift', 'waterLine', 'powerLine'];
export type Layer =
  | 'terrain'
  | 'elevation'
  | 'slope'
  | 'aspect'
  | 'difficulty'
  | 'lifts'
  | 'snowmaking'
  | 'snowQuality'
  | 'services'
  | 'environment'
  | 'crowding'
  | 'water'
  | 'power';
export type Modal = 'finance' | 'dev' | 'resort' | null;
interface Toast {
  id: number;
  text: string;
}

interface Store {
  screen: 'home' | 'select' | 'game';
  resortId: string | null;
  pendingDelete: Ref | null;
  /** Id of the line whose route is being edited. */
  editing: number | null;
  /** Lift whose towers are being moved, and the tower picked up (null until one is clicked). */
  /** A click on an existing piste point while building a piste: choose to branch from it or move it. */
  pointChoice: { id: number; index: number; at: Point; locked: boolean } | null;
  editingRoute: { type: 'lift' | 'piste'; id: number; index: number | null } | null;
  /** Object waiting for the next map click to be moved there. */
  moving: Ref | null;
  notice: { title: string; text: string } | null;
  pickedMap: MapId;
  game: GameState | null;
  tool: Tool;
  liftKind: LiftKey;
  cannonKind: CannonKey;
  serviceKind: ServiceKey;
  plantKind: PlantKey;
  draft: Point[];
  selected: Ref | null;
  toast: Toast | null;
  running: boolean;
  speed: number;
  modal: Modal;
  layer: Layer;
  pick: (id: MapId) => void;
  start: (name?: string) => void;
  goHome: () => void;
  openSelect: () => void;
  openResort: (id: string) => string | null;
  requestDelete: (r?: Ref | null) => void;
  cancelDelete: () => void;
  closeNotice: () => void;
  warn: (title: string, text: string) => void;
  setTool: (t: Tool) => void;
  setKind: (
    patch: Partial<Pick<Store, 'liftKind' | 'cannonKind' | 'serviceKind' | 'plantKind'>>,
  ) => void;
  click: (p: Point) => void;
  undoPoint: () => void;
  cancelDraft: () => void;
  editSelectedLine: () => void;
  startMove: () => void;
  editSelectedRoute: () => void;
  removePickedPoint: () => void;
  branchFromChoice: () => void;
  moveFromChoice: () => void;
  closePointChoice: () => void;
  finishDraft: () => void;
  select: (r: Ref | null) => void;
  confirmDelete: () => void;
  renameSelected: (name: string) => void;
  say: (text: string) => void;
  toggleRun: () => void;
  setSpeed: (n: number) => void;
  tick: () => void;
  setBudget: (key: keyof Budgets, value: number) => void;
  setHours: (hours: OpeningHours) => void;
  drawCredit: () => void;
  buyNode: (id: string) => void;
  setModal: (m: Modal) => void;
  setLayer: (l: Layer) => void;
  saveNow: () => void;
  loadState: (g: GameState, id?: string) => void;
  reset: () => void;
}

let toastSeq = 0;
const fresh = {
  tool: 'select' as Tool,
  draft: [] as Point[],
  selected: null as Ref | null,
  toast: null as Toast | null,
  running: false,
  modal: null as Modal,
  layer: 'terrain' as Layer,
  editing: null as number | null,
  pointChoice: null as { id: number; index: number; at: Point; locked: boolean } | null,
  editingRoute: null as { type: 'lift' | 'piste'; id: number; index: number | null } | null,
  moving: null as Ref | null,
};
const milestoneName = (id: string) => MILESTONES.find((m) => m.id === id)?.name ?? id;

export const useGame = create<Store>((set, get) => {
  /** Applies a build result: commits state, reports credit draws and errors, selects the new object. */
  const commit = (r: Result, type: ObjectKind, label: string): boolean => {
    const s = get().game!;
    if (!r.ok) {
      if (type === 'cannon' || type === 'lift')
        set({
          notice: {
            title: COPY.notice[type === 'lift' ? 'liftTitle' : 'cannonTitle'],
            text: r.reason,
          },
        });
      else get().warn(COPY.notice.buildTitle, r.reason);
      return false;
    }
    const next = r.state;
    const drawn = next.creditDrawn - s.creditDrawn;
    const cost = s.funds - next.funds + drawn;
    set({ game: next, selected: { type, id: next.nextId - 1 }, draft: [] });
    get().say(
      COPY.toast.built(label, money(cost)) +
        (drawn > 0 ? ` · ${COPY.toast.credit(money(drawn))}` : ''),
    );
    persist(next);
    return true;
  };

  const persist = (g: GameState): boolean => {
    const id = get().resortId ?? newResortId();
    if (get().resortId === null) set({ resortId: id });
    return saveResort(id, g);
  };

  return {
    screen: 'home',
    resortId: null,
    pendingDelete: null,
    notice: null,
    pickedMap: 'hochgrat',
    game: null,
    ...fresh,
    speed: 1,
    liftKind: 'chair',
    cannonKind: 'fan',
    serviceKind: 'skiSchool',
    plantKind: 'hydro',
    pick: (id) => set({ pickedMap: id }),
    start: (name) => {
      const game = newGame(get().pickedMap),
        id = newResortId();
      set({ screen: 'game', game, resortId: id, ...fresh });
      persist(game);
      if (name) renameResort(id, name);
    },
    goHome: () => {
      const g = get().game;
      if (g) persist(g);
      set({ screen: 'home', game: null, resortId: null, ...fresh });
    },
    openSelect: () => set({ screen: 'select' }),
    openResort: (id) => {
      const r = loadResort(id);
      if (!r.ok) return r.error;
      get().loadState(r.state, id);
      return null;
    },
    requestDelete: (ref) => {
      const sel = ref ?? get().selected;
      if (sel) set({ pendingDelete: sel });
    },
    cancelDelete: () => set({ pendingDelete: null }),
    closeNotice: () => set({ notice: null }),
    warn: (title, text) => set({ notice: { title, text } }),
    reset: () => {
      const game = newGame(get().game!.mapId);
      set({ game, ...fresh });
      persist(game);
    },
    setTool: (tool) =>
      set({
        tool,
        draft: [],
        editing: null,
        editingRoute: null,
        moving: null,
        selected: tool === 'select' ? get().selected : null,
      }),
    setKind: (patch) => set(patch),
    say: (text) => set({ toast: { id: ++toastSeq, text } }),
    select: (selected) => set({ selected }),
    undoPoint: () => set({ draft: get().draft.slice(0, -1) }),
    cancelDraft: () => set({ draft: [], editing: null, editingRoute: null }),
    // Loads the selected pipe or line into the route tool; undo trims it, clicks extend it.
    startMove: () => {
      const sel = get().selected;
      if (sel && (sel.type === 'cannon' || sel.type === 'service' || sel.type === 'park'))
        set({ moving: sel, tool: 'select' });
    },
    editSelectedRoute: () => {
      const { game, selected } = get();
      if (!game || (selected?.type !== 'lift' && selected?.type !== 'piste')) return;
      const r =
        selected.type === 'lift'
          ? game.lifts.find((l) => l.id === selected.id)
          : game.pistes.find((x) => x.id === selected.id);
      if (!r) return;
      set({
        tool: 'select',
        draft: r.points,
        editingRoute: { type: selected.type, id: r.id, index: null },
      });
      get().say(COPY.toast.pickTower);
    },
    closePointChoice: () => set({ pointChoice: null }),
    branchFromChoice: () => {
      const c = get().pointChoice;
      if (c) set({ pointChoice: null, draft: [c.at] });
    },
    moveFromChoice: () => {
      const { game, pointChoice: c } = get();
      const piste = game?.pistes.find((x) => x.id === c?.id);
      if (!c || !piste || c.locked) return;
      set({
        pointChoice: null,
        tool: 'select',
        selected: { type: 'piste', id: piste.id },
        draft: piste.points,
        editingRoute: { type: 'piste', id: piste.id, index: c.index },
      });
      get().say(COPY.toast.placeTower);
    },
    removePickedPoint: () => {
      const { game, editingRoute: e } = get();
      if (!game || !e || e.index === null) return;
      const old = (e.type === 'lift' ? game.lifts : game.pistes).find((x) => x.id === e.id);
      if (!old) return get().cancelDraft();
      const pts = old.points.filter((_, i) => i !== e.index);
      const r = setRoutePoints(game, e.type, e.id, pts, getTerrain(game.mapId).field);
      if (!r.ok) get().warn(COPY.notice.towerTitle, r.reason);
      else {
        set({ game: r.state, draft: pts, editingRoute: { ...e, index: null } });
        persist(r.state);
        get().say(COPY.toast.pointRemoved);
      }
    },
    editSelectedLine: () => {
      const { game, selected } = get();
      const line = selected?.type === 'line' ? game?.lines.find((l) => l.id === selected.id) : null;
      if (!line) return;
      set({
        tool: line.kind === 'water' ? 'waterLine' : 'powerLine',
        draft: line.points,
        editing: line.id,
        selected: null,
      });
    },
    setModal: (modal) => set({ modal }),
    setLayer: (layer) => set({ layer }),

    click: (p) => {
      const { tool, game, moving, editingRoute } = get();
      if (!game) return;
      if (editingRoute) {
        const e = editingRoute;
        const old = (e.type === 'lift' ? game.lifts : game.pistes).find((x) => x.id === e.id);
        if (!old) return get().cancelDraft();
        const R = CONFIG.routeEdit;
        let pts: Point[];
        if (e.index === null) {
          const i = towerAt(old.points, p, R.pickReach);
          if (i >= 0) {
            if (e.type === 'piste' && pisteLocked(game, e.id, i)) {
              get().warn(COPY.notice.towerTitle, POINT_LOCKED);
              return;
            }
            set({ editingRoute: { ...e, index: i } });
            get().say(COPY.toast.placeTower);
            return;
          }
          if (distToPath(p, old.points) > R.insertReach) {
            // A click away from the route ends editing and clears the selection (and the blinking).
            set({ draft: [], editingRoute: null, selected: null });
            return;
          }
          pts = insertPoint(old.points, p);
        } else pts = old.points.map((q, i) => (i === e.index ? p : q));
        const r = setRoutePoints(game, e.type, e.id, pts, getTerrain(game.mapId).field);
        if (!r.ok) get().warn(COPY.notice.towerTitle, r.reason);
        else {
          set({ game: r.state, draft: pts, editingRoute: { ...e, index: null } });
          persist(r.state);
          get().say(COPY.toast.pickTower);
        }
        return;
      }
      if (
        moving &&
        (moving.type === 'cannon' || moving.type === 'service' || moving.type === 'park')
      ) {
        const r = moveObject(game, moving.type, moving.id, p);
        if (!r.ok) get().warn(COPY.notice.moveTitle, r.reason);
        else {
          set({ game: r.state, moving: null, selected: moving });
          persist(r.state);
          get().say(COPY.toast.moved);
        }
        return;
      }
      if (tool === 'piste' && get().draft.length === 0) {
        const hit = pistePointAt(game, p, CONFIG.routeEdit.pickReach);
        if (hit) {
          const at = game.pistes.find((x) => x.id === hit.id)!.points[hit.index]!;
          set({ pointChoice: { ...hit, at, locked: pisteLocked(game, hit.id, hit.index) } });
          return;
        }
      }
      if (ROUTE_TOOLS.includes(tool)) {
        const isLine = tool === 'waterLine' || tool === 'powerLine';
        const max = isLine
          ? CONFIG.utilityLine.maxPoints
          : tool === 'lift'
            ? CONFIG.liftSpan.maxPoints
            : CONFIG.piste.maxPoints;
        if (get().draft.length >= max) {
          get().warn(COPY.notice.routeTitle, COPY.notice.maxPoints(max));
          return;
        }
        if (
          tool === 'piste' &&
          get().draft.length === 0 &&
          !startsAtLift(game, getTerrain(game.mapId).field, p)
        ) {
          get().warn(COPY.notice.pisteTitle, PISTE_START);
          return;
        }
        if (isLine && get().draft.length === 0) {
          const kind = tool === 'waterLine' ? 'water' : 'power';
          if (findSource(game, kind, p) === null) {
            get().warn(COPY.notice.lineTitle, COPY.notice.lineStart(kind));
            return;
          }
        }
        if (tool === 'lift' && get().draft.length === 0 && !canStartLift(game, p)) {
          set({ notice: { title: COPY.notice.liftTitle, text: NO_POWER } });
          return;
        }
        if (tool === 'piste' && get().draft.length > 0) {
          const bad = pisteLegProblem(get().draft.at(-1)!, p, getTerrain(game.mapId).field);
          if (bad) {
            get().warn(COPY.notice.pisteTitle, bad);
            return;
          }
        }
        if (tool === 'lift' && get().draft.length > 0) {
          const bad = spanProblem(get().draft.at(-1)!, p, getTerrain(game.mapId).field);
          if (bad) {
            get().warn(COPY.notice.towerTitle, bad);
            return;
          }
        }
        set({ draft: [...get().draft, p] });
      } else if (tool === 'reservoir' || tool === 'substation' || tool === 'plant') {
        const kind = tool === 'plant' ? get().plantKind : tool;
        commit(buildSource(game, kind, p), 'source', COPY.utilities.sourceNames[kind]);
      } else if (tool === 'cannon') {
        const k = get().cannonKind;
        commit(
          buildCannon(game, k, p, `${CANNON_LABELS[k]} ${game.cannons.length + 1}`),
          'cannon',
          CANNON_LABELS[k],
        );
      } else if (tool === 'service') {
        const k = get().serviceKind,
          label = SERVICE_LABELS[k].label;
        commit(
          buildService(
            game,
            k,
            p,
            `${label} ${game.services.filter((x) => x.kind === k).length + 1}`,
          ),
          'service',
          label,
        );
      }
    },

    finishDraft: () => {
      const { tool, game, draft } = get();
      if (!game || !ROUTE_TOOLS.includes(tool)) return;
      if (draft.length < 2) {
        get().warn(COPY.notice.routeTitle, COPY.toast.needPoints);
        return;
      }
      if (tool === 'piste') {
        const name = `Piste ${game.pistes.length + 1}`;
        const r = buildPiste(game, getTerrain(game.mapId).field, draft, name);
        if (!r.ok) set({ notice: { title: COPY.notice.pisteTitle, text: r.reason } });
        else commit(r, 'piste', name);
      } else if (tool === 'waterLine' || tool === 'powerLine') {
        const kind = tool === 'waterLine' ? 'water' : 'power';
        const editing = get().editing;
        if (editing !== null) {
          const r = editLine(game, editing, draft);
          if (!r.ok) get().warn(COPY.notice.lineTitle, r.reason);
          else {
            set({
              game: r.state,
              draft: [],
              editing: null,
              selected: { type: 'line', id: editing },
            });
            persist(r.state);
            get().say(
              COPY.toast.updated(get().game!.lines.find((l) => l.id === editing)?.name ?? 'Line'),
            );
          }
          return;
        }
        commit(
          buildLine(game, kind, draft),
          'line',
          kind === 'water' ? 'Water pipe' : 'Power line',
        );
      } else {
        const k = get().liftKind,
          name = `${LIFT_LABELS[k]} ${game.lifts.filter((l) => l.kind === k).length + 1}`;
        commit(buildLift(game, k, draft, name, getTerrain(game.mapId).field), 'lift', name);
      }
    },

    confirmDelete: () => {
      const { game, pendingDelete: selected } = get();
      set({ pendingDelete: null });
      if (!game || !selected) return;
      const r = demolish(game, selected.type, selected.id);
      if (!r.ok) {
        get().warn(COPY.notice.actionTitle, r.reason);
        return;
      }
      const pools: Record<ObjectKind, { id: number; name?: string }[]> = {
        piste: game.pistes,
        lift: game.lifts,
        cannon: game.cannons,
        service: game.services,
        park: game.parks,
        source: game.sources,
        line: game.lines,
      };
      const name = pools[selected.type].find((x) => x.id === selected.id)?.name ?? selected.type;
      set({ game: r.state, selected: get().selected?.id === selected.id ? null : get().selected });
      get().say(COPY.toast.removed(name));
      persist(r.state);
    },
    renameSelected: (name) => {
      const { game, selected } = get();
      if (game && selected) set({ game: rename(game, selected, name) });
    },

    toggleRun: () => {
      const g = get().game!;
      if (!get().running && (!g.pistes.length || !g.lifts.length)) {
        get().warn(COPY.notice.openTitle, COPY.notice.needsBoth);
        return;
      }
      if (get().running) persist(g); // pausing saves the time of day too
      set({ running: !get().running });
    },
    setSpeed: (speed) => set({ speed }),
    // One clock step; a full day is settled at midnight. Randomness is injected here, at the edge of the UI.
    tick: () => {
      const g = get().game;
      if (!g) return;
      if (!g.pistes.length || !g.lifts.length) {
        set({ running: false });
        get().warn(COPY.notice.openTitle, COPY.notice.needsBoth);
        return;
      }
      const dh = (get().speed * CONFIG.speeds.hoursPerSecond * CONFIG.speeds.tickMs) / 1000;
      const hour = g.hour + dh;
      if (hour < 24) {
        set({ game: { ...g, hour } });
        return;
      }
      // Midnight: the day's economy is settled, then the clock carries on in the new day.
      const { state: stepped, result, newMilestones } = stepDay(g, Math.random);
      const state = { ...stepped, hour: hour - 24 };
      set({ game: state });
      persist(state);
      const sign = result.profit >= 0 ? '+' : '-';
      get().say(
        newMilestones.length
          ? `Milestone: ${milestoneName(newMilestones[0]!)} · +${newMilestones.length > 1 ? 'DP' : 'DP'}`
          : `Day ${result.day}: ${result.visitors.toLocaleString('en')} guests · ${sign}${money(Math.abs(result.profit))} · satisfaction ${Math.round(result.satisfaction)}/100`,
      );
    },

    setHours: (hours) => {
      const g = get().game;
      if (g) set({ game: { ...g, hours } });
    },
    setBudget: (key, value) => {
      const g = get().game;
      if (g) set({ game: { ...g, budgets: setBudget(g.budgets, key, value) } });
    },
    drawCredit: () => {
      const g = get().game!;
      const c = drawManual({ funds: g.funds, creditDrawn: g.creditDrawn });
      if (c.creditDrawn === g.creditDrawn) {
        get().warn(
          COPY.notice.creditTitle,
          'Recovery credit can only be drawn when cash is below €5.00m.',
        );
        return;
      }
      set({ game: { ...g, ...c } });
      get().say(COPY.toast.credit(money(c.creditDrawn - g.creditDrawn)));
    },
    buyNode: (id) => {
      const g = get().game!;
      const r = purchaseNode(g, id);
      if (!r.ok) {
        get().warn(COPY.notice.devTitle, r.reason);
        return;
      }
      set({ game: r.state });
      persist(r.state);
      get().say('Technology unlocked · new options added to construction tools.');
    },

    saveNow: () => {
      const g = get().game;
      if (g)
        get().say(persist(g) ? 'Resort saved.' : 'Could not save: browser storage is unavailable.');
    },
    loadState: (g, id) => {
      set({ screen: 'game', game: g, pickedMap: g.mapId, resortId: id ?? newResortId(), ...fresh });
      persist(g);
    },
  };
});

/** Cost preview of a utility line draft. */
export const lineCost = (tool: Tool, pts: Point[]): number =>
  utilityLineCost(tool === 'waterLine' ? 'water' : 'power', routeLengthKm(pts));
