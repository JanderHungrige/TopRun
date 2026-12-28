import type { BuildingKind, UnitKind } from '../../data/rts/match-kinds';

// The stand-ins' colours (doc 127): each figure's body and head, and the buildings drawn in their own colours. The
// Warpacks (doc 155) stand upright, ash-brown with bone-white heads; the Swarm are beetles.

export type FigureKind = Exclude<UnitKind, 'tank' | 'artillery' | 'gunship'>;

interface Look {
  body: string;
  head: string;
  size: number;
  /** Drawn as a standing figure (the Swarm are beetles). */
  upright?: boolean;
}

export const BODY: Readonly<Record<FigureKind, Look>> = {
  engineer: { body: '#6f7259', head: '#f2c230', size: 1 },
  rifleman: { body: '#5c6a42', head: '#39442a', size: 1 },
  rocket: { body: '#5a6440', head: '#3a4230', size: 1.05 },
  brute: { body: '#5a2430', head: '#8c3a40', size: 1.1 },
  bombard: { body: '#4a3448', head: '#c9a24a', size: 1.05 },
  drone: { body: '#5a3b2a', head: '#8a5a3c', size: 0.85 },
  warrior: { body: '#6a2a2a', head: '#9c3a32', size: 1.15 },
  spitter: { body: '#4b3a5c', head: '#7ed957', size: 1.1 },
  glider: { body: '#3e4f2a', head: '#a5d65a', size: 1.2 },
  scav: { body: '#5b5249', head: '#d8d0bd', size: 0.9, upright: true },
  brawler: { body: '#4a423b', head: '#d8d0bd', size: 1.15, upright: true },
  lobber: { body: '#4f463c', head: '#e08a3a', size: 1.1, upright: true },
  sapper: { body: '#544a40', head: '#d0402a', size: 1, upright: true },
  ringleader: { body: '#3a332e', head: '#efe8d8', size: 1.35, upright: true },
  kite: { body: '#4a4038', head: '#e08a3a', size: 1.2 },
  walker: { body: '#3f3a35', head: '#b0643a', size: 1.2, upright: true },
};

type Faces = { top: string; front: string; edge: string };
const scrap: Faces = { top: '#6b6157', front: '#463f38', edge: '#221e1a' };

/** Buildings with colours of their own: the Warpacks' scrap. */
export const BUILDING_LOOK: Readonly<Partial<Record<BuildingKind, Faces>>> = { camp: scrap, pit: scrap, yard: scrap };


