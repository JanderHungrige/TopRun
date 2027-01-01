import type { Match } from '../../game/rts/match';
import { power, supply } from '../../game/rts/match-power';
import { t } from '../../i18n/i18n';
import { drawPurse, FUEL_COLOR } from '../../render/rts/price-look';
import { drawReport } from '../../render/rts/report-look';
import { drawThermometer, THERMO_ROOM } from '../../render/rts/thermometer';
import { drawVane, VANE_ROOM } from '../../render/rts/wind-look';
import { COLORS, measure, text } from '../../render/text';
import { drawButton, drawPanel, type Button } from '../../ui/widgets';

// The match's top bar (the windsock where there is a wind, the difficulty beside the clock), its messages and the end screen (docs 127, 128, 138, 143,
// 190).

export const HUD_BUTTONS = {
  menu: { id: 'menu', x: 1110, y: 8, w: 160, h: 40 },
  army: { id: 'army', x: 982, y: 8, w: 118, h: 40 },
  gust: { id: 'gust', x: 930, y: 8, w: 44, h: 40 },
  again: { id: 'again', x: 540, y: 484, w: 200, h: 54 },
  map: { id: 'map', x: 650, y: 484, w: 200, h: 54 },
} as const;

/** The end screen's buttons: AGAIN, and MAP beside it in a skirmish from the campaign map (doc 190). */
export function endButtons(map: boolean): Button[] {
  const again: Button = { ...HUD_BUTTONS.again, label: t('rts.m.again'), primary: true };
  return map ? [{ ...again, x: 430 }, { ...HUD_BUTTONS.map, label: t('rts.sk.toMap') }] : [again];
}

export interface Message {
  text: string;
  until: number;
}

export const clock = (seconds: number): string => {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function drawTopBar(ctx: CanvasRenderingContext2D, m: Match, time: number, fps: number, level: string): void {
  ctx.fillStyle = 'rgba(6,10,18,0.72)';
  ctx.fillRect(0, 0, 1280, 56);
  const { used, cap } = supply(m, 0);
  const { made, drawn } = power(m, 0);
  const parts = [
    { purse: 'minerals', s: t('rts.m.minerals', { n: Math.floor(m.minerals[0]) }), color: COLORS.cyan },
    { purse: 'fuel', s: t('rts.m.fuel', { n: Math.floor(m.fuel[0]) }), color: FUEL_COLOR },
    { purse: 'supply', s: t('rts.m.supply', { used, cap }), color: used >= cap ? COLORS.red : COLORS.gold },
    { purse: 'power', s: t('rts.m.power', { drawn, made }), color: drawn > made ? COLORS.red : COLORS.amber },
  ] as const;
  const size = 17;
  drawVane(ctx, m, time);
  drawThermometer(ctx, m, time);
  let x = 16 + (m.wind ? VANE_ROOM : m.cold ? THERMO_ROOM : 0);
  for (const p of parts) {
    drawPurse(ctx, p.purse, x + 7, 30, 9); // the same signs as in a price (doc 246)
    x += 20;
    text(ctx, p.s, x, 36, { size, display: true, shadow: true, color: p.color, maxWidth: 180 });
    x += Math.min(180, measure(ctx, p.s, size, true)) + 16;
  }
  const cx = Math.max(x + 10, 760);
  text(ctx, clock(m.time), cx, 36, { size: 22, display: true, color: COLORS.ink, shadow: true });
  const beside = cx + 62 + measure(ctx, level, 14) < HUD_BUTTONS.gust.x - 4; // the winter's thermometer leaves room only under the clock
  text(ctx, level, beside ? cx + 62 : cx, beside ? 35 : 51, { size: beside ? 14 : 11, color: COLORS.dim, maxWidth: 90 });
  text(ctx, `${fps.toFixed(0)} fps`, 922, 52, { size: 10, align: 'right', color: COLORS.dim });
  const menu: Button = { ...HUD_BUTTONS.menu, label: t('rts.m.menu') };
  drawButton(ctx, menu, false, time);
  drawButton(ctx, { ...HUD_BUTTONS.army, label: t('rts.m.army') }, false, time);
}

export function drawMessages(ctx: CanvasRenderingContext2D, list: readonly Message[], time: number): void {
  list.filter((x) => x.until > time).slice(-3).forEach((msg, i) => {
    const fade = Math.min(1, (msg.until - time) / 0.4);
    text(ctx, msg.text, 640, 110 + i * 30, { size: 20, align: 'center', color: COLORS.ink, shadow: true, alpha: fade });
  });
}

const END = { x: 270, y: 130, w: 740, h: 430 } as const;

/** What the end screen says of the records (doc 232): a new best, or the time to beat; null without records. */
export interface EndRecord { best: boolean; time: number }

export function drawEnd(ctx: CanvasRenderingContext2D, m: Match, time: number, map = false, record: EndRecord | null = null): void {
  if (!m.result) return;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, END, { fill: COLORS.sheet, edge: COLORS.panelEdge });
  const won = m.result === 'won';
  text(ctx, won ? t('rts.m.won') : t('rts.m.lost'), 640, END.y + 66, { size: 44, display: true, align: 'center', color: won ? COLORS.gold : COLORS.red, shadow: true });
  const line = t('rts.m.summary', { time: clock(m.time), trained: m.stats.trained[0], lost: m.stats.lost[0] });
  text(ctx, line, 640, END.y + 102, { size: 16, align: 'center', color: COLORS.ink });
  if (record) {
    const says = t(record.best ? 'rts.sk.record' : 'rts.sk.best', { time: clock(record.time) });
    text(ctx, says, 640, END.y + 132, { size: 17, display: true, align: 'center', color: record.best ? COLORS.gold : COLORS.dim });
  }
  drawReport(ctx, m, END.x + 50, END.y + 152, END.w - 100);
  for (const b of endButtons(map)) drawButton(ctx, b, b.primary === true, time);
}
