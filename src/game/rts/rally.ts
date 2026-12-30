import { BUILDINGS, gathers } from '../../data/rts/match-kinds';
import { isBuilding, isPatch, isVent, type Building, type Match, type Unit } from './match';
import { canEnter } from './match-defence';
import { thingAt } from './match-intent';
import { orderGroup } from './match-move';
import { manTrench } from './trench-duty';
import type { Side } from '../../data/rts/match-kinds';

// Rally points (docs 127, 258), pure: where the troops of a building go when they are ready. On minerals or a vent the
// crawlers start to work, in a trench the infantry gets down, at a bunker it goes in while there is room; everybody
// else, and everybody on open ground, walks to the point.

/** Whether a building sends its troops to a rally point: it is done and trains somebody. */
export const rallies = (b: Building): boolean => b.done && BUILDINGS[b.kind].trains.length > 0;

/** The buildings a rally order is for: this one, or with `all` every one of its kind. */
export const ralliesOf = (m: Match, b: Building, all: boolean): Building[] =>
  all ? m.buildings.filter((x) => x.side === b.side && x.kind === b.kind && x.hp > 0 && rallies(x)) : [b];

/** What lies under a rally point that the troops do something at (0: open ground). */
export function rallyThing(m: Match, side: Side, x: number, y: number): number {
  const hit = thingAt(m, x, y);
  if (hit?.cat === 'patch' || hit?.cat === 'vent') return hit.id;
  if (hit?.cat !== 'building' || hit.side !== side || !hit.done) return 0;
  return hit.kind === 'trench' || BUILDINGS[hit.kind].holds ? hit.id : 0;
}

/** Sends a unit fresh out of `b` to the building's rally point. */
export function toRally(m: Match, b: Building, u: Unit, walks: boolean): void {
  const r = b.rally;
  if (!r) return;
  const p = r.patch ? m.byId.get(r.patch) : undefined;
  if (gathers(u.kind) && (isPatch(p) || isVent(p))) {
    u.order = { type: 'gather', patch: p.id, phase: 'go', t: 0 };
    return;
  }
  if (!walks) return;
  if (isBuilding(p) && p.side === b.side && p.hp > 0 && canEnter(u)) {
    if (p.kind === 'trench') return void manTrench(m, [u], p.id);
    u.order = { type: 'enter', bunker: p.id };
    return;
  }
  orderGroup(m, [u], r.x, r.y, false);
}
