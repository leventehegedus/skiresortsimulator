import {
  CANNON_LABELS,
  DIFFICULTY_COLORS,
  DIFFICULTY_LABELS,
  LIFT_LABELS,
  SERVICE_LABELS,
} from '@/content/labels';
import { COPY } from '@/content/copy';
import { cannonRadius, isUnlocked } from '@/lib/build/costs';
import { CONFIG, type CannonKey, type LiftKey, type ServiceKey } from '@/lib/config';
import { money } from '@/lib/format';
import { useGame, type Tool } from '@/store/game';
import { Inspector } from './Inspector';

const row = (on: boolean, locked: boolean) =>
  `flex w-full items-start justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice ${on ? 'border-ice-strong bg-panel-3' : 'border-white/10 bg-panel-2'} ${locked ? 'opacity-55' : 'hover:border-ice/50'}`;

function Pick<K extends string>(props: {
  items: { key: K; label: string; meta: string; unlock: string | null }[];
  value: K;
  unlocked: readonly string[];
  onPick: (k: K) => void;
}) {
  return (
    <div role="radiogroup" className="space-y-2">
      {props.items.map((it) => {
        const ok = isUnlocked(it.unlock, props.unlocked);
        return (
          <button
            key={it.key}
            type="button"
            role="radio"
            aria-checked={props.value === it.key}
            aria-disabled={!ok}
            onClick={() => ok && props.onPick(it.key)}
            className={row(props.value === it.key, !ok)}
          >
            <span>
              <strong className="block">{it.label}</strong>
              <span className="text-xs text-muted">{it.meta}</span>
            </span>
            {!ok && <span className="text-xs text-amber">Locked</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Drawer() {
  const s = useGame();
  const g = s.game!;
  const tool: Tool = s.tool;
  const hint = COPY.tools[tool].hint;
  return (
    <aside
      aria-label={COPY.tools[tool].label}
      className="w-[340px] max-w-[88vw] shrink-0 space-y-4 overflow-y-auto border-r border-white/10 bg-panel p-4"
    >
      <header>
        <h2 className="text-lg font-bold">{COPY.tools[tool].label}</h2>
        <p className="mt-1 text-sm text-muted">{hint}</p>
      </header>

      {tool === 'piste' && (
        <section className="space-y-2">
          <div className="text-[11px] uppercase tracking-wide text-muted">Rating</div>
          {(['blue', 'red', 'black'] as const).map((d) => (
            <div key={d} className="flex items-center gap-2 text-sm">
              <span className="h-3 w-3 rounded-full" style={{ background: DIFFICULTY_COLORS[d] }} />
              {DIFFICULTY_LABELS[d]}
            </div>
          ))}
          <p className="text-xs text-muted">
            Cost: {money(CONFIG.piste.minCost)} minimum, {money(CONFIG.piste.perKm)} per km.
          </p>
          <div className="text-[11px] uppercase tracking-wide text-muted">
            Pistes ({g.pistes.length})
          </div>
          <ul className="space-y-1 text-sm">
            {g.pistes.map((p) => (
              <li key={p.id}>
                {p.name} · {p.lengthKm.toFixed(1)} km · {p.rating}
              </li>
            ))}
          </ul>
        </section>
      )}

      {tool === 'lift' && (
        <Pick<LiftKey>
          items={(Object.keys(CONFIG.lifts) as LiftKey[]).map((k) => ({
            key: k,
            label: LIFT_LABELS[k],
            meta: `${CONFIG.lifts[k].capacity.toLocaleString('en')}/h · ${money(CONFIG.lifts[k].base)} + ${money(CONFIG.lifts[k].perKm)}/km`,
            unlock: CONFIG.lifts[k].unlock,
          }))}
          value={s.liftKind}
          unlocked={g.unlocked}
          onPick={(k) => s.setKind({ liftKind: k })}
        />
      )}

      {tool === 'cannon' && (
        <Pick<CannonKey>
          items={(['fan', 'lance', 'tower'] as CannonKey[]).map((k) => ({
            key: k,
            label: CANNON_LABELS[k],
            meta: `${money(CONFIG.cannons[k].cost)} · range ${Math.round(cannonRadius(k, g.unlocked) * 10)} m`,
            unlock: null,
          }))}
          value={s.cannonKind}
          unlocked={g.unlocked}
          onPick={(k) => s.setKind({ cannonKind: k })}
        />
      )}

      {tool === 'service' && (
        <Pick<ServiceKey>
          items={(Object.keys(CONFIG.services) as ServiceKey[]).map((k) => ({
            key: k,
            label: SERVICE_LABELS[k].label,
            meta: `${money(CONFIG.services[k].cost)} · ${money(CONFIG.services[k].daily)}/day`,
            unlock: CONFIG.services[k].unlock,
          }))}
          value={s.serviceKind}
          unlocked={g.unlocked}
          onPick={(k) => s.setKind({ serviceKind: k })}
        />
      )}

      {tool === 'select' && <Inspector />}
    </aside>
  );
}
