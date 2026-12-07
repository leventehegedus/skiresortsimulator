// One-off: extract MAP_PRESETS + TERRAIN_PROFILES from the reference into src/content/maps.ts
import fs from 'node:fs';
import vm from 'node:vm';
const lines = fs.readFileSync('reference/alpine-architect-v12.html', 'utf8').split('\n');
const start = lines.findIndex((l) => l.includes('const MAP_PRESETS = {'));
const end = lines.findIndex((l) => l.startsWith('  let selectedMapId'));
const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  lines.slice(start, end).join('\n') + '\nglobalThis.o={MAP_PRESETS,TERRAIN_PROFILES};',
  ctx,
);
const { MAP_PRESETS, TERRAIN_PROFILES } = ctx.o;
const maps = {};
for (const [id, m] of Object.entries(MAP_PRESETS)) {
  const { protected: _p, ...rest } = m;
  maps[id] = { ...rest, ...TERRAIN_PROFILES[id] };
}
const header = `// Generated from reference/alpine-architect-v12.html by scripts/extract-maps.mjs (copy edits are fine).
import type { MapDef } from '@/lib/terrain/types';

export const MAPS: Record<string, MapDef> = `;
fs.mkdirSync('src/content', { recursive: true });
fs.writeFileSync('src/content/maps.ts', header + JSON.stringify(maps, null, 1) + ';\n');
