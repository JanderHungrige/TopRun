import { power, type Match } from '../../game/rts/match';
import { t } from '../../i18n/i18n';
import { COLORS, text } from '../../render/text';
import { drawButton, drawPanel, type Button } from '../../ui/widgets';

// The match's top bar, its messages and the end screen (doc 127).

export const HUD_BUTTONS = {
  restart: { id: 'restart', x: 1110, y: 8, w: 160, h: 40 },
  army: { id: 'army', x: 940, y: 8, w: 160, h: 40 },
  again: { id: 'again', x: 540, y: 420, w: 200, h: 54 },
} as const;

export interface Message {
  text: string;
  until: number;
}

export const clock = (seconds: number): string => {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function drawTopBar(ctx: CanvasRenderingContext2D, m: Match, time: number, fps: number): void {
  ctx.fillStyle = 'rgba(6,10,18,0.72)';
  ctx.fillRect(0, 0, 1280, 56);
  const { used, cap } = power(m, 0);
  text(ctx, t('rts.m.minerals', { n: Math.floor(m.minerals[0]) }), 20, 36, { size: 20, display: true, color: COLORS.cyan, shadow: true });
  const short = used >= cap;
  text(ctx, t('rts.m.power', { used, cap }), 300, 36, { size: 20, display: true, color: short ? COLORS.amber : COLORS.gold, shadow: true });
  text(ctx, clock(m.time), 640, 36, { size: 22, display: true, align: 'center', color: COLORS.ink, shadow: true });
  text(ctx, `${fps.toFixed(0)} fps`, 920, 34, { size: 13, align: 'right', color: COLORS.dim });
  const restart: Button = { ...HUD_BUTTONS.restart, label: t('rts.m.restart') };
  drawButton(ctx, restart, false, time);
  drawButton(ctx, { ...HUD_BUTTONS.army, label: t('rts.m.army') }, false, time);
}

export function drawMessages(ctx: CanvasRenderingContext2D, list: readonly Message[], time: number): void {
  list.filter((x) => x.until > time).slice(-3).forEach((msg, i) => {
    const fade = Math.min(1, (msg.until - time) / 0.4);
    text(ctx, msg.text, 640, 110 + i * 30, { size: 20, align: 'center', color: COLORS.ink, shadow: true, alpha: fade });
  });
}

export function drawEnd(ctx: CanvasRenderingContext2D, m: Match, time: number): void {
  if (!m.result) return;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, { x: 390, y: 220, w: 500, h: 280 }, { fill: COLORS.panel, edge: COLORS.panelEdge });
  const won = m.result === 'won';
  text(ctx, won ? t('rts.m.won') : t('rts.m.lost'), 640, 310, { size: 48, display: true, align: 'center', color: won ? COLORS.gold : COLORS.red, shadow: true });
  const line = t('rts.m.summary', { time: clock(m.time), trained: m.stats.trained[0], lost: m.stats.lost[0] });
  text(ctx, line, 640, 370, { size: 17, align: 'center', color: COLORS.ink });
  drawButton(ctx, { ...HUD_BUTTONS.again, label: t('rts.m.again'), primary: true }, true, time);
}
