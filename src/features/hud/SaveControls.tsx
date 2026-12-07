import { COPY } from '@/content/copy';
import { exportPlan } from '@/store/persist';
import { useGame } from '@/store/game';

const b =
  'rounded-lg bg-panel-3 px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice';

export function SaveControls() {
  const { game, saveNow, reset } = useGame();
  if (!game) return null;
  return (
    <section aria-label="Save and load" className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={b} onClick={saveNow}>
          Save
        </button>
        <button type="button" className={b} onClick={() => exportPlan(game)}>
          Export
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          if (window.confirm(COPY.save.confirmReset)) reset();
        }}
        className="w-full rounded-lg border border-danger/60 px-3 py-1.5 text-sm font-semibold text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-danger"
      >
        Reset resort
      </button>
      <p className="text-xs text-muted">{COPY.save.autosave}</p>
    </section>
  );
}
