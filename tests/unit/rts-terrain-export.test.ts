import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CellRect, MapId, MatchMap } from '../../src/data/rts/match-map';
import { MAPS, MAP_IDS } from '../../src/data/rts/maps';
import { RIMS } from '../../src/data/rts/rims';
import { rimOf } from '../../src/game/rts/rim';
import { terrainOf } from '../../src/game/rts/terrain';
import { GROUND_KINDS } from '../../src/game/rts/terrain-types';
import { HILL } from './rts-terrain-kit';

// The terrain art's input (doc 186): each map's per-cell ground, written from the game's own rules for Blender. Run with
// RTS_WRITE=1 to write; otherwise the files must match the maps, so the art never drifts from the rules.

const DIR = 'tools/blender/rts/maps';
/** One letter a kind; a bridge's cells are written as what lies under it (canyon or river). */
const LETTER: Record<string, string> = { open: '.', cliff: 'c', ramp: 'r', canyon: 'n', river: 'w', ford: 'f', bridge: 'b', ice: 'i' };

const inAny = (rects: readonly CellRect[], x: number, y: number): boolean =>
  rects.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);

const rowsOf = (n: number, at: (i: number) => string): string[] =>
  Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => at(y * n + x)).join(''));

export function exportOf(map: MatchMap, id?: MapId): string {
  const g = terrainOf(map);
  const n = map.cells;
  const t = map.terrain;
  const kind: string[] = [];
  const level: string[] = [];
  for (let y = 0; y < n; y++) {
    let k = '';
    let l = '';
    for (let x = 0; x < n; x++) {
      const name = GROUND_KINDS[g.kind[y * n + x] ?? 0] ?? 'open';
      k += name === 'bridge' ? (inAny(t?.canyons ?? [], x, y) ? 'n' : 'w') : (LETTER[name] ?? '.');
      l += String(g.level[y * n + x] ?? 0);
    }
    kind.push(k);
    level.push(l);
  }
  const rocks = map.rocks;
  // The jungle's green (doc 223), a row a line, for the leafy soil under it; a map without green writes none.
  const green = t?.thickets === undefined ? {} : { world: map.world, green: rowsOf(n, (i) => String(g.brush[i] ?? 0)) };
  const rail = t?.rail ? { rail: t.rail } : {}; // a dead railway's bed (doc 266)
  return `${JSON.stringify({ id: map.id, cells: n, kind, level, bridges: t?.bridges ?? [], rocks, ...green, ...rail, ...(id ? { rim: rimRows(map, id) } : {}) }, null, 1)}\n`;
}

/** The map with the land beyond its edge (doc 254), a row a line: what the rim's chunks are rendered from. */
function rimRows(map: MatchMap, id: MapId): { kind: string[]; level: string[] } {
  const r = rimOf(map, terrainOf(map), RIMS[id]);
  const letter = (j: number): string => LETTER[GROUND_KINDS[r.kind[j] ?? 0] ?? 'open'] ?? '.';
  // a bridge as what lies under it, as in the map's own rows: its gully, or water
  const edge = (r.size - map.cells) / 2;
  const at = (v: number): number => Math.min(map.cells - 1, Math.max(0, v - edge));
  const cut = (j: number): boolean => inAny(map.terrain?.canyons ?? [], at(j % r.size), at(Math.floor(j / r.size)));
  const under = (j: number): string => (letter(j) === 'b' ? (cut(j) ? 'n' : 'w') : letter(j));
  return { kind: rowsOf(r.size, under), level: rowsOf(r.size, (j) => String(r.level[j] ?? 0)) };
}

const exported: [string, MatchMap][] = [['hill', HILL], ...MAP_IDS.filter((id) => MAPS[id].terrain).map((id): [string, MatchMap] => [id, MAPS[id]])];

it('shows a map in its rim export exactly as in its own rows, bridges over gullies too', () => {
  for (const [name, map] of exported.slice(1)) {
    const d = JSON.parse(exportOf(map, name as MapId)) as { cells: number; kind: string[]; rim: { kind: string[] } };
    const edge = (d.rim.kind.length - d.cells) / 2;
    expect(d.rim.kind.slice(edge, edge + d.cells).map((row) => row.slice(edge, edge + d.cells)), name).toEqual(d.kind);
  }
});

// The image build has no tools/ (.dockerignore): the check runs where the art is made.
describe.skipIf(!existsSync(DIR))('Terrain export for the art (doc 186)', () => {
  for (const [name, map] of exported) {
    it(`${name}: the export matches the map`, () => {
      const path = `${DIR}/${name}.json`;
      const want = exportOf(map, MAP_IDS.find((id) => id === name));
      if (process.env.RTS_WRITE === '1') writeFileSync(path, want);
      expect(existsSync(path), `${path} missing: run RTS_WRITE=1 npx vitest run tests/unit/rts-terrain-export.test.ts`).toBe(true);
      expect(readFileSync(path, 'utf8')).toBe(want);
    });
  }
});
