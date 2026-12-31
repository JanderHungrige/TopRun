import { BUILDINGS, UNITS } from '../../data/rts/match-kinds';
import { addUnit, type Building, type Match, type Unit } from './match';
import { spawnSpot } from './match-sites';
import { mineBuilding } from './allies';

// The renewal gate (doc 163): a fallen Steward fighter waits in the nearest gate with a free pod and steps out again
// after 20 s + 5 s for each supply it draws, whole and without its rank. The gate destroyed, the waiting are lost.

export const RENEW_BASE = 20;
export const RENEW_PER_SUPPLY = 5;

export const renewTime = (u: Pick<Unit, 'kind'>): number => RENEW_BASE + RENEW_PER_SUPPLY * UNITS[u.kind].supply;

/** A dying unit: into the nearest finished gate of its side with a free pod, if there is one. */
export function intoGate(m: Match, u: Unit): void {
  if (UNITS[u.kind].worker) return;
  let best: Building | null = null;
  let bestD = Infinity;
  for (const b of m.buildings) {
    const room = BUILDINGS[b.kind].pods ?? 0;
    if (b.side !== u.side || !b.done || b.hp <= 0 || b.pods.length >= room) continue;
    const d = Math.hypot(b.x - u.x, b.y - u.y);
    if (d < bestD) [best, bestD] = [b, d];
  }
  best?.pods.push({ kind: u.kind, left: renewTime(u) });
}

/** A gate's pods count down while it stands; a renewed unit steps out beside it. */
function stepGate(m: Match, b: Building, dt: number): void {
  for (const p of b.pods) p.left -= dt;
  while (b.pods[0] && b.pods[0].left <= 0) {
    const p = b.pods.shift();
    if (!p) break;
    const at = spawnSpot(m, b, { x: b.x, y: b.y + b.size });
    addUnit(m, b.side, p.kind, at.x, at.y);
    m.events.push({ type: 'renewed', side: b.side, kind: p.kind, x: at.x, y: at.y });
  }
}

/** Every gate's tick. */
export function stepRenewal(m: Match, dt: number): void {
  for (const b of m.buildings) if (b.pods.length > 0 && b.hp > 0) stepGate(m, b, dt);
}

/** A gate destroyed: its waiting are lost. */
export function gateFell(m: Match, b: Building): void {
  if (b.pods.length === 0) return;
  m.events.push({ type: 'podsLost', side: b.side, x: b.x, y: b.y, n: b.pods.length });
  b.pods = [];
}

/** The supply the pods of a side's gates hold (they are coming back, doc 128). */
export function podSupply(m: Match, side: number): number {
  let n = 0;
  for (const b of m.buildings) if (b.side === side && mineBuilding(m, side, b.kind)) for (const p of b.pods) n += UNITS[p.kind].supply;
  return n;
}
