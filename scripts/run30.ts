import { starterResort } from '../src/lib/sim/scenario';
import { stepDay } from '../src/lib/sim/day';
import { seededRng } from '../src/lib/util';
import { buildCannon } from '../src/lib/build/actions';

let s = starterResort();
const rng = seededRng(42);
console.log('day visitors revenue costs profit sat snow temp funds credit dp');
for (let i = 0; i < 30; i++) {
  if (i === 10) {
    const r = buildCannon(s, 'tower', { x: 3560, y: 4350 });
    if (r.ok) s = r.state;
  }
  if (i === 15) s = { ...s, budgets: { ...s.budgets, ticket: 80 } };
  const { state, result, newMilestones } = stepDay(s, rng);
  s = state;
  const f = (n: number) => Math.round(n).toString().padStart(8);
  console.log(
    String(result.day).padStart(3),
    f(result.visitors),
    f(result.revenue),
    f(result.costs),
    f(result.profit),
    result.satisfaction.toFixed(1).padStart(5),
    result.snowCm.toFixed(1).padStart(6),
    result.temp.toFixed(1).padStart(5),
    f(s.funds),
    f(s.creditDrawn),
    s.devPoints,
    newMilestones.join(','),
  );
}
