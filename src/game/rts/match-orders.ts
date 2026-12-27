import { BUILDINGS, BUILDS, canHit, QUEUE_MAX, UNITS, type BuildingKind, type Side, type UnitKind } from '../../data/rts/match-kinds';
import { addBuilding, isBuilding, isPatch, isUnit, targetOf, type Building, type Match, type Refusal, type Unit } from './match';
import { isAir } from './match-combat';
import { canEnter, unload } from './match-defence';
import { releasePatch } from './match-economy';
import { orderGroup } from './match-move';
import { canPlace, LINE_MAX } from './match-sites';

// Orders (docs 123, 129): the only way a player or a brain changes a match. issue() checks an order, applies it and returns
// null, or the reason it was refused. Things of the other side are left alone.

export type Command =
  | { type: 'move'; ids: readonly number[]; x: number; y: number }
  | { type: 'attackMove'; ids: readonly number[]; x: number; y: number }
  | { type: 'attack'; ids: readonly number[]; target: number }
  | { type: 'stop'; ids: readonly number[] }
  | { type: 'gather'; ids: readonly number[]; patch: number }
  | { type: 'build'; id: number; kind: BuildingKind; cx: number; cy: number }
  | { type: 'resume'; ids: readonly number[]; site: number }
  | { type: 'train'; id: number; kind: UnitKind }
  | { type: 'cancel'; id: number }
  | { type: 'rally'; id: number; x: number; y: number; patch: number }
  | { type: 'buildLine'; ids: readonly number[]; kind: BuildingKind; cells: readonly (readonly [number, number])[] }
  | { type: 'enter'; ids: readonly number[]; bunker: number }
  | { type: 'unload'; id: number }
  | { type: 'repair'; ids: readonly number[]; target: number };

function own(m: Match, side: Side, ids: readonly number[]): Unit[] {
  const out: Unit[] = [];
  for (const id of ids) {
    const u = m.byId.get(id);
    if (isUnit(u) && u.side === side && u.hp > 0 && u.inside === 0) out.push(u);
  }
  return out;
}

function ownBuilding(m: Match, side: Side, id: number): Building | null {
  const b = m.byId.get(id);
  return isBuilding(b) && b.side === side && b.hp > 0 ? b : null;
}

/** Clears what a unit was doing: lets go of its patch, pays back a site it never started. */
function reset(m: Match, u: Unit): void {
  releasePatch(m, u);
  const o = u.order;
  if (o.type === 'build' && o.site === 0 && o.paid) m.minerals[u.side] += BUILDINGS[o.kind].cost;
  Object.assign(u, { target: 0, chosen: false, back: false, home: false, best: Infinity, stuck: 0 });
  u.order = { type: 'idle' };
}

function gather(m: Match, units: Unit[], patch: number): Refusal | null {
  const p = m.byId.get(patch);
  if (!isPatch(p)) return 'kind';
  const others = units.filter((u) => !UNITS[u.kind].worker);
  for (const u of units) {
    if (!UNITS[u.kind].worker) continue;
    reset(m, u);
    u.order = { type: 'gather', patch, phase: u.carry > 0 ? 'back' : 'go', t: 0 };
  }
  orderGroup(m, others, p.x, p.y, false);
  return null;
}

function build(m: Match, side: Side, c: Extract<Command, { type: 'build' }>): Refusal | null {
  const [u] = own(m, side, [c.id]);
  if (!u || !UNITS[u.kind].worker || !BUILDS[side].includes(c.kind)) return 'kind';
  if (!canPlace(m, side, c.kind, c.cx, c.cy)) return 'place';
  const cost = BUILDINGS[c.kind].cost;
  if (m.minerals[side] < cost) return 'cost';
  reset(m, u);
  m.minerals[side] -= cost;
  u.order = { type: 'build', kind: c.kind, cx: c.cx, cy: c.cy, site: 0, paid: true };
  return null;
}

function resume(m: Match, units: Unit[], site: number): Refusal | null {
  const b = m.byId.get(site);
  if (!isBuilding(b) || b.done || b.side !== 0) return 'kind';
  for (const u of units) {
    if (u.kind !== 'engineer') continue;
    reset(m, u);
    u.order = { type: 'build', kind: b.kind, cx: b.cx, cy: b.cy, site: b.id, paid: false };
  }
  return null;
}

function train(m: Match, side: Side, id: number, kind: UnitKind): Refusal | null {
  const b = ownBuilding(m, side, id);
  if (!b || !b.done || !BUILDINGS[b.kind].trains.includes(kind)) return 'kind';
  if (b.queue.length >= QUEUE_MAX) return 'queue';
  if (m.minerals[side] < UNITS[kind].cost) return 'cost';
  m.minerals[side] -= UNITS[kind].cost;
  b.queue.push(kind);
  return null;
}

function cancel(m: Match, side: Side, id: number): Refusal | null {
  const b = ownBuilding(m, side, id);
  const kind = b?.queue.pop();
  if (!b || !kind) return 'kind';
  m.minerals[side] += UNITS[kind].cost;
  if (b.queue.length === 0) [b.training, b.waiting] = [false, false];
  return null;
}

function attack(m: Match, units: Unit[], target: number): Refusal | null {
  const t = targetOf(m, target);
  if (!t) return 'kind';
  for (const u of units) {
    if (t.side === u.side || !canHit(UNITS[u.kind].weapon, isAir(t))) continue;
    reset(m, u);
    u.order = { type: 'attack', target };
    [u.target, u.chosen] = [target, true];
  }
  return null;
}

function rally(m: Match, side: Side, c: Extract<Command, { type: 'rally' }>): Refusal | null {
  const b = ownBuilding(m, side, c.id);
  if (!b) return 'kind';
  b.rally = { x: c.x, y: c.y, patch: c.patch };
  return null;
}

/** Puts up sites for a line of fences, walls, sandbags or trenches at once, paid at once, as far as the minerals go;
 * the engineers share them out and go on from one to the next (doc 129). */
function buildLine(m: Match, side: Side, c: Extract<Command, { type: 'buildLine' }>): Refusal | null {
  const workers = own(m, side, c.ids).filter((u) => UNITS[u.kind].worker);
  const s = BUILDINGS[c.kind];
  if (workers.length === 0 || !s.line || !BUILDS[side].includes(c.kind)) return 'kind';
  if (m.minerals[side] < s.cost) return 'cost';
  const sites: Building[] = [];
  for (const [cx, cy] of c.cells.slice(0, LINE_MAX)) {
    if (m.minerals[side] < s.cost || !canPlace(m, side, c.kind, cx, cy)) continue;
    m.minerals[side] -= s.cost;
    sites.push(addBuilding(m, side, c.kind, cx, cy, false));
  }
  if (sites.length === 0) return 'place';
  workers.forEach((u, i) => {
    const b = sites[Math.floor((i * sites.length) / workers.length)] ?? sites[0];
    if (!b) return;
    reset(m, u);
    u.order = { type: 'build', kind: b.kind, cx: b.cx, cy: b.cy, site: b.id, paid: false };
  });
  return null;
}

function enter(m: Match, units: Unit[], bunker: number): Refusal | null {
  const b = m.byId.get(bunker);
  if (!isBuilding(b) || !b.done || !BUILDINGS[b.kind].holds) return 'kind';
  for (const u of units) {
    if (!canEnter(u) || u.side !== b.side) continue;
    reset(m, u);
    u.order = { type: 'enter', bunker };
  }
  return null;
}

function repair(m: Match, units: Unit[], target: number): Refusal | null {
  const b = m.byId.get(target);
  if (!isBuilding(b) || !b.done || b.hp >= BUILDINGS[b.kind].hp) return 'kind';
  for (const u of units) {
    if (u.kind !== 'engineer' || u.side !== b.side) continue;
    reset(m, u);
    u.order = { type: 'repair', target };
  }
  return null;
}

function moveUnits(m: Match, units: Unit[], x: number, y: number, attackMove: boolean): Refusal | null {
  for (const u of units) reset(m, u);
  orderGroup(m, units, x, y, attackMove);
  return null;
}

/** Applies one order for a side; null when it was carried out, else why not. */
export function issue(m: Match, side: Side, c: Command): Refusal | null {
  switch (c.type) {
    case 'move':
      return moveUnits(m, own(m, side, c.ids), c.x, c.y, false);
    case 'attackMove':
      return moveUnits(m, own(m, side, c.ids), c.x, c.y, true);
    case 'attack':
      return attack(m, own(m, side, c.ids), c.target);
    case 'stop':
      for (const u of own(m, side, c.ids)) {
        reset(m, u);
        u.order = { type: 'stop' };
      }
      return null;
    case 'gather':
      return gather(m, own(m, side, c.ids), c.patch);
    case 'build':
      return build(m, side, c);
    case 'resume':
      return resume(m, own(m, side, c.ids), c.site);
    case 'train':
      return train(m, side, c.id, c.kind);
    case 'cancel':
      return cancel(m, side, c.id);
    case 'rally':
      return rally(m, side, c);
    case 'buildLine':
      return buildLine(m, side, c);
    case 'enter':
      return enter(m, own(m, side, c.ids), c.bunker);
    case 'unload': {
      const b = ownBuilding(m, side, c.id);
      if (!b) return 'kind';
      unload(m, b);
      return null;
    }
    case 'repair':
      return repair(m, own(m, side, c.ids), c.target);
    default:
      throw new Error(`unhandled: ${c satisfies never}`);
  }
}
