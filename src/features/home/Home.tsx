import { useRef, useState } from 'react';
import { COPY } from '@/content/copy';
import { getMap } from '@/content/mapLookup';
import { ConfirmModal } from '@/features/hud/ConfirmModal';
import { useGame } from '@/store/game';
import {
  NAME_MAX,
  deleteResort,
  importPlan,
  listResorts,
  newResortId,
  renameResort,
  saveResort,
} from '@/store/persist';

export function Home() {
  const { openSelect, openResort } = useGame();
  const [list, setList] = useState(listResorts);
  const [error, setError] = useState<string | null>(null);
  const [del, setDel] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const onImport = async (f: File | undefined) => {
    if (!f) return;
    const r = await importPlan(f);
    if (r.ok && saveResort(newResortId(), r.state)) {
      setError(null);
      setList(listResorts());
    } else setError(r.ok ? 'Could not save: browser storage is unavailable.' : r.error);
    if (file.current) file.current.value = '';
  };
  const btn =
    'rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice';
  return (
    <main className="h-full overflow-auto bg-bg p-5">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold">{COPY.home.title}</h1>
        <p className="mb-5 text-sm text-muted">{COPY.home.subtitle}</p>
        <div className="mb-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={openSelect}
            className={`${btn} bg-ice-strong px-6 py-3 text-base text-bg`}
          >
            {COPY.home.create}
          </button>
          <button
            type="button"
            onClick={() => file.current?.click()}
            className={`${btn} border border-ink/30 px-6 py-3 text-base hover:bg-panel-2`}
          >
            {COPY.home.import}
          </button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label={COPY.home.import}
            tabIndex={-1}
            onChange={(e) => void onImport(e.target.files?.[0])}
          />
        </div>
        {list.length === 0 && <p className="text-muted">{COPY.home.empty}</p>}
        <ul aria-label={COPY.home.subtitle} className="space-y-3">
          {list.map((e) => {
            const m = getMap(e.mapId);
            return (
              <li
                key={e.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-ink/20 bg-panel p-4"
              >
                <div>
                  <input
                    aria-label={`${COPY.home.nameLabel}: ${e.name ?? m?.name ?? e.mapId}`}
                    defaultValue={e.name ?? m?.name ?? e.mapId}
                    maxLength={NAME_MAX}
                    onBlur={(ev) => {
                      renameResort(e.id, ev.currentTarget.value);
                      setList(listResorts());
                    }}
                    onKeyDown={(ev) => ev.key === 'Enter' && ev.currentTarget.blur()}
                    className="mb-1 block rounded bg-transparent px-1 font-bold hover:bg-panel-2"
                  />
                  <span className="text-xs text-muted">
                    {m?.name} · {COPY.home.day} {e.day} · {new Date(e.updatedAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={`${btn} bg-ice-strong text-bg`}
                    onClick={() => setError(openResort(e.id))}
                  >
                    {COPY.home.open}
                  </button>
                  <button
                    type="button"
                    aria-label={`${COPY.home.delete} ${e.name ?? m?.name ?? e.mapId}`}
                    className={`${btn} border border-danger/60 text-danger`}
                    onClick={() => setDel(e.id)}
                  >
                    {COPY.home.delete}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        {error && (
          <p role="alert" className="mt-3 text-danger">
            {error}
          </p>
        )}
      </div>
      {del && (
        <ConfirmModal
          title={COPY.home.confirmDeleteTitle}
          body={COPY.home.confirmDeleteBody}
          yes={COPY.confirm.yes}
          onNo={() => setDel(null)}
          onYes={() => {
            deleteResort(del);
            setList(listResorts());
            setDel(null);
          }}
        />
      )}
    </main>
  );
}
