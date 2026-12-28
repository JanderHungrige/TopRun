import { FAMILY } from '../../data/rts/families';
import { UNITS, type Weapon } from '../../data/rts/match-kinds';
import { sees } from './fog';
import { angleOf } from './facing';
import { LIT } from './glow';
import type { Match, Unit } from './match';

// Burning the Stewards' glow (doc 162; owner: "Explosionen und Feuer"): every explosive hit of the commander burns the
// cells round it dark for a while, and a commander unit with an explosive weapon that has nothing to fight shoots at
// the nearest lit glow it sees in range, once a second.

const SCORCH = 20;
const BURN_EVERY = 20; // ticks between a unit's looks for glow to burn
const GLOWING = 1; // the side whose ground glows

/** A weapon that burns glow: splash, a shell or a rocket. */
export const explosive = (w: Weapon): boolean => (w.splash ?? 0) > 0 || w.look === 'cannon' || w.look === 'rocket';

/** Burns the glow within `r` cells of a point. */
export function burnAt(m: Match, x: number, y: number, r: number): void {
  const n = m.cells;
  for (let cy = Math.max(0, Math.floor(y - r)); cy <= Math.min(n - 1, Math.floor(y + r)); cy++) {
    for (let cx = Math.max(0, Math.floor(x - r)); cx <= Math.min(n - 1, Math.floor(x + r)); cx++) {
      if (Math.hypot(cx + 0.5 - x, cy + 0.5 - y) > r) continue;
      m.glow[cy * n + cx] = 0;
      m.scorch[cy * n + cx] = SCORCH;
    }
  }
}

/** What a hit by side `side` with `w` at (x, y) does to the glow. */
export function burnHit(m: Match, side: number, w: Weapon, x: number, y: number): void {
  if (side !== GLOWING && FAMILY[m.family].glows && explosive(w)) burnAt(m, x, y, Math.max(w.splash ?? 0, 0.5) + 0.5);
}

/** The nearest lit cell the unit's side sees within its weapon's reach (outside its minimum range), if any. */
function glowInRange(m: Match, u: Unit, w: Weapon): { x: number; y: number } | null {
  const reach = w.range + UNITS[u.kind].radius;
  const n = m.cells;
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (let cy = Math.max(0, Math.floor(u.y - reach)); cy <= Math.min(n - 1, Math.floor(u.y + reach)); cy++) {
    for (let cx = Math.max(0, Math.floor(u.x - reach)); cx <= Math.min(n - 1, Math.floor(u.x + reach)); cx++) {
      if ((m.glow[cy * n + cx] ?? 0) < LIT) continue;
      const d = Math.hypot(cx + 0.5 - u.x, cy + 0.5 - u.y);
      if (d > reach || d < (w.minRange ?? 0) + 0.5 || d >= bestD || !sees(m, u.side, cx + 0.5, cy + 0.5)) continue;
      [best, bestD] = [{ x: cx + 0.5, y: cy + 0.5 }, d];
    }
  }
  return best;
}

/** For a commander unit with nothing to fight that would look for a fight: once a second, a shot at glow in range.
 * True on the tick it fires. */
export function burnNearby(m: Match, u: Unit, w: Weapon): boolean {
  if (u.side === GLOWING || !FAMILY[m.family].glows || !explosive(w) || u.cooldown > 0) return false;
  if ((m.tick + u.id) % BURN_EVERY !== 0) return false;
  const at = glowInRange(m, u, w);
  if (!at) return false;
  const aim = angleOf(at.x - u.x, at.y - u.y);
  if (UNITS[u.kind].vehicle) u.turret = aim;
  else u.hull = aim;
  u.cooldown = w.cooldown;
  m.events.push({ type: 'shot', side: u.side, look: w.look, x0: u.x, y0: u.y, x1: at.x, y1: at.y, n: 1 });
  burnHit(m, u.side, w, at.x, at.y);
  return true;
}
