import { FAMILY, mainKind } from '../../data/rts/families';
import { BUILDINGS, UNITS } from '../../data/rts/match-kinds';
import { updateVision, VISION_EVERY } from './fog';
import { DT, setCells, type Brain, type Match, type Unit } from './match';
import { stepCombat } from './match-combat';
import { refreshCover, stepArmed, stepEnter, stepInside, unload } from './match-defence';
import { releasePatch, stepBuild, stepBuilding, stepGather } from './match-economy';
import { driveGroup, eject, keepSlot, restTurret, separate } from './match-move';
import { watchPower } from './match-power';
import { stepRepair } from './match-works';
import { stepMan } from './trench-duty';
import { stepRefill, stepRetreat } from './squad-orders';
import { Buckets } from './spatial';
import { wreckOfBuilding, wreckOfUnit } from './wrecks';
import { cryOnDeath, stepCry, stepFear } from './war-cry';
import { hewn } from './ice-coat';
import { stepShields } from './shields';
import { stepGlow } from './glow';
import { stepRifts } from './rifts';
import { gateFell, intoGate, stepRenewal } from './renewal';
import { stepRoles } from './roles';
import { stepPods } from './stomper';
import { stepBridgeWork, stepGround } from './bridges';
import { carries, carrierOf, dropRiders, ride } from './carrier';
import { stepLay, stepMines } from './mines';
import { stepCharge, stepCharges } from './charges';
import { stepDrums } from './drums';
import { stepSnares } from './snares';
import { stepFires } from './thickets';
import { stepBurn } from './burn-order';
import { stepSmoke, stepSmokeOrder } from './smoke';
import { stepWind } from './wind';
import { stepCold } from './cold';
import { fellInWinter } from './heat';
import { inHole } from './ice';
import { stepCalls } from './retarget';
import { anyone, enemyMains, turnOf, turnOfBuilding, turnOfUnit, useCamp } from './allies';
import { stepOutpost } from './outpost';
import { scrapBack } from './doctrine';
import { noteFallen, noteRazed, stepReport } from './field-report';

/** Ticks between the glow's and the shields' steps (doc 162): once a second. */
export const GLOW_EVERY = 20;

// One tick of a match (docs 123, 128, 129, 139, 152, 157, 161, 162): what each side sees is worked out, power is counted,
// the Stewards' glow and shields step once a second, buildings train, grow and shoot, units fight or follow their orders, push apart, the dead are buried (a bunker lets its men out,
// metal leaves wrecks, a fallen Steward waits in a renewal gate), and the match is judged; the Stewards' rifts open and
// close and their gates renew (doc 163).

const buckets = new WeakMap<Match, Buckets>();

function bucketsOf(m: Match): Buckets {
  let b = buckets.get(m);
  if (!b) buckets.set(m, (b = new Buckets(m.cells)));
  return b;
}

function stepUnit(m: Match, u: Unit, b: Buckets): void {
  stepRefill(m, u, DT);
  if (u.fear > 0) return stepFear(m, u, DT);
  if (u.inside !== 0) return carrierOf(m, u) ? undefined : stepInside(m, u, DT, b); // a rider only rides (doc 189)
  if (UNITS[u.kind].antiAir) stepPods(m, u, DT, b); // the Stomper's rocket pods (doc 170)
  if (stepCombat(m, u, DT, b)) return;
  restTurret(u, DT);
  const o = u.order;
  switch (o.type) {
    case 'idle':
    case 'stop':
      return keepSlot(m, u, DT);
    case 'attack':
      u.order = { type: 'idle' };
      return;
    case 'move':
      if (driveGroup(m, u, o.group, DT)) {
        Object.assign(u, { home: true, back: false });
        u.order = { type: 'idle' };
      }
      return;
    case 'gather':
      return stepGather(m, u, o, DT);
    case 'build':
      return stepBuild(m, u, o, DT);
    case 'man':
      return stepMan(m, u, o, DT);
    case 'enter':
      return stepEnter(m, u, o, DT);
    case 'repair':
      return stepRepair(m, u, o, DT);
    case 'retreat':
      return stepRetreat(m, u, o, DT);
    case 'bridge':
      return stepBridgeWork(m, u, o, DT);
    case 'mines':
      return stepLay(m, u, o, DT);
    case 'charge':
      return stepCharge(m, u, o, DT);
    case 'burn':
      return stepBurn(m, u, o, DT);
    case 'smoke':
      return stepSmokeOrder(m, u, o, DT);
    default:
      throw new Error(`unhandled: ${o satisfies never}`);
  }
}

/** The news of an allied camp's fall while the other stands (doc 261). */
function tellFall(m: Match): void {
  if (m.camps.length === 0) return;
  for (const c of m.camps) {
    const mains = m.buildings.filter((b) => b.side === 1 && b.kind === FAMILY[c.family].main);
    const last = mains.find((b) => b.hp <= 0);
    if (last && mains.every((b) => b.hp <= 0) && enemyMains(m).length > 0) m.events.push({ type: 'campFell', side: 1, family: c.family, x: last.x, y: last.y });
  }
}

function bury(m: Match): void {
  for (const u of m.units) if (u.hp <= 0 && carries(u) > 0) dropRiders(m, u); // first, so a rider that falls is buried
  if (m.units.some((u) => u.hp <= 0)) {
    for (const u of m.units) {
      if (u.hp > 0) continue;
      releasePatch(m, u);
      if (!inHole(m, u.x, u.y)) {
        wreckOfUnit(m, u);
        fellInWinter(m, u);
      }
      cryOnDeath(m, u);
      intoGate(m, u);
      m.byId.delete(u.id);
      m.stats.lost[u.side] += 1;
      noteFallen(m, u);
      scrapBack(m, u);
      m.events.push({ type: 'death', side: u.side, kind: u.kind, x: u.x, y: u.y, building: false, size: 0, held: u.held });
    }
    m.units = m.units.filter((u) => u.hp > 0);
  }
  if (!m.buildings.some((b) => b.hp <= 0)) return;
  tellFall(m);
  let cover = false;
  for (const b of m.buildings) {
    if (b.hp > 0) continue;
    const s = BUILDINGS[b.kind];
    if (s.holds) unload(m, b);
    if (s.solid && !s.onVent) setCells(m, b.cx, b.cy, b.size, false); // a vent stays blocked under its extractor
    cover ||= s.cover !== undefined;
    turnOfBuilding(m, b.side, b.kind);
    if (!b.burnt) wreckOfBuilding(m, b);
    fellInWinter(m, b);
    noteRazed(m, b);
    cryOnDeath(m, b);
    gateFell(m, b);
    m.byId.delete(b.id);
    m.events.push({ type: 'death', side: b.side, kind: b.kind, x: b.x, y: b.y, building: true, size: b.size, held: b.held, burnt: b.burnt });
  }
  m.buildings = m.buildings.filter((b) => b.hp > 0);
  if (cover) refreshCover(m);
}

/** The commander's HQ stands (one still held out by the outpost does not count, doc 262). */
const stands = (m: Match): boolean => m.buildings.some((b) => b.side === 0 && b.kind === mainKind(m, 0) && !b.held);

function judge(m: Match): void {
  if (!stands(m)) m.result = 'lost';
  else if (!m.byGoals && enemyMains(m).length === 0) m.result = 'won';
}

/** Forgets group moves no unit follows any more. */
function tidy(m: Match): void {
  const live = new Set<number>();
  for (const u of m.units) if (u.order.type === 'move' || u.order.type === 'retreat') live.add(u.order.group);
  for (const g of [...m.groups.keys()]) if (!live.has(g)) m.groups.delete(g);
}

/** Every building, then every unit, each in its own camp's turn (doc 261). */
function stepAll(m: Match, b: ReturnType<typeof bucketsOf>): void {
  for (const bd of m.buildings) {
    turnOfBuilding(m, bd.side, bd.kind);
    stepBuilding(m, bd, DT);
    stepArmed(m, bd, DT, b);
  }
  for (const u of m.units) {
    if (u.hp <= 0) continue;
    turnOfUnit(m, u.side, u.kind);
    stepUnit(m, u, b);
  }
}

/** Advances the match by one tick (DT seconds); nothing happens once it is decided. */
export function stepMatch(m: Match): void {
  if (m.result) return;
  m.tick += 1;
  m.time += DT;
  for (const u of m.units) {
    [u.px, u.py] = [u.x, u.y];
    u.moving = false;
  }
  if ((m.tick - 1) % VISION_EVERY === 0) updateVision(m);
  watchPower(m);
  const glowing = anyone(m, 'glows');
  if (glowing) turnOf(m, 'steward');
  if (m.tick % GLOW_EVERY === 0) {
    if (glowing) stepGlow(m);
    if (glowing || m.units.some(hewn)) stepShields(m);
  }
  const b = bucketsOf(m);
  b.fill(m.units);
  stepCalls(m);
  stepCry(m, b);
  stepDrums(m);
  stepSnares(m, DT);
  if (glowing) {
    stepRifts(m, DT);
    stepRenewal(m, DT);
  }
  stepAll(m, b);
  stepRoles(m);
  stepGround(m, DT);
  stepWind(m, DT);
  stepCold(m, DT);
  stepSmoke(m, DT);
  stepFires(m, DT);
  b.fill(m.units);
  separate(m, b);
  eject(m);
  ride(m);
  stepMines(m); // after every unit has moved (doc 195)
  stepCharges(m, DT);
  stepOutpost(m);
  bury(m);
  useCamp(m, 0);
  judge(m);
  stepReport(m);
  if (m.tick % 100 === 0) tidy(m);
}

/** Starts the tick with no events, lets each brain give its orders, then steps. */
export function tickMatch(m: Match, brains: readonly Brain[]): void {
  m.events.length = 0;
  for (const brain of brains) brain(m);
  stepMatch(m);
}
