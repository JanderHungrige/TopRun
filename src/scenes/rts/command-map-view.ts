import type { Difficulty } from '../../data/rts/difficulty';
import type { MissionId, WorldNo } from '../../data/rts/mission-types';
import { missionOf } from '../../data/rts/missions';
import { NODE_R, NODES, nodeState, worldExtras, worldMissions, worldOfMission, type NodeState } from '../../game/command-map';
import type { CommandSave } from '../../game/command-save';
import { missionLabel, worldIdOf } from '../../game/field-worlds';
import type { GameContext } from '../../game/state';
import { t } from '../../i18n/i18n';
import { drawStars } from '../../render/photos/polaroid';
import { COLORS, measure, text } from '../../render/text';
import { drawButton, type Button } from '../../ui/widgets';
import { drawMapTop, type WorldPicker } from '../map-top';
import { INK, MAP, mapGround } from './command-map-ground';
import { difficultyName } from './match-menu';

// The picture of a Ground Command world's map (docs 177, 226, 253): a tactical map drawn in code (command-map-ground.ts), its
// six missions as nodes along a dashed route, numbered on through the whole campaign, and whatever nobody has to play
// beside it on a thinner line (doc 271), under the top bar of every world.

export { MAP } from './command-map-ground';
/** The row of choices under the top bar (skirmish, doctrine, difficulty; the doctrine's in doctrine-panel.ts). */
export const TOP_BUTTONS = {
  skirmish: { id: 'skirmish', x: 20, y: 70, w: 164, h: 38 },
  level: { id: 'level', x: 564, y: 70, w: 256, h: 38 },
} as const;

function drawRoute(ctx: CanvasRenderingContext2D, c: CommandSave, ids: readonly MissionId[]): void {
  ctx.save();
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  for (let i = 1; i < ids.length; i++) {
    const [a, b] = [ids[i - 1], ids[i]];
    if (!a || !b) continue;
    ctx.strokeStyle = (c.stars[a] ?? 0) > 0 ? 'rgba(255,200,61,0.9)' : 'rgba(40,34,26,0.45)';
    ctx.beginPath();
    ctx.moveTo(NODES[a].x, NODES[a].y);
    ctx.lineTo(NODES[b].x, NODES[b].y);
    ctx.stroke();
  }
  ctx.restore();
}

/** From the road to a mission that nobody has to play. */
function drawSideWay(ctx: CanvasRenderingContext2D, from: MissionId, to: MissionId): void {
  ctx.save();
  ctx.setLineDash([4, 9]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(224,116,42,0.8)';
  ctx.beginPath();
  ctx.moveTo(NODES[from].x, NODES[from].y);
  ctx.lineTo(NODES[to].x, NODES[to].y);
  ctx.stroke();
  ctx.restore();
}

/** Missions that nobody has to play, hung on the road beside the one that opens them. */
function drawExtras(ctx: CanvasRenderingContext2D, c: CommandSave, world: WorldNo, selected: MissionId, time: number): void {
  for (const id of worldExtras(world)) {
    const from = worldMissions(world)[(missionOf(id).extra?.after ?? 1) - 1];
    if (from) drawSideWay(ctx, from, id);
    drawNode(ctx, c, id, id === selected, time);
  }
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
  const mission = missionOf(id);
  const ink = INK[mission.world];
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
  else text(ctx, missionLabel(id), x, y + 8, { size: 23, display: true, align: 'center', color: '#1c2230' });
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
  if (state !== 'locked') {
    text(ctx, t(mission.name), x, y + NODE_R + (state === 'done' ? 50 : 26), { size: 14, align: 'center', color: ink, maxWidth: 170, shadow: mission.world === 2 });
  }
}

/** The world map's top bar as on every world (doc 253), and the choices under it. */
export function drawTopBar(ctx: CanvasRenderingContext2D, game: GameContext, picker: WorldPicker, level: Difficulty, no: WorldNo, time: number): void {
  const c = game.save.command;
  const ids = worldMissions(no);
  const won = ids.filter((id) => (c.stars[id] ?? 0) > 0).length;
  const stars = ids.reduce((n, id) => n + (c.stars[id] ?? 0), 0);
  const progress = t('map.progress', { done: won, of: ids.length, stars, max: ids.length * 3 });
  drawMapTop(ctx, game, { world: worldIdOf(no), progress, won: won === ids.length }, picker, time);
  const buttons: Button[] = [
    { ...TOP_BUTTONS.skirmish, label: t('rts.sk.button') },
    { ...TOP_BUTTONS.level, label: t('rts.c.level', { name: difficultyName(level) }) },
  ];
  for (const b of buttons) drawButton(ctx, b, false, time);
}

/** The map of the selected mission's world. */
export function drawMap(ctx: CanvasRenderingContext2D, c: CommandSave, selected: MissionId, time: number): void {
  const world = worldOfMission(selected);
  ctx.fillStyle = '#121822';
  ctx.fillRect(0, 0, 1280, 720);
  const last = worldMissions(world).at(-1);
  ctx.drawImage(mapGround(world, last !== undefined && (c.stars[last] ?? 0) > 0), MAP.x, MAP.y);
  ctx.strokeStyle = 'rgba(20,16,10,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(MAP.x, MAP.y, MAP.w, MAP.h);
  const ids = worldMissions(world);
  drawExtras(ctx, c, world, selected, time);
  drawRoute(ctx, c, ids);
  for (const id of ids) drawNode(ctx, c, id, id === selected, time);
}

/** The node of the world shown under a tap. */
export function nodeAt(p: { x: number; y: number }, world: WorldNo): MissionId | null {
  return [...worldMissions(world), ...worldExtras(world)].find((id) => Math.hypot(p.x - NODES[id].x, p.y - NODES[id].y) <= NODE_R + 10) ?? null;
}
