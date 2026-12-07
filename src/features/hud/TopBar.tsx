import { MAPS } from '@/content/maps';
import { COPY } from '@/content/copy';
import { money } from '@/lib/format';
import { useGame } from '@/store/game';

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col leading-tight">
    <span className="text-[11px] uppercase tracking-wide text-muted">{label}</span>
    <strong className="text-sm">{value}</strong>
  </div>
);

export function TopBar() {
  const g = useGame((s) => s.game)!;
  const map = MAPS[g.mapId]!;
  const pisteKm = g.pistes.reduce((a, p) => a + p.lengthKm, 0);
  return (
    <header className="flex h-14 shrink-0 items-center gap-5 overflow-x-auto border-b border-white/10 bg-panel px-4">
      <div className="shrink-0">
        <div className="text-sm font-bold text-ice">Alpine Architect</div>
        <div className="text-[11px] text-muted">
          {map.name} · {map.region}
        </div>
      </div>
      <div
        className="flex min-w-[110px] shrink-0 flex-col gap-1"
        aria-label={`${COPY.hud.rating} ${Math.round(g.satisfaction)} of 100`}
      >
        <span className="text-[11px] uppercase tracking-wide text-muted">{COPY.hud.rating}</span>
        <div className="h-1.5 rounded-full bg-panel-3">
          <div className="h-full rounded-full bg-green" style={{ width: `${g.satisfaction}%` }} />
        </div>
      </div>
      <Stat label={COPY.hud.day} value={String(g.day)} />
      <Stat label={COPY.hud.funds} value={money(g.funds)} />
      <Stat label={COPY.hud.pisteKm} value={`${pisteKm.toFixed(1)} km`} />
      <Stat label={COPY.hud.lifts} value={String(g.lifts.length)} />
      <Stat label={COPY.hud.dp} value={String(g.devPoints)} />
    </header>
  );
}
