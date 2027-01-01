import { UNITS } from '../../data/rts/match-kinds';
import { coldWork, warmShare, warmthOf } from '../../game/rts/cold';
import type { Building, Match, Unit } from '../../game/rts/match';
import { isSquad } from '../../game/rts/squads';
import { CELL_PX, worldToScreen, type Camera } from '../../game/rts/view';
import { puff } from './puffs';

// How the cold shows on those who stand in it (docs 267, 273): breath over squads, rime over who is cold through, a snowflake over
// them and over buildings that work more slowly, and the bar of warmth under a selected unit's health.

type Ctx = CanvasRenderingContext2D;
const frac = (v: number): number => v - Math.floor(v);

/** One breath every so many seconds, and how long it hangs in the air. */
const BREATHS = 3.1;
const HANGS = 1.5;

/** The breath of a squad that stands: small white puffs, each man in his own time. */
export function drawBreath(ctx: Ctx, m: Match, u: Unit, cam: Camera, men: readonly { x: number; y: number }[]): void {
  if (!m.cold || !isSquad(u.kind) || u.still < 0.6) return;
  const cell = CELL_PX * cam.zoom;
  men.forEach((s, i) => {
    const age = (frac(m.time / BREATHS + u.id * 0.37 + i * 0.29) * BREATHS) / HANGS;
    if (age >= 1) return;
    const p = worldToScreen(cam, s.x, s.y);
    const [side, w] = [Math.cos(u.hull) >= 0 ? 1 : -1, cell * (0.12 + 0.3 * age)];
    puff(ctx, '244,249,255', p.x + side * cell * (0.1 + 0.18 * age), p.y - cell * (0.5 + 0.16 * age), w, w * 0.8, 1.15 * (1 - age));
  });
}

let sheet: HTMLCanvasElement | null = null;

/** Draws something whose foot is at (x, y) with rime over it: thick on top, thin at the feet. `share`: how much, 0 … 1. */
export function rimed(ctx: Ctx, x: number, y: number, reach: number, share: number, draw: (g: Ctx) => void): void {
  const t = ctx.getTransform();
  const [w, h] = [Math.ceil(reach * 2 * t.a), Math.ceil(reach * 2 * t.d)];
  sheet ??= document.createElement('canvas');
  if (sheet.width < w || sheet.height < h) [sheet.width, sheet.height] = [Math.max(w, sheet.width), Math.max(h, sheet.height)];
  const g = sheet.getContext('2d');
  if (!g) return draw(ctx);
  const [left, top] = [Math.round(t.a * (x - reach) + t.e), Math.round(t.d * (y - reach * 1.4) + t.f)];
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  g.setTransform(t.a, 0, 0, t.d, t.e - left, t.f - top);
  draw(g);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  const f = g.createLinearGradient(0, h * 0.3, 0, h * 0.78);
  f.addColorStop(0, `rgba(232,243,255,${(0.68 * share).toFixed(3)})`);
  f.addColorStop(1, `rgba(206,226,246,${(0.2 * share).toFixed(3)})`);
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(sheet, 0, 0, w, h, left, top, w, h);
  ctx.restore();
}

/** How much rime a unit wears: it creeps over it as the last of its warmth goes. */
export function rimeOf(m: Match, u: Unit): number {
  if (!m.cold || UNITS[u.kind].air || warmthOf(u.kind) === Infinity) return 0;
  return Math.max(0, Math.min(1, (0.25 - warmShare(m, u)) / 0.25));
}

/** A snowflake, `r` its arm. */
export function flake(ctx: Ctx, x: number, y: number, r: number): void {
  const arms = (): void => {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const [c, s] = [Math.cos((k * Math.PI) / 3 + 0.52), Math.sin((k * Math.PI) / 3 + 0.52)];
      ctx.moveTo(x, y);
      ctx.lineTo(x + c * r, y + s * r);
      for (const side of [-1, 1]) {
        const a = (k * Math.PI) / 3 + 0.52 + side * 0.8;
        ctx.moveTo(x + c * r * 0.55, y + s * r * 0.55);
        ctx.lineTo(x + c * r * 0.55 + Math.cos(a) * r * 0.38, y + s * r * 0.55 + Math.sin(a) * r * 0.38);
      }
    }
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  [ctx.strokeStyle, ctx.lineWidth] = ['rgba(18,44,72,0.9)', 3.4];
  arms();
  [ctx.strokeStyle, ctx.lineWidth] = ['#d9f0ff', 1.4];
  arms();
}

/** The mark over a unit of ours that has no warmth left, its middle at (x, y). */
export function drawColdMark(ctx: Ctx, m: Match, u: Unit, x: number, y: number): void {
  if (u.side === 0 && warmthOf(u.kind) !== Infinity && m.cold && warmShare(m, u) <= 0) flake(ctx, x, y - 1, 5.5);
}

/** The same over a building of ours that stands in the cold and works more slowly for it. */
export const drawColdHouse = (ctx: Ctx, m: Match, b: Building, x: number, y: number, works: boolean): void => {
  if (works && b.done && coldWork(m, b) < 1) flake(ctx, x, y, 7);
};

/** A selected unit's warmth, a thin bar under its health: orange while it lasts, blue at the end. */
export function warmthBar(ctx: Ctx, m: Match, u: Unit, x: number, y: number, w: number): void {
  if (!m.cold || warmthOf(u.kind) === Infinity) return;
  const k = warmShare(m, u);
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(x - w / 2 - 1, y + 4, w + 2, 4);
  ctx.fillStyle = k > 0.25 ? '#ffad5c' : '#7cc4ff';
  ctx.fillRect(x - w / 2, y + 4.5, w * k, 2.5);
}
