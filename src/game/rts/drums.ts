import { UNITS } from '../../data/rts/match-kinds';
import type { Match, Unit } from './match';

// The drummer's beat (doc 199), pure: where every drummer stands is gathered once a tick, and an own unit within
// DRUM_REACH of one fires faster — its weapons cool down DRUM_PACE times as long. Beats do not stack; a drummer riding
// in a hauler does not drum.

export const DRUM_REACH = 5;
export const DRUM_PACE = 0.8;

/** Gathers this tick's beats (none for a match without drummers costs one pass over the units). */
export function stepDrums(m: Match): void {
  m.beats.length = 0;
  for (const u of m.units) {
    if (u.hp > 0 && u.inside === 0 && UNITS[u.kind].drums) m.beats.push({ side: u.side, x: u.x, y: u.y });
  }
}

/** Whether a unit stands in its side's beat. */
export const onBeat = (m: Match, u: Pick<Unit, 'side' | 'x' | 'y'>): boolean =>
  m.beats.some((b) => b.side === u.side && Math.hypot(b.x - u.x, b.y - u.y) <= DRUM_REACH);

/** What a unit's cooldown is multiplied by: the beat's pace in it, else 1. */
export const drumPace = (m: Match, u: Pick<Unit, 'side' | 'x' | 'y'>): number =>
  m.beats.length > 0 && onBeat(m, u) ? DRUM_PACE : 1;
