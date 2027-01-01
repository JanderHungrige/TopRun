import { buildingsOf, buildNear, countWithQueued, growing, homeStaging, mainOf, powerFor, staging, unitsOf } from './brain-kit';
import { KITCHEN } from '../../data/rts/cold';
import type { Building, Match, Unit } from './match';
import { burns, mayBurn } from './heat';
import { issue } from './match-orders';
import { heldCore } from './outpost';
import type { UnitKind } from '../../data/rts/match-kinds';

// The bot commander in the winter (docs 267, 271): a heat plant among its production once it pumps fuel, a second one where its
// army waits, a field kitchen that goes along, and where there is nothing to pump, its own huts into the stove, the farthest first.

const SIDE = 0;
/** Fuel it has before it builds a heat plant, and minerals it can spare for the second. */
const FUEL = 20;
const SPARE = 300;
/** Nothing of ours burns within this of a place that is to be warmed. */
const APART = 9;
/** Without a pump: the fuel below which a hut is burnt. */
const LOW = 12;

const warmAt = (m: Match, x: number, y: number): boolean =>
  buildingsOf(m, SIDE, 'heater').some((b) => Math.hypot(b.x - x, b.y - y) < APART);

function plants(m: Match): void {
  if (growing(m, SIDE, 'heater') || m.fuel[SIDE] < FUEL) return;
  const home = homeStaging(m, SIDE, 4, 3);
  const front = homeStaging(m, SIDE, 8);
  const pumping = buildingsOf(m, SIDE, 'pump').filter((b) => b.done).length;
  const at = pumping >= 1 && !warmAt(m, home.x, home.y) ? home : pumping >= 2 && m.minerals[SIDE] >= SPARE && !warmAt(m, front.x, front.y) ? front : null;
  if (at && powerFor(m, SIDE, 'heater')) buildNear(m, SIDE, 'heater', at);
}

/** The next own building for the stove: the one farthest from it; the stove itself never. */
function hut(m: Match, stove: Building): Building | null {
  const far = (b: Building): number => Math.hypot(b.x - stove.x, b.y - stove.y);
  const guns = (b: Building): number => (b.kind === 'mg' || b.kind === 'bunker' ? 1 : 0);
  return buildingsOf(m, SIDE).filter((b) => b.kind !== 'heater' && mayBurn(m, b)).sort((a, b) => guns(a) - guns(b) || far(b) - far(a))[0] ?? null;
}

/** Keeps the camp warm: heat plants where there is fuel to pump, the camp itself where there is none. */
export function keepWarm(m: Match): void {
  if (!m.cold) return;
  if (m.vents.length > 0) return plants(m);
  const stove = buildingsOf(m, SIDE, 'heater')[0];
  const next = stove && (m.fuel[SIDE] < LOW || !burns(stove)) ? hut(m, stove) : null;
  if (next) issue(m, SIDE, { type: 'burnDown', id: next.id });
}

/** A kitchen the depot trains: at once while a post waits for one, one with the first tanks, a second late. */
export function kitchenDue(m: Match): UnitKind | null {
  if (!m.cold) return null;
  const have = countWithQueued(m, SIDE, 'kitchen');
  const want = heldCore(m) ? 1 : (countWithQueued(m, SIDE, 'tank') >= 2 ? 1 : 0) + (m.time >= 15 * 60 ? 1 : 0);
  return have < want ? 'kitchen' : null;
}

/** Kitchens stand in the army's middle; where it marches they come after it, and halt there long enough to be worth it. */
export function bringSoup(m: Match, army: readonly Unit[]): void {
  const kitchens = m.cold ? unitsOf(m, SIDE, 'kitchen').filter((u) => u.inside === 0) : [];
  if (kitchens.length === 0) return;
  const home = mainOf(m, SIDE);
  const at = army.length > 0 ? { x: army.reduce((n, u) => n + u.x, 0) / army.length, y: army.reduce((n, u) => n + u.y, 0) / army.length } : home ? staging(m, SIDE, 6) : null;
  if (!at) return;
  const far = kitchens.filter((u) => u.order.type !== 'move' && Math.hypot(u.x - at.x, u.y - at.y) > KITCHEN.parked - 1);
  if (far.length > 0) issue(m, SIDE, { type: 'move', ids: far.map((u) => u.id), x: at.x, y: at.y });
}
