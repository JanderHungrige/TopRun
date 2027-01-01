import { DIFFICULTIES, type Difficulty } from '../../data/rts/difficulty';
import type { Family } from '../../data/rts/families';
import { MAPS, SKIRMISH_MAPS } from '../../data/rts/maps';
import type { MapId, World } from '../../data/rts/match-map';
import { familiesOn, onMap, SKIRMISH_FAMILIES, takesTwo, tapFamily, type SkirmishChoice } from '../../game/rts/skirmish';
import { beaten, medalOf, recordOf, type SkirmishRecords } from '../../game/rts/skirmish-records';
import { t } from '../../i18n/i18n';
import type { UiKey } from '../../i18n/ui-en';
import { COLORS, text } from '../../render/text';
import { drawButton, drawPanel, type Button } from '../../ui/widgets';
import { clock } from './match-hud';
import { difficultyName, levelLine } from './match-menu';

// The free skirmish's panel over the campaign map (doc 190): the maps in a row a world (doc 225) with the picked one's
// size and ground, the enemies that live there — two at once on a map with room for them (doc 261) — with what the picked difficulty
// means against them, the four difficulties, BACK and START.

const BOX = { x: 130, y: 76, w: 1020, h: 588 } as const;
const LEFT = 160;
/** The rows: the maps' first one and the way to the next, the enemies, the difficulties. */
const Y = { maps: 150, row: 41, ground: 326, foes: 360, line: 430, note: 452, levels: 492 } as const;

export const MAP_NAME: Readonly<Record<MapId, UiKey>> = {
  dunes: 'rts.map.dunes', saltpan: 'rts.map.saltpan', landing: 'rts.map.landing', pass: 'rts.map.pass',
  vents: 'rts.map.vents', flats: 'rts.map.flats', mesas: 'rts.map.mesas',
  canopy: 'rts.map.canopy', firebreak: 'rts.map.firebreak', delta: 'rts.map.delta', hollow: 'rts.map.hollow',
  stilts: 'rts.map.stilts', heart: 'rts.map.heart',
  longgrass: 'rts.map.longgrass', cutoff: 'rts.map.cutoff', granary: 'rts.map.granary', deadline: 'rts.map.deadline',
  cause: 'rts.map.cause', horizon: 'rts.map.horizon',
  snowfall: 'rts.map.snowfall', firelight: 'rts.map.firelight', boiler: 'rts.map.boiler', thinice: 'rts.map.thinice',
  hatchery: 'rts.map.hatchery', sunwell: 'rts.map.sunwell', laststove: 'rts.map.laststove',
};
const MAP_LINE: Readonly<Record<MapId, UiKey>> = {
  dunes: 'rts.map.dunesLine', saltpan: 'rts.map.saltpanLine', landing: 'rts.map.landingLine', pass: 'rts.map.passLine',
  vents: 'rts.map.ventsLine', flats: 'rts.map.flatsLine', mesas: 'rts.map.mesasLine',
  canopy: 'rts.map.canopyLine', firebreak: 'rts.map.firebreakLine', delta: 'rts.map.deltaLine',
  hollow: 'rts.map.hollowLine', stilts: 'rts.map.stiltsLine', heart: 'rts.map.heartLine',
  longgrass: 'rts.map.longgrassLine', cutoff: 'rts.map.cutoffLine', granary: 'rts.map.granaryLine',
  deadline: 'rts.map.deadlineLine', cause: 'rts.map.causeLine', horizon: 'rts.map.horizonLine',
  snowfall: 'rts.map.snowfallLine', firelight: 'rts.map.firelightLine', boiler: 'rts.map.boilerLine', thinice: 'rts.map.thiniceLine',
  hatchery: 'rts.map.hatcheryLine', sunwell: 'rts.map.sunwellLine', laststove: 'rts.map.laststoveLine',
};
const FAMILY_NAME: Readonly<Record<Family, UiKey>> = {
  warpack: 'rts.family.warpack', steward: 'rts.family.steward', swarm: 'rts.family.swarm', hewer: 'rts.family.hewer',
};

const WORLDS: readonly World[] = ['desert', 'jungle', 'steppe', 'winter'];

/** The map buttons, a row a world. */
function mapButtons(c: SkirmishChoice): Button[] {
  return WORLDS.flatMap((world, row) => SKIRMISH_MAPS.filter((id) => (MAPS[id].world ?? 'desert') === world).map((id, i) => ({
    id: `map:${id}`, label: t(MAP_NAME[id]), x: LEFT + i * 140, y: Y.maps + row * Y.row, w: 130, h: 36, primary: id === c.map,
  })));
}

/** The panel's buttons: `map:<id>`, `fam:<family>`, `lvl:<difficulty>`, `back` and `start`. */
export function skirmishButtons(c: SkirmishChoice): Button[] {
  const maps = mapButtons(c);
  const fams = familiesOn(c.map).map((f, i) => ({ id: `fam:${f}`, label: t(FAMILY_NAME[f]), x: LEFT + i * 220, y: Y.foes, w: 210, h: 46, primary: f === c.family || f === c.ally }));
  const levels = DIFFICULTIES.map((d, i) => ({ id: `lvl:${d}`, label: difficultyName(d), x: LEFT + i * 180, y: Y.levels, w: 170, h: 48, primary: d === c.level }));
  return [
    ...maps, ...fams, ...levels,
    { id: 'back', label: t('rts.m.back'), x: LEFT, y: 588, w: 180, h: 54 },
    { id: 'start', label: t('rts.sk.start'), x: 920, y: 588, w: 200, h: 54, primary: true },
  ];
}

/** The choice after a tap on a map, enemy or difficulty button; the same choice for any other id. */
export function pickFrom(c: SkirmishChoice, id: string): SkirmishChoice {
  const map = SKIRMISH_MAPS.find((m) => id === `map:${m}`);
  const family = SKIRMISH_FAMILIES.find((f) => id === `fam:${f}`);
  const level = DIFFICULTIES.find((d) => id === `lvl:${d}`);
  if (map) return onMap(c, map);
  if (family) return tapFamily(c, family);
  return level ? { ...c, level } : c;
}

const MEDAL: Readonly<Record<Difficulty, { glyph: string; color: string }>> = {
  easy: { glyph: '●', color: '#c98a55' }, normal: { glyph: '●', color: '#cfd6dd' }, hard: { glyph: '●', color: COLORS.gold },
  brutal: { glyph: '★', color: '#ff5d6c' },
};

/** The records of this choice (doc 232): a medal on each map and enemy for the hardest difficulty beaten, the time to
 * beat, and how many pairs are beaten. */
function drawRecords(ctx: CanvasRenderingContext2D, c: SkirmishChoice, records: SkirmishRecords): void {
  const medal = (d: Difficulty | null, b: Button | undefined): void => {
    if (d && b) text(ctx, MEDAL[d].glyph, b.x + b.w - 8, b.y + 16, { size: 13, align: 'right', color: MEDAL[d].color, shadow: true });
  };
  const buttons = skirmishButtons(c);
  for (const id of SKIRMISH_MAPS) medal(medalOf(records, id, c.family, onMap(c, id).ally), buttons.find((b) => b.id === `map:${id}`));
  for (const f of familiesOn(c.map)) medal(medalOf(records, c.map, f), buttons.find((b) => b.id === `fam:${f}`));
  const best = recordOf(records, c);
  const line = best === null ? t('rts.sk.noBest') : t('rts.sk.best', { time: clock(best) });
  text(ctx, line, 1120, 522, { size: 16, align: 'right', color: best === null ? COLORS.dim : COLORS.gold, maxWidth: 220 });
  const { n, of } = beaten(records);
  text(ctx, t('rts.sk.medals', { n, of }), 1120, BOX.y + 52, { size: 14, align: 'right', color: COLORS.dim });
}

export function drawSkirmishPanel(ctx: CanvasRenderingContext2D, c: SkirmishChoice, records: SkirmishRecords, time: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, BOX, { fill: COLORS.sheet, edge: COLORS.panelEdge });
  text(ctx, t('rts.sk.title'), 640, BOX.y + 52, { size: 30, display: true, align: 'center', color: COLORS.gold, shadow: true });
  const head = { size: 15, color: COLORS.dim };
  text(ctx, t('rts.sk.map'), LEFT, Y.maps - 9, head);
  text(ctx, t('rts.sk.enemy'), LEFT, Y.foes - 9, head);
  text(ctx, t('rts.sk.level'), LEFT, Y.levels - 10, head);
  const n = MAPS[c.map].cells;
  const ground = `${t('rts.sk.size', { n })}  ·  ${t(MAP_LINE[c.map])}`;
  text(ctx, ground, LEFT, Y.ground, { size: 16, color: COLORS.ink, maxWidth: 960 });
  text(ctx, levelLine(c.family, c.level), LEFT, Y.line, { size: 16, color: COLORS.ink, maxWidth: 960 });
  const note = c.ally ? 'rts.sk.both' : takesTwo(c.map) ? 'rts.sk.roomForTwo' : null;
  if (note) text(ctx, t(note), LEFT, Y.note, { size: 15, color: COLORS.gold, maxWidth: 960 });
  text(ctx, t('rts.sk.open'), 640, 622, { size: 13, align: 'center', color: COLORS.dim, maxWidth: 520 });
  for (const b of skirmishButtons(c)) drawButton(ctx, b, b.primary === true, time);
  drawRecords(ctx, c, records);
}
