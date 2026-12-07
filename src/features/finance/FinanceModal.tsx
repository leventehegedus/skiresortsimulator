import { COPY } from '@/content/copy';
import { CONFIG } from '@/lib/config';
import { money } from '@/lib/format';
import { creditAvailable } from '@/lib/sim/credit';
import { constructionCosts } from '@/lib/sim/construction';
import { formatHour, openingHours } from '@/lib/sim/clock';
import { dayOutcome } from '@/lib/sim/day';
import type { Budgets } from '@/lib/types';
import { Modal } from '@/features/hud/Modal';
import { useGame } from '@/store/game';

const KEYS = Object.keys(CONFIG.budgets.defaults) as (keyof Budgets)[];

export function FinanceModal() {
  const { game: g, setBudget, setHours, drawCredit, setModal } = useGame();
  if (!g) return null;
  const { open, close } = openingHours(g);
  const o = dayOutcome(g, g.weather, g.satisfaction);
  const rev = Object.entries(o.revenue).filter(([k, v]) => k !== 'total' && v > 0) as [
    keyof typeof COPY.finance.revenue,
    number,
  ][];
  const cost = Object.entries(o.costs).filter(([k, v]) => k !== 'total' && v > 0) as [
    keyof typeof COPY.finance.costs,
    number,
  ][];
  const costs = constructionCosts(g);
  const last = g.history.slice(-8).reverse();
  return (
    <Modal title={COPY.finance.title} onClose={() => setModal(null)}>
      <div className="grid gap-5 md:grid-cols-2">
        <section aria-label="Summary" className="space-y-3">
          <dl className="grid grid-cols-2 gap-y-1 rounded-xl bg-panel-2 p-3 text-sm">
            <dt className="text-muted">Funds</dt>
            <dd className="text-right font-semibold">{money(g.funds)}</dd>
            <dt className="text-muted">Credit drawn</dt>
            <dd className="text-right">{money(g.creditDrawn)}</dd>
            <dt className="text-muted">Credit available</dt>
            <dd className="text-right">{money(creditAvailable(g))}</dd>
          </dl>
          <button
            type="button"
            onClick={drawCredit}
            className="rounded-lg bg-panel-3 px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
          >
            Draw recovery credit
          </button>
          <p className="text-xs text-muted">
            Interest-free. Drawn manually only when cash is below {money(CONFIG.credit.manualFloor)}
            ; 8% of each profitable day repays it.
          </p>
          <h3 className="pt-2 text-[11px] uppercase tracking-wide text-muted">
            Forecast for today
          </h3>
          <table className="w-full text-sm">
            <caption className="sr-only">Daily ledger forecast</caption>
            <tbody>
              {rev.map(([k, v]) => (
                <tr key={k}>
                  <th scope="row" className="py-0.5 text-left font-normal text-muted">
                    {COPY.finance.revenue[k]}
                  </th>
                  <td className="text-right text-green">+{money(v)}</td>
                </tr>
              ))}
              {cost.map(([k, v]) => (
                <tr key={k}>
                  <th scope="row" className="py-0.5 text-left font-normal text-muted">
                    {COPY.finance.costs[k]}
                  </th>
                  <td className="text-right text-danger">−{money(v)}</td>
                </tr>
              ))}
              <tr className="border-t border-ink/20">
                <th scope="row" className="pt-1 text-left">
                  Expected profit
                </th>
                <td
                  className={`pt-1 text-right font-bold ${o.profit >= 0 ? 'text-green' : 'text-danger'}`}
                >
                  {money(o.profit)}
                </td>
              </tr>
            </tbody>
          </table>
          <p className="text-xs text-muted">
            {o.visitors.toLocaleString('en')} guests · queue {o.queueMin.toFixed(0)} min · crowding{' '}
            {o.crowding.toFixed(0)}%
          </p>
        </section>

        <section aria-label="Budgets" className="space-y-3">
          <div className="rounded-xl bg-panel-2 p-3">
            <h3 className="mb-2 text-sm font-semibold">{COPY.hud.openingHours}</h3>
            <label htmlFor="h-open" className="flex justify-between text-sm">
              <span>{COPY.hud.openFrom}</span>
              <strong>{formatHour(open)}</strong>
            </label>
            <input
              id="h-open"
              type="range"
              min={0}
              max={14}
              step={0.5}
              value={g.hours.open}
              onChange={(e) => setHours({ ...g.hours, open: Number(e.target.value) })}
              className="w-full accent-[#47b8dc]"
            />
            <label htmlFor="h-close" className="mt-2 flex justify-between text-sm">
              <span>{COPY.hud.closesAt}</span>
              <strong>{formatHour(close)}</strong>
            </label>
            <input
              id="h-close"
              type="range"
              min={12}
              max={24}
              step={0.5}
              disabled={g.hours.close === null}
              value={close}
              onChange={(e) => setHours({ ...g.hours, close: Number(e.target.value) })}
              className="w-full accent-[#47b8dc] disabled:opacity-40"
            />
            <label className="mt-1 flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={g.hours.close === null}
                onChange={(e) =>
                  setHours({
                    ...g.hours,
                    close: e.target.checked ? null : Math.round(close * 2) / 2,
                  })
                }
              />
              {COPY.hud.autoClose}
            </label>
            <p className="mt-2 text-xs text-muted">{COPY.hud.hoursNote}</p>
          </div>
          {KEYS.map((k) => {
            const [lo, hi] = CONFIG.budgets.ranges[k]!;
            return (
              <div key={k}>
                <label htmlFor={`b-${k}`} className="flex justify-between text-sm">
                  <span>{COPY.finance.sliders[k]}</span>
                  <strong>{g.budgets[k]}</strong>
                </label>
                <input
                  id={`b-${k}`}
                  type="range"
                  min={lo}
                  max={hi}
                  step={k === 'marketing' ? CONFIG.budgets.marketingStep : 1}
                  value={g.budgets[k]}
                  onChange={(e) => setBudget(k, Number(e.target.value))}
                  className="w-full accent-[#47b8dc]"
                />
              </div>
            );
          })}
        </section>
      </div>

      <section aria-label={COPY.construction.title} className="mt-5">
        <h3 className="mb-1 text-[11px] uppercase tracking-wide text-muted">
          {COPY.construction.title}
        </h3>
        {CONFIG.freeBuilding && <p className="mb-2 text-xs text-muted">{COPY.construction.free}</p>}
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-1 font-normal">&nbsp;</th>
              <th className="py-1 text-right font-normal">{COPY.construction.paid}</th>
              <th className="py-1 text-right font-normal">{COPY.construction.list}</th>
            </tr>
          </thead>
          <tbody>
            {costs.map((c) => (
              <tr key={c.category} className="border-t border-ink/10 align-top">
                <td className="py-1.5">
                  <details>
                    <summary className="cursor-pointer">
                      {COPY.construction.categories[c.category]} ({c.items.length})
                    </summary>
                    <ul className="mt-1 space-y-0.5 pl-4 text-xs text-muted">
                      {c.items.map((i, n) => (
                        <li key={n} className="flex justify-between gap-3">
                          <span>{i.name}</span>
                          <span>{money(i.list)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </td>
                <td className="py-1.5 text-right">{money(c.paid)}</td>
                <td className="py-1.5 text-right">{money(c.list)}</td>
              </tr>
            ))}
            <tr className="border-t border-ink/30 font-semibold">
              <td className="py-1.5">Total</td>
              <td className="py-1.5 text-right">{money(costs.reduce((a, c) => a + c.paid, 0))}</td>
              <td className="py-1.5 text-right">{money(costs.reduce((a, c) => a + c.list, 0))}</td>
            </tr>
          </tbody>
        </table>
      </section>
      <h3 className="mb-1 mt-5 text-[11px] uppercase tracking-wide text-muted">Last 8 results</h3>
      {last.length === 0 ? (
        <p className="text-sm text-muted">No days played yet.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th scope="col">Day</th>
              <th scope="col">Guests</th>
              <th scope="col">Revenue</th>
              <th scope="col">Costs</th>
              <th scope="col">Profit</th>
              <th scope="col">Rating</th>
            </tr>
          </thead>
          <tbody>
            {last.map((r) => (
              <tr key={r.day}>
                <td>{r.day}</td>
                <td>{r.visitors.toLocaleString('en')}</td>
                <td>{money(r.revenue)}</td>
                <td>{money(r.costs)}</td>
                <td className={r.profit >= 0 ? 'text-green' : 'text-danger'}>{money(r.profit)}</td>
                <td>{Math.round(r.satisfaction)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Modal>
  );
}
