import { getMap } from '@/content/mapLookup';
import { COPY } from '@/content/copy';
import { CONFIG } from '@/lib/config';
import { money } from '@/lib/format';
import { formatDate, formatHour, operation } from '@/lib/sim/clock';
import { useGame } from '@/store/game';

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="flex shrink-0 flex-col leading-tight">
    <span className="text-[11px] uppercase tracking-wide text-muted">{label}</span>
    <strong className="text-xs">{value}</strong>
  </div>
);
const btn =
  'shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice';

export function TopBar() {
  const { game: g, running, speed, toggleRun, setSpeed, setModal, goHome } = useGame();
  if (!g) return null;
  const map = getMap(g.mapId)!;
  const op = operation(g);
  const statusText = op.open ? COPY.hud.open : COPY.hud.closed[op.reason ?? 'hours'];
  const pisteKm = g.pistes.reduce((a, p) => a + p.lengthKm, 0);
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 overflow-x-auto text-xs border-b border-ink/20 bg-panel px-4">
      <button
        type="button"
        onClick={goHome}
        className={`${btn} border border-ink/30 hover:bg-panel-2`}
      >
        ← {COPY.home.myResorts}
      </button>
      <div className="shrink-0">
        <div className="text-sm font-bold text-ice">Alpine Architect</div>
        <div className="text-[11px] text-muted">
          {map.name} · {map.region}
        </div>
      </div>
      <div
        className="flex min-w-[110px] shrink-0 flex-col gap-1"
        role="img"
        aria-label={`${COPY.hud.rating} ${Math.round(g.satisfaction)} of 100`}
      >
        <span className="text-[11px] uppercase tracking-wide text-muted">
          {COPY.hud.rating} {Math.round(g.satisfaction)}
        </span>
        <div className="h-1.5 rounded-full bg-panel-3">
          <div className="h-full rounded-full bg-green" style={{ width: `${g.satisfaction}%` }} />
        </div>
      </div>
      <Stat
        label={`${COPY.hud.day} ${g.day}`}
        value={`${formatDate(g.day)} · ${formatHour(g.hour)}`}
      />
      <Stat label={COPY.hud.lifts_status} value={statusText} />
      <Stat label={COPY.hud.funds} value={money(g.funds)} />
      <Stat label={COPY.hud.pisteKm} value={`${pisteKm.toFixed(1)} km`} />
      <Stat label={COPY.hud.lifts} value={String(g.lifts.length)} />
      <Stat label={COPY.hud.dp} value={String(g.devPoints)} />
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <button type="button" className={`${btn} bg-panel-3`} onClick={() => setModal('finance')}>
          Budget &amp; pricing
        </button>
        <button type="button" className={`${btn} bg-panel-3`} onClick={() => setModal('dev')}>
          Development
        </button>
        <div
          role="radiogroup"
          aria-label="Simulation speed"
          className="flex overflow-hidden rounded-lg bg-panel-3"
        >
          {CONFIG.speeds.options.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={speed === n}
              onClick={() => setSpeed(n)}
              className={`px-2 py-1.5 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice ${speed === n ? 'bg-ice-strong text-bg' : ''}`}
            >
              {n}×
            </button>
          ))}
        </div>
        <button type="button" className={`${btn} bg-ice-strong text-bg`} onClick={toggleRun}>
          {running ? 'Pause' : 'Start simulation'}
        </button>
      </div>
    </header>
  );
}
