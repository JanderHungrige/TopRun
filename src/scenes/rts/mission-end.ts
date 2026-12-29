import { CAMO_SCHEMES } from '../../data/rts/camo';
import type { DoctrineId } from '../../data/rts/doctrines';
import type { Mission, MissionId } from '../../data/rts/mission-types';
import type { ReelId } from '../../data/rts/reels';
import type { Match } from '../../game/rts/match';
import { parSeconds, type Run } from '../../game/rts/objectives';
import { DOCTRINE_TEXT } from '../../i18n/doctrines';
import { t } from '../../i18n/i18n';
import { mt } from '../../i18n/minigame-text';
import { drawStars } from '../../render/photos/polaroid';
import { drawReport, REPORT_H } from '../../render/rts/report-look';
import { COLORS, measure, text } from '../../render/text';
import { drawButton, drawPanel, type Button } from '../../ui/widgets';
import { doctrineName } from './doctrine-panel';
import { clock } from './match-hud';
import { drawRow, objectiveRows } from './mission-hud';

// The debrief of a mission (doc 176): accomplished or failed, three stars, the goals and bonuses ticked or crossed, the
// time against the par, a camo scheme the stars opened; NEXT MISSION, RETRY and CAMPAIGN.

export interface Debrief {
  stars: number;
  /** The best stars before this try. */
  best: number;
  /** Camo schemes the new stars opened. */
  camo: string[];
  /** Doctrines they opened (doc 234). */
  doctrines: DoctrineId[];
  /** The mission after this one, when the win opened it. */
  next: MissionId | null;
  /** The Frontier Reel this result brought (the desert won, doc 221); it plays before the map. */
  reel: ReelId | null;
}

const BOX = { x: 270, y: 30, w: 740, h: 660 };
const STAR_SIZE = 44;

/** NEXT MISSION (after a win, when there is one), RETRY and CAMPAIGN, centred under the panel's text. */
export function debriefButtons(d: Debrief, won: boolean): Button[] {
  const ids: { id: string; label: string; primary?: boolean }[] = [
    ...(won && d.next ? [{ id: 'next', label: t('rts.c.next'), primary: true }] : []),
    { id: 'retry', label: t('rts.c.retry'), primary: !won },
    { id: 'map', label: t('rts.c.map'), primary: won && !d.next },
  ];
  const w = 200;
  const gap = 16;
  const x0 = 640 - (ids.length * w + (ids.length - 1) * gap) / 2;
  return ids.map((b, i) => ({ ...b, x: x0 + i * (w + gap), y: BOX.y + BOX.h - 76, w, h: 54 }));
}

function drawHead(ctx: CanvasRenderingContext2D, m: Match, mission: Mission, d: Debrief): void {
  const won = m.result === 'won';
  text(ctx, won ? t('rts.c.won') : t('rts.c.lost'), 640, BOX.y + 48, { size: 36, display: true, align: 'center', color: won ? COLORS.gold : COLORS.red, shadow: true });
  text(ctx, t(mission.name), 640, BOX.y + 78, { size: 19, align: 'center', color: COLORS.ink });
  const sw = measure(ctx, '★★★', STAR_SIZE);
  drawStars(ctx, d.stars, 640 - sw / 2, BOX.y + 126, STAR_SIZE, COLORS.gold, 'rgba(200,190,170,0.45)');
  if (d.best > d.stars) text(ctx, t('rts.c.best', { n: d.best }), 640, BOX.y + 150, { size: 14, align: 'center', color: COLORS.dim });
}

/** What the new stars opened: camo schemes and doctrines, camo in one line when there are many. */
function newsOf(d: Debrief): string[] {
  const camo = CAMO_SCHEMES.filter((s) => d.camo.includes(s.id)).map((s) => t('rts.c.camoNew', { name: t(s.label) }));
  return [...camo, ...d.doctrines.map((id) => mt(DOCTRINE_TEXT, 'opened', { name: doctrineName(id) }))].slice(0, 3);
}

export function drawDebrief(ctx: CanvasRenderingContext2D, m: Match, mission: Mission, run: Run, d: Debrief, time: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, BOX, { fill: COLORS.sheet, edge: COLORS.panelEdge });
  drawHead(ctx, m, mission, d);
  let y = BOX.y + 180;
  for (const r of objectiveRows(m, mission, run)) {
    drawRow(ctx, { ...r, extra: '' }, BOX.x + 110, y, BOX.w - 220, 15);
    y += 24;
  }
  drawReport(ctx, m, BOX.x + 50, BOX.y + 336, BOX.w - 100);
  const line = t('rts.c.time', { time: clock(m.time), par: clock(parSeconds(mission, run.hardest)) });
  text(ctx, line, 640, y + 6, { size: 15, align: 'center', color: COLORS.cyan });
  newsOf(d).forEach((l, i) => text(ctx, l, 640, BOX.y + 336 + REPORT_H + 24 * (i + 1), { size: 16, align: 'center', color: COLORS.gold }));
  for (const b of debriefButtons(d, m.result === 'won')) drawButton(ctx, b, b.primary === true, time);
}

/** The bar while a saved mission is played back to where it was left (doc 175). */
export function drawReplay(ctx: CanvasRenderingContext2D, done: number): void {
  ctx.fillStyle = '#0b0f16';
  ctx.fillRect(0, 0, 1280, 720);
  const pct = Math.floor(Math.max(0, Math.min(1, done)) * 100);
  text(ctx, t('rts.c.replay', { pct }), 640, 330, { size: 22, align: 'center', color: COLORS.ink });
  drawPanel(ctx, { x: 390, y: 360, w: 500, h: 18 }, { fill: 'rgba(255,255,255,0.08)', edge: COLORS.panelEdge, radius: 6 });
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(393, 363, 494 * (pct / 100), 12);
}
