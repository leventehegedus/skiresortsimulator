import { COPY } from '@/content/copy';
import { DIFFICULTY_COLORS } from '@/content/labels';
import { liftCost, price } from '@/lib/build/costs';
import { pisteCost, rateRoute, routeLengthKm } from '@/lib/build/piste';
import { money } from '@/lib/format';
import { lineCost, useGame } from '@/store/game';
import { getTerrain } from '@/store/terrain';

export function DraftBox() {
  const { draft, tool, game, liftKind, undoPoint, finishDraft, cancelDraft, editing } = useGame();
  if (
    !game ||
    draft.length === 0 ||
    (tool !== 'piste' && tool !== 'lift' && tool !== 'waterLine' && tool !== 'powerLine')
  )
    return null;
  const km = routeLengthKm(draft);
  const cost = price(
    tool === 'piste'
      ? pisteCost(km)
      : tool === 'lift'
        ? liftCost(liftKind, km)
        : lineCost(tool, draft),
  );
  const mix = { blue: 0, red: 0, black: 0 };
  if (tool === 'piste' && draft.length > 1)
    for (const s of rateRoute(draft, getTerrain(game.mapId).field)) mix[s.difficulty] += s.length;
  const total = mix.blue + mix.red + mix.black;
  const ready = draft.length >= 2;
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice';
  return (
    <div
      role="group"
      aria-label="Route draft"
      className="absolute left-1/2 top-[7rem] z-10 w-[min(420px,92vw)] -translate-x-1/2 space-y-2 rounded-2xl border border-ink/20 bg-panel/95 p-3 shadow-xl"
    >
      {editing !== null && <div className="text-xs text-muted">{COPY.draft.editing}</div>}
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
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={`${base} border border-ink/30 bg-panel-2 hover:bg-panel-3`}
          onClick={undoPoint}
        >
          <span aria-hidden="true">↶</span>
          {COPY.draft.undo}
        </button>
        <button
          type="button"
          className={`${base} text-danger hover:bg-panel-2`}
          onClick={cancelDraft}
        >
          <span aria-hidden="true">✕</span>
          {COPY.draft.cancel}
        </button>
        <button
          type="button"
          disabled={!ready}
          className={`${base} ml-auto bg-ice-strong px-6 text-bg shadow-lg hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none`}
          onClick={finishDraft}
        >
          <span aria-hidden="true">✓</span>
          {COPY.draft.finish}
        </button>
      </div>
    </div>
  );
}
