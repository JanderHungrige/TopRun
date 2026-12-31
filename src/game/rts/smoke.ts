import { UNITS, type Side } from '../../data/rts/match-kinds';
import { angleOf } from './facing';
import { isUnit, type Match, type Refusal, type Unit } from './match';
import { steerTo } from './match-move';
import { weaponOf } from './match-tech';
import type { SmokeOrder } from './raid-types';
import { WIND_DIRS } from './wind';

// Smoke shells (doc 260), pure: once researched, a mortar team or an artillery piece fires a shell that lays a cloud. It
// hides every ground unit in it, of both sides (veil.ts), drifts with the wind and thins out.

export const SMOKE_LIFE = 16;
export const SMOKE_EVERY = 25;
/** How far into its range a gun closes before it fires. */
const REACH = 0.95;
/** Cells a second a cloud drifts, by the wind's force. */
const DRIFT: readonly number[] = [0, 0.35, 0.6];
const DIAGONAL = 0.7071067811865476;

/** A cloud: whose shell, where, and the seconds it has left. */
export interface Smoke {
  side: Side;
  x: number;
  y: number;
  left: number;
}

/** The side's guns among `ids` that can fire smoke at all. */
const guns = (m: Match, side: Side, ids: readonly number[]): Unit[] =>
  ids.map((id) => m.byId.get(id)).filter((u): u is Unit =>
    isUnit(u) && u.side === side && u.hp > 0 && u.inside === 0 && UNITS[u.kind].smokes === true);

/** Whether a side may fire smoke: researched, and a gun that can among the units. */
export const canSmoke = (m: Match, side: Side, ids: readonly number[]): boolean =>
  m.levels[side].smoke > 0 && guns(m, side, ids).length > 0;

/** The seconds until the next smoke shell of the readiest gun among `ids` (0: ready), or null without one. */
export function smokeWait(m: Match, side: Side, ids: readonly number[]): number | null {
  const all = guns(m, side, ids);
  return all.length === 0 ? null : Math.max(0, Math.min(...all.map((u) => u.charge)));
}

/** The SMOKE command: the ready gun nearest to the point takes the order; one shell a command. */
export function orderSmoke(m: Match, side: Side, ids: readonly number[], x: number, y: number): Refusal | null {
  if (!canSmoke(m, side, ids)) return 'kind';
  const far = (u: Unit): number => Math.hypot(u.x - x, u.y - y);
  const ready = guns(m, side, ids).filter((u) => u.charge <= 0 && u.order.type !== 'smoke').sort((a, b) => far(a) - far(b))[0];
  if (!ready) return 'wait';
  Object.assign(ready, { order: { type: 'smoke', x, y }, target: 0, chosen: false });
  return null;
}

/** A gun on a SMOKE order: into range, one shell, then it stands. */
export function stepSmokeOrder(m: Match, u: Unit, o: SmokeOrder, dt: number): void {
  const w = weaponOf(m, u.side, u.kind);
  if (Math.hypot(o.x - u.x, o.y - u.y) > w.range * REACH) return steerTo(m, u, o.x, o.y, dt);
  const aim = angleOf(o.x - u.x, o.y - u.y);
  if (UNITS[u.kind].vehicle) u.turret = aim;
  else u.hull = aim;
  if (u.cooldown > 0) return;
  [u.cooldown, u.charge, u.order] = [w.cooldown, SMOKE_EVERY, { type: 'idle' }];
  m.smokes.push({ side: u.side, x: o.x, y: o.y, left: SMOKE_LIFE });
  m.events.push({ type: 'smoke', side: u.side, x0: u.x, y0: u.y, x: o.x, y: o.y });
}

/** One tick of the clouds: they drift with the wind and thin out. */
export function stepSmoke(m: Match, dt: number): void {
  if (m.smokes.length === 0) return;
  const [dx, dy] = WIND_DIRS[m.wind?.dir ?? 0] ?? [0, 0];
  const step = (DRIFT[m.wind?.force ?? 0] ?? 0) * dt * (dx !== 0 && dy !== 0 ? DIAGONAL : 1);
  for (const s of m.smokes) [s.x, s.y, s.left] = [s.x + dx * step, s.y + dy * step, s.left - dt];
  m.smokes = m.smokes.filter((s) => s.left > 0);
}
