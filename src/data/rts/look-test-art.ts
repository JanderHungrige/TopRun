import { parseSheet, Sheet, type SheetManifest } from '../../render/rts/sheet';
import type { Wear } from './camo';

// The look test's Blender art (docs 121, 122): a light tank (hull and turret, 16 directions each, in five wear levels
// with camo masks), the command HQ, a prop sheet and a 32 × 32-cell piece of desert, rendered by
// tools/blender/rts/render.py into src/assets/rts/test/. Only the dev-only look test imports this module, so the set
// stays out of the game's main bundle.

export const LOOK_TEST_SHEETS = [
  'hq', 'props', 'ground_desert',
  'tank_hull_w0', 'tank_hull_w1', 'tank_hull_w2', 'tank_hull_w3', 'tank_hull_w4',
  'tank_turret_w0', 'tank_turret_w1', 'tank_turret_w2', 'tank_turret_w3', 'tank_turret_w4',
] as const;
export type LookTestSheet = (typeof LOOK_TEST_SHEETS)[number];
export type LookTestArt = Record<LookTestSheet, Sheet>;

/** The light tank's hull and turret sheets for a wear level. */
export const tankSheets = (art: LookTestArt, wear: Wear): { hull: Sheet; turret: Sheet } =>
  ({ hull: art[`tank_hull_w${wear}`], turret: art[`tank_turret_w${wear}`] });

const MANIFESTS = import.meta.glob<unknown>('../../assets/rts/test/*.json', { eager: true, import: 'default' });
const IMAGES = import.meta.glob<string>('../../assets/rts/test/*.webp', { eager: true, query: '?url', import: 'default' });

export function lookTestManifest(id: LookTestSheet): SheetManifest {
  const raw = MANIFESTS[`../../assets/rts/test/${id}.json`];
  if (raw === undefined) throw new Error(`missing sprite sheet ${id}`);
  return parseSheet(raw);
}

function imageUrl(name: string): string {
  const url = IMAGES[`../../assets/rts/test/${name}`];
  if (!url) throw new Error(`missing sprite image ${name}`);
  return url;
}

/** Every sheet of the set, downloading. */
export function loadLookTestArt(): LookTestArt {
  const out = {} as LookTestArt;
  for (const id of LOOK_TEST_SHEETS) {
    const m = lookTestManifest(id);
    out[id] = new Sheet(m, imageUrl(m.image), m.mask === undefined ? undefined : imageUrl(m.mask)).load();
  }
  return out;
}
