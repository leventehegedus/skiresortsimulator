import { getMap } from '@/content/mapLookup';
import { buildCannon, buildLift, buildLine, buildService, type Result } from '../build/actions';
import { makePiste } from '../build/piste';
import { buildHeightField } from '../terrain/elevation';
import { newGame } from '../state';
import type { GameState } from '../types';
import type { MapId } from '../config';

/** A small working resort near the valley base: one chair, one piste, cannons, a school. Used by tests and the checkpoint log. */
export function starterResort(mapId: MapId = 'hochgrat'): GameState {
  const map = getMap(mapId)!;
  const field = buildHeightField(map);
  let s = newGame(mapId);
  const bx = map.utilityBase.x * 7000,
    by = map.utilityBase.y * 4813;
  const must = (r: Result): GameState => {
    if (!r.ok) throw new Error(r.reason);
    return r.state;
  };
  s = { ...s, unlocked: ['services_basic'] };
  s = must(
    buildLift(s, 'chair', [
      { x: bx + 40, y: by - 60 },
      { x: bx + 60, y: by - 800 },
    ]),
  );
  // Test data: placed directly so the starter piste does not depend on each map's uphill/lift rules.
  const piste = makePiste(
    s.nextId,
    'Piste 1',
    [
      { x: bx + 60, y: by - 800 },
      { x: bx + 20, y: by - 450 },
      { x: bx + 30, y: by - 70 },
    ],
    field,
  );
  s = { ...s, pistes: [...s.pistes, piste], nextId: s.nextId + 1 };
  s = must(buildCannon(s, 'fan', { x: bx + 50, y: by - 20 }));
  s = must(buildCannon(s, 'fan', { x: bx - 20, y: by - 40 }));
  s = must(buildService(s, 'skiSchool', { x: bx + 70, y: by - 30 }));
  s = must(
    buildLine(s, 'power', [
      { x: bx + 40, y: by - 60 },
      { x: bx + 60, y: by - 800 },
    ]),
  );
  return s;
}
