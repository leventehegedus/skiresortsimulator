import { generateMap, parseCustomId } from '@/lib/terrain/generate';
import type { MapDef } from '@/lib/terrain/types';
import { MAPS } from './maps';

const made = new Map<string, MapDef>();
/** A preset mountain, or a generated one when the id is `custom-...`. */
export function getMap(id: string): MapDef | undefined {
  if (MAPS[id]) return MAPS[id];
  let m = made.get(id);
  const p = parseCustomId(id);
  if (!m && p) made.set(id, (m = generateMap(p)));
  return m;
}
