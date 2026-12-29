import { CAMO_SCHEMES } from '../../data/rts/camo';
import type { Difficulty } from '../../data/rts/difficulty';
import type { MissionId } from '../../data/rts/mission-types';
import { MISSION_IDS, MISSIONS } from '../../data/rts/missions';
import { NODE_R, NODES, nodeState, type NodeState } from '../../game/command-map';
import { commandStars, type CommandSave } from '../../game/command-save';
import { t } from '../../i18n/i18n';
import type { UiKey } from '../../i18n/ui-en';
import { drawStars } from '../../render/photos/polaroid';
import { COLORS, measure, text } from '../../render/text';
import { drawButton, drawPanel, type Button } from '../../ui/widgets';
import { difficultyName } from './match-menu';

// The COMMAND map's picture (doc 177): a tactical map of the desert world drawn in code — sand, contour lines, a grid,
// the salt flats — with the six missions as nodes along a dashed route, the five worlds as tabs and the top bar (with
// SKIRMISH, doc 190).

export const MAP = { x: 20, y: 112, w: 800, h: 588 } as const;
const WORLD_KEYS: readonly UiKey[] = ['rts.c.w1', 'rts.c.w2', 'rts.c.w3', 'rts.c.w4', 'rts.c.w5'];

export const TOP_BUTTONS = {
  back: { id: 'back', x: 12, y: 8, w: 130, h: 42 },
  skirmish: { id: 'skirmish', x: 548, y: 8, w: 160, h: 42 },
  level: { id: 'level', x: 820, y: 8, w: 210, h: 42 },
  camo: { id: 'camo', x: 1040, y: 8, w: 228, h: 42 },
} as const;

let sand: HTMLCanvasElement | null = null;

/** The map's ground, drawn once: sand, dunes as contour lines, the salt flats in the east, a grid. */
function ground(): HTMLCanvasElement {
  if (sand) return sand;
  const c = document.createElement('canvas');
  [c.width, c.height] = [MAP.w, MAP.h];
  const g = c.getContext('2d');
  if (!g) throw new Error('no 2d context');
  g.fillStyle = '#b8996a';
  g.fillRect(0, 0, MAP.w, MAP.h);
  g.fillStyle = 'rgba(232,226,210,0.55)';
  for (const [x, y, rx, ry] of [[590, 300, 200, 130], [700, 120, 150, 90]] as const) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, -0.3, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(96,70,40,0.35)';
  g.lineWidth = 1.5;
  for (let k = 0; k < 14; k++) {
    g.beginPath();
    for (let x = 0; x <= MAP.w; x += 8) {
      const y = 20 + k * 44 + Math.sin(x * 0.012 + k * 1.7) * 18 + Math.sin(x * 0.031 + k) * 6;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  g.strokeStyle = 'rgba(40,30,20,0.16)';
  g.lineWidth = 1;
  for (let x = 0; x <= MAP.w; x += 80) g.strokeRect(x, 0, 0, MAP.h);
  for (let y = 0; y <= MAP.h; y += 84) g.strokeRect(0, y, MAP.w, 0);
  sand = c;
  return c;
}

function drawRoute(ctx: CanvasRenderingContext2D, c: CommandSave): void {
  ctx.save();
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  for (let i = 1; i < MISSION_IDS.length; i++) {
    const [a, b] = [MISSION_IDS[i - 1], MISSION_IDS[i]];
    if (!a || !b) continue;
    ctx.strokeStyle = (c.stars[a] ?? 0) > 0 ? 'rgba(255,200,61,0.9)' : 'rgba(40,34,26,0.45)';
    ctx.beginPath();
    ctx.moveTo(NODES[a].x, NODES[a].y);
    ctx.lineTo(NODES[b].x, NODES[b].y);
    ctx.stroke();
  }
  ctx.restore();
}

const FILL: Readonly<Record<NodeState, string>> = { locked: '#5b636c', open: '#e9eff5', done: '#ffc83d', playing: '#7fe3ff' };

function padlock(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.strokeStyle = '#2a2f35';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y - 4, 7, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#2a2f35';
  ctx.fillRect(x - 10, y - 4, 20, 15);
}

function drawNode(ctx: CanvasRenderingContext2D, c: CommandSave, id: MissionId, selected: boolean, time: number): void {
  const { x, y } = NODES[id];
  const state = nodeState(c, id);
  const mission = MISSIONS.find((m) => m.id === id);
  if (selected) {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, NODE_R + 8 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.arc(x + 3, y + 4, NODE_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = FILL[state];
  ctx.beginPath();
  ctx.arc(x, y, NODE_R, 0, Math.PI * 2);
  ctx.fill();
  if (state === 'locked') padlock(ctx, x, y);
  else text(ctx, String(mission?.number ?? ''), x, y + 10, { size: 28, display: true, align: 'center', color: '#1c2230' });
  if (state === 'done') {
    ctx.fillStyle = 'rgba(28,34,48,0.85)';
    ctx.beginPath();
    ctx.roundRect(x - 40, y + NODE_R + 5, 80, 26, 13);
    ctx.fill();
    drawStars(ctx, c.stars[id] ?? 0, x - measure(ctx, '★★★', 22) / 2, y + NODE_R + 26, 22, '#ffc83d', 'rgba(255,255,255,0.3)');
  }
  if (state === 'playing') {
    text(ctx, t('rts.c.continue'), x, y - NODE_R - 10, { size: 13, display: true, align: 'center', color: COLORS.cyan, shadow: true, alpha: 0.65 + Math.sin(time * 5) * 0.35 });
  }
  if (mission && state !== 'locked') text(ctx, t(mission.name), x, y + NODE_R + (state === 'done' ? 50 : 26), { size: 14, align: 'center', color: '#1c2230', maxWidth: 170 });
}

function drawTabs(ctx: CanvasRenderingContext2D): void {
  WORLD_KEYS.forEach((key, i) => {
    const r = { x: MAP.x + i * 160, y: 62, w: 152, h: 40 };
    const on = i === 0;
    drawPanel(ctx, r, { fill: on ? 'rgba(255,200,61,0.18)' : 'rgba(6,10,18,0.6)', edge: on ? COLORS.gold : 'rgba(120,140,160,0.35)', radius: 6 });
    text(ctx, `${i + 1} ${t(key)}`, r.x + 12, r.y + 26, { size: 15, display: true, color: on ? COLORS.gold : COLORS.faint, maxWidth: on ? 130 : 80 });
    if (!on) text(ctx, t('rts.c.later'), r.x + r.w - 10, r.y + 26, { size: 12, align: 'right', color: COLORS.faint });
  });
}

export function drawTopBar(ctx: CanvasRenderingContext2D, c: CommandSave, level: Difficulty, time: number): void {
  ctx.fillStyle = 'rgba(6,10,18,0.85)';
  ctx.fillRect(0, 0, 1280, 56);
  drawButton(ctx, { ...TOP_BUTTONS.back, label: t('rts.m.back') }, false, time);
  text(ctx, t('rts.c.title'), 160, 37, { size: 20, display: true, color: COLORS.gold, maxWidth: 376 });
  text(ctx, t('rts.c.stars', { n: commandStars(c), of: MISSION_IDS.length * 3 }), 800, 37, { size: 18, align: 'right', color: COLORS.ink });
  const scheme = CAMO_SCHEMES.find((s) => s.id === c.camo);
  const buttons: Button[] = [
    { ...TOP_BUTTONS.skirmish, label: t('rts.sk.button') },
    { ...TOP_BUTTONS.level, label: t('rts.c.level', { name: difficultyName(level) }) },
    { ...TOP_BUTTONS.camo, label: t('rts.c.camo', { name: scheme ? t(scheme.label) : '' }) },
  ];
  for (const b of buttons) drawButton(ctx, b, false, time);
}

export function drawMap(ctx: CanvasRenderingContext2D, c: CommandSave, selected: MissionId, time: number): void {
  ctx.fillStyle = '#121822';
  ctx.fillRect(0, 0, 1280, 720);
  drawTabs(ctx);
  ctx.drawImage(ground(), MAP.x, MAP.y);
  ctx.strokeStyle = 'rgba(20,16,10,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(MAP.x, MAP.y, MAP.w, MAP.h);
  drawRoute(ctx, c);
  for (const id of MISSION_IDS) drawNode(ctx, c, id, id === selected, time);
}

/** The node under a tap. */
export function nodeAt(p: { x: number; y: number }): MissionId | null {
  return MISSION_IDS.find((id) => Math.hypot(p.x - NODES[id].x, p.y - NODES[id].y) <= NODE_R + 10) ?? null;
}
