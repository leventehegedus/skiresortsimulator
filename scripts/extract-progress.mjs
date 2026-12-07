// One-off: extract development nodes and milestone copy from the reference.
import fs from 'node:fs';
const lines = fs.readFileSync('reference/alpine-architect-v12.html', 'utf8').split('\n');
const nodes = [],
  miles = [];
for (const raw of lines) {
  const l = raw.trim().replace(/,$/, '');
  if (/^\{id:'[a-z_0-9]+',name:.*requires:\[/.test(l)) nodes.push(eval(`(${l})`));
  else if (/^\{id:'[a-z_0-9]+',name:.*points:\d+,check:/.test(l))
    miles.push(eval(`(${l.replace(/,check:.*\}$/, '}')})`));
}
const out = `// Generated from the reference by scripts/extract-progress.mjs.
export interface DevNodeDef { id: string; name: string; branch: string; cost: number; requires: string[]; desc: string; effect: string }
export interface MilestoneDef { id: string; name: string; desc: string; points: number }

export const DEV_NODES: DevNodeDef[] = ${JSON.stringify(nodes, null, 1)};

export const MILESTONES: MilestoneDef[] = ${JSON.stringify(miles, null, 1)};
`;
fs.writeFileSync('src/content/development.ts', out);
console.log(
  nodes.length,
  nodes.reduce((a, n) => a + n.cost, 0),
  miles.length,
  miles.reduce((a, m) => a + m.points, 0),
);
