import { useEffect, useRef, useState } from 'react';
import { MAPS } from '@/content/maps';
import { getMap } from '@/content/mapLookup';
import { customId, parseCustomId } from '@/lib/terrain/generate';
import { COPY } from '@/content/copy';
import type { MapId } from '@/lib/config';
import { useGame } from '@/store/game';
import { NAME_MAX } from '@/store/persist';
import { drawPreview, mapIds } from './preview';

function Preview({ id }: { id: MapId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawPreview(ref.current, getMap(id)!);
  }, [id]);
  return (
    <canvas ref={ref} width={320} height={180} className="block h-full w-full" aria-hidden="true" />
  );
}

export function MapSelect() {
  const { pickedMap, pick, start, goHome } = useGame();
  const [name, setName] = useState('');
  const [custom, setCustom] = useState({ seed: 1, rugged: 60, forest: 40 });
  const customOn = parseCustomId(pickedMap) !== null;
  const change = (c: typeof custom) => {
    setCustom(c);
    pick(customId(c));
  };
  const slider = (key: 'rugged' | 'forest', label: string) => (
    <label className="mt-3 block text-sm">
      {label}: {custom[key]}%
      <input
        type="range"
        min={0}
        max={100}
        value={custom[key]}
        onChange={(e) => change({ ...custom, [key]: Number(e.target.value) })}
        className="mt-1 w-full accent-[#47b8dc]"
      />
    </label>
  );
  return (
    <main className="h-full overflow-auto bg-bg p-5">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-1 text-2xl font-bold">{COPY.mapSelect.title}</h1>
        <p className="mb-5 text-sm text-muted">{COPY.mapSelect.subtitle}</p>
        <div
          role="radiogroup"
          aria-label={COPY.mapSelect.title}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div
            className={`overflow-hidden rounded-2xl border bg-panel text-left shadow-lg ${customOn ? 'border-ice-strong ring-2 ring-ice-strong' : 'border-ink/20'}`}
          >
            <button
              type="button"
              role="radio"
              aria-checked={customOn}
              onClick={() => change(custom)}
              className="block w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
            >
              <div className="aspect-video bg-panel-2">
                <Preview id={customId(custom)} />
              </div>
              <div className="px-4 pt-4">
                <strong className="block text-base">{COPY.mapSelect.customTitle}</strong>
                <p className="mt-2 text-sm text-ink/90">{COPY.mapSelect.customText}</p>
              </div>
            </button>
            <div className="px-4 pb-4">
              {slider('rugged', COPY.mapSelect.rugged)}
              {slider('forest', COPY.mapSelect.forest)}
              <button
                type="button"
                onClick={() => change({ ...custom, seed: Math.floor(Math.random() * 1e6) })}
                className="mt-3 rounded-lg border border-ice-strong px-3 py-2 text-sm font-semibold text-ice"
              >
                {COPY.mapSelect.random} (#{custom.seed})
              </button>
            </div>
          </div>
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
                className={`overflow-hidden rounded-2xl border bg-panel text-left shadow-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice ${on ? 'border-ice-strong ring-2 ring-ice-strong' : 'border-ink/20 hover:border-ice/50'}`}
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
              placeholder={getMap(pickedMap)?.name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-ink/30 bg-panel-2 px-3 py-2"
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
