import { mt } from '../../i18n/minigame-text';
import { PICTURE_TEXT } from '../../i18n/pictures';
import { COLORS, text } from '../../render/text';
import { drawButton, drawPanel, type Button } from '../../ui/widgets';

// The campaign map's question after a match that broke off (doc 235): reduced pictures, or keep the full ones.

const BOX = { x: 300, y: 210, w: 680, h: 290 } as const;

export const offerButtons = (): Button[] => [
  { id: 'reduced', label: mt(PICTURE_TEXT, 'take'), x: 350, y: 392, w: 300, h: 56, primary: true },
  { id: 'full', label: mt(PICTURE_TEXT, 'keep'), x: 670, y: 392, w: 260, h: 56 },
];

export function drawPictureOffer(ctx: CanvasRenderingContext2D, time: number): void {
  drawPanel(ctx, BOX, { fill: COLORS.sheet, edge: COLORS.panelEdge });
  text(ctx, mt(PICTURE_TEXT, 'title'), 640, 262, { size: 28, display: true, align: 'center', color: COLORS.gold, shadow: true, maxWidth: 620 });
  text(ctx, mt(PICTURE_TEXT, 'line'), 640, 310, { size: 18, align: 'center', color: COLORS.ink, maxWidth: 620 });
  text(ctx, mt(PICTURE_TEXT, 'more'), 640, 344, { size: 16, align: 'center', color: COLORS.ink, maxWidth: 620 });
  for (const b of offerButtons()) drawButton(ctx, b, b.primary === true, time);
  text(ctx, mt(PICTURE_TEXT, 'hint'), 640, 480, { size: 13, align: 'center', color: COLORS.dim, maxWidth: 620 });
}
