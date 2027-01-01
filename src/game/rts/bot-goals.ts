import { buildingsOf, mainOf, unitsOf } from './brain-kit';
import { other, type Building, type Match, type Unit } from './match';
import { issue } from './match-orders';
import { heldCore } from './outpost';
import { GREEN } from './thickets';
import { WIND_DIRS } from './wind';

// The bot commander's eye for a steppe mission's own goals (docs 260, 262): a cut-off outpost comes before the enemy's base,
// and idle flame teams set the tall grass on fire, downwind of home.

const SIDE = 0;
/** How far from home a field may be lit, and how near a flame team looks for one. */
const SAFE = 13;
const SEEK = 45;
/** The fires it lights a match at most, and how near none of ours may stand to one. */
const FIRES = 3;
const CLEAR = 5;

/** The enemy's building nearest to home: what is left to do once its main one is gone (the lights of doc 271). */
function remnant(m: Match): Building | null {
  const home = mainOf(m, SIDE);
  const far = (b: Building): number => (home ? Math.hypot(b.x - home.x, b.y - home.y) : 0);
  return buildingsOf(m, other(SIDE)).sort((a, b) => far(a) - far(b) || a.id - b.id)[0] ?? null;
}

/** Where the army marches: to the outpost while it is cut off, else to the enemy's main building, then to what still stands. */
export function marchTo(m: Match): { x: number; y: number } | null {
  return heldCore(m) ?? mainOf(m, other(SIDE)) ?? remnant(m);
}

/** The nearest grass a team may light: far enough from home that the wind does not bring the fire back. */
function field(m: Match, u: Unit, home: { x: number; y: number }): { x: number; y: number } | null {
  const [dx, dy] = WIND_DIRS[m.wind?.dir ?? 0] ?? [0, 0];
  let best: { x: number; y: number } | null = null;
  let least = SEEK;
  for (let i = 0; i < m.ground.brush.length; i += 1) {
    if (m.ground.brush[i] !== GREEN) continue;
    const [x, y] = [(i % m.cells) + 0.5, Math.floor(i / m.cells) + 0.5];
    const [hx, hy] = [home.x - x, home.y - y];
    if (Math.hypot(hx, hy) < SAFE || (hx * dx + hy * dy) / Math.hypot(hx, hy) > 0.6) continue;
    const d = Math.hypot(u.x - x, u.y - y);
    if (d < least) [least, best] = [d, { x, y }];
  }
  return best;
}

/** Whether one of ours, but for the flame team itself, is near enough to burn too. */
const oursNear = (m: Match, u: Unit, at: { x: number; y: number }): boolean =>
  m.units.some((o) => o !== u && o.side === SIDE && o.hp > 0 && o.inside === 0 && Math.hypot(o.x - at.x, o.y - at.y) < CLEAR);

/** Flame teams with nothing to do light the grass, a few times a match and on once the enemy's base is gone; only in a world with a wind. */
export function burnFields(m: Match, s: { lit: number }): void {
  const home = m.wind ? mainOf(m, SIDE) : null;
  if (!home || (s.lit >= FIRES && mainOf(m, other(SIDE)))) return;
  for (const u of unitsOf(m, SIDE, 'flamer')) {
    if (u.order.type !== 'idle' || u.inside !== 0) continue;
    const at = field(m, u, home);
    if (at && !oursNear(m, u, at) && issue(m, SIDE, { type: 'burn', ids: [u.id], x: at.x, y: at.y }) === null) s.lit += 1;
  }
}
