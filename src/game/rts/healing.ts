import { healPace } from './doctrine';
import { infantry, UNITS } from '../../data/rts/match-kinds';
import type { Match, Unit } from './match';
import { orderGroup } from './match-move';
import { edgeDist } from './match-sites';
import { figures, isSquad, squadSize } from './squads';

// Medics (doc 168), pure: a healer heals the own infantry near it that is worst off, a squad short of figures more slowly
// (a fallen figure comes back bit by bit), and an idle healer walks over to wounded infantry it sees.

/** A squad that has lost figures heals at this share of the rate. */
export const FALLEN_RATE = 0.5;
/** Ticks between idle healers' looks for the wounded (once a second). */
export const SEEK_EVERY = 20;

/** Whether a unit is own wounded infantry a healer may heal. */
function wounded(h: Unit, t: Unit): boolean {
  return t !== h && t.side === h.side && t.hp > 0 && t.inside === 0 && infantry(t.kind) && t.hp < UNITS[t.kind].hp;
}

/** The own wounded infantry within `reach` of the healer worst off by share of health (ties: nearest), or null. */
export function patientOf(m: Match, h: Unit, reach: number): Unit | null {
  let best: Unit | null = null;
  let bestKey = Infinity;
  for (const t of m.units) {
    if (!wounded(h, t)) continue;
    const d = edgeDist(h, t);
    if (d > reach) continue;
    const key = (t.hp / UNITS[t.kind].hp) * 1000 + d;
    if (key < bestKey) [best, bestKey] = [t, key];
  }
  return best;
}

/** What a healer mends a second: its rate, a medic team's by its figures alive. */
export function healRate(h: Unit): number {
  const rate = UNITS[h.kind].heal?.rate ?? 0;
  return isSquad(h.kind) ? (rate * figures(h)) / squadSize(h.kind) : rate;
}

/** One healer's tick: heals its patient, a squad short of figures at FALLEN_RATE; raises `healed` when a figure is
 * back. */
export function stepHealer(m: Match, h: Unit, dt: number): void {
  const heal = UNITS[h.kind].heal;
  const t = heal ? patientOf(m, h, heal.reach) : null;
  h.heals = t?.id ?? 0;
  if (!t) return;
  const short = isSquad(t.kind) && figures(t) < squadSize(t.kind);
  const before = figures(t);
  t.hp = Math.min(UNITS[t.kind].hp, t.hp + healRate(h) * healPace(m, h.side) * dt * (short ? FALLEN_RATE : 1));
  if (figures(t) > before) m.events.push({ type: 'healed', side: t.side, x: t.x, y: t.y });
}

/** Idle healers with nobody to heal in reach walk to the worst-off wounded infantry within their sight. */
export function seekWounded(m: Match): void {
  for (const h of m.units) {
    const heal = UNITS[h.kind].heal;
    if (!heal || h.hp <= 0 || h.inside !== 0 || h.order.type !== 'idle' || h.heals !== 0) continue;
    const t = patientOf(m, h, UNITS[h.kind].sight);
    if (t) orderGroup(m, [h], t.x, t.y, false);
  }
}

/** Every healer's tick, and the idle ones' looks for the wounded. */
export function stepHealing(m: Match, dt: number): void {
  for (const h of m.units) if (h.hp > 0 && h.inside === 0 && UNITS[h.kind].heal) stepHealer(m, h, dt);
  if (m.tick % SEEK_EVERY === 11) seekWounded(m);
}
