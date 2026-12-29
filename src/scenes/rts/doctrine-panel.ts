import { DOCTRINES, doctrineIdOf, type DoctrineId } from '../../data/rts/doctrines';
import { doctrineOpen, type CommandSave } from '../../game/command-save';
import { DOCTRINE_NUMBER } from '../../game/rts/doctrine';
import { t } from '../../i18n/i18n';
import { DOCTRINE_TEXT } from '../../i18n/doctrines';
import { mt } from '../../i18n/minigame-text';
import { COLORS, text, wrap } from '../../render/text';
import { drawButton, drawPanel, type Button } from '../../ui/widgets';

// The doctrine picker on the campaign map (doc 234): all eight with what they do, the locked ones with the stars they
// need, NONE and DONE; and the button that opens it.

const BOX = { x: 170, y: 86, w: 940, h: 560 } as const;
const [CARD_W, CARD_H, GAP] = [436, 84, 12];
const PREFIX = 'doctrine:';

export const DOCTRINE_BUTTON = { id: 'doctrine', x: 32, y: 124, w: 330, h: 42 } as const;

export const doctrineName = (id: DoctrineId | null): string => mt(DOCTRINE_TEXT, id ?? 'none');
export const doctrineDoes = (id: DoctrineId | null): string =>
  id ? mt(DOCTRINE_TEXT, `${id}.does`, { n: DOCTRINE_NUMBER[id] ?? 0 }) : mt(DOCTRINE_TEXT, 'none.does');

export const drawDoctrineButton = (ctx: CanvasRenderingContext2D, c: CommandSave, time: number): void =>
  drawButton(ctx, { ...DOCTRINE_BUTTON, label: mt(DOCTRINE_TEXT, 'button', { name: doctrineName(c.doctrine) }) }, false, time);

/** The eight cards (`doctrine:<id>`) in two columns, NONE and DONE. */
export function doctrineButtons(): Button[] {
  const x0 = BOX.x + (BOX.w - 2 * CARD_W - GAP) / 2;
  const cards = DOCTRINES.map((d, i) => ({
    id: PREFIX + d.id, label: '', x: x0 + (i % 2) * (CARD_W + GAP), y: BOX.y + 72 + Math.floor(i / 2) * (CARD_H + GAP), w: CARD_W, h: CARD_H,
  }));
  const y = BOX.y + BOX.h - 70;
  return [...cards, { id: `${PREFIX}none`, label: mt(DOCTRINE_TEXT, 'none'), x: x0, y, w: 200, h: 50 },
    { id: 'done', label: t('rts.c.done'), x: x0 + 2 * CARD_W + GAP - 200, y, w: 200, h: 50, primary: true }];
}

/** The doctrine a button picks: null for NONE; undefined when it is not one of them. */
export const doctrineOf = (id: string): DoctrineId | null | undefined =>
  (id.startsWith(PREFIX) ? doctrineIdOf(id.slice(PREFIX.length)) : undefined);

function drawCard(ctx: CanvasRenderingContext2D, c: CommandSave, id: DoctrineId, stars: number, b: Button): void {
  const [open, picked] = [doctrineOpen(c, id), c.doctrine === id];
  drawPanel(ctx, b, { fill: picked ? 'rgba(255,200,61,0.16)' : 'rgba(255,255,255,0.05)', edge: picked ? COLORS.gold : open ? 'rgba(200,214,228,0.5)' : 'rgba(120,140,160,0.3)', radius: 6 });
  text(ctx, doctrineName(id), b.x + 14, b.y + 26, { size: 17, display: true, color: picked ? COLORS.gold : open ? COLORS.ink : COLORS.faint, maxWidth: b.w - 90 });
  if (!open) text(ctx, mt(DOCTRINE_TEXT, 'needs', { n: stars }), b.x + b.w - 14, b.y + 26, { size: 17, display: true, align: 'right', color: COLORS.gold });
  wrap(ctx, doctrineDoes(id), b.w - 28, 14).slice(0, 2).forEach((l, i) => {
    text(ctx, l, b.x + 14, b.y + 49 + i * 18, { size: 14, color: open ? '#c9d3dd' : COLORS.faint });
  });
}

export function drawDoctrinePicker(ctx: CanvasRenderingContext2D, c: CommandSave, time: number): void {
  drawPanel(ctx, BOX, { fill: COLORS.sheet, edge: COLORS.panelEdge });
  text(ctx, mt(DOCTRINE_TEXT, 'title'), 640, BOX.y + 42, { size: 28, display: true, align: 'center', color: COLORS.gold, shadow: true });
  text(ctx, mt(DOCTRINE_TEXT, 'hint'), 640, BOX.y + 62, { size: 13, align: 'center', color: COLORS.dim });
  for (const b of doctrineButtons()) {
    const d = DOCTRINES.find((x) => PREFIX + x.id === b.id);
    if (d) drawCard(ctx, c, d.id, d.stars, b);
    else drawButton(ctx, b, b.id === 'done' || c.doctrine === null, time);
  }
}
