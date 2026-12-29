import { UNITS, type Side, type Weapon } from '../../data/rts/match-kinds';
import { isOpen } from './flow';
import type { Match, Refusal, Unit } from './match';
import { blastAt } from './match-combat';
import { steerTo } from './match-move';
import { pathGrid } from './paths';
import type { Mine, MinesOrder } from './raid-types';

// Minefields (doc 195), pure: the minelayer drives to a spot and lays a field of four mines on the corners of a square
// round it, paying when the first goes down. The enemy never sees a mine; an enemy ground unit that comes close sets it
// off, hurting every enemy ground unit round it, and it is spent. Fliers and the side's own units pass safely.

export const FIELD_COST = 50;
export const FIELD = 4;
export const LAY_EVERY = 1.5;
/** Half the side of a field's square, in cells. */
export const SPREAD = 0.7;
export const TRIGGER = 0.6;
export const BLAST = 1.3;
export const MINE_DAMAGE = 50;
const AT_SPOT = 0.4;
const CORNERS: readonly (readonly [number, number])[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const MINE: Weapon = { damage: MINE_DAMAGE, range: 0, cooldown: 0, look: 'blast' };

const standable = (m: Match, x: number, y: number): boolean => isOpen(pathGrid(m, 0), Math.floor(x), Math.floor(y));

/** The MINES command: the side's minelayers among `units` go to lay a field round (x, y); refused without one, or
 * where no ground unit can stand. */
export function layMines(m: Match, side: Side, units: readonly Unit[], x: number, y: number): Refusal | null {
  const layers = units.filter((u) => u.side === side && u.hp > 0 && u.inside === 0 && UNITS[u.kind].lays === true);
  if (layers.length === 0) return 'kind';
  if (!standable(m, x, y)) return 'place';
  for (const u of layers) Object.assign(u, { order: { type: 'mines', x, y, laid: 0, t: 0 }, target: 0, chosen: false });
  return null;
}

/** A minelayer at work: to the spot, then a mine every LAY_EVERY seconds until the field is down. */
export function stepLay(m: Match, u: Unit, o: MinesOrder, dt: number): void {
  if (Math.hypot(o.x - u.x, o.y - u.y) > AT_SPOT) return steerTo(m, u, o.x, o.y, dt);
  o.t -= dt;
  if (o.t > 0) return;
  if (o.laid === 0) {
    if (m.minerals[u.side] < FIELD_COST) {
      m.events.push({ type: 'refused', side: u.side, reason: 'cost' });
      return void (u.order = { type: 'idle' });
    }
    m.minerals[u.side] -= FIELD_COST;
  }
  const [dx, dy] = CORNERS[o.laid] ?? [0, 0];
  const [x, y] = [o.x + dx * SPREAD, o.y + dy * SPREAD];
  if (standable(m, x, y)) m.mines.push({ side: u.side, x, y });
  [o.laid, o.t] = [o.laid + 1, LAY_EVERY];
  if (o.laid >= FIELD) u.order = { type: 'idle' };
}

/** Whether an enemy ground unit stands on the mine. */
const tripped = (m: Match, mine: Mine): boolean =>
  m.units.some((o) => o.side !== mine.side && o.hp > 0 && o.inside === 0 && !UNITS[o.kind].air &&
    Math.hypot(o.x - mine.x, o.y - mine.y) <= TRIGGER);

/** Sets off every mine an enemy steps on (after the units moved this tick). */
export function stepMines(m: Match): void {
  if (m.mines.length === 0) return;
  const gone = m.mines.filter((mine) => tripped(m, mine));
  if (gone.length === 0) return;
  m.mines = m.mines.filter((mine) => !gone.includes(mine));
  for (const mine of gone) {
    blastAt(m, mine.side, MINE, mine.x, mine.y, BLAST);
    m.events.push({ type: 'mine', side: mine.side, x: mine.x, y: mine.y });
  }
}

/** The mines a side sees: its own (the enemy's stay hidden). */
export const minesSeenBy = (m: Match, side: Side): Mine[] => m.mines.filter((mine) => mine.side === side);
