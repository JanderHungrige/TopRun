import { buildsOf } from '../../data/rts/families';
import { BUILDINGS, builds, gathers, QUEUE_MAX, UNITS, canHit, type BuildingKind, type Side, type UnitKind } from '../../data/rts/match-kinds';
import type { ResearchKind } from '../../data/rts/research';
import { isBuilding, isPatch, isUnit, isVent, isWreck, targetOf, type Match, type Refusal, type Unit } from './match';
import { spotted } from './fog';
import { isAir } from './match-combat';
import { lack, pay, priceOf, refund } from './match-cost';
import { unload } from './match-defence';
import { extractorOn } from './match-fuel';
import { orderGroup } from './match-move';
import { own, ownBuilding, reset } from './match-orders-kit';
import { canPlace } from './match-sites';
import { dugIn, leaveTrench, manTrench } from './trench-duty';
import { locked, weaponOf } from './match-tech';
import { buildLine, enter, repair, research, scrap, stopResearch } from './match-works-orders';
import { reinforce, retreat } from './squad-orders';
import { salvages } from './wrecks';
import { callStorm } from './war-cry';
import { callSnow } from './douse';
import { openRift } from './rifts';
import { fireFlare } from './recon';
import { workBridge } from './bridges';
import { carries, letOut } from './carrier';
import { layMines } from './mines';
import { plantCharge } from './charges';
import { orderBurn } from './burn-order';
import { orderSmoke } from './smoke';
import { burnDown, stokeOrder } from './heat';

// Orders (docs 123, 129, 133, 134): the only way a player or a brain changes a match. issue() checks an order, applies it and returns
// null, or the reason it was refused. Things of the other side are left alone.

export type Command =
  | { type: 'move'; ids: readonly number[]; x: number; y: number }
  | { type: 'attackMove'; ids: readonly number[]; x: number; y: number }
  | { type: 'attack'; ids: readonly number[]; target: number }
  | { type: 'stop'; ids: readonly number[] }
  | { type: 'gather'; ids: readonly number[]; patch: number }
  | { type: 'build'; id: number; kind: BuildingKind; cx: number; cy: number }
  | { type: 'man'; ids: readonly number[]; trench: number }
  | { type: 'climb'; ids: readonly number[] }
  | { type: 'resume'; ids: readonly number[]; site: number }
  | { type: 'train'; id: number; kind: UnitKind }
  | { type: 'cancel'; id: number }
  | { type: 'scrap'; id: number }
  | { type: 'rally'; id: number; x: number; y: number; patch: number }
  | { type: 'unrally'; id: number }
  | { type: 'buildLine'; ids: readonly number[]; kind: BuildingKind; cells: readonly (readonly [number, number])[] }
  | { type: 'enter'; ids: readonly number[]; bunker: number }
  | { type: 'unload'; id: number }
  | { type: 'repair'; ids: readonly number[]; target: number }
  | { type: 'research'; id: number; kind: ResearchKind }
  | { type: 'cancelResearch'; id: number }
  | { type: 'reinforce'; ids: readonly number[] }
  | { type: 'retreat'; ids: readonly number[] }
  | { type: 'storm' }
  | { type: 'snow'; id: number }
  | { type: 'rift'; id: number }
  | { type: 'flare'; ids: number[]; x: number; y: number }
  | { type: 'bridge'; ids: readonly number[]; bridge: number }
  | { type: 'mines'; ids: readonly number[]; x: number; y: number }
  | { type: 'charge'; ids: readonly number[]; target: number }
  | { type: 'burn'; ids: readonly number[]; x: number; y: number }
  | { type: 'smoke'; ids: readonly number[]; x: number; y: number }
  | { type: 'stoke' | 'burnDown'; id: number };

/** Workers mine a patch, pump a vent (one with an extractor of their side on it, doc 133) or loot a wreck (doc 157). */
function gather(m: Match, side: Side, units: Unit[], patch: number): Refusal | null {
  const p = m.byId.get(patch);
  const loot = isWreck(p) && salvages(m, side);
  if (!isPatch(p) && !loot && !(isVent(p) && extractorOn(m, p)?.side === side)) return 'kind';
  const others = units.filter((u) => !gathers(u.kind));
  for (const u of units) {
    if (!gathers(u.kind)) continue;
    reset(m, u);
    u.order = { type: 'gather', patch, phase: u.carry > 0 ? 'back' : 'go', t: 0 };
  }
  orderGroup(m, others, p.x, p.y, false);
  return null;
}

function build(m: Match, side: Side, c: Extract<Command, { type: 'build' }>): Refusal | null {
  const [u] = own(m, side, [c.id]);
  if (!u || !builds(u.kind) || !buildsOf(m, side).includes(c.kind)) return 'kind';
  if (locked(m, side, c.kind)) return 'locked';
  if (!canPlace(m, side, c.kind, c.cx, c.cy)) return 'place';
  const price = priceOf(c.kind);
  const short = lack(m, side, price);
  if (short) return short;
  reset(m, u);
  pay(m, side, price);
  u.order = { type: 'build', kind: c.kind, cx: c.cx, cy: c.cy, site: 0, paid: true };
  return null;
}

function resume(m: Match, units: Unit[], site: number): Refusal | null {
  const b = m.byId.get(site);
  if (!isBuilding(b) || b.done || b.side !== 0) return 'kind';
  for (const u of units) {
    if (!builds(u.kind)) continue;
    reset(m, u);
    u.order = { type: 'build', kind: b.kind, cx: b.cx, cy: b.cy, site: b.id, paid: false };
  }
  return null;
}

function train(m: Match, side: Side, id: number, kind: UnitKind): Refusal | null {
  const b = ownBuilding(m, side, id);
  if (!b || !b.done || !BUILDINGS[b.kind].trains.includes(kind)) return 'kind';
  if (b.queue.length >= QUEUE_MAX) return 'queue';
  if (locked(m, side, kind)) return 'locked';
  const short = lack(m, side, priceOf(kind));
  if (short) return short;
  pay(m, side, priceOf(kind));
  b.queue.push(kind);
  return null;
}

function cancel(m: Match, side: Side, id: number): Refusal | null {
  const b = ownBuilding(m, side, id);
  const kind = b?.queue.pop();
  if (!b || !kind) return 'kind';
  refund(m, side, priceOf(kind));
  if (b.queue.length === 0) [b.training, b.waiting] = [false, false];
  return null;
}

/** An attack on a building, or on a unit the side sees (doc 139). */
function attack(m: Match, side: Side, units: Unit[], target: number): Refusal | null {
  const t = targetOf(m, target);
  if (!t || (t.cat === 'unit' && (!spotted(m, side, t.x, t.y) || (t.hidden && t.side !== side)))) return 'kind'; // doc 169
  const unarmed = units.filter((u) => UNITS[u.kind].weapon.hits === 'none');
  for (const u of units) {
    if (t.side === u.side || !canHit(weaponOf(m, u.side, u.kind), isAir(t))) continue;
    reset(m, u);
    u.order = { type: 'attack', target };
    [u.target, u.chosen] = [target, true];
  }
  if (unarmed.length > 0) moveUnits(m, unarmed, t.x, t.y, false); // medics follow the attack (doc 168)
  return null;
}

function rally(m: Match, side: Side, c: Extract<Command, { type: 'rally' }>): Refusal | null {
  const b = ownBuilding(m, side, c.id);
  if (!b) return 'kind';
  b.rally = { x: c.x, y: c.y, patch: c.patch };
  return null;
}

/** Its troops stay where they come out again (doc 258). */
function unrally(m: Match, side: Side, id: number): Refusal | null {
  const b = ownBuilding(m, side, id);
  if (!b) return 'kind';
  b.rally = null;
  return null;
}

function moveUnits(m: Match, units: Unit[], x: number, y: number, attackMove: boolean): Refusal | null {
  for (const u of units) reset(m, u);
  orderGroup(m, units, x, y, attackMove);
  return null;
}

/** Everyone holds where they stand; who is down in a trench stays there. */
function stop(m: Match, units: readonly Unit[]): null {
  for (const u of units) {
    const cell = dugIn(m, u);
    reset(m, u);
    u.order = cell ? { type: 'man', trench: cell.id } : { type: 'stop' };
  }
  return null;
}

function unloadAt(m: Match, side: Side, id: number): Refusal | null {
  const c = m.byId.get(id);
  if (isUnit(c) && c.side === side && carries(c) > 0) return letOut(m, c) ? null : 'land'; // a carrier, a helicopter (docs 189, 193)
  const b = ownBuilding(m, side, id);
  if (!b) return 'kind';
  unload(m, b);
  return null;
}

/** A caller opens a rift (doc 163). */
function riftAt(m: Match, side: Side, id: number): Refusal | null {
  const u = m.byId.get(id);
  return isUnit(u) && u.hp > 0 ? openRift(m, side, u) : 'kind';
}

/** The orders of one role or family: sites, repairs, squads, trenches, the war cry, rifts, flares, bridges, mines, charges, burning, the winter's fires. */
type Special = Extract<Command, { type: 'resume' | 'unrally' | 'rally' | 'repair' | 'man' | 'climb' | 'reinforce' | 'retreat' | 'storm' | 'snow' | 'rift' | 'flare' | 'bridge' | 'mines' | 'charge' | 'burn' | 'smoke' | 'stoke' | 'burnDown' }>;

function special(m: Match, side: Side, c: Special): Refusal | null {
  switch (c.type) {
    case 'rally':
      return rally(m, side, c);
    case 'unrally':
      return unrally(m, side, c.id);
    case 'resume':
      return resume(m, own(m, side, c.ids), c.site);
    case 'repair':
      return repair(m, own(m, side, c.ids), c.target);
    case 'man':
      return manTrench(m, own(m, side, c.ids), c.trench);
    case 'climb':
      return leaveTrench(m, own(m, side, c.ids));
    case 'reinforce':
      return reinforce(m, side, c.ids);
    case 'retreat':
      return retreat(m, side, c.ids);
    case 'storm':
      return callStorm(m, side);
    case 'snow':
      return callSnow(m, side, c.id);
    case 'rift':
      return riftAt(m, side, c.id);
    case 'flare':
      return fireFlare(m, side, c.ids, c.x, c.y);
    case 'bridge':
      return workBridge(m, side, own(m, side, c.ids), c.bridge);
    case 'mines':
      return layMines(m, side, own(m, side, c.ids), c.x, c.y);
    case 'charge':
      return plantCharge(m, side, own(m, side, c.ids), c.target);
    case 'burn':
      return orderBurn(m, side, own(m, side, c.ids), c.x, c.y);
    case 'smoke':
      return orderSmoke(m, side, c.ids, c.x, c.y);
    case 'stoke':
      return stokeOrder(m, side, c.id);
    case 'burnDown':
      return burnDown(m, side, c.id);
    default:
      throw new Error(`unhandled: ${c satisfies never}`);
  }
}

/** A command aimed at a spot beyond the map's edge (the land is drawn on there, doc 254) goes to the nearest cell inside. */
function onMap(m: Match, c: Command): Command {
  if (!('x' in c)) return c;
  const inside = (v: number): number => Math.max(0.5, Math.min(m.cells - 0.5, v));
  return { ...c, x: inside(c.x), y: inside(c.y) };
}

/** Applies one order for a side; null when it was carried out, else why not. */
export function issue(m: Match, side: Side, c: Command): Refusal | null {
  return carryOut(m, side, onMap(m, c));
}

function carryOut(m: Match, side: Side, c: Command): Refusal | null {
  switch (c.type) {
    case 'move':
      return moveUnits(m, own(m, side, c.ids), c.x, c.y, false);
    case 'attackMove':
      return moveUnits(m, own(m, side, c.ids), c.x, c.y, true);
    case 'attack':
      return attack(m, side, own(m, side, c.ids), c.target);
    case 'stop':
      return stop(m, own(m, side, c.ids));
    case 'gather':
      return gather(m, side, own(m, side, c.ids), c.patch);
    case 'build':
      return build(m, side, c);
    case 'train':
      return train(m, side, c.id, c.kind);
    case 'cancel':
      return cancel(m, side, c.id);
    case 'scrap':
      return scrap(m, side, c.id);
    case 'buildLine':
      return buildLine(m, side, c.ids, c.kind, c.cells);
    case 'enter':
      return enter(m, own(m, side, c.ids), c.bunker);
    case 'unload':
      return unloadAt(m, side, c.id);
    case 'research':
      return research(m, side, c.id, c.kind);
    case 'cancelResearch':
      return stopResearch(m, side, c.id);
    default: // the rest are special()'s, which is exhaustive
      return special(m, side, c);
  }
}
