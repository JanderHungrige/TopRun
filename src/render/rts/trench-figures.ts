import type { Match, Unit } from '../../game/rts/match';
import { figures, squadSize } from '../../game/rts/squads';
import { dugIn } from '../../game/rts/trench-duty';
import { dugAct, type DugPose } from './dug-poses';
import { armsOf, isLine, maskOf, STEP, type Dir, type Neighbours } from './line-pieces';
import { figureSpots, type FigureSpot } from './squad-figures';

// How a squad stands in a trench (doc 252), pure: its figures line up along the channel, one behind the other or side by
// side as the trench runs, down on its floor. In a channel running east–west the near bank hides them to the chest; in
// one that runs on toward the camera they are seen down to their boots. DugFigures eases them down and up again.

/** How far south of a cell's middle the near bank begins, how far out along the cell they spread, how close they lean to
 * the wall they face (cells); the seconds it takes to climb down or up. */
export const BANK = 0.13;
export const LEAN = 0.05;
/** A gun laid over the near bank shows this far below the bank's edge (cells). */
const LAID = 0.05;
const SPREAD = 0.4;
const CLIMB = 0.35;
const N = 1;
const S = 4;

export interface DugSpot extends FigureSpot {
  /** How far below the ground it stands (cells). */
  sink: number;
  /** The line (map y) below which the near bank hides it, or null. */
  bank: number | null;
  /** What it does there (doc 256); null while it climbs. */
  pose: DugPose | null;
}

/** Where figure `i` of `n` stands in a cell with these joins, from the cell's middle, and whether a bank is before it. */
export function standAt(mask: number, i: number, n: number): { x: number; y: number; hid: boolean } {
  const arms = (['w', 'e', 'n', 's'] as const satisfies readonly Dir[]).filter((d) => mask & { n: N, e: 2, s: S, w: 8 }[d]);
  const k = n > 1 ? (i / (n - 1)) * 2 - 1 : 0; // from one end to the other
  const [from, to] = arms.length === 0 ? [null, null] : arms.length === 1 ? [arms[0], null] : [arms[0], arms[1]];
  const arm = k < 0 ? from : to;
  const [sx, sy] = arm ? STEP[arm] : [0, 0];
  const out = Math.abs(k) * SPREAD;
  const south = (mask & S) !== 0;
  return { x: sx * out, y: sy * out, hid: !south || Math.abs(sx * out) > BANK };
}

export interface Dug { x: number; y: number; mask: number; down: number }

/** The squad's living figures between their place in the open (at x, y) and the one in the trench. */
export function dugSpots(u: Pick<Unit, 'id' | 'kind' | 'hp' | 'hull' | 'target' | 'cooldown' | 'heals'>, x: number, y: number, time: number, d: Dug): DugSpot[] {
  const n = figures(u);
  const [fx, fy] = [Math.sin(u.hull) * LEAN, -Math.cos(u.hull) * LEAN];
  return figureSpots(u, x, y, time).map((s, i) => {
    const p = standAt(d.mask, i, Math.max(n, Math.min(3, squadSize(u.kind))));
    const mix = (a: number, b: number): number => a + (b - a) * d.down;
    const at = dugAct(u, s.slot, time);
    const laid = fy > 0 && (at.pose === 'aim' || at.pose === 'fire') ? LAID : 0;
    return { slot: s.slot, x: mix(s.x, d.x + p.x + fx), y: mix(s.y, d.y + p.y + fy), sink: at.sink * d.down,
      bank: p.hid && d.down > 0.4 ? d.y + BANK + laid : null, pose: d.down > 0.8 ? at.pose : null };
  });
}

/** A trench cell's joins, from the match. */
function maskAt(m: Pick<Match, 'buildings'>, cx: number, cy: number): number {
  const nb: Neighbours = {};
  for (const b of m.buildings) {
    if (!isLine(b.kind) || b.hp <= 0) continue;
    for (const dir of ['n', 'e', 's', 'w'] as const) if (b.cx === cx + STEP[dir][0] && b.cy === cy + STEP[dir][1]) nb[dir] = b.kind;
  }
  return maskOf(armsOf('trench', nb));
}

/** Every squad down in a trench, or on its way in or out, eased by the match's clock. */
export class DugFigures {
  private readonly shown = new Map<number, Dug>();
  private at = 0;

  update(m: Pick<Match, 'units' | 'buildings' | 'byId' | 'time'>): void {
    const step = Math.max(0, m.time - this.at) / CLIMB;
    this.at = m.time;
    const live = new Set<number>();
    for (const u of m.units) {
      const cell = dugIn(m, u);
      const was = this.shown.get(u.id);
      if (cell && u.inside === 0) this.shown.set(u.id, { x: cell.x, y: cell.y, mask: maskAt(m, cell.cx, cell.cy), down: Math.min(1, (was?.down ?? 0) + step) });
      else if (was && was.down > step) this.shown.set(u.id, { ...was, down: was.down - step });
      else continue;
      live.add(u.id);
    }
    for (const id of this.shown.keys()) if (!live.has(id)) this.shown.delete(id);
  }

  of(id: number): Dug | null {
    return this.shown.get(id) ?? null;
  }

  /** A squad's figures as they stand now, in a trench or not. */
  spots(u: Unit, x: number, y: number, time: number): readonly (FigureSpot | DugSpot)[] {
    const d = this.of(u.id);
    return d ? dugSpots(u, x, y, time, d) : figureSpots(u, x, y, time);
  }
}
