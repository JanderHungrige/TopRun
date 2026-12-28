import { builds, UNITS, type Side } from '../../data/rts/match-kinds';
import type { CellRect } from '../../data/rts/match-map';
import type { Match, Order, Refusal, Unit } from './match';
import { steerTo } from './match-move';
import type { BridgeState } from './terrain-types';

// Bridges (doc 185): the commander's pioneers set charges on a standing bridge (4 s), the fuse burns 3 s and the bridge
// falls with every ground unit on it; on a fallen one they pay 150 minerals and work 20 s to raise it again. Fords and
// the long way round keep every map connected.

export const BLOW_WORK = 4;
export const FUSE = 3;
export const MEND_COST = 150;
export const MEND_WORK = 20;
/** How near its end a team must stand to work on a bridge. */
const AT_END = 0.8;

const inRect = ([x0, y0, x1, y1]: CellRect, x: number, y: number): boolean =>
  Math.floor(x) >= x0 && Math.floor(x) <= x1 && Math.floor(y) >= y0 && Math.floor(y) <= y1;

/** The spots just off a bridge's two ends where a team works. */
export function bridgeEnds(b: Pick<BridgeState, 'rect' | 'along'>): [number, number][] {
  const [x0, y0, x1, y1] = b.rect;
  const [mx, my] = [(x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2];
  return b.along === 'ns' ? [[mx, y0 - 0.6], [mx, y1 + 1.6]] : [[x0 - 0.6, my], [x1 + 1.6, my]];
}

/** The bridge whose cells come nearest a world point, within `reach` cells (−1: none). */
export function bridgeNear(m: Match, x: number, y: number, reach = 2): number {
  let best = -1;
  let bestD = reach;
  m.ground.bridges.forEach((b, i) => {
    const [x0, y0, x1, y1] = b.rect;
    const d = Math.hypot(x - Math.max(x0, Math.min(x1 + 1, x)), y - Math.max(y0, Math.min(y1 + 1, y)));
    if (d <= bestD) [best, bestD] = [i, d];
  });
  return best;
}

/** The bridge command: the side's pioneers among `units` go to blow bridge `i` (standing) or raise it (fallen). */
export function workBridge(m: Match, side: Side, units: readonly Unit[], i: number): Refusal | null {
  const b = m.ground.bridges[i];
  const teams = units.filter((u) => u.side === side && builds(u.kind));
  if (!b || teams.length === 0 || (b.up && b.fuse > 0)) return 'kind';
  if (!b.up && !b.paid && m.minerals[side] < MEND_COST) return 'cost';
  for (const u of teams) Object.assign(u, { order: { type: 'bridge', bridge: i }, target: 0, chosen: false });
  return null;
}

function regrid(m: Match, b: BridgeState): void {
  const [x0, y0, x1, y1] = b.rect;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.grid.blocked[y * m.cells + x] = b.up ? 0 : 1;
  m.fields.clear();
  m.paths = [];
}

const middle = (b: BridgeState): [number, number] => [(b.rect[0] + b.rect[2] + 1) / 2, (b.rect[1] + b.rect[3] + 1) / 2];

function fall(m: Match, b: BridgeState, side: Side): void {
  Object.assign(b, { up: false, fuse: 0, work: 0, paid: false });
  for (const u of m.units) if (u.hp > 0 && u.inside === 0 && !UNITS[u.kind].air && inRect(b.rect, u.x, u.y)) u.hp = 0;
  regrid(m, b);
  const [x, y] = middle(b);
  m.events.push({ type: 'bridge', side, x, y, up: false });
}

function raise(m: Match, b: BridgeState, i: number, side: Side): void {
  Object.assign(b, { up: true, work: 0, paid: false });
  regrid(m, b);
  for (const u of m.units) if (u.order.type === 'bridge' && u.order.bridge === i) u.order = { type: 'idle' };
  const [x, y] = middle(b);
  m.events.push({ type: 'bridge', side, x, y, up: true });
}

/** A pioneer team's bridge work: to the nearer end, then setting charges or building. */
export function stepBridgeWork(m: Match, u: Unit, o: Extract<Order, { type: 'bridge' }>, dt: number): void {
  const b = m.ground.bridges[o.bridge];
  if (!b || (b.up && b.fuse > 0)) return void (u.order = { type: 'idle' });
  const ends = bridgeEnds(b).sort((p, q) => Math.hypot(p[0] - u.x, p[1] - u.y) - Math.hypot(q[0] - u.x, q[1] - u.y));
  const [ex, ey] = ends[0] ?? [u.x, u.y];
  if (Math.hypot(ex - u.x, ey - u.y) > AT_END) return steerTo(m, u, ex, ey, dt, 0.3);
  if (b.up) {
    b.work += dt;
    if (b.work >= BLOW_WORK) Object.assign(b, { fuse: FUSE, work: 0 });
    if (b.fuse > 0) u.order = { type: 'idle' };
    return;
  }
  if (!b.paid) {
    if (m.minerals[u.side] < MEND_COST) {
      m.events.push({ type: 'refused', side: u.side, reason: 'cost' });
      return void (u.order = { type: 'idle' });
    }
    m.minerals[u.side] -= MEND_COST;
    b.paid = true;
  }
  b.work += dt;
  if (b.work >= MEND_WORK) raise(m, b, o.bridge, u.side);
}

/** Burning fuses, and the seconds left of each reveal (doc 184). */
export function stepGround(m: Match, dt: number): void {
  for (const b of m.ground.bridges) {
    if (b.fuse <= 0) continue;
    b.fuse -= dt;
    if (b.fuse <= 0) fall(m, b, 0);
  }
  if (m.ground.reveals.length === 0) return;
  for (const r of m.ground.reveals) r.t -= dt;
  m.ground.reveals = m.ground.reveals.filter((r) => r.t > 0);
}
