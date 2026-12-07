import { CANNON_LABELS, DIFFICULTY_LABELS, LIFT_LABELS, SERVICE_LABELS } from '@/content/labels';
import { COPY } from '@/content/copy';
import { NAME_MAX } from '@/lib/build/select';
import { cannonConnected, liftConnected, serviceWorks } from '@/lib/utilities/network';
import { money } from '@/lib/format';
import { useGame } from '@/store/game';

export function Inspector() {
  const { game, selected, renameSelected, demolishSelected } = useGame();
  if (!game || !selected) return <p className="text-sm text-muted">{COPY.inspector.none}</p>;
  const id = selected.id;
  let canDemolish = true,
    name = '',
    detail = '',
    cost = 0,
    offline = false,
    renamable = true;
  switch (selected.type) {
    case 'piste': {
      const p = game.pistes.find((x) => x.id === id);
      if (!p) return null;
      ({ name, cost } = p);
      detail = `${p.lengthKm.toFixed(2)} km · ${DIFFICULTY_LABELS[p.rating]}`;
      break;
    }
    case 'lift': {
      const l = game.lifts.find((x) => x.id === id);
      if (!l) return null;
      ({ name, cost } = l);
      detail = `${LIFT_LABELS[l.kind]} · ${l.lengthKm.toFixed(2)} km · ${l.capacity.toLocaleString('en')}/h`;
      offline = !liftConnected(game, l);
      break;
    }
    case 'cannon': {
      const c = game.cannons.find((x) => x.id === id);
      if (!c) return null;
      ({ name, cost } = c);
      detail = `${CANNON_LABELS[c.kind]} · range ${Math.round(c.radius * 10)} m`;
      offline = !(cannonConnected(game, c, 'water') && cannonConnected(game, c, 'power'));
      break;
    }
    case 'service': {
      const s = game.services.find((x) => x.id === id);
      if (!s) return null;
      ({ name, cost } = s);
      detail = SERVICE_LABELS[s.kind].label;
      offline = !serviceWorks(game, s);
      break;
    }
    case 'source': {
      const x = game.sources.find((y) => y.id === id);
      if (!x) return null;
      renamable = false;
      ({ name, cost } = x);
      detail = `${x.kind === 'water' ? 'Water' : 'Power'} source · ${x.capacity.toLocaleString('en')} ${x.kind === 'water' ? 'm³' : 'kWh'}/day${x.builtIn ? ' · built in, cannot be removed' : ''}`;
      canDemolish = !x.builtIn;
      break;
    }
    case 'line': {
      const x = game.lines.find((y) => y.id === id);
      if (!x) return null;
      renamable = false;
      ({ cost } = x);
      name = x.kind === 'water' ? 'Water pipe' : 'Power line';
      detail = `${x.lengthKm.toFixed(2)} km`;
      break;
    }
    default:
      renamable = false;
      name = selected.type;
  }
  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="obj-name" className="text-[11px] uppercase tracking-wide text-muted">
          {COPY.inspector.rename}
        </label>
        <input
          id="obj-name"
          key={`${selected.type}-${id}`}
          defaultValue={name}
          maxLength={NAME_MAX}
          disabled={!renamable}
          onBlur={(e) => renameSelected(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
          }}
          className="mt-1 w-full rounded-lg border border-white/15 bg-panel-2 px-2 py-1.5 text-sm"
        />
      </div>
      <p className="text-sm">{detail}</p>
      {cost > 0 && <p className="text-xs text-muted">Built for {money(cost)}</p>}
      {offline && (
        <p
          role="status"
          className="rounded-lg bg-[rgba(237,140,131,.16)] px-2 py-1.5 text-xs text-danger"
        >
          {COPY.inspector.offline}
        </p>
      )}
      {canDemolish && (
        <button
          type="button"
          onClick={demolishSelected}
          className="rounded-lg border border-danger/60 px-3 py-1.5 text-sm font-semibold text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-danger"
        >
          {COPY.inspector.demolish}
        </button>
      )}
      <p className="text-xs text-muted">{COPY.inspector.demolishNote}</p>
    </div>
  );
}
