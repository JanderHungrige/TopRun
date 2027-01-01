import { BUILDINGS, UNITS, type BuildingKind, type Side, type UnitKind, type Weapon } from '../../data/rts/match-kinds';
import { BALLISTICS_RANGE, FUSION_POWER, NEEDS, RESEARCH, type Need, type ResearchKind } from '../../data/rts/research';
import { WINTER_KINDS } from '../../data/rts/cold';
import { coldWork } from './cold';
import type { Building, Makeable, Match, Refusal } from './match';
import { canPay, lack, pay, refund, researchPrice } from './match-cost';

// The tech tree at work (docs 134, 136): what is locked, research run in a building, and the effects of the levels on
// weapons, armour and power. Effects are read here, never from the tables directly, wherever they count.

/** Whether a side meets a need: a finished building of the kind stands, or a research level is reached. */
export function meets(m: Match, side: Side, need: Need): boolean {
  if ('building' in need) return m.buildings.some((b) => b.side === side && b.kind === need.building && b.done && b.hp > 0 && !b.held);
  return m.levels[side][need.research] >= need.level;
}

/** Whether the campaign has not unlocked a kind for side 0 yet (doc 173), or it is the winter's and this is none (doc 267); the
 * enemy is never banned. */
export const banned = (m: Match, side: Side, kind: Makeable): boolean =>
  side === 0 && ((m.allowed !== null && !m.allowed.has(kind)) || (m.cold === null && WINTER_KINDS.has(kind as BuildingKind | UnitKind)));

/** Whether a building or unit cannot be made yet: banned, or a prerequisite missing. */
export const locked = (m: Match, side: Side, kind: BuildingKind | UnitKind): boolean => banned(m, side, kind) || missing(m, side, kind) !== null;

/** What a building or unit still needs before it can be made (null = nothing). */
export function missing(m: Match, side: Side, kind: BuildingKind | UnitKind): Need | null {
  const need = NEEDS[kind];
  return need && !meets(m, side, need) ? need : null;
}

const infantry = (kind: UnitKind): boolean => UNITS[kind].side === 0 && !UNITS[kind].vehicle && !UNITS[kind].air;
const vehicle = (kind: UnitKind): boolean => UNITS[kind].side === 0 && UNITS[kind].vehicle;

/** A unit's weapon with its side's research: weapons levels add damage, ballistics adds range to cannons. */
export const weaponOf = (m: Match, side: Side, kind: UnitKind): Weapon => researched(m, side, kind, UNITS[kind].weapon);

/** A unit's second gun (the Stomper's rocket pods, doc 170) with its side's research, if it has one. */
export function podsOf(m: Match, side: Side, kind: UnitKind): Weapon | null {
  const w = UNITS[kind].antiAir;
  return w ? researched(m, side, kind, w) : null;
}

function researched(m: Match, side: Side, kind: UnitKind, w: Weapon): Weapon {
  const lv = m.levels[side];
  const level = infantry(kind) ? lv.infantryWeapons : vehicle(kind) ? lv.vehicleWeapons : 0;
  const damage = level * (w.perLevel ?? 0);
  const range = w.look === 'cannon' && side === 0 ? lv.ballistics * BALLISTICS_RANGE : 0;
  return damage === 0 && range === 0 ? w : { ...w, damage: w.damage + damage, range: w.range + range };
}

/** An armed building's gun with ballistics. */
export function gunOf(m: Match, side: Side, kind: BuildingKind): Weapon | undefined {
  const w = BUILDINGS[kind].weapon;
  if (!w || w.look !== 'cannon' || side !== 0 || m.levels[side].ballistics === 0) return w;
  return { ...w, range: w.range + m.levels[side].ballistics * BALLISTICS_RANGE };
}

/** A unit's armour with its side's research (the commander's armour levels, an enemy family's tier, docs 136, 155). */
export function armourOf(m: Match, side: Side, kind: UnitKind): number {
  const lv = m.levels[side];
  const extra = side === 1 ? lv.evolution + lv.renown + lv.deepfrost : infantry(kind) ? lv.infantryArmour : vehicle(kind) ? lv.vehicleArmour : 0;
  return UNITS[kind].armour + extra;
}

/** The power a building makes or draws (fusion cells strengthen generators). */
export function powerOf(m: Match, side: Side, kind: BuildingKind): number {
  const p = BUILDINGS[kind].power;
  return kind === 'generator' && m.levels[side].fusion > 0 ? p + FUSION_POWER : p;
}

/** Whether another building of the side is researching this already. */
const runningElsewhere = (m: Match, b: Building, kind: ResearchKind): boolean =>
  m.buildings.some((o) => o !== b && o.side === b.side && o.hp > 0 && o.research === kind);

/** Why a building cannot start a research now (null = it can). */
export function researchRefusal(m: Match, b: Building, kind: ResearchKind): Refusal | null {
  const r = RESEARCH[kind];
  const level = m.levels[b.side][kind];
  const step = r.levels[level];
  if (r.at !== b.kind || r.side !== b.side || !b.done || !step) return 'kind';
  if (banned(m, b.side, kind)) return 'locked';
  if (b.research !== null || runningElsewhere(m, b, kind)) return 'queue';
  if (step.needs && !meets(m, b.side, step.needs)) return 'locked';
  const price = researchPrice(kind, level);
  return price ? lack(m, b.side, price) : 'kind';
}

export function startResearch(m: Match, b: Building, kind: ResearchKind): Refusal | null {
  const no = researchRefusal(m, b, kind);
  if (no) return no;
  const level = m.levels[b.side][kind];
  const price = researchPrice(kind, level);
  if (!price || !canPay(m, b.side, price)) return 'cost';
  pay(m, b.side, price);
  [b.research, b.researchLeft] = [kind, RESEARCH[kind].levels[level]?.time ?? 0];
  return null;
}

export function cancelResearch(m: Match, b: Building): void {
  if (b.research === null) return;
  const price = researchPrice(b.research, m.levels[b.side][b.research]);
  if (price) refund(m, b.side, price);
  [b.research, b.researchLeft] = [null, 0];
}

/** A building's research this tick: slowed by short power like training (doc 128). */
export function stepResearch(m: Match, b: Building, dt: number): void {
  if (b.research === null || !b.done) return;
  b.researchLeft -= dt * m.share[b.side] * coldWork(m, b);
  if (b.researchLeft > 0) return;
  const kind = b.research;
  m.levels[b.side][kind] += 1;
  [b.research, b.researchLeft] = [null, 0];
  m.events.push({ type: 'researched', side: b.side, kind, level: m.levels[b.side][kind] });
}

/** How far a research is (0–1), for the panel. */
export function researchDone(m: Match, b: Building): number {
  if (b.research === null) return 0;
  const time = RESEARCH[b.research].levels[m.levels[b.side][b.research]]?.time ?? 1;
  return 1 - b.researchLeft / time;
}
