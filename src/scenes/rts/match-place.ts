import { BUILDINGS, builds, type BuildingKind } from '../../data/rts/match-kinds';
import { isUnit, type Match, type Vent } from '../../game/rts/match';
import { linePlan, siteAt, type LinePlan } from '../../game/rts/match-intent';
import type { Command } from '../../game/rts/match-orders';
import { canPlace } from '../../game/rts/match-sites';
import type { Point } from '../../game/rts/view';

// Placing buildings in the match (docs 127, 132). A building: the first tap shows its ghost, a tap inside the ghost
// builds there, a tap elsewhere moves it. A line of fences, walls, sandbags or trenches: tap the start, tap the end,
// tap the line to build, tap elsewhere for a new end. A pump snaps onto the vent nearest the tap (doc 138).

export interface Cell {
  cx: number;
  cy: number;
}

export type Menu = 'build' | 'defend';

export type Mode =
  | { type: 'normal' }
  | { type: 'attack' }
  | { type: 'flare' }
  | { type: 'bridge' }
  | { type: 'mines' }
  | { type: 'charge' }
  | { type: 'burn' }
  | { type: 'smoke' }
  | { type: 'burnDown' }
  | { type: 'rally'; all: boolean }
  | { type: 'menu'; menu: Menu }
  | { type: 'place'; kind: BuildingKind; worker: number; at: Cell | null }
  | { type: 'line'; kind: BuildingKind; workers: number[]; from: Cell | null; to: Cell | null };

export interface Ghost extends Cell {
  kind: BuildingKind;
  ok: boolean;
}

const NORMAL: Mode = { type: 'normal' };

/** The placing mode for a kind, with the selected builders (none selected: null). */
export function startPlacing(m: Match, selected: readonly number[], kind: BuildingKind): Mode | null {
  const workers = selected.filter((id) => {
    const u = m.byId.get(id);
    return isUnit(u) && builds(u.kind) && u.inside === 0;
  });
  const worker = workers[0];
  if (worker === undefined) return null;
  if (BUILDINGS[kind].line) return { type: 'line', kind, workers, from: null, to: null };
  return { type: 'place', kind, worker, at: null };
}

/** The line being placed, once it has both ends. */
export function planOf(m: Match, mode: Mode): LinePlan | null {
  if (mode.type !== 'line' || !mode.from) return null;
  return linePlan(m, 0, mode.kind, mode.from, mode.to ?? mode.from);
}

function lineTap(m: Match, mode: Extract<Mode, { type: 'line' }>, cell: Cell): { mode: Mode; command: Command | null } {
  if (!mode.from) return { mode: { ...mode, from: cell }, command: null };
  if (!mode.to) return { mode: { ...mode, to: cell }, command: null };
  const plan = planOf(m, mode);
  const onLine = plan?.cells.some((c) => c.cx === cell.cx && c.cy === cell.cy) ?? false;
  if (!onLine || !plan) return { mode: { ...mode, to: cell }, command: null };
  const cells = plan.cells.map((c): [number, number] => [c.cx, c.cy]);
  return { mode: NORMAL, command: { type: 'buildLine', ids: mode.workers, kind: mode.kind, cells } };
}

/** What a tap on the map does while placing: the next mode, and an order to give if it builds. */
export function placeTap(m: Match, mode: Mode, w: Point): { mode: Mode; command: Command | null } {
  if (mode.type === 'line') return lineTap(m, mode, { cx: Math.floor(w.x), cy: Math.floor(w.y) });
  if (mode.type !== 'place') return { mode, command: null };
  const { kind, worker, at } = mode;
  const size = BUILDINGS[kind].size;
  if (at && w.x >= at.cx && w.x <= at.cx + size && w.y >= at.cy && w.y <= at.cy + size) {
    return { mode: NORMAL, command: { type: 'build', id: worker, kind, cx: at.cx, cy: at.cy } };
  }
  const vent = BUILDINGS[kind].onVent ? nearestVent(m, w) : null;
  return { mode: { ...mode, at: vent ? { cx: vent.cx, cy: vent.cy } : siteAt(kind, w.x, w.y) }, command: null };
}

const SNAP = 3; // cells

function nearestVent(m: Match, w: Point): Vent | null {
  let best: Vent | null = null;
  let bestD = SNAP;
  for (const v of m.vents) {
    const d = Math.hypot(v.x - w.x, v.y - w.y);
    if (d < bestD) [best, bestD] = [v, d];
  }
  return best;
}

/** The ghosts to draw: one building, or the cells of a line (green where a site would go up). */
export function ghostsOf(m: Match, mode: Mode): Ghost[] {
  if (mode.type === 'place' && mode.at) return [{ kind: mode.kind, ...mode.at, ok: canPlace(m, 0, mode.kind, mode.at.cx, mode.at.cy) }];
  const plan = planOf(m, mode);
  if (mode.type !== 'line' || !plan) return [];
  return plan.cells.map((c) => ({ kind: mode.kind, ...c }));
}

export const placing = (mode: Mode): boolean => mode.type === 'place' || mode.type === 'line';
