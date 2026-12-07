import { useEffect, useRef, useState } from 'react';
import { MAPS } from '@/content/maps';
import { COPY } from '@/content/copy';
import type { MapId } from '@/lib/config';
import { useGame } from '@/store/game';
import { NAME_MAX } from '@/store/persist';
import { drawPreview, mapIds } from './preview';

function Preview({ id }: { id: MapId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawPreview(ref.current, MAPS[id]!);
  }, [id]);
  return (
    <canvas ref={ref} width={320} height={180} className="block h-full w-full" aria-hidden="true" />
  );
}

export function MapSelect() {
  const { pickedMap, pick, start, goHome } = useGame();
  const [name, setName] = useState('');
  return (
    <main className="h-full overflow-auto bg-[radial-gradient(ellipse_at_50%_20%,rgba(55,105,129,.45),rgba(5,13,22,.96)_68%)] p-5">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-1 text-2xl font-bold">{COPY.mapSelect.title}</h1>
        <p className="mb-5 text-sm text-muted">{COPY.mapSelect.subtitle}</p>
        <div
          role="radiogroup"
          aria-label={COPY.mapSelect.title}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {mapIds(MAPS).map((id) => {
            const m = MAPS[id]!;
            const on = pickedMap === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => pick(id)}
                className={`overflow-hidden rounded-2xl border bg-panel text-left shadow-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice ${on ? 'border-ice-strong ring-2 ring-ice-strong' : 'border-white/10 hover:border-ice/50'}`}
              >
                <div className="aspect-video bg-panel-2">
                  <Preview id={id} />
                </div>
                <div className="p-4">
                  <strong className="block text-base">{m.name}</strong>
                  <span className="text-xs text-muted">{m.region}</span>
                  <p className="mt-2 text-sm text-ink/90">{m.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-panel-3 px-2 py-1">{m.altitude}</span>
                    <span className="rounded-full bg-panel-3 px-2 py-1">{m.difficulty}</span>
                  </div>
                  <p className="mt-2 text-xs text-muted">{m.challenge}</p>
                </div>
              </button>
            );
          })}
        </div>
        <div className="sticky bottom-0 -mx-5 mt-6 flex flex-wrap items-center gap-3 bg-bg/90 px-5 py-3 backdrop-blur">
          <label className="flex items-center gap-2 text-sm">
            {COPY.home.nameLabel}
            <input
              value={name}
              maxLength={NAME_MAX}
              placeholder={MAPS[pickedMap]?.name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-white/15 bg-panel-2 px-3 py-2"
            />
          </label>
          <button
            type="button"
            onClick={() => start(name)}
            className="rounded-xl bg-ice-strong px-6 py-3 font-semibold text-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            {COPY.mapSelect.start}
          </button>
          <button
            type="button"
            onClick={goHome}
            className="rounded-xl border border-ice-strong px-6 py-3 font-semibold text-ice focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            {COPY.home.back}
          </button>
        </div>
      </div>
    </main>
  );
}
