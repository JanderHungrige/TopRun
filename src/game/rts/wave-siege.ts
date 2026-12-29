import { BUILDINGS, UNITS } from '../../data/rts/match-kinds';
import { knownBuildings } from './fog';
import type { Building, Match, Unit } from './match';
import { issue } from './match-orders';
import { attackMove, homeStaging } from './brain-kit';

// A wave against a held height (doc 216; doc 187's known issue): when the commander's HQ stands above the wave and
// the family has seen defences at the top of its ramp, the wave's long guns — units that reach at least SIEGE_RANGE and
// hit buildings harder (the hive's bombards, the Warpacks' hurlers) — shell those defences from below, out of their
// reach, while the rest of the wave waits further back; the wave goes up once the defences there have fallen, the guns
// are gone, or after SIEGE_MAX seconds. Once per wave.

const SIDE = 1;
export const SIEGE_RANGE = 9;
export const SIEGE_MAX = 75;
/** How near the top of the ramp a defence counts as holding it, and how far back from it the rest of the wave waits. */
const FRONT = 8;
const WAIT_BACK = 13;

export const isGun = (u: Unit): boolean =>
  UNITS[u.kind].weapon.range >= SIEGE_RANGE && (UNITS[u.kind].weapon.vsBuilding ?? 0) > 0;

const holds = (b: Building): boolean => {
  const st = BUILDINGS[b.kind];
  return (st.weapon !== undefined && st.weapon.hits !== 'air') || b.kind === 'bunker';
};

/** The defences the family knows of at the top of the commander's ramp that still stand. */
export function frontDefences(m: Match): Building[] {
  const top = homeStaging(m, 0, FRONT);
  return knownBuildings(m, SIDE).filter((b) => b.side !== SIDE && holds(b) && Math.hypot(b.x - top.x, b.y - top.y) < FRONT)
    .map((b) => m.byId.get(b.id))
    .filter((b): b is Building => b !== undefined && b.cat === 'building' && b.hp > 0);
}

const centre = (us: readonly Unit[]): { x: number; y: number } => ({
  x: us.reduce((a, u) => a + u.x, 0) / us.length, y: us.reduce((a, u) => a + u.y, 0) / us.length,
});

/** The guns shell the nearest defence; the rest wait WAIT_BACK cells from it, toward the wave. */
function shell(m: Match, wave: readonly Unit[], guns: readonly Unit[], targets: readonly Building[]): void {
  const c = centre(wave);
  const t = [...targets].sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]!;
  const free = guns.filter((u) => !(u.order.type === 'attack' && u.order.target === t.id));
  if (free.length > 0) issue(m, SIDE, { type: 'attack', ids: free.map((u) => u.id), target: t.id });
  const d = Math.hypot(c.x - t.x, c.y - t.y) || 1;
  const wait = { x: t.x + ((c.x - t.x) / d) * WAIT_BACK, y: t.y + ((c.y - t.y) / d) * WAIT_BACK };
  const rest = wave.filter((u) => !isGun(u) && u.target === 0);
  if (rest.length > 0) attackMove(m, SIDE, rest, wait.x, wait.y);
}

/** Runs the siege for this think; true while it lasts (the wave's other orders wait). `from`: when it began (0: not
 * yet, −1: over for this wave); returns the new value through `set`. */
export function siege(m: Match, wave: readonly Unit[], uphill: boolean, from: number, set: (t: number) => void): boolean {
  if (from < 0) return false;
  const guns = wave.filter(isGun);
  const targets = frontDefences(m);
  if (!uphill || guns.length === 0 || targets.length === 0 || (from > 0 && m.time - from > SIEGE_MAX)) {
    set(-1);
    return false;
  }
  if (from === 0) set(m.time);
  shell(m, wave, guns, targets);
  return true;
}
