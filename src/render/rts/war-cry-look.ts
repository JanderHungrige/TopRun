import { CRY_MAX, cries, STORM_TIME, storming } from '../../game/rts/cry-state';
import type { Match, Unit } from '../../game/rts/match';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { t } from '../../i18n/i18n';
import { COLORS, text } from '../text';

// How the war cry shows (doc 156): the meter under the top bar with the Warpacks' sigil, pulsing from 80; the storm's
// banner and its orange glow round each Warpack unit; a red "!" over a breaking squad. The player always sees the
// meter: it is the telegraph that lets them answer the storm.

const BAR = { x: 520, y: 62, w: 240, h: 12 };
const RISING = 80;
const BANNER_TIME = 2.5;

/** The family's sigil: three slash marks over a broken ring (the game's own). */
function sigil(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.strokeStyle = '#e9e1cf';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0.5, Math.PI * 2 - 0.3);
  ctx.stroke();
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * r * 0.5 - r * 0.25, y + r * 0.55);
    ctx.lineTo(x + i * r * 0.5 + r * 0.25, y - r * 0.55);
    ctx.stroke();
  }
}

export function drawCryMeter(ctx: CanvasRenderingContext2D, m: Match, time: number): void {
  if (!cries(m)) return;
  const storm = m.cry.storm > 0;
  const share = storm ? m.cry.storm / STORM_TIME : m.cry.level / CRY_MAX;
  const pulse = storm || m.cry.level >= RISING ? 0.6 + 0.4 * Math.sin(time * 8) : 1;
  ctx.save();
  ctx.fillStyle = 'rgba(6,10,18,0.72)';
  ctx.fillRect(BAR.x - 150, BAR.y - 6, BAR.w + 172, BAR.h + 12);
  sigil(ctx, BAR.x - 12, BAR.y + BAR.h / 2, 7);
  text(ctx, t('rts.cry.name'), BAR.x - 26, BAR.y + 11, { size: 13, align: 'right', color: COLORS.ink, shadow: true });
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(BAR.x, BAR.y, BAR.w, BAR.h);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = storm ? '#ff4a2a' : m.cry.level >= RISING ? '#ff8a2a' : '#c9772f';
  ctx.fillRect(BAR.x, BAR.y, BAR.w * share, BAR.h);
  ctx.restore();
}

/** The storm's banner, big for its first seconds. */
export function drawStormBanner(ctx: CanvasRenderingContext2D, m: Match): void {
  const since = STORM_TIME - m.cry.storm;
  if (m.cry.storm <= 0 || since > BANNER_TIME) return;
  const k = since / BANNER_TIME;
  const size = 56 + 30 * (1 - k);
  text(ctx, t('rts.cry.storm'), 640, 230, { size, display: true, align: 'center', color: '#ff6a2a', shadow: true, alpha: 1 - k * k });
}

/** The storm's orange glow on the ground round a Warpack unit. */
export function drawStormGlow(ctx: CanvasRenderingContext2D, cam: Camera, m: Match, u: Unit, x: number, y: number): void {
  if (!storming(m, u.side)) return;
  const g = worldToScreen(cam, x, y);
  const r = CELL_PX * cam.zoom * 0.9;
  const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, r);
  grad.addColorStop(0, 'rgba(255,120,40,0.45)');
  grad.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, r, r * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A breaking squad's red "!". */
export function drawFear(ctx: CanvasRenderingContext2D, u: Unit, x: number, y: number, time: number): void {
  if (u.fear <= 0) return;
  text(ctx, '!', x, y - 4 - Math.abs(Math.sin(time * 10)) * 4, { size: 22, display: true, align: 'center', color: '#ff4a3a', shadow: true });
}
