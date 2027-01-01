import { familyOfKind, type Family } from './families';
import type { BuildingKind, UnitKind } from './match-kinds';
import type { Wear } from './camo';
import type { RotorLayout } from '../../render/rts/rotor-look';
import { MAPS } from './maps';
import type { MapId, World } from './match-map';

// Which Blender sheets draw what (doc 145). A sheet id is `<set>/<name>`: the files src/assets/rts/<set>/<name>.json
// and its WebP. The manifests are found with a lazy glob, so each one is a small chunk of its own that loads when the
// match first asks for it; the images are URLs.

export type ArtSet = 'army' | 'hive' | 'warpack' | 'steward' | 'hewer' | 'desert' | 'jungle' | 'steppe' | 'winter';

export interface UnitArt {
  /** The body: a posed sheet for figures and creatures, a hull for vehicles. */
  body: string;
  /** A vehicle's turret or gun, turning on its own. */
  turret?: string;
  /** A flier's shadow on the ground (same frames as the body). */
  shadow?: string;
  /** Body and turret come in five wear levels (`_w0` … `_w4`). */
  wear: boolean;
  /** The sheets carry camo masks: drawn from a tinted copy. */
  tint: boolean;
  /** A flier's rotors are drawn in code over the body (docs 147, 197): one, or two in tandem. */
  rotor?: RotorLayout;
  /** What lies in its hopper, posed by how full it is (doc 247). */
  load?: string;
  /** A squad's leader, drawn in slot 0 (doc 152). */
  leader?: string;
}

export type LineLook = 'pieces' | 'cells' | 'gate';

export interface BuildingArt {
  /** Frames `done` and `damaged` (a line's pieces for a line). */
  sheet: string;
  /** A turreted defence's gun, turning to `aim`. */
  gun?: string;
  /** Fence, wall and sandbags draw post-and-arm pieces; the trench whole cells; the gate its own frames. */
  line?: LineLook;
}

const figure = (name: string): UnitArt => ({ body: `army/${name}`, wear: false, tint: true });
const creature = (name: string): UnitArt => ({ body: `hive/${name}`, wear: false, tint: false });
const brute = (name: string): UnitArt => ({ body: `warpack/${name}`, wear: false, tint: false });
const being = (name: string): UnitArt => ({ body: `steward/${name}`, wear: false, tint: false });
const hewer = (name: string): UnitArt => ({ body: `hewer/${name}`, wear: false, tint: false });

export const UNIT_ART: Readonly<Record<UnitKind, UnitArt>> = {
  engineer: figure('engineer'),
  rifleman: { ...figure('rifleman'), leader: 'army/squad_leader' },
  rocket: { ...figure('rocket'), leader: 'army/squad_leader' },
  medic: figure('medic'),
  sniper: figure('sniper'),
  flamer: figure('flamer'),
  mortar: figure('mortar'),
  commando: figure('commando'),
  // The new vehicles are rendered once, with no wear levels: the download budget (doc 171).
  crawler: { body: 'army/crawler', load: 'army/crawler_load', wear: false, tint: true },
  buggy: { body: 'army/buggy_hull', turret: 'army/buggy_gun', wear: false, tint: true },
  ambulance: { body: 'army/ambulance', wear: false, tint: true },
  stomper: { body: 'army/stomper', wear: false, tint: true },
  carrier: { body: 'army/carrier_hull', turret: 'army/carrier_gun', wear: false, tint: true },
  flakTank: { body: 'army/flak_tank_hull', turret: 'army/flak_tank_gun', wear: false, tint: true },
  minelayer: { body: 'army/minelayer', wear: false, tint: true },
  kitchen: { body: 'army/kitchen', wear: false, tint: true },
  lifter: { body: 'army/lifter', shadow: 'army/lifter_shadow', wear: false, tint: true, rotor: 'tandem' },
  strafer: { body: 'army/strafer', shadow: 'army/strafer_shadow', wear: false, tint: true },
  tank: { body: 'army/tank_hull', turret: 'army/tank_turret', wear: true, tint: true },
  artillery: { body: 'army/artillery_hull', turret: 'army/artillery_gun', wear: true, tint: true },
  gunship: { body: 'army/gunship', shadow: 'army/gunship_shadow', wear: true, tint: true, rotor: 'single' },
  drone: creature('drone'),
  warrior: creature('warrior'),
  spitter: creature('spitter'),
  brute: creature('brute'),
  bombard: creature('bombard'),
  glider: { ...creature('glider'), shadow: 'hive/glider_shadow' },
  // Wave 18's eleven (doc 212).
  burster: creature('burster'), quill: creature('quill'), delver: creature('delver'), spinner: creature('spinner'),
  nurse: creature('nurse'), borer: creature('borer'), maw: creature('maw'),
  feeler: { ...creature('feeler'), shadow: 'hive/feeler_shadow' }, thorn: { ...creature('thorn'), shadow: 'hive/thorn_shadow' },
  bearer: { ...creature('bearer'), shadow: 'hive/bearer_shadow' }, drifter: { ...creature('drifter'), shadow: 'hive/drifter_shadow' },
  scav: brute('scav'), brawler: brute('brawler'), lobber: brute('lobber'), sapper: brute('sapper'),
  ringleader: brute('ringleader'), walker: brute('walker'),
  kite: { ...brute('kite'), shadow: 'warpack/kite_shadow' },
  // Wave 16's eleven (doc 202).
  gunner: brute('gunner'), torch: brute('torch'), harpooner: brute('harpooner'), skulker: brute('skulker'),
  patcher: brute('patcher'), drummer: brute('drummer'), racer: brute('racer'), hurler: brute('hurler'),
  rattler: { ...brute('rattler_hull'), turret: 'warpack/rattler_gun' },
  hauler: { ...brute('hauler_hull'), turret: 'warpack/hauler_gun' },
  blimp: { ...brute('blimp'), shadow: 'warpack/blimp_shadow' },
  gleaner: being('gleaner'), lancer: being('lancer'), seer: being('seer'), caller: being('caller'),
  bulwark: being('bulwark'), skimmer: { ...being('skimmer'), shadow: 'steward/skimmer_shadow' },
  // Wave 17's eleven (doc 207).
  duelist: being('duelist'), glint: being('glint'), piercer: being('piercer'), binder: being('binder'),
  weaver: being('weaver'), shroud: being('shroud'), luminary: being('luminary'),
  glimmer: { ...being('glimmer'), shadow: 'steward/glimmer_shadow' }, dart: { ...being('dart'), shadow: 'steward/dart_shadow' },
  ferry: { ...being('ferry'), shadow: 'steward/ferry_shadow' }, sail: { ...being('sail'), shadow: 'steward/sail_shadow' },
  // the Ice Hewers (doc 276)
  cutter: hewer('cutter'), axer: hewer('axer'), icethrower: hewer('icethrower'), damper: hewer('damper'),
  driftstalker: hewer('driftstalker'), stormcaller: hewer('stormcaller'), sledge: hewer('sledge'), shagback: hewer('shagback'),
  glacier: hewer('glacier'), stormbird: { ...hewer('stormbird'), shadow: 'hewer/stormbird_shadow' },
};

const army = (name: string, more: Partial<BuildingArt> = {}): BuildingArt => ({ sheet: `army/${name}`, ...more });
const hive = (name: string): BuildingArt => ({ sheet: `hive/${name}` });
const camp = (name: string): BuildingArt => ({ sheet: `warpack/${name}` });
const hall = (name: string): BuildingArt => ({ sheet: `steward/${name}` });
const iced = (name: string): BuildingArt => ({ sheet: `hewer/${name}` });

export const BUILDING_ART: Readonly<Record<BuildingKind, BuildingArt>> = {
  hq: army('hq'), generator: army('generator'), quarters: army('quarters'), pump: army('pump'),
  barracks: army('barracks'), depot: army('depot'), armoury: army('armoury'), lab: army('lab'),
  airfield: army('airfield'), heater: army('heater'), brazier: army('brazier'),
  fence: army('fence', { line: 'pieces' }), wall: army('wall', { line: 'pieces' }),
  sandbags: army('sandbags', { line: 'pieces' }), trench: army('trench', { line: 'cells' }),
  gate: army('gate', { line: 'gate' }),
  mg: army('mg', { gun: 'army/mg_gun' }), tower: army('tower', { gun: 'army/tower_gun' }),
  flak: army('flak', { gun: 'army/flak_gun' }), bunker: army('bunker'), net: army('net'),
  hive: hive('hive'), nest: hive('nest'), tap: hive('tap'), cocoon: hive('cocoon'),
  camp: camp('camp'), pit: camp('pit'), yard: camp('yard'),
  beacon: hall('beacon'), chamber: hall('chamber'), spire: hall('spire'), cradle: hall('cradle'),
  renewal: hall('renewal'), rift: hall('rift'),
  // the families' defences (doc 218): the Warpacks' two guns turn, the others stand still
  lasher: hive('lasher'), stalk: hive('stalk'), ward: hall('ward'), corona: hall('corona'),
  redoubt: { ...camp('redoubt'), gun: 'warpack/redoubt_gun' }, skyhook: { ...camp('skyhook'), gun: 'warpack/skyhook_gun' },
  // the Ice Hewers' (doc 276)
  icehall: iced('icehall'), lodge: iced('lodge'), sledyard: iced('sledyard'), spearmast: iced('spearmast'),
  icesling: { ...iced('icesling'), gun: 'hewer/icesling_gun' },
};

/** How a world grounds what stands on it (doc 151): the one shadow layer's colour and opacity, the footprint's tone. */
export interface WorldLook {
  shadow: readonly [number, number, number];
  shadowAlpha: number;
  /** Trodden ground under a building: darker, a little redder than the sand. */
  foot: readonly [number, number, number];
  /** A way driven and walked bare (doc 236): packed earth, only a little darker than the ground. */
  way: readonly [number, number, number];
  /** The pale dust rim round a footprint. */
  rim: readonly [number, number, number];
  /** Tracks are blue hollows in snow, not brown ones in earth (doc 273). */
  snow?: true;
}

export const WORLD_LOOK: Readonly<Record<World, WorldLook>> = {
  desert: { shadow: [58, 34, 40], shadowAlpha: 0.55, foot: [96, 58, 34], way: [136, 95, 62], rim: [214, 178, 128] },
  jungle: { shadow: [20, 32, 28], shadowAlpha: 0.62, foot: [52, 40, 28], way: [56, 42, 29], rim: [92, 104, 60] }, // doc 224
  steppe: { shadow: [34, 34, 44], shadowAlpha: 0.56, foot: [58, 46, 34], way: [72, 58, 42], rim: [156, 142, 98] }, // doc 266
  winter: { shadow: [28, 38, 62], shadowAlpha: 0.5, foot: [104, 108, 116], way: [134, 138, 146], rim: [226, 233, 240], snow: true }, // doc 273
};

/** A world's sheets that are not a unit's or a building's (docs 145, 224, 242, 243): the ground tile, what stands on the
 * blocked areas (`props`), the jungle's trees, the plants, the flat pieces of ground, minerals and vents, and the wrecks
 * (the jungle keeps the desert's). What of them stands where is in ruins.ts and plants.ts. */
export interface MapArt {
  ground: string;
  props: string;
  trees: string | null;
  plants: string;
  land: string;
  resources: string;
  wrecks: string;
  /** The colour under the ground tiles: what shows beyond the map's edge and through the hairline where two tiles
   * meet, so it is the ground's own mean tone (the desert's stays the old brown). */
  groundFill: string;
}

export const WORLD_ART: Readonly<Record<World, MapArt>> = {
  desert: {
    ground: 'desert/ground_desert', props: 'desert/rocks', trees: null, plants: 'desert/plants', land: 'desert/land',
    resources: 'desert/resources', wrecks: 'desert/wrecks', groundFill: '#6b4d2e',
  },
  jungle: {
    ground: 'jungle/ground_jungle', props: 'jungle/props', trees: 'jungle/trees', plants: 'jungle/plants', land: 'jungle/land',
    resources: 'jungle/resources', wrecks: 'desert/wrecks', groundFill: '#3f3325',
  },
  steppe: {
    ground: 'steppe/ground_steppe', props: 'steppe/props', trees: 'steppe/trees', plants: 'steppe/plants', land: 'steppe/land',
    resources: 'steppe/resources', wrecks: 'desert/wrecks', groundFill: '#7a7250',
  },
  winter: {
    ground: 'winter/ground_winter', props: 'winter/props', trees: 'winter/trees', plants: 'winter/plants', land: 'winter/land',
    resources: 'winter/resources', wrecks: 'desert/wrecks', groundFill: '#abb2b7',
  },
};

/** A map's world (the desert unless it names one). */
export const worldOf = (map: MapId): World => MAPS[map].world ?? 'desert';
/** The sheets of a map's world. */
export const mapArt = (map: MapId): MapArt => WORLD_ART[worldOf(map)];
/** How a map's world grounds what stands on it. */
export const worldLook = (map: MapId): WorldLook => WORLD_LOOK[worldOf(map)];
/** The sheets a map's world draws from. */
export const mapSheets = (map: MapId): string[] => {
  const a = mapArt(map);
  return [a.ground, a.props, ...(a.trees ? [a.trees] : []), a.plants, a.land, a.resources, a.wrecks];
};

/** The portrait sheets: the commander's, and each enemy family's (docs 150, 159, 166). */
export const PORTRAITS: Readonly<Record<'army' | Family, string>> = {
  army: 'army/army_portraits', swarm: 'hive/hive_portraits', warpack: 'warpack/warpack_portraits',
  steward: 'steward/steward_portraits', hewer: 'hewer/hewer_portraits',
};

/** The commander's buildings as small pictures for the panel (doc 246, `dev/building-icons.py`). */
export const BUILDING_PICTURES = 'army/army_buildings';

/** The portrait sheet that shows a unit kind. */
export const portraitSheet = (kind: UnitKind): string => PORTRAITS[familyOfKind(kind) ?? 'army'];

/** A wear-level sheet's id. */
export const worn = (id: string, wear: Wear): string => `${id}_w${wear}`;

/** A foot soldier's poses down in a trench (doc 256): its own sheet, loaded when the first squad gets down into one. */
export const dugSheet = (id: string): string => `${id}_dug`;

/** Every sheet id a unit kind can draw from. */
export function unitSheets(kind: UnitKind): string[] {
  const a = UNIT_ART[kind];
  const parts = [a.body, ...(a.turret ? [a.turret] : []), ...(a.leader ? [a.leader] : []), ...(a.load ? [a.load] : [])];
  const levels: Wear[] = [0, 1, 2, 3, 4];
  const out = a.wear ? parts.flatMap((p) => levels.map((w) => worn(p, w))) : parts;
  return a.shadow ? [...out, a.shadow] : out;
}

export const buildingSheets = (kind: BuildingKind): string[] => {
  const a = BUILDING_ART[kind];
  return a.gun ? [a.sheet, a.gun] : [a.sheet];
};

const MANIFESTS = import.meta.glob<unknown>('../../assets/rts/*/*.json', { import: 'default' });
const IMAGES = import.meta.glob<string>('../../assets/rts/*/*.webp', { eager: true, query: '?url', import: 'default' });

/** Whether a sheet exists in the sets. */
export const hasSheet = (id: string): boolean => `../../assets/rts/${id}.json` in MANIFESTS;

/** Loads a sheet's manifest (raw JSON, checked by parseSheet), or null for a sheet that does not exist. */
export function loadManifest(id: string): Promise<unknown> | null {
  const load = MANIFESTS[`../../assets/rts/${id}.json`];
  return load ? load() : null;
}

/** An image file of a set (a manifest names it), or null. */
export function imageUrl(set: string, file: string): string | null {
  return IMAGES[`../../assets/rts/${set}/${file}`] ?? null;
}
