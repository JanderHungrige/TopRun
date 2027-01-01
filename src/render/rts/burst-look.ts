import { burstSheet, craterSheet } from '../../data/rts/burst-art';
import { BURST_FPS, CALIBRE } from '../../data/rts/calibres';
import type { World } from '../../data/rts/match-map';
import type { Burst, BurstField } from '../../game/rts/bursts';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { puff } from './puffs';
import { frameIndex, type SheetManifest } from './sheet';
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

/** A sheet's frames by look: the number each one starts to show at. */
const films = new WeakMap<SheetManifest, { at: number; i: number }[][]>();

function filmsOf(m: SheetManifest): { at: number; i: number }[][] {
  const have = films.get(m);
  if (have) return have;
  const out: { at: number; i: number }[][] = [];
  m.frames.forEach((f, i) => {
    const [v, at] = (f.name ?? '').split('_').map(Number);
    if (v === undefined || at === undefined || Number.isNaN(v + at)) throw new Error(`bad burst frame ${f.name ?? i}`);
    (out[v] ??= []).push({ at, i });
  });
  films.set(m, out);
  return out;
}

/** Which of `n` looks a burst has. */
const look = (pick: number, n: number): number => Math.min(n - 1, Math.floor(pick * n));

/** The frame of a burst sheet to show at an age in seconds, the last one reached; -1 before it goes off. */
export function burstFrame(m: SheetManifest, pick: number, age: number): number {
  const all = filmsOf(m);
  const film = all[look(pick, all.length)] ?? [];
  const now = Math.floor(age * BURST_FPS);
  let found = -1;
  for (const f of film) if (f.at <= now) found = f.i;
  return found;
}

/** The crater's frame: bare while its burst is still in the air. */
export function craterFrame(m: SheetManifest, c: { calibre: Burst['calibre']; pick: number }, age: number): number {
  const n = m.frames.filter((f) => f.name?.startsWith(c.calibre) && !f.name.endsWith('_bare')).length;
  const name = `${c.calibre}${look(c.pick, n)}`;
  return frameIndex(m, age < CALIBRE[c.calibre].life ? `${name}_bare` : name);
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
      if (v.time >= c.at && near(p, 4 * s)) sheet.draw(ctx, craterFrame(sheet.manifest, c, v.time - c.at), p.x, p.y, v.cam.zoom);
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
    const sheet = v.store.ready(burstSheet(v.world, b.calibre, b.wet));
    const { life, deep } = CALIBRE[b.calibre];
    if (!sheet) {
      out.push({ y: b.y, draw: () => dust(ctx, p.x, p.y, Math.min(1, age / life), s * deep * 2) });
      continue;
    }
    const i = burstFrame(sheet.manifest, b.pick, age);
    out.push({ y: b.y, draw: () => sheet.draw(ctx, i, p.x, p.y, v.cam.zoom) });
  }
}
