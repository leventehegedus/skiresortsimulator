import { MAPS } from '@/content/maps';
import type { MapId } from '@/lib/config';
import { buildHeightField, type HeightField } from '@/lib/terrain/elevation';
import { buildTerrainMesh, type TerrainMesh } from '@/render/terrainMesh';

interface Terrain {
  field: HeightField;
  mesh: TerrainMesh;
}
const cache = new Map<MapId, Terrain>();

/** Height field and mesh are built once per mountain. */
export function getTerrain(id: MapId): Terrain {
  let t = cache.get(id);
  if (!t) {
    const field = buildHeightField(MAPS[id]!);
    t = { field, mesh: buildTerrainMesh(MAPS[id]!, field) };
    cache.set(id, t);
  }
  return t;
}
