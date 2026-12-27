import { canHit, UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { EXTRA_FIGURES, FIGURE_GAP, figureHp, squadSize } from './squads';

// Lanchester's square law as a quick check before a fight is run (doc 153): an army's strength is n² × dps × hp, the
// stronger wins and keeps √(1 − S_loser / S_winner) of its men. A unit that costs twice as much needs four times the
// dps × hp of the cheap mass to break even. Range, speed and splash into crowds are left out; the fight lab has them.

export interface Force {
  n: number;
  dps: number;
  hp: number;
}

export const strength = (f: Force): number => f.n * f.n * f.dps * f.hp;

/** The estimated winner ('a', 'b' or null for a draw) and the share of its men left. */
export function lanchester(a: Force, b: Force): { winner: 'a' | 'b' | null; left: number } {
  const [sa, sb] = [strength(a), strength(b)];
  if (Math.abs(sa - sb) <= 1e-9 * Math.max(sa, sb)) return { winner: null, left: 0 };
  return sa > sb ? { winner: 'a', left: Math.sqrt(1 - sb / sa) } : { winner: 'b', left: Math.sqrt(1 - sa / sb) };
}

/** A's fighting bodies against B (a squad's figures count one by one): their dps against B and health, with armour,
 * bonuses against large bodies and how many figures a blast reaches; no research. */
export function effective(a: UnitKind, b: UnitKind, units: number): Force {
  const sa = UNITS[a];
  const sb = UNITS[b];
  const w = sa.weapon;
  const bonus = sb.large ? (w.vsLarge ?? 0) : 0;
  const hit = Math.max(0.5, w.damage + bonus - sb.armour);
  const reach = squadSize(b) > 1 && w.splash ? Math.min(squadSize(b), 1 + Math.floor(w.splash / FIGURE_GAP)) : 1;
  const dps = canHit(w, sb.air) ? (hit * (1 + (reach - 1) * EXTRA_FIGURES)) / w.cooldown : 0;
  return { n: units * squadSize(a), dps, hp: figureHp(a) };
}
