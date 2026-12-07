import { describe, expect, test } from 'vitest';
import { MILESTONES, DEV_NODES } from '@/content/development';
import { CONFIG } from '../config';
import { starterResort } from '../sim/scenario';
import { stepDay, satisfactionBreakdown } from '../sim/day';
import { baseSatisfaction, satisfactionTerms } from '../sim/satisfaction';
import { seededRng } from '../util';
import { purchaseNode } from './devtree';
import { evaluateMilestones, milestoneProgress } from './milestones';

describe('development tree', () => {
  test('27 nodes, 85 DP; purchase rules', () => {
    expect(DEV_NODES).toHaveLength(27);
    expect(DEV_NODES.reduce((a, n) => a + n.cost, 0)).toBe(85);
    const s = { ...starterResort(), unlocked: [], devPoints: 3 };
    expect(purchaseNode(s, 'mountain_dining').ok).toBe(false); // prerequisite
    expect(purchaseNode({ ...s, devPoints: 0 }, 'services_basic').ok).toBe(false); // cost
    const r = purchaseNode(s, 'services_basic');
    expect(r.ok && r.state.devPoints).toBe(1);
  });
  test('snowmaking purchase resets existing cannon radius', () => {
    const s = { ...starterResort(), unlocked: [], devPoints: 20 };
    const a = purchaseNode(s, 'snowmaking_2');
    expect(a.ok && a.state.cannons.every((c) => c.radius === 140)).toBe(true);
    if (!a.ok) return;
    const b = purchaseNode(a.state, 'snowmaking_3');
    expect(b.ok && b.state.cannons.every((c) => c.radius === 190)).toBe(true);
  });
});

describe('milestones', () => {
  test('21 milestones, 34 base points (68 awarded)', () => {
    expect(MILESTONES).toHaveLength(21);
    expect(MILESTONES.reduce((a, m) => a + m.points, 0)).toBe(34);
  });
  test('every milestone has progress and awards once', () => {
    let s = starterResort();
    for (const m of MILESTONES) expect(milestoneProgress(m.id, s).target).toBeGreaterThan(0);
    s = stepDay(s, seededRng(1)).state;
    const again = evaluateMilestones(s);
    expect(again.newly).toHaveLength(0);
    expect(s.devPoints).toBeGreaterThan(0);
    expect(s.devPoints % CONFIG.milestonePointsMult).toBe(0);
  });
});

describe('satisfaction factors', () => {
  test('terms add up to the base formula', () => {
    const i = {
      anyServiceWorks: true,
      serviceBoost: 0.15,
      servicesBudget: 80,
      snowCm: 90,
      hasSafety: false,
      staffBudget: 85,
      pisteBudget: 85,
      snowBudget: 70,
      queueMin: 4,
      crowding: 80,
      temp: 5,
    };
    const sum = satisfactionTerms(i).reduce((a, t) => a + t.value, 0);
    expect(baseSatisfaction(i)).toBe(Math.round(sum));
  });
  test('breakdown of a state is finite', () => {
    expect(satisfactionBreakdown(starterResort()).every((t) => Number.isFinite(t.value))).toBe(
      true,
    );
  });
});
