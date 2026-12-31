import { CAMO_SCHEMES, schemeOf, WORLD_CAMO, type CamoScheme, type Rgb } from '../../data/rts/camo';
import type { Difficulty } from '../../data/rts/difficulty';
import type { World } from '../../data/rts/match-map';
import type { Mission, Unlock } from '../../data/rts/mission-types';
import { MISSIONS } from '../../data/rts/missions';
import { RESEARCH_KINDS, type ResearchKind } from '../../data/rts/research';
import { briefingActions, replacesPlay } from '../../game/command-map';
import { CAMO_AT, camoOpen, type CommandSave } from '../../game/command-save';
import { missionNumber } from '../../game/field-worlds';
import { newRun, parSeconds } from '../../game/rts/objectives';
import { t } from '../../i18n/i18n';
import { drawPortrait } from '../../render/portraits';
import { COLORS, text, wrap } from '../../render/text';
import { SPEAKER_NAMES } from '../../ui/speech';
import { drawButton, drawPanel, type Button } from '../../ui/widgets';
import { clock } from './match-hud';
import { difficultyName } from './match-menu';
import { nameKey, researchKey } from './match-panel-tech';
import { objectiveText } from './mission-hud';

// The COMMAND map's panels (doc 177): the briefing of the selected mission — Major Brennan with the brief, the
// objectives, what is new, the par, LAUNCH or CONTINUE — and the camo picker (the world's own, three
// schemes open, four by stars).

const BRIEF = { x: 836, y: 76, w: 432, h: 632 } as const;
const IN = BRIEF.x + 16;
const WIDTH = BRIEF.w - 32;

const isResearch = (k: Unlock): k is ResearchKind => RESEARCH_KINDS.some((r) => r === k);
const unlockName = (k: Unlock): string => t(isResearch(k) ? researchKey(k) : nameKey(k));

export function briefingButtons(c: CommandSave, m: Mission): Button[] {
  const y = BRIEF.y + BRIEF.h - 66;
  const actions = briefingActions(c, m.id);
  const base = { id: 'base', label: t('map.base'), x: IN + WIDTH - 96, y, w: 96, h: 54 };
  if (actions.includes('continue')) {
    return [
      { id: 'continue', label: t('rts.c.continue'), x: IN, y, w: 164, h: 54, primary: true },
      { id: 'restart', label: t('rts.c.restart'), x: IN + 172, y, w: WIDTH - 276, h: 54 },
      base,
    ];
  }
  return [{ id: 'launch', label: t('rts.c.launch'), x: IN, y, w: WIDTH - 104, h: 54, primary: true, enabled: actions.includes('launch') }, base];
}

/** The brief beside Brennan's portrait for three lines, then the full width. */
function drawBrief(ctx: CanvasRenderingContext2D, brief: string, y0: number): number {
  const size = 14;
  const narrow = wrap(ctx, brief, WIDTH - 100, size);
  const beside = narrow.slice(0, 3);
  const rest = narrow.length > 3 ? wrap(ctx, brief.split(/\s+/).slice(beside.join(' ').split(/\s+/).length).join(' '), WIDTH, size) : [];
  beside.forEach((l, i) => text(ctx, l, IN + 100, y0 + 46 + i * 19, { size, color: COLORS.ink }));
  const top = Math.max(y0 + 128, y0 + 46 + beside.length * 19);
  rest.forEach((l, i) => text(ctx, l, IN, top + i * 19, { size, color: COLORS.ink }));
  return top + rest.length * 19;
}

function drawGoals(ctx: CanvasRenderingContext2D, m: Mission, level: Difficulty, y0: number): number {
  const run = newRun(m, level);
  let y = y0 + 14;
  text(ctx, t('rts.c.objectives'), IN, y, { size: 13, display: true, color: COLORS.gold });
  for (const g of m.goals) text(ctx, `• ${objectiveText(g, m, run)}`, IN, (y += 20), { size: 14, color: COLORS.ink, maxWidth: WIDTH });
  text(ctx, t('rts.c.bonusHead'), IN, (y += 24), { size: 13, display: true, color: COLORS.dim });
  for (const b of m.bonus) text(ctx, `• ${objectiveText(b, m, run)}`, IN, (y += 20), { size: 14, color: '#c9d3dd', maxWidth: WIDTH });
  return y;
}

function drawFooter(ctx: CanvasRenderingContext2D, c: CommandSave, m: Mission, level: Difficulty, y0: number): void {
  let y = y0;
  if (m.number > 1) {
    y += 8;
    const list = m.unlocks.map(unlockName).join(', ');
    for (const l of wrap(ctx, t('rts.c.newUnits', { list }), WIDTH, 14)) text(ctx, l, IN, (y += 19), { size: 14, color: COLORS.gold });
  }
  // a hold ends when it ends: its time is only shown where a bonus counts it
  if (m.bonus.some((b) => b.type === 'within')) text(ctx, t('rts.c.par', { time: clock(parSeconds(m, level)), name: difficultyName(level) }), IN, (y += 26), { size: 14, color: COLORS.cyan });
  const left = c.play && replacesPlay(c, m.id) ? MISSIONS.find((x) => x.id === c.play?.mission) : null;
  if (left) text(ctx, t('rts.c.replaces', { name: t(left.name) }), IN, BRIEF.y + BRIEF.h - 78, { size: 13, color: COLORS.amber, maxWidth: WIDTH });
}

export function drawBriefing(ctx: CanvasRenderingContext2D, c: CommandSave, m: Mission, level: Difficulty, time: number): void {
  drawPanel(ctx, BRIEF, { fill: COLORS.panel, edge: COLORS.panelEdge });
  text(ctx, t('rts.c.mission', { n: missionNumber(m.id) }), IN, BRIEF.y + 30, { size: 13, display: true, color: COLORS.dim });
  text(ctx, t(m.name), IN, BRIEF.y + 60, { size: 24, display: true, color: COLORS.gold, maxWidth: WIDTH });
  const y0 = BRIEF.y + 76;
  if (briefingActions(c, m.id).length === 0) {
    const hint = m.number === 1 ? t('rts.c.lockedWorld') : t('rts.c.lockedHint', { n: missionNumber(m.id) - 1 });
    text(ctx, hint, IN, y0 + 40, { size: 16, color: COLORS.dim, maxWidth: WIDTH });
    for (const b of briefingButtons(c, m)) drawButton(ctx, b, false, time);
    return;
  }
  drawPortrait(ctx, 'major', { x: IN, y: y0 + 10, w: 84, h: 100 }, { t: time, mouth: 0, mood: 'neutral', gesture: 'none' });
  text(ctx, SPEAKER_NAMES.major, IN + 100, y0 + 24, { size: 12, display: true, color: COLORS.dim, maxWidth: WIDTH - 100 });
  const y = drawGoals(ctx, m, level, drawBrief(ctx, t(m.brief), y0));
  drawFooter(ctx, c, m, level, y);
  for (const b of briefingButtons(c, m)) drawButton(ctx, b, b.primary === true, time);
}

const SW = 90;
const SW_GAP = 14;
const SW_Y = 262;

/** The schemes in the order they open: the three open ones, then by the stars each needs. */
const BY_STARS = [...CAMO_SCHEMES].sort((a, b) => (CAMO_AT[a.id] ?? 0) - (CAMO_AT[b.id] ?? 0));

/** The first swatch: no pick, the troops wear their world's own scheme. */
export const WORLD_SWATCH = 'camo:world';

/** The camo picker's swatches (the world's own, then `camo:<id>`) and DONE. */
export function camoButtons(): Button[] {
  const ids = [WORLD_SWATCH, ...BY_STARS.map((s) => `camo:${s.id}`)];
  const x0 = 640 - (ids.length * SW + (ids.length - 1) * SW_GAP) / 2;
  const swatches = ids.map((id, i) => ({ id, label: '', x: x0 + i * (SW + SW_GAP), y: SW_Y, w: SW, h: SW }));
  return [...swatches, { id: 'done', label: t('rts.c.done'), x: 540, y: 470, w: 200, h: 54, primary: true }];
}

const rgb = (c: Rgb | undefined): string => (c ? `rgb(${c[0]},${c[1]},${c[2]})` : '#888');

/** A scheme painted into a square: its ground colour and its blotches or splinters. */
function swatch(ctx: CanvasRenderingContext2D, s: CamoScheme, r: { x: number; y: number; w: number; h: number }): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  ctx.fillStyle = rgb(s.colors[0]);
  ctx.fillRect(r.x, r.y, r.w, r.h);
  for (let i = 0; s.pattern !== 'solid' && i < 10; i++) {
    const [x, y] = [r.x + ((i * 41) % r.w), r.y + ((i * 67 + 13) % r.h)];
    ctx.fillStyle = rgb(s.colors[1 + (i % 2)]);
    ctx.beginPath();
    if (s.pattern === 'blotch') {
      ctx.ellipse(x, y, 14 + (i % 3) * 5, 9 + (i % 2) * 6, i, 0, Math.PI * 2);
    } else {
      ctx.moveTo(x - 18, y - 6);
      ctx.lineTo(x + 20, y - 12);
      ctx.lineTo(x + 6, y + 14);
    }
    ctx.fill();
  }
  ctx.restore();
}

/** One scheme to pick: its cloth, its name, the stars it still needs, a gold frame round the one worn. */
function drawSwatch(ctx: CanvasRenderingContext2D, b: Button, s: CamoScheme, o: { name: string; open: boolean; worn: boolean }): void {
  swatch(ctx, s, b);
  if (!o.open) {
    ctx.fillStyle = 'rgba(8,10,14,0.62)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    text(ctx, t('rts.c.camoNeeds', { n: CAMO_AT[s.id] ?? 0 }), b.x + b.w / 2, b.y + b.h / 2 + 8, { size: 20, display: true, align: 'center', color: COLORS.gold });
  }
  ctx.strokeStyle = o.worn ? COLORS.gold : 'rgba(120,140,160,0.5)';
  ctx.lineWidth = o.worn ? 4 : 2;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  text(ctx, o.name, b.x + b.w / 2, b.y + b.h + 22, { size: 13, align: 'center', color: o.open ? COLORS.ink : COLORS.faint, maxWidth: b.w + 10 });
}

export function drawCamoPicker(ctx: CanvasRenderingContext2D, c: CommandSave, world: World, time: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, { x: 200, y: 170, w: 880, h: 380 }, { fill: COLORS.sheet, edge: COLORS.panelEdge });
  text(ctx, t('rts.c.camoTitle'), 640, 224, { size: 28, display: true, align: 'center', color: COLORS.gold, shadow: true });
  for (const b of camoButtons()) {
    const s = CAMO_SCHEMES.find((x) => `camo:${x.id}` === b.id);
    if (b.id === WORLD_SWATCH) drawSwatch(ctx, b, schemeOf(WORLD_CAMO[world]), { name: t('rts.c.camoWorld'), open: true, worn: !c.camoPicked });
    else if (s) drawSwatch(ctx, b, s, { name: t(s.label), open: camoOpen(c, s.id), worn: c.camoPicked && c.camo === s.id });
    else drawButton(ctx, b, true, time);
  }
}
