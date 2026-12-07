import { COPY } from '@/content/copy';
import { DIFFICULTY_COLORS } from '@/content/labels';
import { liftCost } from '@/lib/build/costs';
import { pisteCost, rateRoute, routeLengthKm } from '@/lib/build/piste';
import { money } from '@/lib/format';
import { lineCost, useGame } from '@/store/game';
import { getTerrain } from '@/store/terrain';

export function DraftBox() {
  const { draft, tool, game, liftKind, undoPoint, finishDraft, cancelDraft } = useGame();
  if (
    !game ||
    draft.length === 0 ||
    (tool !== 'piste' && tool !== 'lift' && tool !== 'waterLine' && tool !== 'powerLine')
  )
    return null;
  const km = routeLengthKm(draft);
  const cost =
    tool === 'piste'
      ? pisteCost(km)
      : tool === 'lift'
        ? liftCost(liftKind, km)
        : lineCost(tool, draft);
  const mix = { blue: 0, red: 0, black: 0 };
  if (tool === 'piste' && draft.length > 1)
    for (const s of rateRoute(draft, getTerrain(game.mapId).field)) mix[s.difficulty] += s.length;
  const total = mix.blue + mix.red + mix.black;
  const b =
    'rounded-lg bg-panel-3 px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice';
  return (
    <div
      role="group"
      aria-label="Route draft"
      className="absolute left-1/2 top-3 z-10 w-[min(420px,92vw)] -translate-x-1/2 space-y-2 rounded-2xl border border-white/10 bg-panel/95 p-3 shadow-xl"
    >
      <div className="text-sm">
        {draft.length} points · {km.toFixed(2)} km · <strong>{money(cost)}</strong>
      </div>
      {total > 0 && (
        <div className="flex h-2 overflow-hidden rounded-full" aria-hidden="true">
          {(['blue', 'red', 'black'] as const).map((d) => (
            <span
              key={d}
              style={{ width: `${(mix[d] / total) * 100}%`, background: DIFFICULTY_COLORS[d] }}
            />
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <button type="button" className={b} onClick={undoPoint}>
          {COPY.draft.undo}
        </button>
        <button type="button" className={`${b} bg-ice-strong text-bg`} onClick={finishDraft}>
          {COPY.draft.finish}
        </button>
        <button type="button" className={b} onClick={cancelDraft}>
          {COPY.draft.cancel}
        </button>
      </div>
    </div>
  );
}
