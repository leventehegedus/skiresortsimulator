import { CANNON_LABELS, DIFFICULTY_LABELS, LIFT_LABELS, SERVICE_LABELS } from '@/content/labels';
import { COPY } from '@/content/copy';
import { NAME_MAX } from '@/lib/build/select';
import {
  cannonConnected,
  liftConnected,
  offlineReasons,
  serviceWorks,
} from '@/lib/utilities/network';
import { money } from '@/lib/format';
import { useGame } from '@/store/game';

export function Inspector() {
  const {
    game,
    selected,
    renameSelected,
    requestDelete,
    editSelectedLine,
    editSelectedRoute,
    removePickedPoint,
    cancelDraft,
    editingRoute,
    startMove,
    moving,
  } = useGame();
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
      ({ name, cost } = x);
      name = (COPY.utilities.sourceNames as Record<string, string>)[name] ?? name;
      detail = `${x.kind === 'water' ? 'Water' : 'Power'} source · ${x.capacity.toLocaleString('en')} ${x.kind === 'water' ? 'm³' : 'kWh'}/day${x.builtIn ? ' · built in, cannot be removed' : ''}`;
      canDemolish = !x.builtIn;
      break;
    }
    case 'line': {
      const x = game.lines.find((y) => y.id === id);
      if (!x) return null;
      ({ cost } = x);
      name = x.name ?? (x.kind === 'water' ? 'Water pipe' : 'Power line');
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
          className="mt-1 w-full rounded-lg border border-ink/30 bg-panel-2 px-2 py-1.5 text-sm"
        />
      </div>
      <p className="text-sm">{detail}</p>
      {cost > 0 && <p className="text-xs text-muted">Built for {money(cost)}</p>}
      {offline && (
        <div
          role="status"
          className="space-y-1 rounded-lg bg-danger/10 px-2 py-1.5 text-xs text-danger"
        >
          <strong className="block">{COPY.inspector.offlineTitle}</strong>
          {(selected.type === 'lift' || selected.type === 'cannon' || selected.type === 'service'
            ? offlineReasons(game, selected.type, selected.id)
            : []
          ).map((r) => (
            <p key={r}>{r}</p>
          ))}
        </div>
      )}
      {(selected.type === 'cannon' || selected.type === 'service' || selected.type === 'park') && (
        <div className="space-y-1">
          <button
            type="button"
            onClick={startMove}
            className="mr-2 rounded-lg border border-ink/30 px-3 py-1.5 text-sm font-semibold hover:bg-panel-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
          >
            {COPY.inspector.move}
          </button>
          {moving && <p className="text-xs text-muted">{COPY.inspector.moving}</p>}
        </div>
      )}
      {(selected.type === 'lift' || selected.type === 'piste') &&
        (editingRoute?.id === selected.id ? (
          <div className="space-x-2">
            <button
              type="button"
              disabled={editingRoute.index === null}
              onClick={removePickedPoint}
              className="rounded-lg border border-ink/30 px-3 py-1.5 text-sm font-semibold hover:bg-panel-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice disabled:opacity-40"
            >
              {COPY.inspector.removePoint}
            </button>
            <button
              type="button"
              onClick={cancelDraft}
              className="rounded-lg border border-ink/30 px-3 py-1.5 text-sm font-semibold hover:bg-panel-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
            >
              {COPY.inspector.donePoints}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={editSelectedRoute}
            className="mr-2 rounded-lg border border-ink/30 px-3 py-1.5 text-sm font-semibold hover:bg-panel-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
          >
            {selected.type === 'lift' ? COPY.inspector.editTowers : COPY.inspector.editPoints}
          </button>
        ))}
      {selected.type === 'line' && (
        <button
          type="button"
          onClick={editSelectedLine}
          className="mr-2 rounded-lg border border-ink/30 px-3 py-1.5 text-sm font-semibold hover:bg-panel-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
        >
          {COPY.inspector.editRoute}
        </button>
      )}
      {canDemolish && (
        <button
          type="button"
          onClick={() => requestDelete()}
          className="rounded-lg border border-danger/60 px-3 py-1.5 text-sm font-semibold text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-danger"
        >
          {COPY.inspector.demolish}
        </button>
      )}
    </div>
  );
}
