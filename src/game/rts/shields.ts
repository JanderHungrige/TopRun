import { BUILDINGS, UNITS, type Weapon } from '../../data/rts/match-kinds';
import { isUnit, type Building, type Match, type Target, type Unit } from './match';
import { litAt } from './glow';

// Shields (doc 161): a Steward unit's or building's pool on top of its hit points. A hit on a shield ignores armour,
// what the shield cannot hold goes on to hit points; after a calm while it comes back — sooner and faster on its own
// glow (doc 162) — and next to a shield spire it comes back under fire too. Stepped once a second with the glow.

export const CALM = 5;
export const GLOW_CALM = 3;
export const RATE = 0.08;
export const GLOW_RATE = 0.12;
export const FIELD_RATE = 0.03;

/** The shield pool a unit or building has when whole (0 = none). */
export const shieldMax = (t: Target): number => (isUnit(t) ? UNITS[t.kind].shield : BUILDINGS[t.kind].shield) ?? 0;

/** A hit's damage with its bonuses times `share`, without armour (what a shield takes). */
export function rawFor(w: Weapon, t: Target, share = 1): number {
  const bonus = isUnit(t) ? (UNITS[t.kind].large ? (w.vsLarge ?? 0) : 0) : (w.vsBuilding ?? 0);
  return Math.max(0.5, (w.damage + bonus) * share);
}

/** Takes a hit of `raw` (unarmoured) off the target's shield first, the rest off its hit points; what it took. */
export function soak(m: Match, t: Target, raw: number): number {
  const took = Math.min(t.shield, raw);
  t.shield -= took;
  t.hp -= raw - took;
  m.events.push({ type: 'shield', side: t.side, x: t.x, y: t.y, broke: t.shield <= 0 });
  return raw;
}

/** The finished shield spires of each side, by where they stand and how far their field reaches. */
function fields(m: Match): { side: number; x: number; y: number; r: number }[] {
  const out: { side: number; x: number; y: number; r: number }[] = [];
  for (const b of m.buildings) {
    const r = BUILDINGS[b.kind].field;
    if (r && b.done && b.hp > 0) out.push({ side: b.side, x: b.x, y: b.y, r });
  }
  return out;
}

/** One second of a shield: calm counted, then what comes back. */
function regain(m: Match, t: Unit | Building, inField: boolean): void {
  const max = shieldMax(t);
  t.calm += 1;
  if (max <= 0 || t.hp <= 0 || t.shield >= max || (!isUnit(t) && !t.done)) return;
  const onGlow = litAt(m, t.x, t.y);
  const calm = t.calm >= (onGlow ? GLOW_CALM : CALM) ? (onGlow ? GLOW_RATE : RATE) : 0;
  const rate = Math.max(calm, inField ? FIELD_RATE : 0);
  t.shield = Math.min(max, t.shield + max * rate);
}

/** Every shield's second (called once a second). */
export function stepShields(m: Match): void {
  const spires = fields(m);
  const near = (t: Unit | Building): boolean => spires.some((f) => f.side === t.side && Math.hypot(f.x - t.x, f.y - t.y) <= f.r);
  for (const u of m.units) if (u.shield > 0 || shieldMax(u) > 0) regain(m, u, spires.length > 0 && near(u));
  for (const b of m.buildings) if (shieldMax(b) > 0) regain(m, b, spires.length > 0 && near(b));
}
