import { UNITS } from '../../data/rts/match-kinds';
import type { Match } from './match-types';

// An attack on the commander's base, watched from outside the simulation (doc 232): it begins when enough enemy fighters
// stand at its buildings, ends when none has for a while, and was beaten off when enough of them fell. Pure; the scene
// says so and plays the fanfare.

export const ASSAULT_FROM = 3;
export const ASSAULT_NEAR = 14;
export const ASSAULT_OVER = 4;
/** Ticks between two looks. */
export const ASSAULT_LOOK = 10;

export interface Assault {
  /** Enemies fallen near the base since the attack began; null while there is none. */
  fallen: number | null;
  lastSeen: number;
}

export const newAssault = (): Assault => ({ fallen: null, lastSeen: 0 });

const atBase = (m: Match, x: number, y: number): boolean =>
  m.buildings.some((b) => b.side === 0 && b.hp > 0 && Math.hypot(b.x - x, b.y - y) <= ASSAULT_NEAR);

/** Follows an attack for one tick; the number of enemies that fell when it has just been beaten off, else null. */
export function watchAssault(a: Assault, m: Match): number | null {
  if (a.fallen !== null) {
    for (const e of m.events) if (e.type === 'death' && e.side === 1 && !e.building && atBase(m, e.x, e.y)) a.fallen += 1;
  }
  if (m.tick % ASSAULT_LOOK !== 0) return null;
  const near = m.units.filter((u) => u.side === 1 && u.hp > 0 && !UNITS[u.kind].worker && atBase(m, u.x, u.y)).length;
  if (near >= ASSAULT_FROM || (near > 0 && a.fallen !== null)) {
    a.fallen ??= 0;
    a.lastSeen = m.time;
    return null;
  }
  if (a.fallen === null || m.time - a.lastSeen < ASSAULT_OVER) return null;
  const n = a.fallen;
  a.fallen = null;
  return n >= ASSAULT_FROM ? n : null;
}
