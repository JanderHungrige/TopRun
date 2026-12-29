import { BUILDINGS, UNITS, type BuildingKind } from '../../data/rts/match-kinds';
import { other, type Match } from './match';
import { issue } from './match-orders';
import { lineCells } from './match-sites';
import { routeBetween } from './brain-route';
import { banned, missing } from './match-tech';
import {
  buildingsOf, buildNear, countWithPlanned, freeBuilder, homeStaging, mainOf, powerFor, threat, unitsOf,
} from './brain-kit';

// How the bot commander holds its base (doc 131): MG nests, cannon towers and a sandbag line in front of it, flak once
// it has seen a glider, and a pioneer team that mends what is damaged (doc 167). Level 1 is a steady player's few defences, level 2
// a turtle that puts everything into them.

const SIDE = 0;
const MEND_BELOW = 0.7; // of full hit points

interface Want {
  kind: BuildingKind;
  count: (m: Match) => number;
  ahead: number;
  when: (m: Match) => boolean;
}

const has = (m: Match, kind: BuildingKind): boolean => buildingsOf(m, SIDE, kind).some((b) => b.done);
const gliders = (m: Match): boolean => unitsOf(m, other(SIDE)).some((u) => UNITS[u.kind].air); // any enemy flier

const one = (): number => 1;
/** A turtle adds a tower and an MG nest every 2.5 minutes, up to five more of each (doc 137). */
const growing3 = (m: Match): number => 3 + Math.min(5, Math.floor(m.time / 150));

function wants(level: number): Want[] {
  const first: Want[] = [
    { kind: 'mg', count: one, ahead: 6, when: (m) => has(m, 'barracks') || level > 1 },
    { kind: 'tower', count: one, ahead: 7, when: (m) => has(m, 'depot') || (level > 1 && has(m, 'mg')) },
    { kind: 'flak', count: one, ahead: 4, when: gliders },
  ];
  if (level < 2) return first;
  return [...first,
    { kind: 'mg', count: growing3, ahead: 7, when: (m) => has(m, 'tower') },
    { kind: 'tower', count: growing3, ahead: 6, when: (m) => buildingsOf(m, SIDE, 'mg').length >= 3 },
    { kind: 'flak', count: () => 2, ahead: 3, when: gliders },
  ];
}

/** Half the width of the gap left in the sandbag line for the way out. */
const GAP = 1.6;

/** A line of sandbags across the way the hive comes, in front of the defences (once). */
function sandbags(m: Match, s: { bags: boolean }, shut: boolean): void {
  if (s.bags || !has(m, 'mg') || m.minerals[SIDE] < BUILDINGS.sandbags.cost * 7) return;
  const home = mainOf(m, SIDE);
  const at = homeStaging(m, SIDE, 9); // on a plateau: across the top of its ramp (doc 187)
  if (!home) return;
  const d = Math.hypot(at.x - home.x, at.y - home.y) || 1;
  const [px, py] = [-(at.y - home.y) / d, (at.x - home.x) / d];
  const line = lineCells(Math.round(at.x - px * 3), Math.round(at.y - py * 3), Math.round(at.x + px * 3), Math.round(at.y + py * 3));
  const foe = mainOf(m, other(SIDE));
  const way = foe ? routeBetween(m, home, foe) : [];
  // a gap where the way out runs through the line: across a ramp's top a closed line would shut the base in (doc 187)
  // (a turtle that never goes out shuts it)
  const cells = shut ? line : line.filter(([x, y]) => !way.some((c) => Math.hypot(c.x - (x + 0.5), c.y - (y + 0.5)) < GAP));
  const worker = freeBuilder(m, SIDE, at);
  if (worker && issue(m, SIDE, { type: 'buildLine', ids: [worker.id], kind: 'sandbags', cells }) === null) s.bags = true;
}

/** One pioneer team mends the most damaged building while no enemy is near. */
function mend(m: Match): void {
  if (threat(m, SIDE, 8) || unitsOf(m, SIDE, 'engineer').some((u) => u.order.type === 'repair')) return;
  const hurt = buildingsOf(m, SIDE).filter((b) => b.done && b.hp < BUILDINGS[b.kind].hp * MEND_BELOW);
  hurt.sort((a, b) => a.hp / BUILDINGS[a.kind].hp - b.hp / BUILDINGS[b.kind].hp);
  const b = hurt[0];
  const worker = b ? freeBuilder(m, SIDE, b) : null;
  if (b && worker) issue(m, SIDE, { type: 'repair', ids: [worker.id], target: b.id });
}

export interface FortState {
  bags: boolean;
}

/** The first building in the chain of needs of a kind that is still missing (doc 134), or the kind itself. */
function firstMissing(m: Match, kind: BuildingKind): BuildingKind {
  let k = kind;
  for (let i = 0; i < 4; i++) {
    const need = missing(m, SIDE, k);
    if (!need || !('building' in need)) return k;
    k = need.building;
  }
  return k;
}

/** Builds the next defence the bot wants (or what it needs first), keeps power for it, and mends. */
export function fortify(m: Match, level: number, s: FortState): void {
  if (level <= 0) return;
  for (const w of wants(level)) {
    if (!w.when(m) || countWithPlanned(m, SIDE, w.kind) >= w.count(m)) continue;
    const kind = firstMissing(m, w.kind);
    if (banned(m, SIDE, kind)) continue; // not open in this mission (doc 173)
    const ahead = kind === w.kind ? w.ahead : -3;
    if (kind === w.kind || countWithPlanned(m, SIDE, kind) === 0) {
      if (powerFor(m, SIDE, kind)) buildNear(m, SIDE, kind, homeStaging(m, SIDE, ahead));
    }
    break;
  }
  sandbags(m, s, level >= 2);
  mend(m);
}
