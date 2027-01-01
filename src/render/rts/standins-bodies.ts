import type { BuildingKind, UnitKind } from '../../data/rts/match-kinds';

// The stand-ins' colours (doc 127): each figure's body and head, and the buildings drawn in their own colours. The
// Warpacks (doc 155) stand upright, ash-brown with bone-white heads; the Swarm are beetles; the Stewards (doc 160) tall,
// violet-black with magenta; the Ice Hewers (doc 274) blue-grey with white heads.

export type MachineKind =
  | 'tank' | 'artillery' | 'gunship' | 'lifter' | 'strafer' | 'crawler' | 'buggy' | 'ambulance' | 'kitchen' | 'stomper' | 'carrier'
  | 'flakTank' | 'minelayer' | 'racer' | 'rattler' | 'hauler' | 'blimp' | 'hurler' | 'sledge' | 'glacier';
export type FigureKind = Exclude<UnitKind, MachineKind>;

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
  medic: { body: '#6b6e58', head: '#e9ece0', size: 1 },
  sniper: { body: '#7a7150', head: '#4f4a33', size: 0.95 },
  flamer: { body: '#6b5a3a', head: '#e0702a', size: 1 },
  mortar: { body: '#5e6444', head: '#3c4230', size: 1 },
  commando: { body: '#4a4c3a', head: '#2c2e24', size: 0.95 },
  brute: { body: '#5a2430', head: '#8c3a40', size: 1.1 },
  bombard: { body: '#4a3448', head: '#c9a24a', size: 1.05 },
  drone: { body: '#5a3b2a', head: '#8a5a3c', size: 0.85 },
  warrior: { body: '#6a2a2a', head: '#9c3a32', size: 1.15 },
  spitter: { body: '#4b3a5c', head: '#7ed957', size: 1.1 },
  glider: { body: '#3e4f2a', head: '#a5d65a', size: 1.2 },
  burster: { body: '#5a2a24', head: '#c8e04a', size: 0.85 },
  quill: { body: '#4a2228', head: '#e6d9b8', size: 1.05 },
  delver: { body: '#3a1c20', head: '#a5d65a', size: 1.1 },
  spinner: { body: '#4f2a34', head: '#e9e4d4', size: 1.05 },
  nurse: { body: '#5e3440', head: '#b8e070', size: 1.1 },
  borer: { body: '#3e1e22', head: '#d6e83a', size: 1.2 },
  maw: { body: '#2e1418', head: '#c8e04a', size: 1.9 },
  feeler: { body: '#4a2a30', head: '#b8e070', size: 0.85 },
  thorn: { body: '#43222a', head: '#e6d9b8', size: 1.05 },
  bearer: { body: '#3a1c22', head: '#a5d65a', size: 1.5 },
  drifter: { body: '#4a2a3a', head: '#c8e04a', size: 1.6 },
  scav: { body: '#5b5249', head: '#d8d0bd', size: 0.9, upright: true },
  brawler: { body: '#4a423b', head: '#d8d0bd', size: 1.15, upright: true },
  lobber: { body: '#4f463c', head: '#e08a3a', size: 1.1, upright: true },
  sapper: { body: '#544a40', head: '#d0402a', size: 1, upright: true },
  ringleader: { body: '#3a332e', head: '#efe8d8', size: 1.35, upright: true },
  kite: { body: '#4a4038', head: '#e08a3a', size: 1.2 },
  walker: { body: '#3f3a35', head: '#b0643a', size: 1.2, upright: true },
  gunner: { body: '#4c443c', head: '#d8d0bd', size: 1.05, upright: true },
  torch: { body: '#504538', head: '#ff7a2a', size: 1.05, upright: true },
  harpooner: { body: '#463e36', head: '#9a948a', size: 1.05, upright: true },
  skulker: { body: '#5a5248', head: '#3a342e', size: 1, upright: true },
  patcher: { body: '#544c42', head: '#e9e2cf', size: 1, upright: true },
  drummer: { body: '#3c352f', head: '#c9a26a', size: 1.3, upright: true },
  gleaner: { body: '#2a1f33', head: '#ff3fbf', size: 0.8 },
  lancer: { body: '#2b1d36', head: '#ff3fbf', size: 1.2, upright: true },
  seer: { body: '#2e2038', head: '#ff6fd0', size: 1.15, upright: true },
  caller: { body: '#24182e', head: '#ff3fbf', size: 1.4, upright: true },
  skimmer: { body: '#2b1f36', head: '#ff3fbf', size: 1.2 },
  bulwark: { body: '#22172b', head: '#ff3fbf', size: 1.5, upright: true },
  duelist: { body: '#2b1d36', head: '#ff3fbf', size: 1.1, upright: true },
  glint: { body: '#2b1d36', head: '#ff8fe0', size: 1.15, upright: true },
  piercer: { body: '#24182e', head: '#ff3fbf', size: 1.25, upright: true },
  binder: { body: '#2e2038', head: '#ff6fd0', size: 1.15, upright: true },
  weaver: { body: '#2e2038', head: '#ffb0ea', size: 1.1, upright: true },
  shroud: { body: '#160f1c', head: '#ff3fbf', size: 1.2, upright: true },
  glimmer: { body: '#2b1f36', head: '#ffb0ea', size: 0.8 },
  dart: { body: '#2b1f36', head: '#ff3fbf', size: 1 },
  ferry: { body: '#22172b', head: '#ff3fbf', size: 1.5 },
  sail: { body: '#1b1322', head: '#ff6fd0', size: 1.6 },
  cutter: { body: '#8fa3b0', head: '#e9f0f5', size: 0.95, upright: true },
  axer: { body: '#73889a', head: '#f2f6f8', size: 1.25, upright: true },
  icethrower: { body: '#7c90a0', head: '#a9dcf2', size: 1.2, upright: true },
  damper: { body: '#8a9dab', head: '#ffffff', size: 1.1, upright: true },
  driftstalker: { body: '#d9e3ea', head: '#ffffff', size: 1.05, upright: true },
  stormcaller: { body: '#5f7488', head: '#e0ecf2', size: 1.5, upright: true },
  stormbird: { body: '#dfe7ec', head: '#8a9dab', size: 1.25 },
  shagback: { body: '#e6ebee', head: '#73889a', size: 1.9 },
  luminary: { body: '#22172b', head: '#ffe0f6', size: 1.7, upright: true },
};

type Faces = { top: string; front: string; edge: string };
const scrap: Faces = { top: '#6b6157', front: '#463f38', edge: '#221e1a' };
const ice: Faces = { top: '#c9dfea', front: '#7fa6ba', edge: '#35556a' };
const hull: Faces = { top: '#3d2c4a', front: '#241a2e', edge: '#ff3fbf' };

/** Buildings with colours of their own: the Warpacks' scrap, the Stewards' violet hull with a magenta rim. */
export const BUILDING_LOOK: Readonly<Partial<Record<BuildingKind, Faces>>> = {
  camp: scrap, pit: scrap, yard: scrap, beacon: hull, chamber: hull, spire: hull, cradle: hull, renewal: hull, rift: hull,
  icehall: ice, lodge: ice, sledyard: ice, icesling: ice, spearmast: ice,
};


