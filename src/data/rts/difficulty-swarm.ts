import type { Difficulty } from './difficulty';
import { NEVER_SHARE, type Share } from './difficulty-packs';

// The Swarm's mix on each difficulty (doc 211): wave 18's eleven come by their shares, as the Warpacks' do (doc 201)
// and the Stewards' (doc 206) — `per` of what each answers, at most `max`. Easy keeps the first tier's few.

/** The new kinds the hive trains by a share (doc 211). */
export type SwarmMixKind =
  | 'burster' | 'quill' | 'delver' | 'spinner' | 'nurse' | 'borer' | 'maw' | 'feeler' | 'thorn' | 'bearer' | 'drifter';

export const SWARM_MIX_KINDS: readonly SwarmMixKind[] = [
  'burster', 'quill', 'delver', 'spinner', 'nurse', 'borer', 'maw', 'feeler', 'thorn', 'bearer', 'drifter',
];

export type SwarmMix = Readonly<Record<SwarmMixKind, Share>>;

/** A mix that keeps only `kinds` (a campaign mission's lesson). */
export function onlySwarm(mix: SwarmMix, kinds: readonly SwarmMixKind[]): SwarmMix {
  const out = { ...mix };
  for (const k of SWARM_MIX_KINDS) if (!kinds.includes(k)) out[k] = NEVER_SHARE;
  return out;
}

const s = (per: number, max: number): Share => ({ per, max });

const NORMAL_MIX: SwarmMix = {
  burster: s(2, 4), quill: s(1, 3), delver: s(4, 2), spinner: s(3, 2), nurse: s(6, 2), borer: s(2, 3), maw: s(14, 1),
  feeler: s(1, 1), thorn: s(1, 3), bearer: s(10, 1), drifter: s(2, 2),
};

export const SWARM_MIXES: Readonly<Record<Difficulty, SwarmMix>> = {
  easy: {
    ...NORMAL_MIX, burster: s(3, 2), quill: s(1, 2), delver: NEVER_SHARE, spinner: NEVER_SHARE, nurse: s(8, 1),
    borer: s(3, 1), maw: NEVER_SHARE, feeler: NEVER_SHARE, thorn: s(2, 1), bearer: NEVER_SHARE, drifter: NEVER_SHARE,
  },
  normal: NORMAL_MIX,
  hard: {
    ...NORMAL_MIX, burster: s(2, 6), quill: s(1, 4), delver: s(3, 3), spinner: s(2, 3), nurse: s(5, 3), borer: s(2, 4),
    maw: s(12, 1), feeler: s(1, 2), thorn: s(1, 4), bearer: s(8, 2), drifter: s(2, 3),
  },
  brutal: {
    ...NORMAL_MIX, burster: s(2, 6), quill: s(1, 4), delver: s(3, 3), spinner: s(2, 3), nurse: s(5, 3), borer: s(2, 4),
    maw: s(10, 2), feeler: s(1, 2), thorn: s(1, 4), bearer: s(8, 2), drifter: s(2, 3),
  },
};
