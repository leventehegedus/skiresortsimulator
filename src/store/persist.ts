import { CONFIG } from '@/lib/config';
import { parseSave, serialize, type LoadResult } from '@/lib/save/schema';
import type { GameState } from '@/lib/types';

export const EXPORT_NAME = 'alpine-architect-resort-plan.json';

export interface ResortEntry {
  id: string;
  mapId: string;
  day: number;
  updatedAt: number;
  name?: string;
}
export const NAME_MAX = 40;
const S = CONFIG.save;
const keyOf = (id: string) => S.resortPrefix + id;
export const newResortId = (): string =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** localStorage access never throws: private mode or quota errors become a false/null result. */
function readIndex(): ResortEntry[] {
  try {
    const raw = localStorage.getItem(S.indexKey);
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? (list as ResortEntry[]) : [];
  } catch {
    return [];
  }
}

/** Saved resorts, newest first. Migrates the single-slot save of earlier versions once. */
export function listResorts(): ResortEntry[] {
  try {
    const legacy = localStorage.getItem(S.key);
    if (legacy !== null) {
      const r = parseSave(legacy);
      if (r.ok) saveResort(newResortId(), r.state);
      localStorage.removeItem(S.key);
    }
  } catch {
    /* storage unavailable: nothing to migrate */
  }
  return readIndex().sort((a, b) => b.updatedAt - a.updatedAt);
}
export function saveResort(id: string, state: GameState): boolean {
  try {
    localStorage.setItem(keyOf(id), serialize(state));
    const old = readIndex().find((e) => e.id === id);
    const entry: ResortEntry = {
      id,
      mapId: state.mapId,
      day: state.day,
      updatedAt: Date.now(),
      ...(old?.name ? { name: old.name } : {}),
    };
    localStorage.setItem(
      S.indexKey,
      JSON.stringify([entry, ...readIndex().filter((e) => e.id !== id)]),
    );
    return true;
  } catch {
    return false;
  }
}
export function renameResort(id: string, name: string): void {
  try {
    const n = name.trim().slice(0, NAME_MAX);
    localStorage.setItem(
      S.indexKey,
      JSON.stringify(readIndex().map((e) => (e.id === id ? { ...e, name: n || undefined } : e))),
    );
  } catch {
    /* name stays as it was */
  }
}
export const resortName = (id: string | null): string =>
  readIndex().find((e) => e.id === id)?.name ?? '';
export function loadResort(id: string): LoadResult {
  try {
    const raw = localStorage.getItem(keyOf(id));
    return raw === null ? { ok: false, error: 'Saved resort not found.' } : parseSave(raw);
  } catch {
    return { ok: false, error: 'Browser storage is not available.' };
  }
}
export function deleteResort(id: string): void {
  try {
    localStorage.removeItem(keyOf(id));
    localStorage.setItem(S.indexKey, JSON.stringify(readIndex().filter((e) => e.id !== id)));
  } catch {
    /* nothing to delete */
  }
}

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
