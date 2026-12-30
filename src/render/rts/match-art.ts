import { CLUTTER_SHEET } from '../../data/rts/camp-clutter';
import { buildingSheets, mapSheets, PORTRAITS, portraitSheet, UNIT_ART, worn } from '../../data/rts/art';
import type { CamoScheme } from '../../data/rts/camo';
import type { UnitKind } from '../../data/rts/match-kinds';
import type { Match } from '../../game/rts/match';
import { frameIndex } from './sheet';
import type { SheetStore } from './sheet-store';
import { BRIDGE_SHEET } from './bridge-look';
import { terrainSheet } from './terrain-layer';

// The match's art beyond single things (doc 145): the sheets to fetch when a match opens, and the portrait of the
// selected kind in the bottom panel.

/** The ground, the map's terrain and bridges, rocks, resources, wrecks, the two sides' portraits and the sheets of
 * everything on the map now (new paint for vehicles). */
export function sheetsOnMap(m: Match): string[] {
  const ids = new Set<string>([...mapSheets(m.map), CLUTTER_SHEET, PORTRAITS.army, PORTRAITS[m.family]]);
  const terrain = terrainSheet(m);
  if (terrain) ids.add(terrain);
  if (m.ground.bridges.length) ids.add(BRIDGE_SHEET);
  for (const u of m.units) {
    const a = UNIT_ART[u.kind];
    ids.add(a.wear ? worn(a.body, 0) : a.body);
    if (a.turret) ids.add(a.wear ? worn(a.turret, 0) : a.turret);
    if (a.shadow) ids.add(a.shadow);
  }
  for (const b of m.buildings) for (const id of buildingSheets(b.kind)) ids.add(id);
  return [...ids];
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

/** Draws the selected kind's portrait into a size × size box; false when there is none (yet). */
export function drawPortrait(ctx: CanvasRenderingContext2D, store: SheetStore, m: Match, ids: readonly number[],
  scheme: CamoScheme, x: number, y: number, size: number): boolean {
  const one = oneKind(m, ids);
  const sheet = one ? store.ready(portraitSheet(one.kind)) : null;
  if (!one || !sheet) return false;
  const i = frameIndex(sheet.manifest, one.kind);
  if (i < 0) return false;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x, y, size, size);
  const tinted = sheet.manifest.mask ? sheet.tinted(scheme.id, scheme, 0) ?? undefined : undefined;
  sheet.drawFit(ctx, i, x + 2, y + 2, size - 4, size - 4, tinted);
  ctx.strokeStyle = 'rgba(255,210,120,0.6)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, size, size);
  return true;
}
