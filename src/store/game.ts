import { create } from 'zustand';
import { CANNON_LABELS, LIFT_LABELS, SERVICE_LABELS } from '@/content/labels';
import { COPY } from '@/content/copy';
import {
  buildCannon,
  buildLift,
  buildPiste,
  buildService,
  demolish,
  type ObjectKind,
  type Result,
} from '@/lib/build/actions';
import { rename, type Ref } from '@/lib/build/select';
import { CONFIG, type CannonKey, type LiftKey, type MapId, type ServiceKey } from '@/lib/config';
import { money } from '@/lib/format';
import { newGame } from '@/lib/state';
import type { GameState, Point } from '@/lib/types';
import { getTerrain } from './terrain';

export type Tool = 'select' | 'piste' | 'lift' | 'cannon' | 'service';
interface Toast {
  id: number;
  text: string;
}

interface Store {
  screen: 'select' | 'game';
  pickedMap: MapId;
  game: GameState | null;
  tool: Tool;
  liftKind: LiftKey;
  cannonKind: CannonKey;
  serviceKind: ServiceKey;
  draft: Point[];
  selected: Ref | null;
  toast: Toast | null;
  pick: (id: MapId) => void;
  start: () => void;
  backToSelect: () => void;
  setTool: (t: Tool) => void;
  setKind: (patch: Partial<Pick<Store, 'liftKind' | 'cannonKind' | 'serviceKind'>>) => void;
  click: (p: Point) => void;
  undoPoint: () => void;
  cancelDraft: () => void;
  finishDraft: () => void;
  select: (r: Ref | null) => void;
  demolishSelected: () => void;
  renameSelected: (name: string) => void;
  say: (text: string) => void;
}

let toastSeq = 0;
const ROUTE_TOOLS: Tool[] = ['piste', 'lift'];
export const useGame = create<Store>((set, get) => {
  /** Applies a build result: commits state, reports credit draws and errors, selects the new object. */
  const commit = (r: Result, type: ObjectKind, label: string): boolean => {
    const s = get().game!;
    if (!r.ok) {
      get().say(r.reason);
      return false;
    }
    const next = r.state;
    const cost = s.funds - next.funds + (next.creditDrawn - s.creditDrawn);
    set({ game: next, selected: { type, id: next.nextId - 1 }, draft: [] });
    const drawn = next.creditDrawn - s.creditDrawn;
    get().say(
      COPY.toast.built(label, money(cost)) +
        (drawn > 0 ? ` · ${COPY.toast.credit(money(drawn))}` : ''),
    );
    return true;
  };
  return {
    screen: 'select',
    pickedMap: 'hochgrat',
    game: null,
    tool: 'select',
    liftKind: 'chair',
    cannonKind: 'fan',
    serviceKind: 'skiSchool',
    draft: [],
    selected: null,
    toast: null,
    pick: (id) => set({ pickedMap: id }),
    start: () =>
      set({
        screen: 'game',
        game: newGame(get().pickedMap),
        tool: 'select',
        draft: [],
        selected: null,
        toast: null,
      }),
    // Changing mountain clears all state (confirmation is the caller's job).
    backToSelect: () =>
      set({ screen: 'select', game: null, draft: [], selected: null, toast: null, tool: 'select' }),
    setTool: (tool) =>
      set({ tool, draft: [], selected: tool === 'select' ? get().selected : null }),
    setKind: (patch) => set(patch),
    say: (text) => set({ toast: { id: ++toastSeq, text } }),
    select: (selected) => set({ selected }),
    undoPoint: () => set({ draft: get().draft.slice(0, -1) }),
    cancelDraft: () => set({ draft: [] }),
    click: (p) => {
      const { tool, game } = get();
      if (!game) return;
      if (ROUTE_TOOLS.includes(tool)) {
        if (get().draft.length >= CONFIG.piste.maxPoints) {
          get().say(`A route can have at most ${CONFIG.piste.maxPoints} points.`);
          return;
        }
        set({ draft: [...get().draft, p] });
      } else if (tool === 'cannon') {
        commit(
          buildCannon(
            game,
            get().cannonKind,
            p,
            `${CANNON_LABELS[get().cannonKind]} ${game.cannons.length + 1}`,
          ),
          'cannon',
          CANNON_LABELS[get().cannonKind],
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
        get().say(COPY.toast.needPoints);
        return;
      }
      if (tool === 'piste') {
        const name = `Piste ${game.pistes.length + 1}`;
        commit(buildPiste(game, getTerrain(game.mapId).field, draft, name), 'piste', name);
      } else {
        const k = get().liftKind,
          name = `${LIFT_LABELS[k]} ${game.lifts.filter((l) => l.kind === k).length + 1}`;
        commit(buildLift(game, k, draft, name), 'lift', name);
      }
      if (get().draft.length === 0) set({ tool: 'select' });
    },
    demolishSelected: () => {
      const { game, selected } = get();
      if (!game || !selected) return;
      const r = demolish(game, selected.type, selected.id);
      if (!r.ok) {
        get().say(r.reason);
        return;
      }
      const pool = {
        piste: game.pistes,
        lift: game.lifts,
        cannon: game.cannons,
        service: game.services,
        park: game.parks,
        source: game.sources,
        line: game.lines,
      }[selected.type] as { id: number; name?: string }[];
      const name = pool.find((x) => x.id === selected.id)?.name ?? selected.type;
      set({ game: r.state, selected: null });
      get().say(COPY.toast.removed(name));
    },
    renameSelected: (name) => {
      const { game, selected } = get();
      if (game && selected) set({ game: rename(game, selected, name) });
    },
  };
});
