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
import { UTILITY_TOOLS, useGame, type Layer, type Tool } from '@/store/game';
import { snowCoverage } from '@/lib/progress/milestones';
import { balance } from '@/lib/utilities/network';
import type { PlantKey } from '@/lib/config';
import { Inspector } from './Inspector';

const row = (on: boolean, locked: boolean) =>
  `flex w-full items-start justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice ${on ? 'border-ice-strong bg-panel-3' : 'border-ink/20 bg-panel-2'} ${locked ? 'opacity-55' : 'hover:border-ice/50'}`;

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
      className="w-[340px] max-w-[88vw] shrink-0 space-y-4 overflow-y-auto border-r border-ink/20 bg-panel p-4"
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
        </section>
      )}
      {tool === 'piste' && (
        <BuiltList
          title={COPY.lists.pistes}
          type="piste"
          items={g.pistes.map((p) => ({
            id: p.id,
            name: p.name,
            meta: `${p.lengthKm.toFixed(1)} km · ${DIFFICULTY_LABELS[p.rating]}`,
          }))}
        />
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

      {tool === 'lift' && (
        <BuiltList
          title={COPY.lists.lifts}
          type="lift"
          items={g.lifts.map((l) => ({
            id: l.id,
            name: l.name,
            meta: `${LIFT_LABELS[l.kind]} · ${l.lengthKm.toFixed(1)} km`,
          }))}
        />
      )}

      {tool === 'cannon' && (
        <BuiltList
          title={COPY.lists.cannons}
          type="cannon"
          items={g.cannons.map((c) => ({
            id: c.id,
            name: c.name,
            meta: `${CANNON_LABELS[c.kind]} · range ${Math.round(c.radius * 10)} m`,
          }))}
        />
      )}
      {tool === 'service' && (
        <BuiltList
          title={COPY.lists.services}
          type="service"
          items={g.services.map((s) => ({
            id: s.id,
            name: s.name,
            meta: SERVICE_LABELS[s.kind].label,
          }))}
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

      {UTILITY_TOOLS.includes(tool) && <Utilities />}

      {tool === 'layers' && <LayersPane />}

      {tool === 'select' && <Inspector />}
    </aside>
  );
}

/** Built pistes or lifts: click to select on the map, button to delete (asks first). */
function BuiltList(props: {
  title: string;
  type: 'piste' | 'lift' | 'cannon' | 'service';
  items: { id: number; name: string; meta: string }[];
}) {
  const { selected, select, requestDelete } = useGame();
  return (
    <section aria-label={props.title} className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-wide text-muted">
          {props.title} ({props.items.length})
        </div>
        {selected?.type === props.type && (
          <button
            type="button"
            onClick={() => select(null)}
            className="rounded-lg border border-ink/30 px-2.5 py-1 text-xs font-semibold hover:bg-panel-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
          >
            {COPY.lists.cancel}
          </button>
        )}
      </div>
      {props.items.length === 0 && <p className="text-sm text-muted">{COPY.lists.none}</p>}
      <ul className="space-y-1">
        {props.items.map((it) => {
          const on = selected?.type === props.type && selected.id === it.id;
          return (
            <li key={it.id} className="flex gap-1">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => select({ type: props.type, id: it.id })}
                className={`${row(on, false)} flex-1`}
              >
                <span>
                  <strong className="block">{it.name}</strong>
                  <span className="text-xs text-muted">{it.meta}</span>
                </span>
              </button>
              <button
                type="button"
                aria-label={`${COPY.lists.del} ${it.name}`}
                onClick={() => requestDelete({ type: props.type, id: it.id })}
                className="rounded-xl border border-danger/60 px-3 text-sm font-semibold text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-danger"
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const SUBTOOLS = ['waterLine', 'powerLine', 'reservoir', 'substation', 'plant'] as const;

function Utilities() {
  const s = useGame();
  const g = s.game!;
  const b = balance(g);
  const u = CONFIG.utilities;
  const cost = (t: (typeof SUBTOOLS)[number]) =>
    t === 'reservoir'
      ? money(u.reservoir.cost)
      : t === 'substation'
        ? money(u.substation.cost)
        : null;
  return (
    <section className="space-y-4">
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl bg-panel-2 p-3 text-sm">
        <dt className="text-muted">Water demand</dt>
        <dd className="text-right">
          {Math.round(b.water)} / {b.waterSupply} m³
        </dd>
        <dt className="text-muted">Power demand</dt>
        <dd className="text-right">
          {Math.round(b.power)} / {Math.round(b.powerSupply)} kWh
        </dd>
      </dl>
      <div role="radiogroup" aria-label="Utility tool" className="grid grid-cols-2 gap-2">
        {SUBTOOLS.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={s.tool === t}
            onClick={() => s.setTool(t)}
            className={row(s.tool === t, false)}
          >
            <span>
              <strong className="block">{COPY.utilities.subtools[t]}</strong>
              {cost(t) && <span className="text-xs text-muted">{cost(t)}</span>}
            </span>
          </button>
        ))}
      </div>
      {s.tool === 'plant' && (
        <Pick<PlantKey>
          items={(Object.keys(u.plants) as PlantKey[]).map((k) => ({
            key: k,
            label: COPY.utilities.sourceNames[k],
            meta: `${u.plants[k].capacity.toLocaleString('en')} kWh · ${money(u.plants[k].cost)}`,
            unlock: u.plants[k].unlock,
          }))}
          value={s.plantKind}
          unlocked={g.unlocked}
          onPick={(k) => s.setKind({ plantKind: k })}
        />
      )}
      <p className="text-xs text-muted">
        Lines cost {money(CONFIG.utilityLine.minCost)} minimum,{' '}
        {money(CONFIG.utilityLine.perKmWater)} (water) or {money(CONFIG.utilityLine.perKmPower)}{' '}
        (power) per km.
      </p>
    </section>
  );
}

const LAYERS: Layer[] = [
  'terrain',
  'elevation',
  'slope',
  'aspect',
  'difficulty',
  'lifts',
  'snowmaking',
  'snowQuality',
  'services',
  'environment',
  'crowding',
  'water',
  'power',
];

function LayersPane() {
  const { layer, setLayer, game: g } = useGame();
  const b = balance(g!);
  return (
    <section className="space-y-3">
      <div role="radiogroup" aria-label="Map layer" className="grid grid-cols-2 gap-2">
        {LAYERS.map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={layer === l}
            onClick={() => setLayer(l)}
            className={row(layer === l, false)}
          >
            <strong>{COPY.layerNames[l]}</strong>
          </button>
        ))}
      </div>
      <div className="rounded-xl bg-panel-2 p-3 text-sm">
        <strong className="block">{COPY.layerNames[layer]}</strong>
        <span className="text-muted">{COPY.layerLegend[layer]}</span>
        {layer === 'water' && (
          <p className="mt-2">
            {Math.round(b.water)} / {b.waterSupply} m³ · {b.connectedWaterAssets}/{b.waterAssets}{' '}
            assets connected
          </p>
        )}
        {layer === 'power' && (
          <p className="mt-2">
            {Math.round(b.power)} / {Math.round(b.powerSupply)} kWh · {b.connectedPowerAssets}/
            {b.powerAssets} assets connected
          </p>
        )}
        {layer === 'snowmaking' && (
          <p className="mt-2">Coverage {snowCoverage(g!)}% of piste length</p>
        )}
        {layer === 'snowQuality' && (
          <p className="mt-2">Mountain snow {Math.round(g!.snowCm)} cm (valley to summit varies)</p>
        )}
        {layer === 'crowding' && (
          <p className="mt-2">Yesterday {Math.round(g!.prevCrowding)}% crowded</p>
        )}
      </div>
    </section>
  );
}
