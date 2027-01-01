import { COMMANDER_BUILDS, type BuildingKind, type Side, type UnitKind } from './match-kinds';
import type { ResearchKind } from './research';

// The enemy families (doc 154): side 1 of a match is one of them, chosen per map. The Swarm of waves 2–6 and the
// Warpacks of wave 8 (DE "Rotten"), the Stewards of wave 9 (DE "Aufseher", doc 160), the winter's Ice Hewers (DE "Eishauer", doc 274); each names its main building,
// worker, what its workers build, its tier research, and whether its building sites grow by themselves (the drone becomes
// the building) or need a worker hammering.

export type Family = 'swarm' | 'warpack' | 'steward' | 'hewer';
export const FAMILIES: readonly Family[] = ['swarm', 'warpack', 'steward', 'hewer'];

export interface FamilyKinds {
  main: BuildingKind;
  worker: UnitKind;
  builds: readonly BuildingKind[];
  /** Every unit kind the family fields. */
  units: readonly UnitKind[];
  tier: ResearchKind;
  /** Its sites grow by themselves from the worker that started them. */
  selfGrow: boolean;
  /** Its workers loot wrecks for its second resource (doc 157). */
  scavenges: boolean;
  /** It has a war cry (doc 156). */
  cries: boolean;
  /** It lives on a glowing ground: builds on it, is paid light by it (doc 162). */
  glows: boolean;
  /** Its flier: scouts on Hard and Brutal, raids the commander's miners (doc 141). */
  flier: UnitKind;
  /** Its two defences (doc 218): the gun against the ground, the gun against fliers. */
  guards: { readonly ground: BuildingKind; readonly air: BuildingKind };
}

export const FAMILY: Readonly<Record<Family, FamilyKinds>> = {
  swarm: {
    main: 'hive', worker: 'drone', builds: ['nest', 'tap', 'hive', 'lasher', 'stalk'], tier: 'evolution', selfGrow: true,
    scavenges: false, cries: false, glows: false, flier: 'glider', guards: { ground: 'lasher', air: 'stalk' },
    units: [
      'drone', 'warrior', 'spitter', 'glider', 'brute', 'bombard', 'burster', 'quill', 'delver', 'spinner', 'nurse', 'borer',
      'maw', 'feeler', 'thorn', 'bearer', 'drifter',
    ],
  },
  warpack: {
    main: 'camp', worker: 'scav', builds: ['pit', 'yard', 'camp', 'redoubt', 'skyhook'], tier: 'renown', selfGrow: false,
    scavenges: true, cries: true, glows: false, flier: 'kite', guards: { ground: 'redoubt', air: 'skyhook' },
    units: [
      'scav', 'brawler', 'lobber', 'sapper', 'ringleader', 'kite', 'walker', 'gunner', 'torch', 'harpooner', 'skulker',
      'patcher', 'drummer', 'racer', 'rattler', 'hauler', 'blimp', 'hurler',
    ],
  },
  steward: {
    main: 'beacon', worker: 'gleaner', builds: ['chamber', 'spire', 'cradle', 'renewal', 'beacon', 'ward', 'corona'],
    tier: 'ascension', selfGrow: false, scavenges: false, cries: false, glows: true, flier: 'skimmer',
    guards: { ground: 'ward', air: 'corona' },
    units: [
      'gleaner', 'lancer', 'seer', 'caller', 'skimmer', 'bulwark', 'duelist', 'glint', 'piercer', 'binder', 'weaver', 'shroud',
      'glimmer', 'dart', 'ferry', 'sail', 'luminary',
    ],
  },
  hewer: {
    main: 'icehall', worker: 'cutter', builds: ['lodge', 'sledyard', 'icehall', 'icesling', 'spearmast'], tier: 'deepfrost', selfGrow: false,
    scavenges: false, cries: false, glows: false, flier: 'stormbird', guards: { ground: 'icesling', air: 'spearmast' },
    units: ['cutter', 'axer', 'icethrower', 'damper', 'driftstalker', 'stormcaller', 'sledge', 'stormbird', 'shagback', 'glacier'],
  },
};

type HasFamily = { readonly family: Family };

/** A side's main building: losing every one loses the match (doc 123). */
export const mainKind = (m: HasFamily, side: Side): BuildingKind => (side === 0 ? 'hq' : FAMILY[m.family].main);

/** What a side's workers may build. */
export const buildsOf = (m: HasFamily, side: Side): readonly BuildingKind[] =>
  side === 0 ? COMMANDER_BUILDS : FAMILY[m.family].builds;

/** A side's gatherer: the commander's mining crawler (doc 167), a family's worker. */
export const workerOf = (m: HasFamily, side: Side): UnitKind => (side === 0 ? 'crawler' : FAMILY[m.family].worker);

/** A side's builder: the commander's pioneer team (doc 167), a family's worker. */
export const builderOf = (m: HasFamily, side: Side): UnitKind => (side === 0 ? 'engineer' : FAMILY[m.family].worker);

/** Whether a building is the Swarm's living growth (it swells as it grows, breathes and oozes, doc 150); the
 * Warpacks' buildings are hammered up and burn like the commander's (doc 159). */
export const livingBuilding = (kind: BuildingKind): boolean => FAMILIES.some((f) => FAMILY[f].selfGrow && FAMILY[f].builds.includes(kind));

/** A building of a family that lives on glowing ground, or a rift: formed of light, not hammered up (doc 166). */
export const lightBuilding = (kind: BuildingKind): boolean =>
  kind === 'rift' || FAMILIES.some((f) => FAMILY[f].glows && FAMILY[f].builds.includes(kind));

const OF_UNIT = new Map<UnitKind, Family>(FAMILIES.flatMap((f) => FAMILY[f].units.map((k) => [k, f] as const)));
const OF_BUILDING = new Map<BuildingKind, Family>([
  ...FAMILIES.flatMap((f) => FAMILY[f].builds.map((k) => [k, f] as const)), ['rift', 'steward'],
]);

/** A building of the Ice Hewers: stacked from blocks of ice, without scaffold or crane (doc 276). */
export const iceBuilding = (kind: BuildingKind): boolean => FAMILY.hewer.builds.includes(kind);

/** The family whose units include this kind (the commander's kinds have none). */
export const familyOfKind = (kind: UnitKind): Family | null => OF_UNIT.get(kind) ?? null;
/** The family that builds this kind (the commander's have none). */
export const familyOfBuilding = (kind: BuildingKind): Family | null => OF_BUILDING.get(kind) ?? null;
