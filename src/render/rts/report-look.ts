import { rank } from '../../game/rts/squads';
import type { Match } from '../../game/rts/match';
import { t } from '../../i18n/i18n';
import type { UiKey } from '../../i18n/ui-en';
import { COLORS, text } from '../text';

// The battle report on the end screens (doc 232): what fell on both sides, the unit of the battle, and both sides'
// strength over the match as two curves.

export const REPORT_H = 150;
const US = COLORS.cyan;
const THEM = '#ff8a5c';
const RANK_KEY: readonly UiKey[] = ['rts.rank.1', 'rts.rank.2', 'rts.rank.3'];

function rows(m: Match): [string, string][] {
  const r = m.report;
  const best = r.best;
  const out: [string, string][] = [
    [t('rts.rep.enemy'), String(m.stats.lost[1])],
    [t('rts.rep.own'), String(m.stats.lost[0])],
    [t('rts.rep.razed'), `${r.razed[1]} / ${r.razed[0]}`],
    [t('rts.rep.value'), `${r.value[1]} / ${r.value[0]}`],
  ];
  if (best) {
    const alive = m.byId.get(best.id);
    const at = alive?.cat === 'unit' ? rank(alive) : best.rank;
    const extra = [at > 0 ? t(RANK_KEY[at - 1] ?? 'rts.rank.1') : '', best.alive ? '' : t('rts.rep.fallen')].filter((x) => x !== '');
    const line = t('rts.rep.bestLine', { name: t(`rts.u.${best.kind}`), n: best.kills });
    out.push([t('rts.rep.best'), extra.length > 0 ? `${line} (${extra.join(', ')})` : line]);
  }
  return out;
}

function curve(ctx: CanvasRenderingContext2D, points: readonly number[], top: number, r: { x: number; y: number; w: number; h: number }, color: string): void {
  if (points.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((v, i) => {
    const [x, y] = [r.x + (i / (points.length - 1)) * r.w, r.y + r.h - (v / top) * r.h];
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

/** The report in a box `w` wide (REPORT_H high): the numbers on the left, the curves on the right. */
export function drawReport(ctx: CanvasRenderingContext2D, m: Match, x: number, y: number, w: number): void {
  const left = Math.round(w * 0.56);
  rows(m).forEach(([label, value], i) => {
    const ly = y + 16 + i * 24;
    text(ctx, label, x, ly, { size: 14, color: COLORS.dim, maxWidth: left * 0.5 });
    // the unit of the battle has the most to say: a line of its own below its label
    if (i === 4) text(ctx, value, x, ly + 21, { size: 15, color: COLORS.gold, maxWidth: left - 8 });
    else text(ctx, value, x + left * 0.52, ly, { size: 15, color: COLORS.ink, maxWidth: left * 0.46 });
  });
  const r = { x: x + left + 16, y: y + 28, w: w - left - 16, h: REPORT_H - 52 };
  text(ctx, t('rts.rep.curve'), r.x, y + 16, { size: 12, color: COLORS.dim, maxWidth: r.w });
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  const [us, them] = m.report.curve;
  const top = Math.max(1, ...us, ...them);
  curve(ctx, them, top, r, THEM);
  curve(ctx, us, top, r, US);
  text(ctx, t('rts.rep.us'), r.x, r.y + r.h + 16, { size: 12, color: US });
  text(ctx, t('rts.rep.them'), r.x + r.w, r.y + r.h + 16, { size: 12, align: 'right', color: THEM });
}
