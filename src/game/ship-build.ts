import { MODULES, type ModuleId } from '../data/ship-modules';
import { allModules, at, CORE, inGrid, modulePower, powerBalance, reachable, SIDES, type Marks, type Placed, type ShipKit } from './ship';

// The shipyard's drag and drop (doc 55): a part goes onto, moves on or comes off the ship at the free cell nearest the
// point where it is let go that touches the ship; parts left hanging on nothing go back into the tray with it. The
// power rule stays (doc 54). Pure.

export interface Cell { col: number; row: number }
/** Where a part is let go, in cells; fractions allowed (a cell's centre is a whole number). */
export type Target = Cell;

export type BuildFailure = 'no-stock' | 'no-room' | 'power';
export type BuildResult = { ok: true; ship: ShipKit; fell: number } | { ok: false; reason: BuildFailure };

const same = (m: Cell, c: Cell): boolean => m.col === c.col && m.row === c.row;

/** The free cell nearest the target that sits side by side with a part still reaching the core; `moving` (a part being
 *  carried) counts as gone. Ties go to the cell further forward, then further left. Null when nothing fits. */
export function snapCell(ship: Pick<ShipKit, 'modules'>, target: Target, moving?: Cell): Cell | null {
  const rest = allModules(ship).filter((m) => m.id === 'core' || !moving || !same(m, moving));
  let best: Cell | null = null;
  let bestD = Infinity;
  for (const m of reachable(rest)) {
    for (const [dc, dr] of SIDES) {
      const c = { col: m.col + dc, row: m.row + dr };
      if (!inGrid(c.col, c.row) || at(rest, c.col, c.row)) continue;
      const d = (c.col - target.col) ** 2 + (c.row - target.row) ** 2;
      const tie = best !== null && Math.abs(d - bestD) < 1e-9 && (c.row < best.row || (c.row === best.row && c.col < best.col));
      if (d < bestD - 1e-9 || tie) {
        best = c;
        bestD = d;
      }
    }
  }
  return best;
}

/** True when the ship has too little power left for one more of this part. */
export const powerShort = (ship: Pick<ShipKit, 'modules'> & { marks?: Marks }, id: ModuleId): boolean =>
  powerBalance(allModules(ship), ship.marks) + modulePower(id, ship.marks) < 0;

/** The layout after a change: what no longer reaches the core goes back into the tray, unless the power runs short. */
function settle(ship: ShipKit, modules: readonly Placed[], stock: Record<ModuleId, number>): BuildResult {
  const list = [CORE, ...modules];
  const keep = reachable(list);
  const kept = modules.filter((m) => keep.has(m));
  if (powerBalance([CORE, ...kept], ship.marks) < 0) return { ok: false, reason: 'power' };
  const fallen = modules.filter((m) => !keep.has(m));
  const back = { ...stock };
  for (const m of fallen) back[m.id] += 1;
  return { ok: true, ship: { ...ship, modules: kept, stock: back }, fell: fallen.length };
}

/** A part from the tray onto the ship, at the snapped cell. */
export function addPart(ship: ShipKit, id: ModuleId, target: Target): BuildResult {
  if (id === 'core' || (ship.stock[id] ?? 0) <= 0) return { ok: false, reason: 'no-stock' };
  const max = MODULES[id].max;
  if (max > 0 && ship.modules.filter((m) => m.id === id).length >= max) return { ok: false, reason: 'no-room' };
  if (powerShort(ship, id)) return { ok: false, reason: 'power' };
  const cell = snapCell(ship, target);
  if (!cell) return { ok: false, reason: 'no-room' };
  return settle(ship, [...ship.modules, { id, ...cell }], { ...ship.stock, [id]: ship.stock[id] - 1 });
}

/** A part on the ship moved to the snapped cell; what hung only on it falls off into the tray. */
export function movePart(ship: ShipKit, from: Cell, target: Target): BuildResult {
  const m = at(ship.modules, from.col, from.row);
  if (!m) return { ok: false, reason: 'no-room' };
  const cell = snapCell(ship, target, from);
  if (!cell) return { ok: false, reason: 'no-room' };
  if (same(cell, from)) return { ok: true, ship, fell: 0 };
  return settle(ship, ship.modules.map((o) => (o === m ? { ...m, ...cell } : o)), ship.stock);
}

/** A part on the ship back into the tray, with whatever hung only on it. The core never comes off. */
export function takeOff(ship: ShipKit, cell: Cell): BuildResult {
  const m = at(ship.modules, cell.col, cell.row);
  if (!m) return { ok: false, reason: 'no-room' };
  return settle(ship, ship.modules.filter((o) => o !== m), { ...ship.stock, [m.id]: ship.stock[m.id] + 1 });
}
