import { HEWERS, type HewerParams } from '../../data/rts/difficulty-hewers';
import type { UnitKind } from '../../data/rts/match-kinds';
import { blowing } from './blizzard';
import {
  armyOf, BEHIND_FRONT, buildingsOf, buildNear, countWithPlanned, countWithQueued, growing, homeStaging, putIdleToWork, staging, unitsOf,
} from './brain-kit';
import { fortify, newWatch } from './enemy-fortify';
import { seesThing } from './fog';
import { firesToSnuff, lodgeKind, yardKinds } from './hewer-mix';
import { expand, expandSaving } from './hive-expand';
import { estimate, newIntel, scout } from './hive-intel';
import { flierRaid, newRaid, raid } from './hive-raids';
import { tierReserve, tierUp } from './hive-tiers';
import { newWaves, war, type WaveState } from './hive-war';
import type { Brain, Building, Match, Unit } from './match';
import { priceOf, type Price } from './match-cost';
import { issue } from './match-orders';
import { supply } from './match-power';
import { HEWER_KIT, support } from './pack-support';

// The Ice Hewers' brain (doc 275): cutters mine, lodges and a yard, deep frost, its mix, the shared waves, scouts and raids. It goes
// with the snow: a wave that is nearly due leaves as soon as a blizzard begins, its storm caller blows for one at the front, and
// snuffers are sent at the commander's outermost fire again and again. It plays by the rules like the others.

const THINK_EVERY = 20;
const SIDE = 1;
const PER_HALL = 6; // more cutters for each hall after the first
const NEARLY_DUE = 45; // seconds before its time a wave goes with a blizzard
const HORN_REACH = 14; // cells from what it sees of the commander's

function economy(m: Match, p: HewerParams): void {
  putIdleToWork(m, SIDE);
  const halls = buildingsOf(m, SIDE, 'icehall');
  const want = p.cutters + PER_HALL * Math.max(0, halls.length - 1);
  let cutters = countWithQueued(m, SIDE, 'cutter');
  for (const b of halls) {
    if (!b.done || cutters >= want || b.queue.length >= 2) continue;
    if (issue(m, SIDE, { type: 'train', id: b.id, kind: 'cutter' }) === null) cutters += 1;
  }
  tierUp(m, p.frostAt);
}

function buildings(m: Match, p: HewerParams): void {
  const lodges = countWithPlanned(m, SIDE, 'lodge');
  const { used, cap } = supply(m, SIDE);
  const want =
    (lodges === 0 && unitsOf(m, SIDE, 'cutter').length >= p.firstLodgeCutters) ||
    (cap - used <= 4 && cap < 100 && !growing(m, SIDE, 'lodge')) ||
    (m.time >= p.secondLodgeAt && lodges < 2);
  if (want) buildNear(m, SIDE, 'lodge', homeStaging(m, SIDE, 5, BEHIND_FRONT));
  if (m.levels[SIDE].deepfrost >= 1 && countWithPlanned(m, SIDE, 'sledyard') === 0) buildNear(m, SIDE, 'sledyard', staging(m, SIDE, -2));
}

/** Whether it can pay a price and keep `keep` back; ice it keeps back does not stop what needs no ice. */
const spare = (m: Match, price: Price, keep: Price): boolean =>
  m.minerals[SIDE] >= price.cost + keep.cost && (price.fuel === 0 || m.fuel[SIDE] >= price.fuel + keep.fuel);

/** Trains `want` at a lodge; what needs ice gives way to axe bearers while it is short. */
function trainAt(m: Match, b: Building, want: UnitKind, keep: Price): void {
  const kind = spare(m, { ...priceOf(want), cost: 0 }, { cost: 0, fuel: keep.fuel }) ? want : 'axer';
  if (spare(m, priceOf(kind), keep)) issue(m, SIDE, { type: 'train', id: b.id, kind });
}

/** What it keeps back for the yard once it may build one. */
const yardSaving = (m: Match): Price =>
  m.levels[SIDE].deepfrost >= 1 && countWithPlanned(m, SIDE, 'sledyard') === 0 ? priceOf('sledyard') : { cost: 0, fuel: 0 };

function troops(m: Match, p: HewerParams): void {
  const short = countWithQueued(m, SIDE, 'cutter') < p.cutters;
  const saved = tierReserve(m, p.frostAt);
  const yard = yardSaving(m);
  const keep = { cost: saved.cost + yard.cost + expandSaving(m, p) + (short ? 50 : 0), fuel: saved.fuel + yard.fuel };
  const front = homeStaging(m, SIDE, 7);
  for (const b of buildingsOf(m, SIDE)) {
    if (!b.done || (b.kind !== 'lodge' && b.kind !== 'sledyard')) continue;
    if (!b.rally) issue(m, SIDE, { type: 'rally', id: b.id, x: front.x, y: front.y, patch: 0 });
    if (b.queue.length >= 2) continue;
    if (b.kind === 'lodge') {
      trainAt(m, b, lodgeKind(m, p), keep);
      continue;
    }
    const wants = yardKinds(m, p);
    // it saves for a shagback; any other want it cannot pay for gives way to the next
    const kind = wants[0] === 'shagback' ? wants[0] : wants.find((k) => spare(m, priceOf(k), keep));
    if (kind && spare(m, priceOf(kind), keep)) issue(m, SIDE, { type: 'train', id: b.id, kind });
  }
}

/** A wave that is nearly due goes with the snow. */
function withTheSnow(m: Match, p: HewerParams, waves: WaveState): void {
  if (p.withSnow && blowing(m) && waves.phase === 'home' && waves.next - m.time < NEARLY_DUE) waves.next = Math.min(waves.next, m.time);
}

/** A storm caller out with a wave blows its horn once the commander's are near. */
function blow(m: Match, p: HewerParams, waves: WaveState): void {
  if (!p.horn || waves.phase !== 'attack' || !m.cold || m.cold.horn || blowing(m) || m.time < m.cold.hornFrom) return;
  const near = (u: Unit, t: Unit | Building): boolean => t.side === 0 && t.hp > 0 && Math.hypot(t.x - u.x, t.y - u.y) < HORN_REACH && seesThing(m, SIDE, t);
  const u = unitsOf(m, SIDE, 'stormcaller').find((c) => waves.ids.has(c.id) && (m.units.some((t) => near(c, t)) || m.buildings.some((t) => near(c, t))));
  if (u) issue(m, SIDE, { type: 'snow', id: u.id });
}

/** The Ice Hewers' brain for one match; `params` may be a function, so a difficulty change takes effect at once. */
export function hewerBrain(params: HewerParams | (() => HewerParams) = HEWERS.normal): Brain {
  const get = typeof params === 'function' ? params : (): HewerParams => params;
  const first = get();
  const [waves, intel, raids, snuffers, watch] = [newWaves(first), newIntel(first), newRaid(), newRaid(), newWatch()];
  return (m) => {
    if (m.tick % THINK_EVERY !== 7 || m.result) return;
    const p = get();
    m.income[SIDE] = p.income;
    m.minerals[SIDE] += p.stipend;
    economy(m, p);
    buildings(m, p);
    fortify(m, p.guards, watch, tierReserve(m, p.frostAt));
    expand(m, p, tierReserve(m, p.frostAt));
    troops(m, p);
    scout(m, p, intel);
    raid(m, flierRaid(m, p), raids, waves.phase === 'home');
    raid(m, { kind: 'damper', ...p.snuff }, snuffers, firesToSnuff(m) > 0);
    const busy = new Set([intel.scout, ...raids.ids, ...snuffers.ids, m.cold?.horn?.id ?? 0]);
    const army = armyOf(m, SIDE).filter((u) => !busy.has(u.id));
    withTheSnow(m, p, waves);
    war(m, p, waves, army, estimate(m, p, intel));
    blow(m, p, waves);
    support(m, waves, HEWER_KIT);
  };
}
