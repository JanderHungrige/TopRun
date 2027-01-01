import type { CommanderUnit } from './commander-kinds';
import { COMMANDER_BUILDS, type BuildingKind, type UnitKind } from './match-kinds';

// Who talks to the commander on the battlefield (doc 245): the base's four voices and a person for each unit type. All of
// them are invented; names are not translated.

export type CrewId = 'vera' | 'kenji' | 'mara' | 'jonas' | Exclude<CommanderUnit, 'rifleman'>;

export interface CrewMember {
  name: string;
  /** The radio voice: 1 = an average one, lower = deeper. */
  pitch: number;
}

export const CREW: Readonly<Record<CrewId, CrewMember>> = {
  vera: { name: 'VERA LINDQVIST', pitch: 1.18 },
  kenji: { name: 'LT. KENJI MORI', pitch: 1.02 },
  mara: { name: 'SGT. MARA SANTOS', pitch: 1.1 },
  jonas: { name: 'JONAS RECK', pitch: 0.94 },
  crawler: { name: 'TILDA KASK', pitch: 1.25 },
  engineer: { name: 'BRUNO EKDAHL', pitch: 0.82 },
  rocket: { name: 'CPL. AMA BOATENG', pitch: 1.08 },
  medic: { name: 'ELIF AYDIN', pitch: 1.2 },
  sniper: { name: 'INES FALK', pitch: 1.12 },
  flamer: { name: 'GUS PEREIRA', pitch: 0.86 },
  mortar: { name: 'WALT KESSLER', pitch: 0.78 },
  commando: { name: 'SILAS MARR', pitch: 0.74 },
  tank: { name: 'SGT. MAGDA ORLIK', pitch: 1.0 },
  artillery: { name: 'MAJ. EDWIN PRYCE', pitch: 0.88 },
  buggy: { name: 'NICO VARGA', pitch: 1.14 },
  ambulance: { name: 'JOAN ADEYEMI', pitch: 1.06 },
  carrier: { name: 'HANK DOBBS', pitch: 0.76 },
  flakTank: { name: 'ASHA RAO', pitch: 1.22 },
  minelayer: { name: 'EMIL ZANDER', pitch: 1.16 },
  stomper: { name: 'TOMAS DRAGAN', pitch: 0.62 },
  gunship: { name: 'CPT. NOOR HADDAD', pitch: 1.1 },
  lifter: { name: 'CPT. RUBEN CASTILLO', pitch: 0.9 },
  strafer: { name: 'LT. KIT SORENSEN', pitch: 1.3 },
  kitchen: { name: 'OLLIE PERTWEE', pitch: 0.84 },
};

export const CREW_IDS = Object.keys(CREW) as CrewId[];

/** The person of a unit type; null for the enemy's, who do not talk to us. */
export function crewOfUnit(kind: UnitKind): CrewId | null {
  if (kind === 'rifleman') return 'jonas';
  return kind in CREW ? (kind as CrewId) : null;
}

const TECH: ReadonlySet<BuildingKind> = new Set<BuildingKind>(['armoury', 'lab', 'airfield']);
const BASE: ReadonlySet<BuildingKind> = new Set<BuildingKind>(['hq', 'generator', 'quarters', 'pump', 'barracks', 'depot', 'heater', 'brazier']);

/** The person for one of the commander's buildings; null for an enemy family's. */
export function crewOfBuilding(kind: BuildingKind): CrewId | null {
  if (TECH.has(kind)) return 'kenji';
  if (BASE.has(kind)) return 'vera';
  return COMMANDER_BUILDS.includes(kind) ? 'mara' : null;
}
