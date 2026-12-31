import { UNITS } from '../../data/rts/match-kinds';
import type { Match, Unit } from './match';
import { brushAt, GREEN } from './thickets';

// What veils a ground unit from the enemy (doc 260), pure: the steppe's tall grass whoever goes on foot in it, a cloud of
// smoke everybody on the ground inside it. Seen into from two cells, by fliers and flares; whoever shoots out of it
// gives itself away for a moment (fog.ts `giveAway`).

export const SMOKE_RADIUS = 2.8;
/** Smoke stops hiding when it has thinned this far (seconds left). */
export const THIN = 2;

/** It walks and is no machine and no big creature: low enough for tall grass. */
export const onFoot = (u: Pick<Unit, 'kind'>): boolean => {
  const s = UNITS[u.kind];
  return !s.air && !s.vehicle && !s.large;
};

/** Whether a point lies in smoke thick enough to hide. */
export const inSmoke = (m: Match, x: number, y: number): boolean =>
  m.smokes.some((s) => s.left > THIN && Math.hypot(s.x - x, s.y - y) <= SMOKE_RADIUS);

/** Whether grass or smoke veils a unit where it stands. */
export function veiled(m: Match, u: Unit): boolean {
  if (UNITS[u.kind].air) return false;
  if (m.smokes.length > 0 && inSmoke(m, u.x, u.y)) return true;
  return m.ground.rule.hides === 'foot' && onFoot(u) && brushAt(m.ground, m.cells, u.x, u.y) === GREEN;
}

/** Whether the enemy looks into a veiled unit's hiding place: from close by, from the air, by a flare, or because it has
 * just fired. */
export function lookedInto(m: Match, u: Unit): boolean {
  const see = m.ground.rule.see;
  if (m.ground.reveals.some((r) => r.id === u.id && r.side !== u.side)) return true;
  if (m.flares.some((f) => f.side !== u.side && Math.hypot(f.x - u.x, f.y - u.y) <= FLARE_SEES)) return true;
  if (m.buildings.some((b) => b.side !== u.side && b.hp > 0 && Math.hypot(b.x - u.x, b.y - u.y) - b.size / 2 <= see)) return true;
  return m.units.some((o) => {
    if (o.side === u.side || o.hp <= 0 || o.inside !== 0) return false;
    const s = UNITS[o.kind];
    return Math.hypot(o.x - u.x, o.y - u.y) <= (s.air ? s.sight : Math.max(see, s.detects ?? 0));
  });
}

/** A flare's light (recon.ts FLARE_RADIUS). */
const FLARE_SEES = 7;
