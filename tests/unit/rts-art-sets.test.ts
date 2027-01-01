import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILDING_ART, buildingSheets, dugSheet, hasSheet, PORTRAITS, portraitSheet, UNIT_ART, unitSheets, WORLD_ART } from '../../src/data/rts/art';
import { FAMILIES, FAMILY } from '../../src/data/rts/families';
import { MAP_IDS, MAPS } from '../../src/data/rts/maps';
import { BUILDINGS, UNITS, type BuildingKind, type UnitKind } from '../../src/data/rts/match-kinds';
import type { World } from '../../src/data/rts/match-map';
import { PICTURES, sheetMemory, type Pictures } from '../../src/game/rts/pictures';
import { isSquad } from '../../src/game/rts/squads';
import { variantName, variantsOf } from '../../src/render/rts/art-variant';
import { frameIndex, parseSheet, type SheetManifest } from '../../src/render/rts/sheet';

// The Blender art of world 1 (docs 145–151): every unit and building has its sheets, each sheet exists and parses, its
// frames are where the game looks for them, shadows come apart from the pictures, and the sets stay inside the
// download budget (re-set to 16 MB in doc 191, to 20 MB in doc 212, to 24 MB in doc 241 and to 25 MB, 29 with every burst, in doc 277: sheets
// load lazily and the hashed files stay in the browser's cache).

const ROOT = 'src/assets/rts';
const ENEMY_SETS = ['hive', 'warpack', 'steward', 'hewer'];
/** What one match may unpack, in MB (docs 235, 277). */
const MEMORY_MB: Readonly<Record<Pictures, number>> = { full: 1050, reduced: 250 };
/** What one match may download, in MB: with the first look of every burst, and once every look has gone off (docs 241, 277). */
const DOWNLOAD_MB = { first: 25, all: 29 } as const;
const GROUND: Readonly<Record<World, string>> = { desert: 'sand', jungle: 'jungle', steppe: 'steppe', winter: 'snow' };
/** What every world takes from the desert's set. */
const borrowed = (file: string): boolean => file.startsWith('wrecks.') || file.startsWith('bridges.');
const mapFile = (id: string) => (file: string): boolean => file.startsWith(`${id}.`) || file.startsWith(`${id}_rim.`);
const POSES = ['stand', 'walk0', 'walk1', 'walk2', 'walk3', 'act0', 'act1'];

function manifest(id: string): SheetManifest {
  const file = join(ROOT, `${id}.json`);
  expect(existsSync(file), file).toBe(true);
  const m = parseSheet(JSON.parse(readFileSync(file, 'utf8')));
  const set = id.slice(0, id.indexOf('/'));
  expect(existsSync(join(ROOT, set, m.image)), `${id} image`).toBe(true);
  if (m.mask !== undefined) expect(existsSync(join(ROOT, set, m.mask)), `${id} mask`).toBe(true);
  if (m.shadow !== undefined) expect(existsSync(join(ROOT, set, m.shadow)), `${id} shadow`).toBe(true);
  return m;
}

const units = Object.keys(UNITS) as UnitKind[];
const buildings = Object.keys(BUILDINGS) as BuildingKind[];

describe('RTS art sets (doc 145)', () => {
  it('gives every unit and every building an entry', () => {
    expect(Object.keys(UNIT_ART).sort()).toEqual([...units].sort());
    expect(Object.keys(BUILDING_ART).sort()).toEqual([...buildings].sort());
  });

  it('has every sheet a unit can draw from, figures and creatures in 16 directions × 7 poses (8 for squads)', () => {
    for (const k of units) {
      for (const id of unitSheets(k)) {
        expect(hasSheet(id), id).toBe(true);
        const m = manifest(id);
        if (id !== UNIT_ART[k].body || UNIT_ART[k].turret) continue;
        if (UNITS[k].vehicle && m.poses === undefined) { // a vehicle without legs turns, it does not pose (doc 171)
          expect([m.dirs, m.frames.length], id).toEqual([16, 16]);
          continue;
        }
        // squads' figures fall (doc 152), the storm caller has its horn at the mouth (doc 274); a beast's sheet may fall too
        const poses: readonly string[] = m.poses ?? [];
        expect([m.dirs, poses.slice(0, POSES.length)], id).toEqual([16, POSES]);
        expect(poses.slice(POSES.length).every((p) => p === 'down' || p === 'blow'), id).toBe(true);
        expect([poses.includes('down') || !isSquad(k), poses.includes('blow')], id).toEqual([true, k === 'stormcaller']);
        expect(m.frames, id).toHaveLength(16 * poses.length);
      }
    }
  });

  it('turns vehicles hull and gun alike, with masks for the camo', () => {
    for (const id of ['army/tank_turret_w0', 'army/artillery_hull_w3', 'army/artillery_gun_w4', 'army/gunship_w2',
      'army/crawler', 'army/ambulance', 'army/buggy_hull', 'army/buggy_gun']) {
      const m = manifest(id);
      expect([m.dirs, m.frames.length, m.mask !== undefined], id).toEqual([16, 16, true]);
    }
  });

  it('gives buildings a whole and a damaged frame (one that cannot be shot, a whole one), and turreted defences a gun in 16 directions', () => {
    for (const k of buildings) {
      const a = BUILDING_ART[k];
      if (a.line) continue;
      const m = manifest(a.sheet);
      const hurt = BUILDINGS[k].targetable;
      expect([frameIndex(m, 'done') >= 0, frameIndex(m, 'damaged') >= 0 || !hurt], k).toEqual([true, true]);
      if (a.gun) expect(manifest(a.gun).dirs, k).toBe(16);
      expect(buildingSheets(k), k).toEqual(a.gun ? [a.sheet, a.gun] : [a.sheet]);
    }
  });

  it('has a whole and a damaged frame for every look art-variant names (docs 182, 183, 237)', () => {
    for (const k of buildings) {
      if (BUILDING_ART[k].line) continue;
      const m = manifest(BUILDING_ART[k].sheet);
      for (const f of BUILDINGS[k].targetable ? ['done', 'damaged'] : ['done']) {
        for (let v = 0; v < variantsOf(k); v++) expect(frameIndex(m, variantName(f, v)), `${k} ${variantName(f, v)}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('gives every building at least two looks (doc 237)', () => {
    for (const k of buildings) if (!BUILDING_ART[k].line) expect(variantsOf(k), k).toBeGreaterThanOrEqual(2);
  });

  it('has every line piece the joins can ask for, in every look (docs 180, 181, 238)', () => {
    const arms = ['post', 'n', 'e', 's', 'w', 'r5', 'r10', 'r3', 'r6', 'r12', 'r9'];
    const looks = (n: number): string[] => ['', ...Array.from({ length: n - 1 }, (_, i) => `_v${i + 1}`)];
    for (const [k, n] of [['fence', 3], ['wall', 3], ['sandbags', 4]] as const) {
      const m = manifest(BUILDING_ART[k].sheet);
      for (const v of looks(n)) {
        for (const a of arms) for (const d of ['', '_dmg']) expect(frameIndex(m, a + v + d), `${k} ${a}${v}${d}`).toBeGreaterThanOrEqual(0);
      }
    }
    const trench = manifest(BUILDING_ART.trench.sheet);
    for (let mask = 0; mask < 16; mask++) {
      for (const v of looks(3)) {
        const f = `m${mask}${v}`;
        expect([frameIndex(trench, f) >= 0, frameIndex(trench, `${f}_dmg`) >= 0], f).toEqual([true, true]);
      }
    }
    const gate = manifest(BUILDING_ART.gate.sheet);
    for (const ax of ['ew', 'ns']) {
      for (const st of ['closed', 'open', 'closed_dmg', 'open_dmg']) expect(frameIndex(gate, `${ax}_${st}`), `${ax}_${st}`).toBeGreaterThanOrEqual(0);
    }
  });

  it('has each world\'s map art (doc 224) and a portrait for every unit of each side', () => {
    for (const [world, art] of Object.entries(WORLD_ART)) {
      const res = manifest(art.resources);
      for (const n of ['minerals_full', 'minerals_half', 'minerals_low', 'vent']) expect(frameIndex(res, n), `${world} ${n}`).toBeGreaterThanOrEqual(0);
      expect(manifest(art.ground).cells, world).toBe(32);
      for (const id of [art.props, art.plants, art.land, ...(art.trees ? [art.trees] : [])]) expect(manifest(id).frames.length, id).toBeGreaterThan(5);
    }
    const army = manifest(PORTRAITS.army);
    for (const k of units.filter((u) => UNITS[u].side === 0)) expect(frameIndex(army, k), k).toBeGreaterThanOrEqual(0);
    for (const f of FAMILIES) {
      const m = manifest(PORTRAITS[f]);
      for (const k of FAMILY[f].units) expect([frameIndex(m, k) >= 0, portraitSheet(k)], k).toEqual([true, PORTRAITS[f]]);
    }
  });

  it('has a heap, rubble and every battle wreck in 8 directions on the wreck sheet (docs 157, 159)', () => {
    const m = manifest(WORLD_ART.desert.wrecks);
    const names = ['heap0', 'heap1', 'heap2', 'heap3', 'rubble0', 'rubble1'];
    for (const look of ['tank', 'artillery', 'gunship', 'walker']) for (let d = 0; d < 8; d++) names.push(`${look}_${d}`);
    for (const n of names) expect(frameIndex(m, n), n).toBeGreaterThanOrEqual(0);
    expect(m.shadow).toBe('wrecks.shadow.webp');
  });

  it('keeps the shadows of every army, Warpack, Steward and desert sheet apart from the picture (docs 151, 166)', () => {
    // Line pieces cast their shadows in code, fliers have their own shadow sheets, the tower's and the skyhook's guns sit
    // too high to throw one of their own (doc 218), and the ground and the portraits have none; a bridge's shadow on the gap is drawn in code
    // (doc 185). The hive keeps its baked shadows.
    const apart = (n: string): boolean =>
      !/^(fence|wall|sandbags|trench|gate|gunship.*|lifter.*|strafer.*|kite.*|skimmer.*|blimp.*|glimmer.*|dart.*|ferry.*|sail.*|tower_gun|skyhook_gun|army_buildings|crawler_load|site_crane|.*_dug|.*_portraits|ground_desert|bridges)$/.test(n);
    for (const set of ['army', 'warpack', 'steward', 'desert']) {
      const ids = readdirSync(join(ROOT, set)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
      for (const n of ids.filter(apart)) expect(manifest(`${set}/${n}`).shadow, `${set}/${n}`).toBe(`${n}.shadow.webp`);
    }
  });

  it('has a terrain sheet for every map, in 8 × 8-cell chunks with their shadows, and every bridge frame (doc 186)', () => {
    for (const id of MAP_IDS) {
      const m = manifest(`terrain/${id}`);
      const meta = JSON.parse(readFileSync(join(ROOT, 'terrain', `${id}.json`), 'utf8')) as { chunk?: number; cells?: number };
      expect(meta.chunk, id).toBe(8);
      expect(meta.cells, id).toBe(MAPS[id].cells);
      expect(m.shadow, id).toBe(`${id}.shadow.webp`);
      expect(m.frames.every((f) => /^\d+,\d+$/.test(f.name ?? '')), id).toBe(true);
      expect(manifest(`terrain/${id}_rim`).shadow, id).toBe(`${id}_rim.shadow.webp`); // the land beyond its edge (doc 254)
      const rim = JSON.parse(readFileSync(join(ROOT, 'terrain', `${id}_rim.json`), 'utf8')) as { cells?: number; frames: { name: string }[] };
      const at = rim.frames.map((f) => f.name.split(',').map(Number));
      const last = MAPS[id].cells;
      expect(at.every(([x = 0, y = 0]) => x % 8 === 0 && y % 8 === 0 && (x < 0 || y < 0 || x >= last || y >= last || x === 0 || y === 0 || x === last - 8 || y === last - 8)), id).toBe(true);
    }
    const bridges = manifest('desert/bridges');
    for (const n of ['ns3', 'ns4', 'ew3', 'ew4']) for (const k of [n, `${n}_down`]) expect(frameIndex(bridges, k), k).toBeGreaterThanOrEqual(0);
  });

  it('has the poses in a trench for everyone who fits into one, and their leaders (doc 256)', () => {
    const foot = units.filter((k) => UNITS[k].side === 0 && !UNITS[k].vehicle && !UNITS[k].air && !UNITS[k].large);
    const ids = new Set(foot.flatMap((k) => [UNIT_ART[k].body, UNIT_ART[k].leader ?? UNIT_ART[k].body]));
    for (const id of ids) {
      const m = manifest(dugSheet(id));
      expect([m.poses, m.dirs, m.mask !== undefined], id).toEqual([['aim', 'fire', 'load', 'rest'], 16, true]);
    }
  });

  it('names no sheet that does not exist', () => {
    expect(hasSheet('army/nope')).toBe(false);
  });

  it('renders wave 14\'s and 15\'s units at 96 px a cell (docs 191, 197)', () => {
    const ids = ['army/flamer', 'army/mortar', 'army/carrier_hull', 'army/carrier_gun', 'army/flak_tank_hull', 'army/flak_tank_gun',
      'army/commando', 'army/minelayer', 'army/lifter', 'army/lifter_shadow', 'army/strafer', 'army/strafer_shadow'];
    for (const id of ids) {
      const meta = JSON.parse(readFileSync(join(ROOT, `${id}.json`), 'utf8')) as { pxPerCell?: number };
      expect(meta.pxPerCell, id).toBe(96);
    }
  });

  it('renders the twelve older units, rebuilt in wave 20, at 96 px a cell too (doc 217)', () => {
    const once = ['engineer', 'rifleman', 'squad_leader', 'rocket', 'medic', 'sniper', 'crawler', 'ambulance', 'stomper'];
    const levelled = ['tank_hull', 'tank_turret', 'artillery_hull', 'artillery_gun', 'gunship'];
    const ids = [...once, 'buggy_hull', 'buggy_gun', ...levelled.flatMap((s) => [0, 1, 2, 3, 4].map((w) => `${s}_w${w}`))];
    for (const id of ids) {
      const meta = JSON.parse(readFileSync(join(ROOT, `army/${id}.json`), 'utf8')) as { pxPerCell?: number };
      expect(meta.pxPerCell, id).toBe(96);
    }
  });

  it('renders the nineteen older enemies, given their detail pass in wave 21, at 96 px a cell (doc 219)', () => {
    const ids = [
      ...['drone', 'warrior', 'spitter', 'glider', 'glider_shadow', 'brute', 'bombard'].map((u) => `hive/${u}`),
      ...['scav', 'brawler', 'lobber', 'sapper', 'ringleader', 'kite', 'kite_shadow', 'walker'].map((u) => `warpack/${u}`),
      ...['gleaner', 'lancer', 'seer', 'caller', 'skimmer', 'skimmer_shadow', 'bulwark'].map((u) => `steward/${u}`),
    ];
    for (const id of ids) {
      const meta = JSON.parse(readFileSync(join(ROOT, `${id}.json`), 'utf8')) as { pxPerCell?: number };
      expect(meta.pxPerCell, id).toBe(96);
    }
  });

  it("gives every flier a real shadow on the ground, not an empty sheet (doc 197)", () => {
    // shadow-only sheets rendered empty for a while (the catcher only bounced light): the frames were 3 × 3 px
    for (const id of ['army/gunship_shadow', 'army/lifter_shadow', 'army/strafer_shadow', 'hive/glider_shadow',
      'warpack/kite_shadow', 'steward/skimmer_shadow']) {
      const meta = JSON.parse(readFileSync(join(ROOT, `${id}.json`), 'utf8')) as { frames: { w: number; h: number }[] };
      for (const f of meta.frames) expect(Math.min(f.w, f.h), id).toBeGreaterThan(20);
    }
  });

  /** The bursts of a ground with those of the heaviest water or ice, every look or the first alone (doc 277). */
  const burstsOf = (world: World, looks: 'all' | 'first', of: (test: (file: string) => boolean) => number): number => {
    const has = (ground: string) => (f: string): boolean => f.startsWith(`${ground}_`) && (looks === 'all' || f.includes('_0.') || f.includes('_craters.'));
    return of(has(GROUND[world])) + Math.max(...['water', 'mud', 'brine', 'ice'].map((wet) => of(has(wet))));
  };

  it('keeps what one match can load in its budget: the army, its world, one enemy family, its map and its bursts (docs 159, 166, 186, 191, 212, 224, 241, 277)', () => {
    const size = (set: string, test: (file: string) => boolean = () => true): number =>
      readdirSync(join(ROOT, set)).filter(test).reduce((n, f) => n + statSync(join(ROOT, set, f)).size, 0) / 2 ** 20;
    const enemy = Math.max(...ENEMY_SETS.map((set) => size(set)));
    for (const id of MAP_IDS) {
      const world = MAPS[id].world ?? 'desert';
      const rest = size('army') + enemy + size(world) + (world === 'desert' ? 0 : size('desert', borrowed)) + size('terrain', mapFile(id));
      const bursts = (looks: 'all' | 'first'): number => burstsOf(world, looks, (test) => size('bursts', test));
      expect(rest + bursts('first'), id).toBeLessThan(DOWNLOAD_MB.first);
      expect(rest + bursts('all'), id).toBeLessThan(DOWNLOAD_MB.all);
    }
  });

  it('keeps what one match unpacks inside the memory budget, full and reduced (docs 235, 277)', () => {
    const need = (set: string, p: Pictures, test: (file: string) => boolean = () => true): number => readdirSync(join(ROOT, set))
      .filter((f) => f.endsWith('.json') && test(f))
      .reduce((n, f) => n + sheetMemory(manifest(`${set}/${f.slice(0, -5)}`), p), 0) / 2 ** 20;
    for (const p of PICTURES) {
      const shared = need('army', p) + Math.max(...ENEMY_SETS.map((set) => need(set, p)));
      const land = (world: World): number => need(world, p) + (world === 'desert' ? 0 : need('desert', p, borrowed))
        + burstsOf(world, p === 'full' ? 'all' : 'first', (test) => need('bursts', p, test)); // reduced pictures keep to the first look
      const worlds: Readonly<Record<World, number>> = { desert: land('desert'), jungle: land('jungle'), steppe: land('steppe'), winter: land('winter') };
      for (const id of MAP_IDS) expect(shared + worlds[MAPS[id].world ?? 'desert'] + need('terrain', p, mapFile(id)), `${id} ${p}`).toBeLessThan(MEMORY_MB[p]);
    }
  });
});
