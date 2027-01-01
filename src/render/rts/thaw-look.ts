import type { Match } from '../../game/rts/match';
import type { Camera } from '../../game/rts/view';
import { MaskedGround, Patchwork } from './ground-mask';
import type { SheetStore } from './sheet-store';

// The ground where it is warm (docs 267, 273): the winter's ground is snow; round every fire the wet brown earth comes through, on
// the Stewards' ground young grass. It thaws within some seconds and snows over again slowly.

const STEP = 0.25; // seconds between two looks at the heat
/** Seconds until a warm cell has thawed, and until a cold one is white again. */
const MELTS = 3.5;
const SNOWS = 22;
const LIT = 128; // glow.ts
const REACH = 2;

/** How thawed a cell is after `dt` more seconds on its way to `goal`: it thaws quickly and snows over slowly. */
export const eased = (was: number, goal: number, dt: number): number => (goal > was ? Math.min(goal, was + dt / MELTS) : Math.max(goal, was - dt / SNOWS));

/** How far inside the warmth each cell lies, 0 … 1: the share of warm cells round it. Where it is small, snow is left lying. */
export function depthOf(n: number, warm: (i: number) => boolean): Float32Array {
  const on = Uint8Array.from({ length: n * n }, (_, i) => (warm(i) ? 1 : 0));
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!on[y * n + x]) continue;
      let sum = 0;
      for (let dy = -REACH; dy <= REACH; dy++) for (let dx = -REACH; dx <= REACH; dx++) sum += x + dx < 0 || x + dx >= n ? 0 : (on[(y + dy) * n + x + dx] ?? 0);
      out[y * n + x] = Math.min(1, 0.14 + 0.98 * (sum / (2 * REACH + 1) ** 2) ** 1.5);
    }
  }
  return out;
}

export class ThawLayer {
  private readonly wet: Patchwork | null;
  private readonly mild: Patchwork | null;
  private readonly ground: MaskedGround;
  private readonly ice: ReadonlySet<number>;
  private last = -1;

  constructor(m: Match) {
    const winter = m.cold !== null && typeof document !== 'undefined';
    this.wet = winter ? new Patchwork(m.cells) : null;
    this.mild = winter && m.family === 'steward' ? new Patchwork(m.cells) : null;
    this.ground = new MaskedGround(winter ? 1280 : 1, winter ? 720 : 1);
    this.ice = new Set(m.cold?.lake ?? []);
  }

  private look(m: Match): void {
    if (!m.cold || Math.abs(m.time - this.last) < STEP) return;
    const dt = this.last < 0 || m.time < this.last ? Infinity : m.time - this.last;
    this.last = m.time;
    const heat = m.cold.heat;
    const glows = (i: number): boolean => (m.glow[i] ?? 0) >= LIT;
    const wet = depthOf(m.cells, (i) => heat[i] !== 0 && !glows(i) && !this.ice.has(i));
    this.wet?.step((i, was) => eased(was, wet[i] ?? 0, dt));
    if (!this.mild) return;
    const green = depthOf(m.cells, (i) => glows(i) && !this.ice.has(i));
    this.mild.step((i, was) => eased(was, green[i] ?? 0, dt));
  }

  draw(ctx: CanvasRenderingContext2D, m: Match, store: SheetStore, cam: Camera): void {
    if (!this.wet) return;
    this.look(m);
    this.ground.lay(ctx, this.wet, store.ready('winter/ground_thaw'), '#51463c', cam);
    if (this.mild) this.ground.lay(ctx, this.mild, store.ready('winter/ground_mild'), '#5f7a48', cam);
  }
}
