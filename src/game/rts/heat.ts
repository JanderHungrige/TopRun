import { BRAZIER_LIFE, BRUSH_FIRE, BURN_DOWN, EMBERS, HEATER_BURNS, KITCHEN, LESSER_LIGHT, LIGHTS, RELIGHT, TORCHES, WARMS } from '../../data/rts/cold';
import { familyOfBuilding } from '../../data/rts/families';
import { BUILDINGS, UNITS, type BuildingKind, type Side } from '../../data/rts/match-kinds';
import type { Cold } from './cold-types';
import type { Building, Match, Refusal, Unit } from './match-types';

// Where it is warm in the winter (doc 267), pure: every fire stamps its circle into the match's heat, twice a second; heat plants
// take their fuel and go out without it, fire drums burn down, what has fallen burns on for a while. Both sides warm up at any fire.

/** A cell is warm by somebody's fire (1), by one of the commander's (2, which wakes frozen nests, doc 269). */
export const ANY = 1;
export const OURS = 2;
/** Glow from which the Stewards' ground counts as lit (glow.ts). */
const LIT = 128;

/** A burning fire with its reach: what the heat is stamped from, and what the scene lights. */
export interface FireAt {
  x: number;
  y: number;
  r: number;
  side: Side | null;
  from: 'heater' | 'brazier' | 'kitchen' | 'house' | 'torch' | 'ember';
}

/** The heat plant burns: finished, not switched off, and there is fuel. */
export const burns = (b: Building): boolean => b.kind === 'heater' && b.done && b.hp > 0 && !b.off && b.lit;

function houseReach(c: Cold, b: Building): number {
  if (!b.done || b.hp <= 0) return 0;
  if (b.kind === 'heater' && !burns(b)) return 0;
  return b.kind === 'hq' && !c.boiler ? 0 : (WARMS[b.kind] ?? 0);
}

const unitReach = (u: Unit): number => {
  if (u.kind === 'kitchen') return u.still >= KITCHEN.after ? KITCHEN.parked : KITCHEN.moving;
  return TORCHES[u.kind] ?? 0;
};

const houseFrom = (kind: BuildingKind): FireAt['from'] => (kind === 'heater' || kind === 'brazier' ? kind : 'house');

/** Put out by the Ice Hewers' snuffers, and not burning again yet (doc 274). */
/** Whether a fire has been put out and cannot burn yet (doc 274). */
export const snuffed = (c: Cold | null, t: { id: number }): boolean => c !== null && c.doused.length > 0 && c.doused.some((d) => d.id === t.id);

/** Every fire that burns now but the burning green. */
export function firesOf(m: Match): FireAt[] {
  const c = m.cold;
  if (!c) return [];
  const out: FireAt[] = [];
  for (const b of m.buildings) {
    const r = houseReach(c, b);
    if (r > 0) out.push({ x: b.x, y: b.y, r, side: b.side, from: houseFrom(b.kind) });
  }
  for (const u of m.units) {
    const r = u.hp > 0 && u.inside === 0 && !snuffed(c, u) ? unitReach(u) : 0;
    if (r > 0) out.push({ x: u.x, y: u.y, r, side: u.side, from: u.kind === 'kitchen' ? 'kitchen' : 'torch' });
  }
  for (const e of c.embers) out.push({ x: e.x, y: e.y, r: e.r, side: null, from: 'ember' });
  return out;
}

function stamp(m: Match, heat: Uint8Array, x: number, y: number, r: number, bits: number): void {
  const n = m.cells;
  for (let cy = Math.max(0, Math.floor(y - r)); cy <= Math.min(n - 1, Math.floor(y + r)); cy++) {
    for (let cx = Math.max(0, Math.floor(x - r)); cx <= Math.min(n - 1, Math.floor(x + r)); cx++) {
      if ((cx + 0.5 - x) ** 2 + (cy + 0.5 - y) ** 2 <= r * r) heat[cy * n + cx] = (heat[cy * n + cx] ?? 0) | bits;
    }
  }
}

/** Draws the heat anew: every fire, the burning green and the Stewards' lit ground. */
export function stampHeat(m: Match): void {
  const c = m.cold;
  if (!c) return;
  c.heat.fill(0);
  for (const f of firesOf(m)) stamp(m, c.heat, f.x, f.y, f.r, f.side === 0 ? ANY | OURS : ANY);
  for (const f of m.ground.fires) stamp(m, c.heat, (f.i % m.cells) + 0.5, Math.floor(f.i / m.cells) + 0.5, BRUSH_FIRE, f.side === 0 ? ANY | OURS : ANY);
  for (let i = 0; i < m.glow.length; i++) if ((m.glow[i] ?? 0) >= LIT) c.heat[i] = (c.heat[i] ?? 0) | ANY;
}

/** What warms a cell (0: nothing; everywhere on a map without cold). */
export function heatAt(m: Match, x: number, y: number): number {
  if (!m.cold) return ANY;
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  return cx < 0 || cy < 0 || cx >= m.cells || cy >= m.cells ? 0 : (m.cold.heat[cy * m.cells + cx] ?? 0);
}

/** A heat plant's fuel for this tick; out without any, lit again once there is a little. */
function stoke(m: Match, b: Building, dt: number): void {
  const was = burns(b);
  if (b.off || (b.lit && m.fuel[0] <= 0)) b.lit = false;
  else if (!b.lit && m.fuel[0] >= RELIGHT && !snuffed(m.cold, b)) b.lit = true;
  if (b.lit) m.fuel[0] = Math.max(0, m.fuel[0] - HEATER_BURNS * dt);
  if (burns(b) !== was) m.events.push({ type: 'heat', side: 0, x: b.x, y: b.y, on: !was });
}

/** One tick of every fire that is fed or burns down. */
export function stepHeaters(m: Match, c: Cold, dt: number): void {
  let any = false;
  for (const b of m.buildings) {
    if (!b.done || b.hp <= 0 || b.held) continue;
    if (b.kind === 'heater') {
      stoke(m, b, dt);
      any ||= burns(b);
    }
    if (b.kind !== 'brazier') continue;
    b.life = b.life === 0 ? BRAZIER_LIFE : b.life - dt;
    if (b.life <= 0) [b.hp, b.burnt] = [0, true];
  }
  c.out = any ? 0 : c.out + dt;
  if (c.embers.length === 0) return;
  for (const e of c.embers) e.t -= dt;
  c.embers = c.embers.filter((e) => e.t > 0);
}

/** The commander's fire that shines furthest out, toward the enemy's main: what raids and every third wave go for (doc 267). */
export function brightest(m: Match, home: { x: number; y: number }, standing: boolean): Building | Unit | null {
  let best: Building | Unit | null = null;
  let least = Infinity;
  const look = (t: Building | Unit, shines: boolean): void => {
    const d = Math.hypot(t.x - home.x, t.y - home.y);
    if (shines && t.side === 0 && !t.held && t.hp > 0 && d < least) [best, least] = [t, d];
  };
  if (!m.cold) return null;
  for (const b of m.buildings) look(b, burns(b) || (b.kind === 'brazier' && b.done));
  if (!standing) for (const u of m.units) look(u, u.kind === 'kitchen' && u.inside === 0 && u.still >= KITCHEN.after);
  return best;
}

/** What falls in the winter burns on; a light of the Stewards' that goes out takes warmth from the whole map. */
export function fellInWinter(m: Match, t: Unit | Building): void {
  const c = m.cold;
  if (!c) return;
  if (t.cat === 'unit') {
    if (UNITS[t.kind].vehicle && !UNITS[t.kind].air && familyOfUnitBurns(t)) c.embers.push({ x: t.x, y: t.y, ...EMBERS.vehicle });
    return;
  }
  if (t.side === 1 && familyOfBuilding(t.kind) === 'steward') return lightOut(m, c, t);
  if (t.done && t.size >= 2 && t.kind !== 'cocoon' && familyOfBuilding(t.kind) !== 'hewer') c.embers.push({ x: t.x, y: t.y, ...EMBERS.building });
}

/** What the Stewards drive is light, what the Ice Hewers drive is ice: neither leaves a fire. */
const familyOfUnitBurns = (u: Unit): boolean => UNITS[u.kind].shield === undefined;

function lightOut(m: Match, c: Cold, b: Building): void {
  if (!b.done || b.kind === 'rift') return;
  const by = LIGHTS[b.kind] ?? LESSER_LIGHT;
  c.degrees -= by;
  m.events.push({ type: 'colder', side: 1, x: b.x, y: b.y, by });
}

const ownBuilding = (m: Match, side: Side, id: number): Building | null => {
  const b = m.byId.get(id);
  return b?.cat === 'building' && b.side === side && b.hp > 0 && !b.held ? b : null;
};

/** Switches a heat plant off, or on again. */
export function stokeOrder(m: Match, side: Side, id: number): Refusal | null {
  const b = ownBuilding(m, side, id);
  if (!b || b.kind !== 'heater' || !b.done) return 'kind';
  b.off = !b.off;
  return null;
}

/** Whether one of our own buildings may be burnt down for its heat: finished, no command post, no line of fence or wall, no fire drum. */
export const mayBurn = (m: Match, b: Building): boolean =>
  m.cold !== null && b.side === 0 && b.done && b.hp > 0 && !b.held && b.kind !== 'hq' && b.kind !== 'brazier' && !BUILDINGS[b.kind].line;

/** Burns one of our own buildings down: a part of its price comes back as fuel, and its fire warms for a while. */
export function burnDown(m: Match, side: Side, id: number): Refusal | null {
  const b = ownBuilding(m, side, id);
  if (!b || !m.cold || !mayBurn(m, b)) return 'kind';
  m.fuel[side] += Math.round(BUILDINGS[b.kind].cost * BURN_DOWN);
  m.cold.burnt += 1;
  [b.hp, b.burnt] = [0, true];
  return null;
}
