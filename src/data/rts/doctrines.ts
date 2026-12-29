// The doctrines (doc 234): small lasting rewards opened by stars over all worlds; one goes on a mission. What each does
// is in game/rts/doctrine.ts, its name and words in i18n/doctrines.ts.

export type DoctrineId =
  | 'quartermaster' | 'oldHands' | 'convoy' | 'sandbags' | 'stretcher' | 'training' | 'paper' | 'scrap';

/** Each doctrine with the star total that opens it, in that order. */
export const DOCTRINES: readonly { id: DoctrineId; stars: number }[] = [
  { id: 'quartermaster', stars: 2 }, { id: 'oldHands', stars: 4 }, { id: 'convoy', stars: 7 }, { id: 'sandbags', stars: 10 },
  { id: 'stretcher', stars: 14 }, { id: 'training', stars: 18 }, { id: 'paper', stars: 23 }, { id: 'scrap', stars: 28 },
];

export const doctrineIdOf = (v: unknown): DoctrineId | null => DOCTRINES.find((d) => d.id === v)?.id ?? null;
