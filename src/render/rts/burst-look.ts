import { burstSheet, craterSheet, LOOKS } from '../../data/rts/burst-art';
import { BURST_FPS, CALIBRE, type Calibre } from '../../data/rts/calibres';
import type { World } from '../../data/rts/match-map';
import type { Burst, BurstField } from '../../game/rts/bursts';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { puff } from './puffs';
import { frameIndex, type Sheet, type SheetManifest } from './sheet';
import type { SheetStore } from './sheet-store';

// The bursts and the craters they leave, drawn (doc 277): the crater lies on the ground, bare until the burst's clods have
// come down; the burst stands among the units by its foot; its flash lights the ground round it. Until a sheet has arrived a
// burst is a puff of dust, and the crater waits.

type Ctx = CanvasRenderingContext2D;

export interface BurstView {
  store: SheetStore;
  world: World;
  cam: Camera;
  time: number;
}

interface Item {
  y: number;
  draw: () => void;
}

/** Which look a burst and its crater have; with reduced pictures (doc 235) always the first. */
const lookOf = (v: BurstView, pick: number): number => (v.store.still ? 0 : Math.min(LOOKS - 1, Math.floor(pick * LOOKS)));

/** The numbers a sheet's frames start to show at. */
const films = new WeakMap<SheetManifest, number[]>();

function filmOf(m: SheetManifest): number[] {
  const have = films.get(m);
  if (have) return have;
  const film = m.frames.map((f) => Number(f.name ?? NaN));
  if (film.some(Number.isNaN)) throw new Error(`bad burst sheet ${m.image}`);
  films.set(m, film);
  return film;
}

/** The frame of a burst sheet to show at an age in seconds: the last one reached. */
export function burstFrame(m: SheetManifest, age: number): number {
  const now = Math.floor(age * BURST_FPS);
  const next = filmOf(m).findIndex((at) => at > now);
  return next < 0 ? m.frames.length - 1 : Math.max(0, next - 1);
}

/** The crater's frame: bare while its burst is still in the air. */
export const craterFrame = (m: SheetManifest, c: Calibre, look: number, age: number): number =>
  frameIndex(m, age < CALIBRE[c].life ? `${c}${look}_bare` : `${c}${look}`);

/** A burst's sheet; its first look until its own has arrived. */
function sheetOf(v: BurstView, b: Burst): Sheet | null {
  const id = (look: number): string => burstSheet(v.world, b.calibre, b.wet, look);
  return v.store.ready(id(lookOf(v, b.pick))) ?? v.store.ready(id(0));
}

const near = (p: { x: number; y: number }, r: number): boolean => p.x > -r && p.x < 1280 + r && p.y > -r && p.y < 720 + r;

/** The craters, oldest first, and the light of the flashes on them. */
export function drawCraters(ctx: Ctx, v: BurstView, f: BurstField, left: number): void {
  const sheet = v.store.ready(craterSheet(v.world));
  const s = CELL_PX * v.cam.zoom;
  if (sheet && left > 0) {
    ctx.globalAlpha = left;
    for (const c of f.craters) {
      const p = worldToScreen(v.cam, c.x, c.y);
      if (v.time >= c.at && near(p, 4 * s)) sheet.draw(ctx, craterFrame(sheet.manifest, c.calibre, lookOf(v, c.pick), v.time - c.at), p.x, p.y, v.cam.zoom);
    }
    ctx.globalAlpha = 1;
  }
  for (const b of f.list) {
    const { flash, glow } = CALIBRE[b.calibre];
    const k = (v.time - b.at) / flash;
    if (k < 0 || k >= 1) continue;
    const p = worldToScreen(v.cam, b.x, b.y);
    puff(ctx, '255,176,92', p.x, p.y, glow * 2 * s, glow * 2 * s * DEPTH, 0.75 * (1 - k) ** 1.5);
  }
}

/** Dust where a burst's pictures have not arrived. */
function dust(ctx: Ctx, x: number, y: number, k: number, s: number): void {
  puff(ctx, '96,82,68', x, y - s * k, s * (0.7 + 1.6 * k), s * (0.7 + 1.9 * k), 0.8 * (1 - k));
}

/** The bursts as things that stand on the ground; their shadows are in their pictures. */
export function burstItems(ctx: Ctx, v: BurstView, f: BurstField, out: Item[]): void {
  const s = CELL_PX * v.cam.zoom;
  for (const b of f.list) {
    const age = v.time - b.at;
    const p = worldToScreen(v.cam, b.x, b.y);
    if (age < 0 || !near(p, 8 * s)) continue;
    const sheet = sheetOf(v, b);
    const { life, deep } = CALIBRE[b.calibre];
    if (!sheet) {
      out.push({ y: b.y, draw: () => dust(ctx, p.x, p.y, Math.min(1, age / life), s * deep * 2) });
      continue;
    }
    const i = burstFrame(sheet.manifest, age);
    out.push({ y: b.y, draw: () => sheet.draw(ctx, i, p.x, p.y, v.cam.zoom) });
  }
}
