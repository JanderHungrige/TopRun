import type { ReelId } from '../data/rts/reels';
import { commandWorldWon } from './command-save';
import { fieldNo, isFieldWorld, WORLD_IDS, type FieldWorld, type WorldId } from './field-worlds';
import { INTRO_WORLDS } from './intro';
import { campaignComplete } from './progress';
import type { SaveData } from './save';
import type { Route } from './state';

// The hangar TV's tape shelf (doc 63): one tape per world with two recordings — the welcome film once the pilot has seen
// it (doc 97), the victory once the whole world is cleared (doc 64). The Ground Command's worlds hold their Frontier Reels
// (docs 221, 253). Pure.

export interface Tape {
  world: WorldId;
  finished: boolean;
  welcome: boolean;
}

/** A tape's two recordings. */
export type TapeSide = 'welcome' | 'victory';

/** What a field world's tape plays. */
const REEL: Readonly<Record<FieldWorld, Readonly<Record<TapeSide, ReelId>>>> = {
  8: { welcome: 'welcome', victory: 'desert' }, 9: { welcome: 'jwelcome', victory: 'jungle' }, 10: { welcome: 'steppew', victory: 'steppe' },
  11: { welcome: 'winterw', victory: 'winter' },
};
export const tapeReel = (world: WorldId, side: TapeSide): ReelId | null => (isFieldWorld(world) ? REEL[world][side] : null);

function tapeOf(save: SaveData, world: WorldId): Tape {
  if (!isFieldWorld(world)) {
    return { world, finished: campaignComplete(save, world), welcome: INTRO_WORLDS.includes(world) && save.intros.includes(world) };
  }
  return { world, finished: commandWorldWon(save.command, fieldNo(world)), welcome: save.command.reels.includes(REEL[world].welcome) };
}

export const tapeShelf = (save: SaveData): Tape[] => WORLD_IDS.map((world) => tapeOf(save, world));

/** What a tape holds, welcome first; empty for a blank tape. */
export const tapeSides = (tape: Tape): TapeSide[] => [
  ...(tape.welcome ? (['welcome'] as const) : []), ...(tape.finished ? (['victory'] as const) : []),
];

/** Playing a side, then back to the shelf. */
export function tapeRoute(world: WorldId, side: TapeSide): Route | null {
  const then = { to: 'tapes' } as const;
  if (!isFieldWorld(world)) return { to: side === 'welcome' ? 'intro' : 'celebration', world, then };
  const reel = tapeReel(world, side);
  return reel && { to: 'newsreel', reel, then };
}
