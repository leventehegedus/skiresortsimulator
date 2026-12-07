import { useRef } from 'react';
import { COPY } from '@/content/copy';
import { exportPlan, importPlan } from '@/store/persist';
import { useGame } from '@/store/game';

const b =
  'rounded-lg bg-panel-3 px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice';

export function SaveControls() {
  const { game, saveNow, loadSaved, loadState, reset, say } = useGame();
  const file = useRef<HTMLInputElement>(null);
  if (!game) return null;
  const onImport = async (f: File | undefined) => {
    if (!f) return;
    const r = await importPlan(f);
    if (r.ok) {
      loadState(r.state);
      say('Resort plan imported.');
    } else say(r.error);
    if (file.current) file.current.value = '';
  };
  return (
    <section aria-label="Save and load" className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={b} onClick={saveNow}>
          Save
        </button>
        <button
          type="button"
          className={b}
          onClick={() => {
            if (window.confirm(COPY.save.confirmLoad)) loadSaved();
          }}
        >
          Load
        </button>
        <button type="button" className={b} onClick={() => exportPlan(game)}>
          Export
        </button>
        <button type="button" className={b} onClick={() => file.current?.click()}>
          Import
        </button>
      </div>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="Import resort plan"
        tabIndex={-1}
        onChange={(e) => void onImport(e.target.files?.[0])}
      />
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
