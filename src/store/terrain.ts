import { getMap } from '@/content/mapLookup';
import type { MapId } from '@/lib/config';
import { buildHeightField, type HeightField } from '@/lib/terrain/elevation';
import { buildTerrainMesh, type TerrainMesh, type TerrainStyle } from '@/render/terrainMesh';
import type { Layer } from './game';

interface Terrain {
  field: HeightField;
  mesh: TerrainMesh;
}
const cache = new Map<MapId, Terrain>();
const meshes = new Map<string, TerrainMesh>();

/** Height field and the base mesh are built once per mountain. */
export function getTerrain(id: MapId): Terrain {
  let t = cache.get(id);
  if (!t) {
    const field = buildHeightField(getMap(id)!);
    t = { field, mesh: buildTerrainMesh(getMap(id)!, field) };
    cache.set(id, t);
  }
  return t;
}

/** Mesh coloured for a style, built lazily and cached per mountain. */
export function getMesh(id: MapId, style: TerrainStyle): TerrainMesh {
  if (style === 'terrain') return getTerrain(id).mesh;
  const key = `${id}:${style}`;
  let m = meshes.get(key);
  if (!m) {
    m = buildTerrainMesh(getMap(id)!, getTerrain(id).field, style);
    meshes.set(key, m);
  }
  return m;
}

/** Which terrain colouring each map layer uses. Layers about objects dim the ground so the objects stand out. */
export const layerStyle = (l: Layer): TerrainStyle =>
  ({
    terrain: 'terrain',
    elevation: 'elevation',
    slope: 'slope',
    aspect: 'aspect',
    environment: 'environment',
    difficulty: 'dim',
    lifts: 'dim',
    services: 'dim',
    crowding: 'dim',
    snowQuality: 'dim',
    snowmaking: 'snow',
    water: 'water',
    power: 'power',
  })[l] as TerrainStyle;
