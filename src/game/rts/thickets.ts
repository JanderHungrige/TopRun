import { familyOfKind } from '../../data/rts/families';
import { GREENS } from '../../data/rts/greens';
import { UNITS, type Side, type Weapon } from '../../data/rts/match-kinds';
import { explosive } from './glow-burn';
import type { Match, Unit } from './match';
import type { Fire, Ground } from './terrain-types';
import { catchChance, SPARKS, WIND_DIRS } from './wind';

// The jungle's green (doc 223): it hides what stands in it from further than two cells, slows ground units (not the
// Swarm's, at home in it) and burns — flame weapons set it alight, the commander's explosives too once Incendiary Shells
// is researched; a fire burns eight seconds, hurts every ground unit in it, spreads once by chance and leaves burnt,
// open ground. Each world's green has its own numbers (data/rts/greens.ts): the steppe's grass hides only who goes on
// foot, burns with the wind and grows back (doc 260). Pure and deterministic (the match's seeded random).

export const BARE = 0;
export const GREEN = 1;
export const BURNING = 2;
export const BURNT = 3;

/** The jungle's numbers: a ground unit's pace in the green, the seconds a cell burns and after which its fire spreads. */
export const THICKET_PACE = GREENS.jungle.pace;
export const BURN = GREENS.jungle.burn;
export const SPREAD_AT = GREENS.jungle.spreadAt;
/** Damage a second to a ground unit in a burning cell. */
export const FIRE_DPS = 6;

/** The neighbours a fire tries, by their direction (WIND_DIRS), in a fixed order: the four sides, then the corners. */
const SIDES = [2, 6, 4, 0] as const;
const CORNERS = [1, 3, 5, 7] as const;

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
  return b === GREEN || b === BURNING ? m.ground.rule.pace : 1;
}

/** Whether a cell `dx, dy` away from the one who looks is hidden by the green (fliers, flares and reveals see in). The
 * steppe's grass hides no cell, only who stands in it on foot (veil.ts). */
export const greenHides = (g: Ground, at: number, dx: number, dy: number, air: boolean): boolean =>
  !air && g.brush[at] === GREEN && g.rule.hides === 'all' && dx * dx + dy * dy > g.rule.see * g.rule.see;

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
  g.fires.push({ i, t: g.rule.burn, side, spread: false });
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

/** The green cell `far` steps from cell i in a direction, or −1. */
function greenAt(m: Match, i: number, dir: number, far: number): number {
  const n = m.cells;
  const [dx, dy] = WIND_DIRS[dir] ?? [0, 0];
  const [x, y] = [(i % n) + dx * far, Math.floor(i / n) + dy * far];
  if (x < 0 || y < 0 || x >= n || y >= n) return -1;
  return m.ground.brush[y * n + x] === GREEN ? y * n + x : -1;
}

/** A fire's one spread: each green neighbour catches by chance, in a fixed order; with a wind by how far downwind it
 * lies, and in a strong one sparks fly a cell further (doc 260). */
function spread(m: Match, f: Fire): void {
  const [w, calm] = [m.wind, m.ground.rule.spread];
  for (const dir of w && w.force > 0 ? [...SIDES, ...CORNERS] : SIDES) {
    const j = greenAt(m, f.i, dir, 1);
    if (j >= 0 && m.rng.chance(catchChance(w, dir, calm))) ignite(m, j, f.side);
  }
  const over = w?.force === 2 ? greenAt(m, f.i, w.dir, 2) : -1;
  if (over >= 0 && m.rng.chance(SPARKS)) ignite(m, over, f.side);
}

/** Whether a building stands on a cell: nothing grows back under it. */
const builtOn = (m: Match, i: number): boolean => {
  const [x, y] = [i % m.cells, Math.floor(i / m.cells)];
  return m.buildings.some((b) => x >= b.cx && y >= b.cy && x < b.cx + b.size && y < b.cy + b.size);
};

/** Burnt grass grows back after a while (doc 260). */
function stepRegrow(m: Match, dt: number): void {
  const g = m.ground;
  if (g.regrow.length === 0) return;
  for (const r of g.regrow) {
    r.t -= dt;
    if (r.t <= 0 && g.brush[r.i] === BURNT && !builtOn(m, r.i)) g.brush[r.i] = GREEN;
  }
  g.regrow = g.regrow.filter((r) => r.t > 0);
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
  stepRegrow(m, dt);
  if (g.fires.length === 0) return;
  const count = g.fires.length;
  for (let k = 0; k < count; k++) {
    const f = g.fires[k];
    if (!f) continue;
    f.t -= dt;
    if (!f.spread && f.t <= g.rule.burn - g.rule.spreadAt) {
      f.spread = true;
      spread(m, f);
    }
  }
  scorchUnits(m, dt);
  const n = m.cells;
  for (const f of g.fires) {
    if (f.t > 0) continue;
    g.brush[f.i] = BURNT;
    if (g.rule.regrow > 0) g.regrow.push({ i: f.i, t: g.rule.regrow });
    m.events.push({ type: 'burnt', side: f.side, x: (f.i % n) + 0.5, y: Math.floor(f.i / n) + 0.5 });
  }
  g.fires = g.fires.filter((f) => f.t > 0);
}
