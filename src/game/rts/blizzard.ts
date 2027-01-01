import type { Rng } from '../../core/rng';
import { BLIZZARD } from '../../data/rts/cold';
import type { Blizzard } from './cold-types';
import type { Match } from './match-types';

// Blizzards (doc 267), pure: each comes by the match's seeded chance, is announced a while before, blows half a minute and
// leaves no track behind. While it blows the cold bites twice as hard (cold.ts).

export const firstBlizzard = (rng: Rng): Blizzard => ({ next: rng.range(BLIZZARD.first[0], BLIZZARD.first[1]), left: 0, told: false });

/** Whether one blows now. */
export const blowing = (m: Match): boolean => (m.cold?.storm.left ?? 0) > 0;
/** The seconds until the next one, once it has been announced; null before. */
export const blizzardIn = (m: Match): number | null => (m.cold?.storm.told ? Math.max(0, m.cold.storm.next - m.time) : null);

export function stepBlizzard(m: Match, s: Blizzard, dt: number): void {
  if (s.left > 0) {
    s.left -= dt;
    if (s.left > 0) return;
    Object.assign(s, { left: 0, told: false, next: m.time + m.rng.range(BLIZZARD.every[0], BLIZZARD.every[1]) });
    m.events.push({ type: 'blizzard', side: 0, phase: 'over' });
    return;
  }
  if (!s.told && m.time >= s.next - BLIZZARD.told) {
    s.told = true;
    m.events.push({ type: 'blizzard', side: 0, phase: 'soon' });
  }
  if (m.time < s.next) return;
  s.left = BLIZZARD.lasts;
  m.events.push({ type: 'blizzard', side: 0, phase: 'on' });
}
