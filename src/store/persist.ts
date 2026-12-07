import { CONFIG } from '@/lib/config';
import { parseSave, serialize, type LoadResult } from '@/lib/save/schema';
import type { GameState } from '@/lib/types';

export const EXPORT_NAME = 'alpine-architect-resort-plan.json';

/** localStorage access never throws: private mode or quota errors become a false/null result. */
export function saveLocal(state: GameState): boolean {
  try {
    localStorage.setItem(CONFIG.save.key, serialize(state));
    return true;
  } catch {
    return false;
  }
}
export function loadLocal(): LoadResult | null {
  try {
    const raw = localStorage.getItem(CONFIG.save.key);
    return raw === null ? null : parseSave(raw);
  } catch {
    return { ok: false, error: 'Browser storage is not available.' };
  }
}
export const hasLocalSave = (): boolean => {
  try {
    return localStorage.getItem(CONFIG.save.key) !== null;
  } catch {
    return false;
  }
};

/** Downloads the resort as a JSON file. */
export function exportPlan(state: GameState): void {
  const url = URL.createObjectURL(new Blob([serialize(state)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = EXPORT_NAME;
  a.click();
  URL.revokeObjectURL(url);
}
export async function importPlan(file: File): Promise<LoadResult> {
  if (file.size > 20_000_000)
    return { ok: false, error: 'The file is too large to be a resort plan.' };
  return parseSave(await file.text());
}
