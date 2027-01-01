import type { WaveParams as HiveParams } from '../../data/rts/difficulty';
import { FAMILY } from '../../data/rts/families';
import type { UnitKind } from '../../data/rts/match-kinds';
import { brightest } from './heat';
import { isUnit, type Match, type Unit } from './match';
import { attackMove, homeStaging, mainOf, unitsOf } from './brain-kit';

// Raids on the commander's miners (docs 141, 158, Hard and Brutal): a few gliders or kites fly at the mineral line by the
// commander's HQ every so often, and turn home when half are lost or their time is up; the Warpacks' dust racers raid
// the same way on their own clock (doc 201). In the winter they see a fire from afar and go for the outermost (doc 267).

const SIDE = 1;
const RAID_TIME = 45;

export interface Raid {
  ids: number[];
  next: number;
  until: number;
}

export const newRaid = (): Raid => ({ ids: [], next: 0, until: 0 });

/** What a raid sends: how many of which kind, and the seconds between raids (0 = no raids). */
export interface RaidSpec {
  kind: UnitKind;
  size: number;
  every: number;
}

/** The family's flier raid of the difficulty. */
export const flierRaid = (m: Match, p: HiveParams): RaidSpec => ({ kind: FAMILY[m.family].flier, size: p.raid, every: p.raidEvery });

/** What a raid flies at: a fire of the commander's in the winter, else its mineral line. */
const lure = (m: Match): { x: number; y: number } | null => brightest(m, mainOf(m, SIDE) ?? { x: 0, y: 0 }, false) ?? mineralLine(m);

/** The commander's mineral line: the patch nearest its HQ. */
function mineralLine(m: Match): { x: number; y: number } | null {
  const hq = mainOf(m, 0);
  if (!hq) return null;
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (const p of m.patches) {
    const d = Math.hypot(p.x - hq.x, p.y - hq.y);
    if (p.amount > 0 && d < bestD) [best, bestD] = [p, d];
  }
  return best ?? hq;
}

function goOn(m: Match, spec: RaidSpec, r: Raid): void {
  const alive = r.ids.map((id) => m.byId.get(id)).filter((u): u is Unit => isUnit(u) && u.hp > 0);
  if (alive.length <= r.ids.length / 2 || m.time > r.until) {
    const home = homeStaging(m, SIDE, 7);
    attackMove(m, SIDE, alive, home.x, home.y);
    [r.ids, r.next] = [[], m.time + spec.every];
    return;
  }
  const at = lure(m);
  const idle = alive.filter((u) => u.order.type === 'idle');
  if (at && idle.length > 0) attackMove(m, SIDE, idle, at.x, at.y);
}

/** Runs the raid under way, or sends one when it is due, the hive is at home and has the raiders. */
export function raid(m: Match, spec: RaidSpec, r: Raid, home: boolean): void {
  if (r.ids.length > 0) return goOn(m, spec, r);
  if (spec.size === 0 || spec.every === 0 || !home || m.time < r.next) return;
  const raiders = unitsOf(m, SIDE, spec.kind);
  const at = lure(m);
  if (raiders.length < spec.size || !at) return;
  const sent = raiders.slice(0, spec.size);
  attackMove(m, SIDE, sent, at.x, at.y);
  [r.ids, r.until] = [sent.map((u) => u.id), m.time + RAID_TIME];
}
