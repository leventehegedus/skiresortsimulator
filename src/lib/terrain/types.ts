export type Pt = [number, number];
export interface PeakDef {
  x: number;
  y: number;
  h: number;
  s: number;
  label: string;
}
export interface RidgeDef {
  points: Pt[];
  width: number;
  height: number;
}
export interface ValleyDef {
  points: Pt[];
  width: number;
  depth: number;
}
export interface MapDef {
  id: string;
  name: string;
  region: string;
  summary: string;
  difficulty: string;
  altitude: string;
  terrainLabel: string;
  challenge: string;
  peaks: PeakDef[];
  forests: { x: number; y: number; rx: number; ry: number }[];
  lakes: { x: number; y: number; rx: number; ry: number; name: string }[];
  roads: Pt[][];
  villages: { x: number; y: number; name: string }[];
  utilityBase: { x: number; y: number };
  seed: number;
  snowline: number;
  roughness: number;
  ridges: RidgeDef[];
  valleys: ValleyDef[];
  streams: { name: string; points: Pt[] }[];
}
