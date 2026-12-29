import type { World } from '../../data/rts/match-map';
import type { UnitKind } from '../../data/rts/match-kinds';
import type { BarkText } from '../../i18n/barks';

// Who says what when picked or sent (doc 233), pure: every third answer is the world's, the others the kind's own two in
// turn; and each kind's voice.

export type BarkKey = BarkText;
/** Seconds between two written answers; the radio's babble comes every time. */
export const BARK_EVERY = 6;

const WORLD_LINES: Readonly<Record<World, readonly BarkKey[]>> = {
  desert: ['desert1', 'desert2', 'desert3', 'desert4', 'desert5', 'desert6'],
  jungle: ['jungle1', 'jungle2', 'jungle3', 'jungle4', 'jungle5', 'jungle6'],
};

/** Each kind of the commander's: its two lines and its voice (1 = an average one, lower = deeper). */
const VOICES: Partial<Record<UnitKind, { lines: readonly [BarkKey, BarkKey]; pitch: number }>> = {
  crawler: { lines: ['crawler1', 'crawler2'], pitch: 1.6 }, engineer: { lines: ['engineer1', 'engineer2'], pitch: 0.95 },
  rifleman: { lines: ['rifleman1', 'rifleman2'], pitch: 1.05 }, rocket: { lines: ['rocket1', 'rocket2'], pitch: 0.85 },
  medic: { lines: ['medic1', 'medic2'], pitch: 1.25 }, sniper: { lines: ['sniper1', 'sniper2'], pitch: 1.15 },
  flamer: { lines: ['flamer1', 'flamer2'], pitch: 0.75 }, mortar: { lines: ['mortar1', 'mortar2'], pitch: 0.9 },
  commando: { lines: ['commando1', 'commando2'], pitch: 0.8 }, tank: { lines: ['tank1', 'tank2'], pitch: 0.72 },
  artillery: { lines: ['artillery1', 'artillery2'], pitch: 0.88 }, buggy: { lines: ['buggy1', 'buggy2'], pitch: 1.35 },
  ambulance: { lines: ['ambulance1', 'ambulance2'], pitch: 1.2 }, carrier: { lines: ['carrier1', 'carrier2'], pitch: 0.8 },
  flakTank: { lines: ['flakTank1', 'flakTank2'], pitch: 0.92 }, minelayer: { lines: ['minelayer1', 'minelayer2'], pitch: 1.1 },
  stomper: { lines: ['stomper1', 'stomper2'], pitch: 0.62 }, gunship: { lines: ['gunship1', 'gunship2'], pitch: 1.12 },
  lifter: { lines: ['lifter1', 'lifter2'], pitch: 1.0 }, strafer: { lines: ['strafer1', 'strafer2'], pitch: 1.3 },
};

/** The `n`th answer of the match, given by a unit of this kind; null for a kind that does not talk. */
export function barkOf(kind: UnitKind, world: World, n: number): BarkKey | null {
  const v = VOICES[kind];
  if (!v) return null;
  const pool = WORLD_LINES[world];
  if (n % 3 === 2) return pool[Math.floor(n / 3) % pool.length] ?? null;
  return v.lines[(n - Math.floor(n / 3)) % 2] ?? null;
}

export const pitchOf = (kind: UnitKind): number => VOICES[kind]?.pitch ?? 1;
