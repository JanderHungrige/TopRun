import { addBuilding, addUnit, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import type { BuildingKind, UnitKind } from '../../src/data/rts/match-kinds';

// A grown camp to look at (docs 236–239), dev only: in the browser on the dev skirmish (`?lab=rts-match&map=dunes`),
//   const v = await import('/dev/rts/camp-view.ts'); v.camp(scene); v.patrol(scene, 180);
// puts up every building of the commander beside the HQ and lets units go up and down between them for so many seconds.

interface MatchLike {
  r: { s: { m: Match } };
  overlay: unknown;
  update(dt: number): void;
}

const LAYOUT: readonly (readonly [BuildingKind, number, number])[] = [
  ['barracks', 5, -4], ['depot', 9, -4], ['generator', 5, 0], ['generator', 8, 0], ['quarters', 11, 0], ['quarters', 14, 0],
  ['armoury', 5, 3], ['lab', 8, 3], ['airfield', 13, -4], ['mg', 11, 4], ['mg', 14, 4], ['tower', 17, 3], ['flak', 17, 0],
  ['bunker', 8, 6],
];

/** Every kind of building round the HQ, finished; cells already taken are skipped. */
export function camp(scene: MatchLike): number {
  const m = scene.r.s.m;
  scene.overlay = null;
  const hq = m.buildings.find((b) => b.kind === 'hq');
  if (!hq) return 0;
  let n = 0;
  for (const [kind, dx, dy] of LAYOUT) {
    addBuilding(m, 0, kind, hq.cx + dx, hq.cy + dy, true);
    n++;
  }
  return n;
}

/** Lines: a trench, sandbags, a wall and a fence, each with bends and a stair. */
export function lines(scene: MatchLike, dx = 3, dy = 9): void {
  const m = scene.r.s.m;
  const hq = m.buildings.find((b) => b.kind === 'hq');
  if (!hq) return;
  const path = [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [3, 2], [4, 2], [4, 3], [5, 3], [6, 3], [6, 2], [6, 1], [7, 1], [8, 1]] as const;
  (['trench', 'sandbags', 'wall', 'fence'] as const).forEach((kind, i) => {
    for (const [x, y] of path) addBuilding(m, 0, kind, hq.cx + dx + x + (i % 2) * 10, hq.cy + dy + y + Math.floor(i / 2) * 5, true);
  });
}

const MIX: readonly UnitKind[] = ['rifleman', 'rifleman', 'rocket', 'tank', 'buggy', 'stomper', 'ambulance', 'engineer', 'crawler'];

/** Units going up and down below the HQ for `seconds` of match time. */
export function patrol(scene: MatchLike, seconds: number): number {
  const m = scene.r.s.m;
  const hq = m.buildings.find((b) => b.kind === 'hq');
  if (!hq) return 0;
  const ids = MIX.map((k, i) => addUnit(m, 0, k, hq.x + 3 + (i % 3), hq.y + 3 + Math.floor(i / 3)).id);
  const legs = 6;
  for (let leg = 0; leg < seconds / legs; leg++) {
    const out = leg % 2 === 0;
    ids.forEach((id, i) => issue(m, 0, { type: 'move', ids: [id], x: hq.x + (out ? 12 : 3) + (i % 3), y: hq.y + 2.5 + (i % 4) }));
    for (let t = 0; t < legs * 20; t++) scene.update(1 / 20);
  }
  return ids.length;
}
