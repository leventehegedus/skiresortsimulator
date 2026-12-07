import { COPY } from '@/content/copy';
import { DEV_NODES, MILESTONES } from '@/content/development';
import { CONFIG } from '@/lib/config';
import { money } from '@/lib/format';
import { milestoneProgress } from '@/lib/progress/milestones';
import { Modal } from '@/features/hud/Modal';
import { useGame } from '@/store/game';

const fmt = (n: number, unit: string) =>
  unit === '€' ? money(n) : Number.isInteger(n) ? n.toLocaleString('en') : n.toFixed(1);

export function DevModal() {
  const { game: g, setModal, buyNode } = useGame();
  if (!g) return null;
  const branches = [...new Set(DEV_NODES.map((n) => n.branch))];
  return (
    <Modal title={`${COPY.dev.title} · ${g.devPoints} DP`} onClose={() => setModal(null)} wide>
      <h3 className="mb-2 text-[11px] uppercase tracking-wide text-muted">
        {COPY.dev.milestones} · {g.earned.length} / {MILESTONES.length}
      </h3>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {MILESTONES.map((m) => {
          const done = g.earned.includes(m.id),
            p = milestoneProgress(m.id, g);
          return (
            <li
              key={m.id}
              className={`rounded-xl border p-3 text-sm ${done ? 'border-green/50 bg-panel-3' : 'border-white/10 bg-panel-2'}`}
            >
              <div className="flex justify-between gap-2">
                <strong>{m.name}</strong>
                <span className="text-ice">+{m.points * CONFIG.milestonePointsMult} DP</span>
              </div>
              <p className="text-xs text-muted">{m.desc}</p>
              <div className="mt-2 h-1.5 rounded-full bg-bg">
                <div
                  className="h-full rounded-full bg-green"
                  style={{ width: `${done ? 100 : (p.current / p.target) * 100}%` }}
                />
              </div>
              <p className="mt-1 text-xs">
                {done
                  ? 'Achieved'
                  : p.unit
                    ? `${fmt(p.current, p.unit)} / ${fmt(p.target, p.unit)} ${p.unit === '€' ? '' : p.unit}`
                    : 'Not yet'}
              </p>
            </li>
          );
        })}
      </ul>

      <h3 className="mb-2 mt-6 text-[11px] uppercase tracking-wide text-muted">{COPY.dev.tree}</h3>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {branches.map((branch) => (
          <section key={branch} aria-label={branch} className="space-y-2">
            <h4 className="font-semibold text-ice">{branch}</h4>
            {DEV_NODES.filter((n) => n.branch === branch).map((n) => {
              const has = g.unlocked.includes(n.id);
              const ready = n.requires.every((r) => g.unlocked.includes(r));
              const prereq = n.requires
                .map((r) => DEV_NODES.find((x) => x.id === r)?.name ?? r)
                .join(' + ');
              return (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3 text-sm ${has ? 'border-green/50 bg-panel-3' : 'border-white/10 bg-panel-2'} ${!has && !ready ? 'opacity-60' : ''}`}
                >
                  <div className="flex justify-between gap-2">
                    <strong>{n.name}</strong>
                    <span>{n.cost} DP</span>
                  </div>
                  <p className="text-xs text-muted">{n.desc}</p>
                  <p className="mt-1 text-xs text-green">{n.effect}</p>
                  {prereq && !has && <p className="text-xs text-amber">Requires: {prereq}</p>}
                  {has ? (
                    <p className="mt-1 text-xs font-semibold text-green">{COPY.dev.unlocked}</p>
                  ) : (
                    <button
                      type="button"
                      disabled={!ready || g.devPoints < n.cost}
                      onClick={() => buyNode(n.id)}
                      className="mt-2 rounded-lg bg-ice-strong px-3 py-1 text-xs font-semibold text-bg disabled:bg-panel-3 disabled:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
                    >
                      {COPY.dev.buy}
                    </button>
                  )}
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </Modal>
  );
}
