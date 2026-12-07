import { CONFIG } from '../config';
import { DEV_NODES } from '@/content/development';
import type { GameState } from '../types';

export type PurchaseResult = { ok: true; state: GameState } | { ok: false; reason: string };

/** Spend DP on a node. Buying a snowmaking node resets every existing cannon to its upgrade radius. */
export function purchaseNode(s: GameState, id: string): PurchaseResult {
  const node = DEV_NODES.find((n) => n.id === id);
  if (!node) return { ok: false, reason: 'Unknown technology.' };
  if (s.unlocked.includes(id)) return { ok: false, reason: 'Already unlocked.' };
  if (!node.requires.every((r) => s.unlocked.includes(r)))
    return { ok: false, reason: 'Unlock the prerequisite technology first.' };
  if (s.devPoints < node.cost)
    return { ok: false, reason: `You need ${node.cost - s.devPoints} more development points.` };
  const unlocked = [...s.unlocked, id];
  let cannons = s.cannons;
  if (id.startsWith('snowmaking_')) {
    const r = CONFIG.cannons.nodeRadius;
    const radius = unlocked.includes('snowmaking_automation')
      ? r.snowmaking_automation
      : unlocked.includes('snowmaking_3')
        ? r.snowmaking_3
        : r.snowmaking_2;
    cannons = s.cannons.map((c) => ({ ...c, radius }));
  }
  return { ok: true, state: { ...s, devPoints: s.devPoints - node.cost, unlocked, cannons } };
}
