import type { BuildingKind } from '../../data/rts/match-kinds';
import { ARM_STEP, ARMS, CRANED, TIERS } from '../../data/rts/site-art';

// How far a building site has come (doc 249), pure: ground, then the steel frame with a scaffold tier per storey, then
// the walls bay by bay. Every part only ever grows with the progress, and the crane's clock runs with it, so a site
// nobody works on stands still.

export interface SiteStage {
  /** Each part's share (0–1). */
  ground: number;
  frame: number;
  walls: number;
  /** Tiers of scaffold that stand. */
  tiers: number;
  /** Whether it has a slab and scaffold at all, and a crane. */
  scaffold: boolean;
  crane: boolean;
}

const part = (p: number, from: number, to: number): number => Math.max(0, Math.min(1, (p - from) / (to - from)));

export function siteStage(kind: BuildingKind, progress: number): SiteStage {
  const all = TIERS[kind];
  const scaffold = all !== undefined;
  const frame = scaffold ? part(progress, 0.05, 0.6) : 0;
  const walls = part(progress, scaffold ? 0.25 : 0.05, 1);
  return { ground: part(progress, 0, 0.04), frame, walls, tiers: Math.ceil(frame * (all ?? 0)), scaffold, crane: CRANED.includes(kind) };
}

const frac = (v: number): number => v - Math.floor(v);
/** A steady number 0–1 for a site's column, its own for each. */
const chance = (id: number, k: number): number => frac(Math.sin(id * 12.9898 + k * 78.233) * 43758.5453);

/** How much later than the first the last bay closes, as a share of the walls' time. */
const SPREAD = 0.35;

/** How high each of `n` bays of wall stands (0–1), in whole courses of `courses` to the top. */
export function bays(id: number, walls: number, n: number, courses: number): number[] {
  return Array.from({ length: n }, (_, k) => {
    const v = part(walls, chance(id, k) * SPREAD, 1 - SPREAD + chance(id, k) * SPREAD);
    return Math.floor(v * courses + 1e-6) / courses;
  });
}

export interface Crane {
  /** The arm's frame, how high its hook hangs (0 on the ground – 1 at the arm) and whether steel hangs on it. */
  arm: number;
  hook: number;
  loaded: boolean;
}

/** Seconds of building for one load: hoist, swing over, lower, swing back empty. */
export const CRANE_ROUND = 7;
const ease = (t: number): number => t * t * (3 - 2 * t);
const PARK = 0.75;

export function craneAt(clock: number, id: number, drop: number): Crane {
  const t = frac(clock / CRANE_ROUND + chance(id, 99));
  const last = ARMS - 1;
  const far = last - Math.round((chance(id, Math.floor(clock / CRANE_ROUND)) * 24) / ARM_STEP);
  if (t < 0.2) return { arm: 0, hook: PARK * ease(t / 0.2), loaded: true };
  if (t < 0.48) return { arm: Math.round(far * ease((t - 0.2) / 0.28)), hook: PARK, loaded: true };
  if (t < 0.62) return { arm: far, hook: PARK + (drop - PARK) * ease((t - 0.48) / 0.14), loaded: true };
  if (t < 0.9) return { arm: Math.round(far * (1 - ease((t - 0.62) / 0.28))), hook: drop + (PARK - drop) * ease((t - 0.62) / 0.28), loaded: false };
  return { arm: 0, hook: PARK * (1 - ease((t - 0.9) / 0.1)), loaded: false };
}

/** Whether somebody builds on it right now: `builtAt` is its last tick of work. */
export const worked = (tick: number, builtAt: number): boolean => builtAt >= 0 && tick - builtAt < 8;
