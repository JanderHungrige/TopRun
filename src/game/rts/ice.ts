import { ICE } from '../../data/rts/cold';
import { familyOfKind, type Family } from '../../data/rts/families';
import { UNITS, type UnitKind, type Weapon } from '../../data/rts/match-kinds';
import type { Cold } from './cold-types';
import type { Match, Unit } from './match-types';
import { KIND } from './terrain';
import type { Ground } from './terrain-types';

// Frozen lakes (doc 268), pure: open to walk on, each cell with a strength that weight, shells and heat take and the cold
// gives back; at nought it is open water for a while: what is heavy sinks, everybody else climbs out hurt and soaked.

/** The lakes of a map at the start: their cells, all at full strength. */
export function iceOf(g: Ground): { lake: readonly number[]; ice: Float32Array } {
  const lake: number[] = [];
  const ice = new Float32Array(g.kind.length);
  for (let i = 0; i < g.kind.length; i++) {
    if (g.kind[i] !== KIND.ice) continue;
    lake.push(i);
    ice[i] = ICE.full;
  }
  return { lake, ice };
}

const LIGHT: ReadonlySet<Family | null> = new Set<Family | null>(['steward', 'hewer']);

/** What a unit's weight takes from the ice a second: nothing for who walks, hovers or flies, or was born on it (doc 274). */
export function weighs(kind: UnitKind): number {
  const s = UNITS[kind];
  if (s.air || LIGHT.has(familyOfKind(kind))) return 0;
  return kind === 'stomper' ? ICE.stomper : s.large ? ICE.heavy : s.vehicle ? ICE.light : 0;
}

/** Too heavy for the ice: it plans its way round the lakes (paths.ts). */
export const heavy = (kind: UnitKind): boolean => weighs(kind) >= ICE.heavy;

const cellAt = (m: Match, x: number, y: number): number => {
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  return cx >= 0 && cy >= 0 && cx < m.cells && cy < m.cells ? cy * m.cells + cx : -1;
};

/** Whether a point lies on a lake, frozen or broken. */
export const onLake = (m: Match, x: number, y: number): boolean => m.cold !== null && m.ground.kind[cellAt(m, x, y)] === KIND.ice;

/** Whether a point lies in a hole in the ice: what falls there leaves no wreck. */
export const inHole = (m: Match, x: number, y: number): boolean => onLake(m, x, y) && m.grid.blocked[cellAt(m, x, y)] === 1;

/** A blast on the ice: every cell within its splash cracks. */
export function strikeIce(m: Match, w: Weapon, x: number, y: number): void {
  const c = m.cold;
  if (!c || !w.splash || !onLake(m, x, y)) return;
  const [r, n, hit] = [Math.max(0.5, w.splash), m.cells, ICE.blast.base + w.damage * ICE.blast.share];
  for (let cy = Math.max(0, Math.floor(y - r)); cy <= Math.min(n - 1, Math.floor(y + r)); cy++) {
    for (let cx = Math.max(0, Math.floor(x - r)); cx <= Math.min(n - 1, Math.floor(x + r)); cx++) {
      const i = cy * n + cx;
      const inside = (cx === Math.floor(x) && cy === Math.floor(y)) || Math.hypot(cx + 0.5 - x, cy + 0.5 - y) <= r;
      if (inside && m.ground.kind[i] === KIND.ice) c.ice[i] = Math.max(0, (c.ice[i] ?? 0) - hit);
    }
  }
}

/** The weight on every cell of a lake now. */
function loads(m: Match): Map<number, number> {
  const out = new Map<number, number>();
  for (const u of m.units) {
    const w = u.hp > 0 && u.inside === 0 ? weighs(u.kind) : 0;
    const i = w > 0 ? cellAt(m, u.x, u.y) : -1;
    if (i >= 0 && m.ground.kind[i] === KIND.ice) out.set(i, (out.get(i) ?? 0) + w);
  }
  return out;
}

/** Who was on a cell that gave way: the heavy sink, the others climb out hurt and soaked (eject puts them on firm ground). */
function plunge(m: Match, i: number): void {
  for (const u of m.units) {
    if (u.hp <= 0 || u.inside !== 0 || UNITS[u.kind].air || familyOfKind(u.kind) === 'steward' || cellAt(m, u.x, u.y) !== i) continue;
    if (UNITS[u.kind].large || heavy(u.kind)) {
      u.hp = 0;
      m.events.push({ type: 'sunk', side: u.side, kind: u.kind, x: u.x, y: u.y });
    } else [u.hp, u.warm] = [Math.max(1, u.hp - ICE.soaked * UNITS[u.kind].hp), 0];
  }
}

const openWater = (m: Match, i: number, water: boolean): void => {
  m.grid.blocked[i] = water ? 1 : 0;
  m.fields.clear();
  m.paths = [];
};

function breakIce(m: Match, c: Cold, i: number): void {
  const n = m.cells;
  c.holes.push({ i, t: ICE.hole });
  plunge(m, i);
  openWater(m, i, true);
  for (const j of [i - 1, i + 1, i - n, i + n]) if (m.ground.kind[j] === KIND.ice && m.grid.blocked[j] === 0) c.ice[j] = Math.max(1, (c.ice[j] ?? 0) - ICE.near);
  m.events.push({ type: 'iceBroke', side: 0, x: (i % n) + 0.5, y: Math.floor(i / n) + 0.5 });
}

/** The holes freeze over, but not beside a fire. */
function refreeze(m: Match, c: Cold, dt: number): void {
  if (c.holes.length === 0) return;
  for (const h of c.holes) {
    if ((c.heat[h.i] ?? 0) === 0) h.t -= dt;
    if (h.t > 0) continue;
    c.ice[h.i] = ICE.refrozen;
    openWater(m, h.i, false);
  }
  c.holes = c.holes.filter((h) => h.t > 0);
}

/** One step of the lakes (`dt` seconds): weight and heat take, the cold gives back, what is at nought breaks. */
export function stepIce(m: Match, c: Cold, dt: number): void {
  if (c.lake.length === 0) return;
  const on = loads(m);
  for (const i of c.lake) {
    if (m.grid.blocked[i] === 1) continue;
    const [was, load, hot] = [c.ice[i] ?? 0, on.get(i) ?? 0, (c.heat[i] ?? 0) !== 0];
    if (was >= ICE.full && load === 0 && !hot) continue;
    const left = was > 0 ? Math.min(ICE.full, was + (load === 0 && !hot ? ICE.heals : -load - (hot ? ICE.heat : 0)) * dt) : 0;
    c.ice[i] = Math.max(0, left);
    if (left <= 0) breakIce(m, c, i);
    else if (was > ICE.warns && left <= ICE.warns && load > 0) m.events.push({ type: 'crack', side: 0, x: (i % m.cells) + 0.5, y: Math.floor(i / m.cells) + 0.5 });
  }
  refreeze(m, c, dt);
}

/** Whether a heavy unit keeps off the lakes from where it stands (one already out on the ice has to get off it). */
export const shuns = (m: Match, u: Unit): boolean => (m.cold?.lake.length ?? 0) > 0 && heavy(u.kind) && !onLake(m, u.x, u.y);

