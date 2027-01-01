import { ICE } from '../../data/rts/cold';
import type { Match } from '../../game/rts/match';
import { CELL_PX, DEPTH, screenToWorld, worldToScreen, type Camera } from '../../game/rts/view';
import { MaskedGround, Patchwork } from './ground-mask';
import type { SheetStore } from './sheet-store';

// The frozen lakes (docs 268, 273): the ice's ground through a mask of the lake's cells; where its strength goes down it cracks, first
// fine white lines, then broken plates with wet seams; where it gave way there is black water with floes in it.

type Ctx = CanvasRenderingContext2D;
const frac = (v: number): number => v - Math.floor(v);
const seed = (i: number, k: number): number => frac(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453);
/** The strengths at which it shows the first cracks and breaks into plates. */
export const FINE = 70;
export const PLATES = ICE.warns;

/** The cracks of a cell: lines from a knot near its middle to its sides, `n` of them, as fractions of a cell. */
export function cracksOf(i: number, n: number): readonly (readonly [number, number][])[] {
  const [kx, ky] = [0.3 + 0.4 * seed(i, 1), 0.3 + 0.4 * seed(i, 2)];
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 + seed(i, 3 + k) * 1.1;
    const long = 0.45 + 0.4 * seed(i, 13 + k);
    const bend = (seed(i, 23 + k) - 0.5) * 0.9;
    return [[kx, ky], [kx + Math.cos(a) * long * 0.5, ky + Math.sin(a) * long * 0.5], [kx + Math.cos(a + bend) * long, ky + Math.sin(a + bend) * long]];
  });
}

function crack(ctx: Ctx, i: number, x: number, y: number, s: number, strength: number): void {
  const broken = strength < PLATES;
  const lines = cracksOf(i, broken ? 6 : 3 + (i % 2));
  for (const [dy, color, wide] of [[1, broken ? 'rgba(18,40,56,0.75)' : 'rgba(46,82,104,0.5)', broken ? 0.07 : 0.035], [0, 'rgba(244,251,255,0.9)', broken ? 0.035 : 0.022]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(0.7, wide * s);
    ctx.beginPath();
    for (const line of lines) line.forEach(([u, v], k) => (k === 0 ? ctx.moveTo(x + u * s, y + v * s * DEPTH + dy) : ctx.lineTo(x + u * s, y + v * s * DEPTH + dy)));
    ctx.stroke();
  }
}

/** A cell's torn outline, a little beyond it so that two holes side by side are one. */
function torn(ctx: Ctx, i: number, cx: number, cy: number, r: number, corners: number): void {
  ctx.beginPath();
  for (let k = 0; k < corners; k++) {
    const a = (k / corners) * Math.PI * 2 + seed(i, 40) * 2;
    const d = r * (0.84 + 0.3 * seed(i, 41 + k));
    ctx.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d * DEPTH);
  }
  ctx.closePath();
  ctx.fill();
}

/** Floes that turn a little in the black water; they grow together as it freezes over (`open` 1 → 0). */
function floes(ctx: Ctx, i: number, cx: number, cy: number, s: number, open: number, time: number): void {
  for (let k = 0; k < 3; k++) {
    const a = seed(i, 60 + k) * 6.3 + Math.sin(time * 0.4 + i + k) * 0.12;
    const d = s * (0.16 + 0.24 * seed(i, 63 + k));
    const [x, y] = [cx + Math.cos(a) * d, cy + Math.sin(a) * d * DEPTH + Math.sin(time * 1.1 + k * 2 + i) * s * 0.01];
    const r = s * (0.1 + 0.1 * seed(i, 66 + k)) * (1 + (1 - open) * 1.6);
    ctx.fillStyle = 'rgba(20,38,52,0.6)';
    torn(ctx, i * 7 + k, x, y + s * 0.03, r, 6);
    ctx.fillStyle = k === 1 ? '#d9e6ee' : '#a9c4cf';
    torn(ctx, i * 7 + k, x, y, r, 6);
  }
}

/** The cells of the lake on the screen, with their north-west corner there. */
function seen(m: Match, cam: Camera): { i: number; x: number; y: number }[] {
  const [a, z] = [screenToWorld(cam, 0, 0), screenToWorld(cam, 1280, 720)];
  const out: { i: number; x: number; y: number }[] = [];
  for (const i of m.cold?.lake ?? []) {
    const [cx, cy] = [i % m.cells, Math.floor(i / m.cells)];
    if (cx < a.x - 1 || cx > z.x + 1 || cy < a.y - 1 || cy > z.y + 1) continue;
    out.push({ i, ...worldToScreen(cam, cx, cy) });
  }
  return out;
}

export class IceLayer {
  private readonly lake: Patchwork | null = null;
  private readonly ground: MaskedGround;

  constructor(m: Match) {
    const any = (m.cold?.lake.length ?? 0) > 0 && typeof document !== 'undefined';
    this.ground = new MaskedGround(any ? 1280 : 1, any ? 720 : 1);
    if (!any) return;
    const cells = new Set(m.cold?.lake);
    this.lake = new Patchwork(m.cells);
    this.lake.step((i) => (cells.has(i) ? 1 : 0));
  }

  draw(ctx: Ctx, m: Match, store: SheetStore, cam: Camera): void {
    const c = m.cold;
    if (!this.lake || !c) return;
    this.ground.lay(ctx, this.lake, store.ready('winter/ground_ice'), '#8fb0bd', cam);
    const s = CELL_PX * cam.zoom;
    const cells = seen(m, cam);
    const holes = new Map(c.holes.map((h) => [h.i, h.t / ICE.hole]));
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const { i, x, y } of cells) if (!holes.has(i) && (c.ice[i] ?? ICE.full) < FINE) crack(ctx, i, x, y, s, c.ice[i] ?? 0);
    const wet = cells.filter((p) => holes.has(p.i));
    for (const [r, color] of [[0.78, 'rgba(226,238,246,0.85)'], [0.7, '#1c3341'], [0.56, '#10222e']] as const) {
      ctx.fillStyle = color;
      for (const { i, x, y } of wet) torn(ctx, i, x + s / 2, y + (s / 2) * DEPTH, r * s, 11);
    }
    for (const { i, x, y } of wet) floes(ctx, i, x + s / 2, y + (s / 2) * DEPTH, s, Math.min(1, holes.get(i) ?? 1), m.time);
    ctx.restore();
  }
}
