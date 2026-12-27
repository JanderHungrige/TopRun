import { MAIN, type Side } from '../../data/rts/match-kinds';
import { DT, setCells, type Brain, type Match, type Unit } from './match';
import { stepCombat } from './match-combat';
import { releasePatch, stepBuild, stepBuilding, stepGather } from './match-economy';
import { driveGroup, eject, keepSlot, restTurret, separate } from './match-move';
import { Buckets } from './spatial';

// One tick of a match (doc 123): buildings train and grow, units fight or follow their orders, push apart, the dead
// are buried, and the match is judged.

const buckets = new WeakMap<Match, Buckets>();

function bucketsOf(m: Match): Buckets {
  let b = buckets.get(m);
  if (!b) buckets.set(m, (b = new Buckets(m.cells)));
  return b;
}

function stepUnit(m: Match, u: Unit, b: Buckets): void {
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
    default:
      throw new Error(`unhandled: ${o satisfies never}`);
  }
}

function bury(m: Match): void {
  if (m.units.some((u) => u.hp <= 0)) {
    for (const u of m.units) {
      if (u.hp > 0) continue;
      releasePatch(m, u);
      m.byId.delete(u.id);
      m.stats.lost[u.side] += 1;
      m.events.push({ type: 'death', side: u.side, kind: u.kind, x: u.x, y: u.y, building: false });
    }
    m.units = m.units.filter((u) => u.hp > 0);
  }
  if (!m.buildings.some((b) => b.hp <= 0)) return;
  for (const b of m.buildings) {
    if (b.hp > 0) continue;
    setCells(m, b.cx, b.cy, b.size, false);
    m.byId.delete(b.id);
    m.events.push({ type: 'death', side: b.side, kind: b.kind, x: b.x, y: b.y, building: true });
  }
  m.buildings = m.buildings.filter((b) => b.hp > 0);
}

const stands = (m: Match, side: Side): boolean => m.buildings.some((b) => b.side === side && b.kind === MAIN[side]);

function judge(m: Match): void {
  if (!stands(m, 0)) m.result = 'lost';
  else if (!stands(m, 1)) m.result = 'won';
}

/** Forgets group moves no unit follows any more. */
function tidy(m: Match): void {
  const live = new Set<number>();
  for (const u of m.units) if (u.order.type === 'move') live.add(u.order.group);
  for (const g of [...m.groups.keys()]) if (!live.has(g)) m.groups.delete(g);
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
  const b = bucketsOf(m);
  b.fill(m.units);
  for (const bd of m.buildings) stepBuilding(m, bd, DT);
  for (const u of m.units) if (u.hp > 0) stepUnit(m, u, b);
  b.fill(m.units);
  separate(m, b);
  eject(m);
  bury(m);
  judge(m);
  if (m.tick % 100 === 0) tidy(m);
}

/** Starts the tick with no events, lets each brain give its orders, then steps. */
export function tickMatch(m: Match, brains: readonly Brain[]): void {
  m.events.length = 0;
  for (const brain of brains) brain(m);
  stepMatch(m);
}
