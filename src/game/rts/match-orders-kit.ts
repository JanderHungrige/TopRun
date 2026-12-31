import type { Side } from '../../data/rts/match-kinds';
import { isBuilding, isUnit, type Building, type Match, type Unit } from './match';
import { priceOf, refund } from './match-cost';
import { releasePatch } from './match-economy';

// What every order needs (doc 123): the side's own units and buildings among the ids (not those
// of a cut-off outpost, doc 262), and clearing what a unit was
// doing before it gets a new order.

export function own(m: Match, side: Side, ids: readonly number[]): Unit[] {
  const out: Unit[] = [];
  for (const id of ids) {
    const u = m.byId.get(id);
    if (isUnit(u) && u.side === side && u.hp > 0 && u.inside === 0 && !u.held) out.push(u);
  }
  return out;
}

export function ownBuilding(m: Match, side: Side, id: number): Building | null {
  const b = m.byId.get(id);
  return isBuilding(b) && b.side === side && b.hp > 0 && !b.held ? b : null;
}

/** Clears what a unit was doing: lets go of its patch, pays back a site it never started. */
export function reset(m: Match, u: Unit): void {
  releasePatch(m, u);
  const o = u.order;
  if (o.type === 'build' && o.site === 0 && o.paid) refund(m, u.side, priceOf(o.kind));
  Object.assign(u, { target: 0, chosen: false, back: false, home: false, best: Infinity, stuck: 0, post: null, breach: false, helping: false });
  u.order = { type: 'idle' };
}
