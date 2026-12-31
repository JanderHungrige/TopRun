import { worldOf } from '../../data/rts/art';
import { COVER_OF } from '../../data/rts/plants';
import { crestOf } from '../../game/rts/gusts';
import type { World } from '../../data/rts/match-map';
import type { Plant } from '../../game/rts/land-plants';
import type { Match } from '../../game/rts/match';
import { BURNING, BURNT, GREEN } from '../../game/rts/thickets';
import { CELL_PX, DEPTH, screenToWorld, worldToScreen, type Camera } from '../../game/rts/view';
import { drawBushFire } from './bush-fire';
import type { ArtView } from './draw-unit';
import { crownAlpha, standingItem, SWAY, type LandItem, type Spot, type Standing } from './land-look';
import { puff } from './puffs';
import { frameIndex } from './sheet';

// The jungle's green and the steppe's tall grass on the map (docs 223, 224, 242, 260): undergrowth on every green cell (its look picked and nudged by a
// hash of the cell) and now and then a tree rising out of it, sorted in with the units so what stands in it is half
// hidden; a burning cell's plant darkened under code-drawn flames; burnt ground an ash patch under everything, and now
// and then a stump or a burnt snag. Drawn for the cells on screen only.

/** How far a bush strays from its cell's middle (cells) and the sizes it comes in, so the green reads as grown, not
 * planted in rows; and the share of cells with a second, younger plant beside the first. */
const STRAY = 0.42;
const SIZES: readonly [number, number] = [0.74, 1.22];
const YOUNG = 0.6;
const YOUNG_SIZES: readonly [number, number] = [0.42, 0.72];

type Cover = (typeof COVER_OF)[World];

/** A cell's hash, 0 … 996: an integer mix, so neighbouring cells (and cells a row apart) share no pattern. */
function hash(i: number): number {
  let h = Math.imul(i ^ (i >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) % 997;
}

/** The cells on screen, a little beyond (a bush stands up out of its cell). */
function onScreenCells(cam: Camera, n: number): [number, number, number, number] {
  const a = screenToWorld(cam, 0, 0);
  const z = screenToWorld(cam, 1280, 720);
  return [Math.max(0, Math.floor(a.x) - 1), Math.max(0, Math.floor(a.y) - 1), Math.min(n - 1, Math.ceil(z.x)), Math.min(n - 1, Math.ceil(z.y) + 2)];
}

/** Soot under the burnt cells on screen, white ash here and there: soft patches that run into each other, over the ground
 * and under its marks. */
export function drawBurnt(ctx: CanvasRenderingContext2D, cam: Camera, m: Match): void {
  const g = m.ground;
  if (!g.brush.includes(BURNT)) return;
  const [x0, y0, x1, y1] = onScreenCells(cam, m.cells);
  const s = CELL_PX * cam.zoom;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * m.cells + x;
      if (g.brush[i] !== BURNT) continue;
      const p = worldToScreen(cam, x + 0.5, y + 0.5);
      const h = hash(i);
      const [px, py] = [p.x + ((h % 17) / 16 - 0.5) * s * 0.5, p.y + ((h % 13) / 12 - 0.5) * s * 0.36];
      puff(ctx, '24,18,14', px, py, s * (1.9 + (h % 5) * 0.14), s * DEPTH * (1.9 + (h % 7) * 0.1), 0.66);
      if (h % 6 === 0) puff(ctx, '142,134,124', py > p.y ? px - s * 0.3 : px + s * 0.3, py, s * 0.9, s * 0.42, 0.3);
    }
  }
}

/** The fire over a burning cell's plant that stands at `at`. */
function drawBurning(ctx: CanvasRenderingContext2D, a: ArtView, i: number, at: Spot): void {
  const p = worldToScreen(a.cam, at.x, at.y);
  drawBushFire(ctx, i, p.x, p.y, CELL_PX * a.cam.zoom, a.time, a.store.still ? null : a.blow, [at.x, at.y]);
}

/** The plant on a green, burning or burnt cell: a tree where one rises, else a bush; a stump on some burnt cells. */
function plantOn(a: ArtView, cover: Cover, n: number, i: number, state: number, tree: Plant | undefined, units: readonly Spot[]): Standing | null {
  const h = hash(i);
  const trees = tree && state !== BURNT && a.world.trees ? a.store.ready(a.world.trees) : null;
  if (tree && trees) {
    const alpha = crownAlpha(trees, frameIndex(trees.manifest, tree.frame), tree.x, tree.y, tree.size, units);
    return { sheet: trees, frame: tree.frame, x: tree.x, y: tree.y, size: tree.size, sway: SWAY.tree, alpha };
  }
  const plants = a.store.ready(a.world.plants);
  const frame = state === BURNT ? cover.burnt[h % cover.burnt.length] : cover.green[h % cover.green.length];
  if (!plants || !frame || (state === BURNT && h % 3 !== 0 && !tree)) return null;
  return { sheet: plants, frame, ...strayed(n, i, 0, SIZES), sway: state === GREEN ? SWAY.bush : 0, alpha: 1 };
}

/** Where a cell's plant stands and how big it is; `k` tells a cell's plants apart. */
function strayed(n: number, i: number, k: number, [least, most]: readonly [number, number]): Spot & { size: number } {
  const [u, v, w] = [7, 13, 29].map((p) => hash(i * p + 3 + k * 401) / 996) as [number, number, number];
  return { x: (i % n) + 0.5 + (u * 2 - 1) * STRAY, y: Math.floor(i / n) + 0.6 + (v * 2 - 1) * STRAY, size: least + w * (most - least) };
}

/** The younger plant beside the first on some green cells. */
function youngOn(a: ArtView, { green }: Cover, n: number, i: number): Standing | null {
  const h = hash(i * 5 + 11);
  const plants = h / 996 < YOUNG ? a.store.ready(a.world.plants) : null;
  const frame = green[(h * 3 + 1) % green.length];
  return plants && frame ? { sheet: plants, frame, ...strayed(n, i, 1, YOUNG_SIZES), sway: SWAY.bush, alpha: 1 } : null;
}

/** The light on a tuft a gust runs over: together they make bands that cross the field with the wind. */
function gustOn(ctx: CanvasRenderingContext2D, a: ArtView, s: Standing): (() => void) | null {
  const k = a.blow && a.blow.force > 0 && !a.store.still ? crestOf(a.blow, a.time, s.x, s.y) : 0;
  if (k < 0.08) return null;
  const cell = CELL_PX * a.cam.zoom;
  return () => {
    const p = worldToScreen(a.cam, s.x, s.y);
    puff(ctx, '244,228,170', p.x, p.y - cell * 0.42, cell * 1.7, cell * 1.05, k * 0.4);
  };
}

/** The green's plants, fires and stumps on screen, for the y-sorted scenery. */
export function thicketItems(ctx: CanvasRenderingContext2D, m: Match, a: ArtView, trees: ReadonlyMap<number, Plant>, units: readonly Spot[],
  out: LandItem[]): void {
  const g = m.ground;
  if (!g.brush.some((b) => b !== 0)) return;
  const cover = COVER_OF[worldOf(m.map)];
  const [x0, y0, x1, y1] = onScreenCells(a.cam, m.cells);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * m.cells + x;
      const state = g.brush[i] ?? 0;
      if (state !== GREEN && state !== BURNING && state !== BURNT) continue;
      const young = state === GREEN ? youngOn(a, cover, m.cells, i) : null;
      const beside = young && standingItem(ctx, a, young);
      if (beside) out.push(beside);
      const s = plantOn(a, cover, m.cells, i, state, trees.get(i), units);
      const it = s && standingItem(ctx, a, s);
      if (!s || !it) continue;
      const over = state === BURNING ? (): void => drawBurning(ctx, a, i, s) : state === GREEN ? gustOn(ctx, a, s) : null;
      out.push(!over ? it : { ...it, draw: () => {
        it.draw();
        over();
      } });
    }
  }
}
