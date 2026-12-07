import { COPY } from '@/content/copy';
import { moodLabel } from '@/lib/sim/weather';
import { satisfactionBreakdown } from '@/lib/sim/day';
import { useGame } from '@/store/game';

export function Satisfaction() {
  const g = useGame((s) => s.game)!;
  const terms = satisfactionBreakdown(g).filter(
    (t) => t.id !== 'base' && Math.abs(t.value) >= 0.05,
  );
  return (
    <section aria-label="Guest satisfaction">
      <div className="flex items-end justify-between">
        <strong className="text-3xl">{Math.round(g.satisfaction)}</strong>
        <span className="text-sm text-muted">/ 100 · {moodLabel(g.satisfaction)}</span>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {terms.map((t) => (
          <li key={t.id} className="flex justify-between">
            <span className="text-muted">{COPY.factors[t.id as keyof typeof COPY.factors]}</span>
            <span className={t.value >= 0 ? 'text-green' : 'text-danger'}>
              {t.value >= 0 ? '+' : '−'}
              {Math.abs(t.value).toFixed(1)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
