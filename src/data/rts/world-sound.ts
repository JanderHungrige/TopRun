import type { FieldMood } from '../../core/music';
import type { SfxName } from '../../core/sfx-recipes';
import type { World } from './match-map';

// What a world sounds like (doc 233): its two songs and the sounds of its air, each every few seconds.

export interface AirSound {
  sfx: SfxName;
  /** Seconds between two of them: at least, at most. */
  every: readonly [number, number];
  volume: number;
}

export interface WorldSound {
  field: FieldMood;
  fight: FieldMood;
  air: readonly AirSound[];
}

export const WORLD_SOUND: Readonly<Record<World, WorldSound>> = {
  desert: { field: 'desertField', fight: 'desertFight', air: [{ sfx: 'wind', every: [5, 11], volume: 0.6 }] },
  jungle: {
    field: 'jungleField', fight: 'jungleFight',
    air: [
      { sfx: 'insects', every: [1.8, 4.5], volume: 0.7 }, { sfx: 'drip', every: [2.5, 6], volume: 0.7 },
      { sfx: 'bird', every: [9, 20], volume: 0.6 },
    ],
  },
  steppe: {
    field: 'steppeField', fight: 'steppeFight',
    air: [
      { sfx: 'wind', every: [4, 9], volume: 0.5 }, { sfx: 'grass', every: [2.5, 6], volume: 0.6 },
      { sfx: 'creak', every: [11, 26], volume: 0.4 }, { sfx: 'lark', every: [9, 22], volume: 0.45 },
    ],
  },
  winter: {
    field: 'winterField', fight: 'winterFight',
    air: [
      { sfx: 'wind', every: [4, 9], volume: 0.55 }, { sfx: 'iceGroan', every: [13, 30], volume: 0.5 }, { sfx: 'raven', every: [14, 34], volume: 0.35 },
    ],
  },
};
