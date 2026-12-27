import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILDING_ART, buildingSheets, hasSheet, MAP_ART, PORTRAITS, UNIT_ART, unitSheets } from '../../src/data/rts/art';
import { BUILDINGS, UNITS, type BuildingKind, type UnitKind } from '../../src/data/rts/match-kinds';
import { isSquad } from '../../src/game/rts/squads';
import { frameIndex, parseSheet, type SheetManifest } from '../../src/render/rts/sheet';

// The Blender art of world 1 (docs 145–151): every unit and building has its sheets, each sheet exists and parses, its
// frames are where the game looks for them, shadows come apart from the pictures, and the sets stay inside the
// download budget.

const ROOT = 'src/assets/rts';
const SETS = ['army', 'hive', 'desert'];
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
        if (id === UNIT_ART[k].body && !UNIT_ART[k].turret) {
          const poses = isSquad(k) ? [...POSES, 'down'] : POSES; // squads' figures fall (doc 152)
          expect([m.dirs, m.poses], id).toEqual([16, poses]);
          expect(m.frames, id).toHaveLength(16 * poses.length);
        }
      }
    }
  });

  it('turns vehicles hull and gun alike, with masks for the camo', () => {
    for (const id of ['army/tank_turret_w0', 'army/artillery_hull_w3', 'army/artillery_gun_w4', 'army/gunship_w2']) {
      const m = manifest(id);
      expect([m.dirs, m.frames.length, m.mask !== undefined], id).toEqual([16, 16, true]);
    }
  });

  it('gives buildings a whole and a damaged frame, and turreted defences a gun in 16 directions', () => {
    for (const k of buildings) {
      const a = BUILDING_ART[k];
      if (a.line) continue;
      const m = manifest(a.sheet);
      expect([frameIndex(m, 'done') >= 0, frameIndex(m, 'damaged') >= 0], k).toEqual([true, true]);
      if (a.gun) expect(manifest(a.gun).dirs, k).toBe(16);
      expect(buildingSheets(k), k).toEqual(a.gun ? [a.sheet, a.gun] : [a.sheet]);
    }
  });

  it('has every line piece the joins can ask for', () => {
    const arms = ['post', 'n', 'e', 's', 'w'];
    for (const k of ['fence', 'wall', 'sandbags'] as const) {
      const m = manifest(BUILDING_ART[k].sheet);
      for (const n of [...arms, ...arms.map((a) => `${a}_dmg`)]) expect(frameIndex(m, n), `${k} ${n}`).toBeGreaterThanOrEqual(0);
    }
    const trench = manifest(BUILDING_ART.trench.sheet);
    for (let mask = 0; mask < 16; mask++) {
      expect([frameIndex(trench, `m${mask}`) >= 0, frameIndex(trench, `m${mask}_dmg`) >= 0], `m${mask}`).toEqual([true, true]);
    }
    const gate = manifest(BUILDING_ART.gate.sheet);
    for (const ax of ['ew', 'ns']) {
      for (const st of ['closed', 'open', 'closed_dmg', 'open_dmg']) expect(frameIndex(gate, `${ax}_${st}`), `${ax}_${st}`).toBeGreaterThanOrEqual(0);
    }
  });

  it('has the map art and a portrait for every unit of each side', () => {
    const res = manifest(MAP_ART.resources);
    for (const n of ['minerals_full', 'minerals_half', 'minerals_low', 'vent']) expect(frameIndex(res, n), n).toBeGreaterThanOrEqual(0);
    expect(manifest(MAP_ART.ground).cells).toBe(32);
    manifest(MAP_ART.props);
    for (const side of [0, 1] as const) {
      const m = manifest(PORTRAITS[side]);
      for (const k of units.filter((u) => UNITS[u].side === side)) expect(frameIndex(m, k), k).toBeGreaterThanOrEqual(0);
    }
  });

  it('keeps the shadows of every army and desert sheet apart from the picture (doc 151)', () => {
    // Line pieces cast their shadows in code, fliers have their own shadow sheets, the tower's gun sits too high to
    // throw one of its own, and the ground and the portraits have none. The hive keeps its baked shadows (wave 8).
    const apart = (n: string): boolean => !/^(fence|wall|sandbags|trench|gate|gunship.*|tower_gun|army_portraits|ground_desert)$/.test(n);
    for (const set of ['army', 'desert']) {
      const ids = readdirSync(join(ROOT, set)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
      for (const n of ids.filter(apart)) expect(manifest(`${set}/${n}`).shadow, `${set}/${n}`).toBe(`${n}.shadow.webp`);
    }
  });

  it('names no sheet that does not exist', () => {
    expect(hasSheet('army/nope')).toBe(false);
  });

  it('stays under 12 MB for the three sets', () => {
    let bytes = 0;
    for (const set of SETS) for (const f of readdirSync(join(ROOT, set))) bytes += statSync(join(ROOT, set, f)).size;
    expect(bytes).toBeLessThan(12 * 1024 * 1024);
  });
});
