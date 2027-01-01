import { burstSheets, type Wet } from '../../data/rts/burst-art';
import { CLUTTER_SHEET } from '../../data/rts/camp-clutter';
import { BUILDING_ART, BUILDING_PICTURES, buildingSheets, mapSheets, PORTRAITS, portraitSheet, UNIT_ART, worldLook, worldOf, worn, type WorldLook } from '../../data/rts/art';
import { CRANE_SHEET, SITE_SHEET } from '../../data/rts/site-art';
import type { CamoScheme } from '../../data/rts/camo';
import { buildsOf } from '../../data/rts/families';
import { UNITS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import { enemies } from '../../game/rts/allies';
import type { Match } from '../../game/rts/match';
import { KIND } from '../../game/rts/terrain';
import { frameIndex } from './sheet';
import type { KindPicture } from './tile-look';
import type { SheetStore } from './sheet-store';
import { BRIDGE_SHEET } from './bridge-look';
import { rimSheet, terrainSheet } from './terrain-layer';

// The match's art beyond single things (doc 145): the sheets to fetch when a match opens, and the portrait of the
// selected kind in the bottom panel.

/** What of the map's ground a shell splashes in (doc 277). */
const wetOf = (m: Match): Wet[] => [...(m.ground.kind.includes(KIND.river) ? ['water' as const] : []), ...(m.ground.kind.includes(KIND.ice) ? ['ice' as const] : [])];

/** The ground, the map's terrain and bridges, its bursts and craters, rocks, resources, wrecks, the two sides' portraits and the sheets of
 * everything on the map now (new paint for vehicles). */
export function sheetsOnMap(m: Match): string[] {
  const ids = new Set<string>([...mapSheets(m.map), ...burstSheets(worldOf(m.map), wetOf(m)), CLUTTER_SHEET, SITE_SHEET, CRANE_SHEET, BUILDING_PICTURES, PORTRAITS.army, ...enemies(m).map((f) => PORTRAITS[f])]);
  for (const terrain of [terrainSheet(m), rimSheet(m)]) if (terrain) ids.add(terrain);
  if (m.ground.bridges.length) ids.add(BRIDGE_SHEET);
  for (const u of m.units) {
    const a = UNIT_ART[u.kind];
    ids.add(a.wear ? worn(a.body, 0) : a.body);
    if (a.turret) ids.add(a.wear ? worn(a.turret, 0) : a.turret);
    if (a.shadow) ids.add(a.shadow);
    if (a.load) ids.add(a.load);
  }
  for (const b of m.buildings) for (const id of buildingSheets(b.kind)) ids.add(id);
  return [...ids];
}

const SETTLED = 60; // ticks

/** Once a match runs, fetches the pictures of whatever either side may still build, so none has to be waited for. */
export function wantBuildings(store: SheetStore, m: Match): void {
  if (m.tick < SETTLED || m.tick % SETTLED !== 0) return;
  for (const kind of buildsOf(m, 0)) store.want(buildingSheets(kind));
  for (const family of enemies(m)) for (const kind of buildsOf({ family }, 1)) store.want(buildingSheets(kind));
}

/** The one unit kind a selection holds, with its side, or null. */
export function oneKind(m: Match, ids: readonly number[]): { kind: UnitKind; side: 0 | 1 } | null {
  let found: { kind: UnitKind; side: 0 | 1 } | null = null;
  for (const id of ids) {
    const t = m.byId.get(id);
    if (!t || t.cat !== 'unit') return null;
    if (found && found.kind !== t.kind) return null;
    found = { kind: t.kind, side: t.side };
  }
  return found;
}

/** What the bottom panel needs to show pictures (doc 246). */
export interface PanelArt {
  world: WorldLook;
  /** What is selected, in a framed size × size box; false when there is nothing to show (yet). */
  portrait: (x: number, y: number, size: number) => boolean;
  /** A kind the commander trains or builds. */
  picture: KindPicture;
}

const isUnitKind = (k: UnitKind | BuildingKind): k is UnitKind => k in UNITS;

/** A unit's portrait in the commander's paint, a building of the commander's, or an enemy's from its own sheet. */
function pictureOf(ctx: CanvasRenderingContext2D, store: SheetStore, scheme: CamoScheme): KindPicture {
  return (kind, x, y, w, h) => {
    const unit = isUnitKind(kind);
    const own = store.ready(unit ? portraitSheet(kind) : BUILDING_PICTURES);
    const named = own ? frameIndex(own.manifest, kind) : -1;
    const sheet = named >= 0 || unit ? own : store.ready(BUILDING_ART[kind].sheet);
    const i = named >= 0 || !sheet || unit ? named : frameIndex(sheet.manifest, 'done');
    if (!sheet || i < 0) return false;
    const tinted = sheet.manifest.mask ? sheet.tinted(scheme.id, scheme, 0) ?? undefined : undefined;
    sheet.drawFit(ctx, i, x, y, w, h, tinted);
    return true;
  };
}

/** The one kind a selection shows: its unit kind, or a single building's. */
function shownKind(m: Match, ids: readonly number[]): UnitKind | BuildingKind | null {
  const one = ids.length === 1 ? m.byId.get(ids[0] ?? 0) : undefined;
  return one?.cat === 'building' ? one.kind : oneKind(m, ids)?.kind ?? null;
}

export function panelArt(ctx: CanvasRenderingContext2D, store: SheetStore, m: Match, ids: readonly number[], scheme: CamoScheme): PanelArt {
  const picture = pictureOf(ctx, store, scheme);
  const portrait = (x: number, y: number, size: number): boolean => {
    const kind = shownKind(m, ids);
    if (!kind) return false;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x, y, size, size);
    const drawn = picture(kind, x + 2, y + 2, size - 4, size - 4);
    ctx.strokeStyle = 'rgba(255,210,120,0.6)';
    ctx.lineWidth = 1.5;
    if (drawn) ctx.strokeRect(x, y, size, size);
    ctx.restore();
    return drawn;
  };
  return { world: worldLook(m.map), portrait, picture };
}
