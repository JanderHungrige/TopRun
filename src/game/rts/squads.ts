import { UNITS, type UnitKind, type Weapon } from '../../data/rts/match-kinds';
import type { Unit } from './match';

// Squads (doc 152), pure: a squad is one unit with one health pool whose figures fall at fixed thresholds. Every
// figure alive fires; area fire hurts several figures; a squad gains ranks from the damage it deals.

/** How close a squad's figures stand: a splash this wide reaches one more of them; the figures a blast reaches beyond
 * the one it hit take this share of the hit (like the half-damage ring round any blast). */
export const FIGURE_GAP = 0.35;
export const EXTRA_FIGURES = 0.5;
/** Ranks 1–3 at this many times the squad's full health dealt, and what a rank does to damage dealt and taken. */
export const VET_STEPS: readonly number[] = [1.5, 4, 8];
export const VET_DAMAGE: readonly number[] = [1, 1.1, 1.2, 1.3];
export const VET_TAKEN: readonly number[] = [1, 0.95, 0.9, 0.85];
/** A retreating unit takes this share of the damage it is hit with. */
export const RETREAT_TAKEN = 0.6;

type Body = Pick<Unit, 'kind' | 'hp'>;

/** The figures of a full squad (1 for a single body). */
export const squadSize = (kind: UnitKind): number => UNITS[kind].squad ?? 1;

export const isSquad = (kind: UnitKind): boolean => squadSize(kind) > 1;

/** One figure's body radius in cells (the squad's own radius is its spread). */
export const FIGURE_RADIUS = 0.3;
export const bodyRadius = (kind: UnitKind): number => (isSquad(kind) ? FIGURE_RADIUS : UNITS[kind].radius);

/** One figure's health. */
export const figureHp = (kind: UnitKind): number => UNITS[kind].hp / squadSize(kind);

/** Figures alive: one falls each time the health drops below a multiple of a figure's (1 for a single body). */
export function figures(u: Body): number {
  const n = squadSize(u.kind);
  if (n === 1) return 1;
  return Math.max(0, Math.min(n, Math.ceil(u.hp / figureHp(u.kind) - 1e-9)));
}

/** How many of a squad's figures a weapon's blast reaches: one, and one more for every FIGURE_GAP of splash. */
export function splashFigures(w: Pick<Weapon, 'splash'>, t: Body): number {
  if (!w.splash || !isSquad(t.kind)) return 1;
  return Math.max(1, Math.min(figures(t), 1 + Math.floor(w.splash / FIGURE_GAP)));
}

/** What a blast's hit on a squad is multiplied by: the hit figure in full, the others it reaches at EXTRA_FIGURES. */
export const splashShare = (w: Pick<Weapon, 'splash'>, t: Body): number => 1 + (splashFigures(w, t) - 1) * EXTRA_FIGURES;

/** A squad's rank (0–3) from the damage it has dealt (Warpack squads rank sooner, doc 155); single bodies stay at 0. */
export function rank(u: Pick<Unit, 'kind' | 'dealt'>): number {
  if (!isSquad(u.kind)) return 0;
  const full = UNITS[u.kind].hp * (UNITS[u.kind].vetPace ?? 1);
  return VET_STEPS.filter((s) => u.dealt >= s * full).length;
}

/** What a shooter's hit is multiplied by: its figures alive and its rank. */
export const dealtScale = (u: Pick<Unit, 'kind' | 'hp' | 'dealt'>): number => figures(u) * (VET_DAMAGE[rank(u)] ?? 1);

/** What the damage a unit is hit with is multiplied by: its rank, and whether it is retreating. */
export function takenScale(u: Pick<Unit, 'kind' | 'dealt' | 'order'>): number {
  return (VET_TAKEN[rank(u)] ?? 1) * (u.order.type === 'retreat' ? RETREAT_TAKEN : 1);
}
