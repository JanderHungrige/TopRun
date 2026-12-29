import { UNITS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import { aboardOf, carries, ridersOf } from './carrier';
import { knownBuildings, seesThing } from './fog';
import { other, type Building, type Match, type Unit } from './match';
import { issue } from './match-orders';
import { attackMove, homeStaging, mainOf, unitsOf } from './brain-kit';
import { squadSize } from './squads';

// The bot commander's specialists at work (doc 214): carriers and the lifter take squads aboard at home and let them out
// near the enemy (or when hurt); the minelayer mines the way in at the top of the home ramp between attacks; the
// commando sneaks to the nearest known enemy production building and blows it up.

const SIDE = 0;
const LOAD_REACH = 8;
const DROP_REACH = 6;
const RIDERS: ReadonlySet<UnitKind> = new Set<UnitKind>(['rifleman', 'rocket', 'flamer']);
const CARRIERS: readonly UnitKind[] = ['carrier', 'lifter'];
/** Where the mines go: this far out from home, toward the enemy (the top of the ramp, doc 187). */
const MINES_AHEAD = 8;

function foeNear(m: Match, h: Unit, r: number): boolean {
  const near = (x: number, y: number, size: number): boolean => Math.hypot(x - h.x, y - h.y) - size / 2 <= r;
  return m.units.some((o) => o.side !== SIDE && o.hp > 0 && o.inside === 0 && near(o.x, o.y, 0) && seesThing(m, SIDE, o)) ||
    m.buildings.some((b) => b.side !== SIDE && b.hp > 0 && near(b.x, b.y, b.size) && seesThing(m, SIDE, b));
}

function load(m: Match, h: Unit): void {
  let room = carries(h) - aboardOf(m, h);
  const idle = unitsOf(m, SIDE).filter((u) => RIDERS.has(u.kind) && u.inside === 0 && u.order.type === 'idle' &&
    Math.hypot(u.x - h.x, u.y - h.y) <= LOAD_REACH).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
  const ids: number[] = [];
  for (const u of idle) {
    if (squadSize(u.kind) > room) continue;
    ids.push(u.id);
    room -= squadSize(u.kind);
  }
  if (ids.length > 0) issue(m, SIDE, { type: 'enter', ids, bunker: h.id });
}

/** Carriers load at home; on the attack a full one drives at the enemy base, letting its riders out near the enemy. */
export function carry(m: Match, attacking: boolean): void {
  const target = mainOf(m, other(SIDE));
  for (const h of m.units.filter((u) => u.side === SIDE && CARRIERS.includes(u.kind) && u.inside === 0)) {
    const riders = ridersOf(m, h);
    if (riders.length === 0 && !attacking && h.order.type === 'idle') load(m, h);
    else if (riders.length > 0 && (foeNear(m, h, DROP_REACH) || h.hp < UNITS[h.kind].hp / 2)) issue(m, SIDE, { type: 'unload', id: h.id });
    else if (riders.length > 0 && attacking && target && h.order.type === 'idle') attackMove(m, SIDE, [h], target.x, target.y);
  }
}

/** An idle minelayer lays a field at the top of the home ramp, between attacks, once each time it stands idle. */
export function mineTheWayIn(m: Match, attacking: boolean): void {
  if (attacking) return;
  const spot = homeStaging(m, SIDE, MINES_AHEAD);
  const idle = unitsOf(m, SIDE, 'minelayer').filter((u) => u.order.type === 'idle' && u.inside === 0);
  const far = idle.filter((u) => Math.hypot(u.x - spot.x, u.y - spot.y) > 2 || !m.mines.some((n) => n.side === SIDE &&
    Math.hypot(n.x - spot.x, n.y - spot.y) < 3));
  if (far.length > 0) issue(m, SIDE, { type: 'mines', ids: far.map((u) => u.id), x: spot.x, y: spot.y });
}

const PRODUCTION: ReadonlySet<BuildingKind> = new Set<BuildingKind>(['barracks', 'depot', 'airfield', 'nest', 'pit', 'yard', 'chamber', 'cradle']);

function nearestTarget(m: Match, u: Unit): Building | null {
  let best: Building | null = null;
  let d = Infinity;
  for (const b of knownBuildings(m, SIDE)) {
    if (!PRODUCTION.has(b.kind) || b.hp <= 0) continue;
    const e = Math.hypot(b.x - u.x, b.y - u.y);
    if (e < d) [best, d] = [b, e];
  }
  return best;
}

/** An idle commando goes for the nearest known enemy production building. */
export function raid(m: Match): void {
  for (const u of unitsOf(m, SIDE, 'commando')) {
    if (u.order.type !== 'idle' || u.inside !== 0) continue;
    const b = nearestTarget(m, u);
    if (b) issue(m, SIDE, { type: 'attack', ids: [u.id], target: b.id });
  }
}
