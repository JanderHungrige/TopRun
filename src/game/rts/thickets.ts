import { familyOfKind } from '../../data/rts/families';
import { UNITS, type Side, type Weapon } from '../../data/rts/match-kinds';
import { explosive } from './glow-burn';
import type { Match, Unit } from './match';
import type { Fire, Ground } from './terrain-types';

// The jungle's green (doc 223): it hides what stands in it from further than two cells, slows ground units (not the
// Swarm's, at home in it) and burns — flame weapons set it alight, the commander's explosives too once Incendiary Shells
// is researched; a fire burns eight seconds, hurts every ground unit in it, spreads once by chance and leaves burnt,
// open ground. Pure and deterministic (the match's seeded random).

export const BARE = 0;
export const GREEN = 1;
export const BURNING = 2;
export const BURNT = 3;

/** A ground unit's pace in the green. */
export const THICKET_PACE = 0.6;
/** Cells from which the green is seen into (squared below). */
export const THICKET_SEE = 2;
const SEE2 = THICKET_SEE * THICKET_SEE;
/** Seconds a cell burns. */
export const BURN = 8;
/** Seconds after which a fire spreads, once. */
export const SPREAD_AT = 3;
/** The chance each green neighbour catches when a fire spreads. */
export const SPREAD = 0.3;
/** Damage a second to a ground unit in a burning cell. */
export const FIRE_DPS = 6;

const NEIGHBOURS: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function cellOf(n: number, x: number, y: number): number {
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  return cx >= 0 && cy >= 0 && cx < n && cy < n ? cy * n + cx : -1;
}

/** The green's state under a world point (bare off the map). */
export function brushAt(g: Ground, n: number, x: number, y: number): number {
  const i = cellOf(n, x, y);
  return i < 0 ? BARE : (g.brush[i] ?? BARE);
}

/** Whether a map has any green at all (most desert maps do not). */
export const hasGreen = (g: Ground): boolean => g.brush.some((b) => b === GREEN || b === BURNING);

/** A ground unit's pace factor here: slowed in green and fire, the Swarm's creatures and fliers not. */
export function thicketPace(m: Match, u: Unit): number {
  if (UNITS[u.kind].air || familyOfKind(u.kind) === 'swarm') return 1;
  const b = brushAt(m.ground, m.cells, u.x, u.y);
  return b === GREEN || b === BURNING ? THICKET_PACE : 1;
}

/** Whether a cell `dx, dy` away from the one who looks is hidden by the green (fliers, flares and reveals see in). */
export const greenHides = (g: Ground, at: number, dx: number, dy: number, air: boolean): boolean =>
  !air && g.brush[at] === GREEN && dx * dx + dy * dy > SEE2;

/** The same rule between two world points (orders between vision updates). */
export function greenHidesPoint(m: Match, vx: number, vy: number, x: number, y: number, air: boolean): boolean {
  const i = cellOf(m.cells, x, y);
  if (i < 0) return false;
  return greenHides(m.ground, i, Math.floor(x) - Math.floor(vx), Math.floor(y) - Math.floor(vy), air);
}

/** Whether a ground unit stands in the green (firing from it gives it away, doc 223). */
export const inGreen = (m: Match, u: Unit): boolean => !UNITS[u.kind].air && brushAt(m.ground, m.cells, u.x, u.y) === GREEN;

/** Whether a weapon of `side` sets the green alight: flame always, the commander's explosives after Incendiary Shells. */
export const setsFire = (m: Match, side: Side, w: Weapon): boolean =>
  w.burns === true || (side === 0 && explosive(w) && m.levels[0].incendiary > 0);

/** Sets a green cell burning for `side`. */
export function ignite(m: Match, i: number, side: Side): void {
  const g = m.ground;
  if (g.brush[i] !== GREEN) return;
  g.brush[i] = BURNING;
  g.fires.push({ i, t: BURN, side, spread: false });
  m.events.push({ type: 'fire', side, x: (i % m.cells) + 0.5, y: Math.floor(i / m.cells) + 0.5 });
}

/** What a hit with `w` by `side` at (x, y) does to the green: every green cell within its splash catches. */
export function igniteHit(m: Match, side: Side, w: Weapon, x: number, y: number): void {
  if (!setsFire(m, side, w)) return;
  const r = Math.max(w.splash ?? 0, 0) + 0.5;
  const n = m.cells;
  for (let cy = Math.max(0, Math.floor(y - r)); cy <= Math.min(n - 1, Math.floor(y + r)); cy++) {
    for (let cx = Math.max(0, Math.floor(x - r)); cx <= Math.min(n - 1, Math.floor(x + r)); cx++) {
      const inCell = cx === Math.floor(x) && cy === Math.floor(y);
      if (inCell || Math.hypot(cx + 0.5 - x, cy + 0.5 - y) <= r) ignite(m, cy * n + cx, side);
    }
  }
}

/** A fire's one spread: each green neighbour catches by chance, in a fixed order. */
function spread(m: Match, f: Fire): void {
  const n = m.cells;
  const [x, y] = [f.i % n, Math.floor(f.i / n)];
  for (const [dx, dy] of NEIGHBOURS) {
    const [nx, ny] = [x + dx, y + dy];
    if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
    const j = ny * n + nx;
    if (m.ground.brush[j] === GREEN && m.rng.chance(SPREAD)) ignite(m, j, f.side);
  }
}

/** Every ground unit in a burning cell takes the fire's damage (a shield first). */
function scorchUnits(m: Match, dt: number): void {
  const d = FIRE_DPS * dt;
  for (const u of m.units) {
    if (u.hp <= 0 || u.inside !== 0 || UNITS[u.kind].air || brushAt(m.ground, m.cells, u.x, u.y) !== BURNING) continue;
    u.calm = 0;
    if (u.shield > 0) u.shield = Math.max(0, u.shield - d);
    else u.hp -= d;
  }
}

/** One tick of the fires: they burn down, spread once, hurt, and leave burnt ground. */
export function stepFires(m: Match, dt: number): void {
  const g = m.ground;
  if (g.fires.length === 0) return;
  const count = g.fires.length;
  for (let k = 0; k < count; k++) {
    const f = g.fires[k];
    if (!f) continue;
    f.t -= dt;
    if (!f.spread && f.t <= BURN - SPREAD_AT) {
      f.spread = true;
      spread(m, f);
    }
  }
  scorchUnits(m, dt);
  const n = m.cells;
  for (const f of g.fires) {
    if (f.t > 0) continue;
    g.brush[f.i] = BURNT;
    m.events.push({ type: 'burnt', side: f.side, x: (f.i % n) + 0.5, y: Math.floor(f.i / n) + 0.5 });
  }
  g.fires = g.fires.filter((f) => f.t > 0);
}
