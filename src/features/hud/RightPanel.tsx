import { COPY } from '@/content/copy';
import { DIFFICULTY_COLORS, DIFFICULTY_LABELS } from '@/content/labels';
import { useGame } from '@/store/game';
import { Inspector } from './Inspector';
import { SaveControls } from './SaveControls';
import { Satisfaction } from './Satisfaction';

export function RightPanel({ open }: { open: boolean }) {
  const g = useGame((s) => s.game)!;
  const counts: [string, number][] = [
    ['Pistes', g.pistes.length],
    ['Lifts', g.lifts.length],
    ['Snow cannons', g.cannons.length],
    ['Services', g.services.length],
  ];
  return (
    <aside
      aria-label={COPY.inspector.title}
      className={`${open ? 'fixed bottom-0 right-0 top-14 z-40 block' : 'hidden'} w-[286px] shrink-0 space-y-5 overflow-y-auto border-l border-white/10 bg-panel p-4 min-[1050px]:static min-[1050px]:block`}
    >
      <h2 className="text-lg font-bold">{COPY.inspector.title}</h2>
      <Satisfaction />
      <section>
        <h3 className="mb-2 text-[11px] uppercase tracking-wide text-muted">Infrastructure</h3>
        <dl className="grid grid-cols-2 gap-y-1 text-sm">
          {counts.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section>
        <h3 className="mb-2 text-[11px] uppercase tracking-wide text-muted">Selected object</h3>
        <Inspector />
      </section>
      <section>
        <h3 className="mb-2 text-[11px] uppercase tracking-wide text-muted">Legend</h3>
        {(['blue', 'red', 'black'] as const).map((d) => (
          <div key={d} className="flex items-center gap-2 text-sm">
            <span className="h-3 w-3 rounded-full" style={{ background: DIFFICULTY_COLORS[d] }} />
            {DIFFICULTY_LABELS[d]}
          </div>
        ))}
      </section>
      <section>
        <h3 className="mb-2 text-[11px] uppercase tracking-wide text-muted">Resort plan</h3>
        <SaveControls />
      </section>
    </aside>
  );
}
