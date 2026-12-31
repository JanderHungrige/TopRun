import { UNITS, type Side } from '../../data/rts/match-kinds';
import { sees } from './fog';
import type { Match, Unit } from './match-types';
import { inGreen } from './thickets';

// Dust on the horizon (doc 260), pure and for the eyes only: where the ground is dry and open, a column on the march raises
// a plume that is seen over the fog from far off. It says where and roughly how many, not what. Nothing here changes the
// match, so the replay does not know it.

export interface Plume {
  x: number;
  y: number;
  /** How many units march under it. */
  n: number;
}

/** The fewest units that raise dust, how near each other they march, and from how far it is seen (cells). */
export const COLUMN = 4;
const TOGETHER = 7;
export const DUST_SEEN = 26;

const marches = (m: Match, u: Unit, side: Side): boolean =>
  u.side === side && u.hp > 0 && u.inside === 0 && u.order.type === 'move' && !UNITS[u.kind].air && !UNITS[u.kind].worker && !inGreen(m, u);

/** The columns on the march, each round its middle. */
function columns(units: readonly Unit[]): Plume[] {
  const out: Plume[] = [];
  for (const u of units) {
    const g = out.find((p) => Math.hypot(p.x - u.x, p.y - u.y) <= TOGETHER);
    if (!g) {
      out.push({ x: u.x, y: u.y, n: 1 });
      continue;
    }
    [g.x, g.y, g.n] = [(g.x * g.n + u.x) / (g.n + 1), (g.y * g.n + u.y) / (g.n + 1), g.n + 1];
  }
  return out.filter((p) => p.n >= COLUMN);
}

/** The dust the commander sees now: enemy columns in the fog, near enough to something of ours. Only in a windy world. */
export function plumesOf(m: Match): Plume[] {
  if (!m.wind) return [];
  const ours = [...m.units.filter((u) => u.side === 0 && u.hp > 0 && u.inside === 0), ...m.buildings.filter((b) => b.side === 0 && b.hp > 0)];
  return columns(m.units.filter((u) => marches(m, u, 1)))
    .filter((p) => !sees(m, 0, p.x, p.y) && ours.some((o) => Math.hypot(o.x - p.x, o.y - p.y) <= DUST_SEEN));
}
