import type { Mission, Objective } from '../../data/rts/mission-types';
import { BUILDINGS } from '../../data/rts/match-kinds';
import type { Match } from '../../game/rts/match';
import { isLimit, objectiveMet, parSeconds, progressOf, STOVE_OUT, type Run } from '../../game/rts/objectives';
import { t } from '../../i18n/i18n';
import { COLORS, text } from '../../render/text';
import type { SpeechLayout } from '../../ui/speech';
import { drawPanel } from '../../ui/widgets';
import { clock } from './match-hud';

// A mission's objectives on screen (docs 176, 257): the goals with a box or a tick and their count, the bonuses below
// them; a tap on the header puts the list away and leaves a small tag with how many goals are done, which brings it
// back; and where the radio speaks.

const X = 12;
const Y = 110;
const W = 336;
const HEAD = 30;
const LINE = 23;

/** The small tag that is left of the list once it is put away. */
const TAG_W = 128;
const TAG_H = 34;

/** Where a tap puts the list away, or brings it back: the whole header, or the tag. */
export const objectivesHead = (folded: boolean): { x: number; y: number; w: number; h: number } =>
  folded ? { x: X, y: Y, w: TAG_W, h: TAG_H } : { x: X, y: Y, w: W, h: HEAD };

/** Brennan and Ortega on the radio, bottom-left above the panel. */
export const RADIO_LAYOUT: SpeechLayout = {
  portrait: { x: 12, y: 484, w: 76, h: 92 },
  bubble: { x: 96, y: 492, w: 580, h: 78 },
  fontSize: 15, style: 'radio', persistent: false,
};

export type Mark = 'done' | 'open' | 'danger' | 'failed';
export interface Row {
  text: string;
  mark: Mark;
  /** A count, a clock or the time left. */
  extra: string;
  bonus: boolean;
}

/** An objective's text with its minutes. */
export function objectiveText(o: Objective, mission: Mission, run: Run): string {
  if (o.type === 'within') return t(o.text, { min: parSeconds(mission, run.hardest) / 60 });
  if (o.type === 'hold') return t(o.text, { min: o.seconds / 60 });
  if (o.type === 'burn' || o.type === 'lights') return t(o.text, { n: o.count });
  if (o.type === 'letSleep' || o.type === 'burnt' || o.type === 'noLoss') return t(o.text, { n: o.most ?? 0 });
  return t(o.text);
}

/** How long the stove may still be out, while it is. */
function stoveLeft(m: Match): string {
  const out = m.cold?.out ?? 0;
  return out > 0 ? clock(Math.max(0, STOVE_OUT - Math.floor(out))) : '';
}

function extraOf(o: Objective, m: Match, run: Run, mission: Mission): string {
  const p = progressOf(o, m, run, mission);
  switch (o.type) {
    case 'build':
    case 'train':
    case 'kill':
    case 'burn':
    case 'lights':
      return p.of > 1 ? `${p.n}/${p.of}` : '';
    case 'destroy':
      return o.kind !== 'main' && p.of > 1 ? `${p.n}/${p.of}` : '';
    case 'hold':
      return clock(Math.max(0, p.of - p.n));
    case 'within':
      return p.n <= p.of ? t('rts.c.left', { time: clock(p.of - p.n) }) : '';
    case 'letSleep':
    case 'burnt':
    case 'noLoss':
      return p.of > 0 ? `${p.n}/${p.of}` : '';
    case 'stove':
      return stoveLeft(m);
    case 'reach':
    case 'keep':
      return '';
    default:
      throw new Error(`unhandled: ${o satisfies never}`);
  }
}

/** A bonus is done once reached; a limit stays open until it breaks. */
function bonusMark(o: Objective, m: Match, run: Run, mission: Mission): Mark {
  const ok = objectiveMet(o, m, run, mission);
  if (isLimit(o)) return ok ? (m.result === 'won' ? 'done' : 'open') : 'failed';
  return ok ? 'done' : m.result ? 'failed' : 'open';
}

/** A goal to hold something is in danger while that stands at half or less (doc 262), a stove while it is out (doc 271). */
function inDanger(o: Objective, m: Match): boolean {
  if (o.type === 'stove') return (m.cold?.out ?? 0) > 0;
  if (o.type !== 'keep' || !m.outpost) return false;
  const core = m.byId.get(m.outpost.core);
  return core?.cat === 'building' && core.hp <= BUILDINGS[core.kind].hp / 2;
}

/** The goals, then the bonuses, as rows. */
export function objectiveRows(m: Match, mission: Mission, run: Run): Row[] {
  const goals = mission.goals.map((g, i): Row => ({
    text: objectiveText(g, mission, run), extra: run.met[i] ? '' : extraOf(g, m, run, mission), bonus: false,
    mark: run.met[i] ? 'done' : m.result ? 'failed' : inDanger(g, m) ? 'danger' : 'open',
  }));
  const bonus = mission.bonus.map((b): Row => ({
    text: objectiveText(b, mission, run), extra: extraOf(b, m, run, mission), bonus: true, mark: bonusMark(b, m, run, mission),
  }));
  return [...goals, ...bonus];
}

const MARK: Readonly<Record<Mark, { glyph: string; color: string }>> = {
  done: { glyph: '✓', color: COLORS.gold },
  open: { glyph: '☐', color: COLORS.ink },
  danger: { glyph: '☐', color: COLORS.red },
  failed: { glyph: '✗', color: COLORS.red },
};

/** One row at (x, y), `w` wide. */
export function drawRow(ctx: CanvasRenderingContext2D, r: Row, x: number, y: number, w: number, size = 14): void {
  const mark = MARK[r.mark];
  text(ctx, mark.glyph, x, y, { size: size + 2, color: mark.color });
  const color = r.mark === 'failed' ? COLORS.dim : r.bonus ? '#c9d3dd' : COLORS.ink;
  const room = r.extra ? w - 96 : w - 26;
  text(ctx, r.text, x + 22, y, { size, color, maxWidth: room });
  if (r.extra) text(ctx, r.extra, x + w, y, { size: size - 1, align: 'right', color: COLORS.cyan });
}

/** The list put away: how many of the goals are done. */
function drawTag(ctx: CanvasRenderingContext2D, mission: Mission, run: Run): void {
  const done = mission.goals.filter((_, i) => run.met[i]).length;
  drawPanel(ctx, objectivesHead(true), { fill: 'rgba(6,10,18,0.6)', edge: COLORS.panelEdge, radius: 6 });
  text(ctx, t('rts.c.objectives'), X + 10, Y + 23, { size: 14, display: true, color: COLORS.gold });
  text(ctx, `${done}/${mission.goals.length}`, X + TAG_W - 28, Y + 23, { size: 14, align: 'right', color: COLORS.ink });
  text(ctx, '▸', X + TAG_W - 10, Y + 23, { size: 14, align: 'right', color: COLORS.gold });
}

export function drawObjectives(ctx: CanvasRenderingContext2D, m: Match, mission: Mission, run: Run, folded: boolean): void {
  if (folded) return drawTag(ctx, mission, run);
  const rows = objectiveRows(m, mission, run);
  const split = mission.goals.length;
  const h = HEAD + (rows.length > 0 ? rows.length * LINE + LINE * 0.8 + 6 : 0);
  drawPanel(ctx, { x: X, y: Y, w: W, h }, { fill: 'rgba(6,10,18,0.72)', edge: COLORS.panelEdge, radius: 6 });
  text(ctx, t('rts.c.objectives'), X + 10, Y + 21, { size: 14, display: true, color: COLORS.gold });
  text(ctx, `${t('rts.c.hide')} ✕`, X + W - 10, Y + 20, { size: 12, align: 'right', color: COLORS.dim });
  let y = Y + HEAD + 14;
  rows.forEach((r, i) => {
    if (i === split) {
      text(ctx, t('rts.c.bonusHead'), X + 10, y + 1, { size: 11, display: true, color: COLORS.dim });
      y += LINE * 0.8;
    }
    drawRow(ctx, r, X + 10, y, W - 20);
    y += LINE;
  });
}
