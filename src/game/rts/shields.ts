import { BUILDINGS, UNITS, type Weapon } from '../../data/rts/match-kinds';
import { isUnit, type Building, type Match, type Target, type Unit } from './match';
import { litAt } from './glow';
import { COAT } from '../../data/rts/cold';
import { coatShare, hewn } from './ice-coat';

// Shields (doc 161): a Steward unit's or building's pool on top of its hit points. A hit on a shield ignores armour,
// what the shield cannot hold goes on to hit points; after a calm while it comes back — sooner and faster on its own
// glow (doc 162) — and next to a shield spire it comes back under fire too, near a weaver faster (doc 204; the best of
// the two counts). The Ice Hewers' is a coat of ice with rules of its own (doc 274, ice-coat.ts). Stepped once a second with the glow.

export const CALM = 5;
export const GLOW_CALM = 3;
export const RATE = 0.08;
export const GLOW_RATE = 0.12;
export const FIELD_RATE = 0.03;
export const WEAVE_RATE = 0.05;

/** The shield pool a unit or building has when whole (0 = none). */
export const shieldMax = (t: Target): number => (isUnit(t) ? UNITS[t.kind].shield : BUILDINGS[t.kind].shield) ?? 0;

/** A hit's damage with its bonuses times `share`, without armour (what a shield takes). */
export function rawFor(w: Weapon, t: Target, share = 1): number {
  const bonus = isUnit(t) ? (UNITS[t.kind].large ? (w.vsLarge ?? 0) : 0) : (w.vsBuilding ?? 0);
  return Math.max(0.5, (w.damage + bonus) * share) * (w.burns && hewn(t) ? COAT.flame : 1);
}

/** Takes a hit of `raw` (unarmoured) off the target's shield first, the rest off its hit points; what it took. */
export function soak(m: Match, t: Target, raw: number): number {
  const took = Math.min(t.shield, raw);
  t.shield -= took;
  t.hp -= raw - took;
  m.events.push({ type: 'shield', side: t.side, x: t.x, y: t.y, broke: t.shield <= 0, ice: hewn(t) });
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

/** The living weavers out in the open (doc 204): where they stand, their side and the weave's reach. */
export function weavesOf(m: Match): { side: number; x: number; y: number; r: number; id: number }[] {
  const out: { side: number; x: number; y: number; r: number; id: number }[] = [];
  for (const u of m.units) {
    const r = UNITS[u.kind].weave;
    if (r && u.hp > 0 && u.inside === 0) out.push({ side: u.side, x: u.x, y: u.y, r, id: u.id });
  }
  return out;
}

/** One second of a shield: calm counted, then what comes back; `under` is the rate it gets under fire (field, weave). */
function regain(m: Match, t: Unit | Building, under: number): void {
  const max = shieldMax(t);
  t.calm += 1;
  if (max <= 0 || t.hp <= 0 || (!isUnit(t) && !t.done)) return;
  if (hewn(t)) return void (t.shield = Math.max(0, Math.min(max, t.shield + max * coatShare(m, t))));
  if (t.shield >= max) return;
  const onGlow = litAt(m, t.x, t.y);
  const calm = t.calm >= (onGlow ? GLOW_CALM : CALM) ? (onGlow ? GLOW_RATE : RATE) : 0;
  const rate = Math.max(calm, under);
  t.shield = Math.min(max, t.shield + max * rate);
}

/** Every shield's second (called once a second). */
export function stepShields(m: Match): void {
  const spires = fields(m);
  const weaves = weavesOf(m);
  type Spot = { side: number; x: number; y: number; r: number };
  const near = (list: readonly Spot[], t: Unit | Building): boolean =>
    list.some((f) => f.side === t.side && Math.hypot(f.x - t.x, f.y - t.y) <= f.r);
  const under = (t: Unit | Building, unit: boolean): number =>
    unit && weaves.length > 0 && t.hp > 0 && near(weaves, t) ? WEAVE_RATE : spires.length > 0 && near(spires, t) ? FIELD_RATE : 0;
  for (const u of m.units) if (u.shield > 0 || shieldMax(u) > 0) regain(m, u, u.inside === 0 ? under(u, true) : 0);
  for (const b of m.buildings) if (shieldMax(b) > 0) regain(m, b, under(b, false));
}
