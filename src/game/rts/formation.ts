import type { FlowField, Grid } from './flow';

// Parking slots for a group move (doc 122): every tank gets its own spot near the goal, so a group parks in formation
// instead of shoving for the middle. Pure and deterministic.

/** Lattice step between slots, in cells: the light tank is about 1.15 × 0.75 cells, so parked tanks never touch. */
export const SLOT_SPACING = 1.3;
/** Slots keep this far from the map's edge. */
const EDGE = 0.5;

export interface Slot {
  x: number;
  y: number;
}

function reachable(grid: Grid, field: FlowField | null, x: number, y: number): boolean {
  if (x < EDGE || y < EDGE || x > grid.w - EDGE || y > grid.h - EDGE) return false;
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (grid.blocked[cy * grid.w + cx] !== 0) return false;
  return !field || (field.dist[cy * field.w + cx] ?? -1) >= 0;
}

/** The `n` lattice points nearest the goal, `spacing` apart, in open cells inside the map the field reaches. */
export function formationSlots(grid: Grid, field: FlowField | null, gx: number, gy: number, n: number,
  spacing = SLOT_SPACING): Slot[] {
  const out: (Slot & { d: number })[] = [];
  for (let reach = Math.ceil(Math.sqrt(n)) + 1; out.length < n; reach += 2) {
    out.length = 0;
    for (let j = -reach; j <= reach; j++) {
      for (let i = -reach; i <= reach; i++) {
        const x = gx + i * spacing;
        const y = gy + j * spacing;
        if (reachable(grid, field, x, y)) out.push({ x, y, d: i * i + j * j + j * 1e-3 + i * 1e-6 });
      }
    }
    if (reach * spacing > grid.w + grid.h) break;
  }
  out.sort((a, b) => a.d - b.d);
  return out.slice(0, n).map(({ x, y }) => ({ x, y }));
}

/**
 * Which slot each unit takes: each keeps its place in the group — its slot is the free one nearest to
 * `goal + (its offset from the group's middle) × k`, `k` shrinking a spread-out group to the slots' size. Units far
 * out choose first. Returns, per unit (in the given order), an index into `slots`.
 */
export function assignSlots(units: readonly Slot[], slots: readonly Slot[], gx: number, gy: number): number[] {
  const n = Math.min(units.length, slots.length);
  if (n === 0) return units.map(() => -1);
  const mx = units.reduce((s, u) => s + u.x, 0) / units.length;
  const my = units.reduce((s, u) => s + u.y, 0) / units.length;
  const spread = Math.max(1e-6, ...units.map((u) => Math.hypot(u.x - mx, u.y - my)));
  const reach = Math.max(...slots.slice(0, n).map((s) => Math.hypot(s.x - gx, s.y - gy)));
  const k = Math.min(1, reach / spread);
  const want = units.map((u) => ({ x: gx + (u.x - mx) * k, y: gy + (u.y - my) * k }));
  const order = units.map((_, i) => i).sort((a, b) => {
    const da = Math.hypot((want[a]?.x ?? 0) - gx, (want[a]?.y ?? 0) - gy);
    const db = Math.hypot((want[b]?.x ?? 0) - gx, (want[b]?.y ?? 0) - gy);
    return db - da || a - b;
  });
  const taken = new Uint8Array(slots.length);
  const out = units.map(() => -1);
  for (const i of order) {
    const w = want[i];
    if (!w) continue;
    let best = -1;
    let bestD = Infinity;
    for (let s = 0; s < slots.length; s++) {
      const slot = slots[s];
      if (taken[s] || !slot) continue;
      const d = (slot.x - w.x) ** 2 + (slot.y - w.y) ** 2;
      if (d < bestD) [best, bestD] = [s, d];
    }
    if (best < 0) break;
    taken[best] = 1;
    out[i] = best;
  }
  return out;
}
