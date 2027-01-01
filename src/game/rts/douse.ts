import { BLIZZARD, DOUSE, HORN } from '../../data/rts/cold';
import { UNITS, type Side, type Weapon } from '../../data/rts/match-kinds';
import { blowing } from './blizzard';
import type { Cold } from './cold-types';
import { burns } from './heat';
import type { Match, Refusal, Target, Unit } from './match-types';

// What the Ice Hewers do to the commander's warmth (doc 274), pure: blocks that take it from whom they hit, snuffers that put fires
// out for a while, and the storm caller's horn, which brings the next blizzard at once unless somebody stops it first.

/** A hit that chills takes seconds of warmth from a unit. */
export function chill(m: Match, t: Unit, w: Weapon): void {
  if (!m.cold || !w.chills || t.warm <= 0 || t.warm === Infinity) return;
  t.warm = Math.max(0, t.warm - w.chills);
  if (t.warm <= 0) m.events.push({ type: 'cold', side: t.side, x: t.x, y: t.y });
}

const keepOut = (c: Cold, id: number, t: number): boolean => {
  const old = c.doused.find((d) => d.id === id);
  if (old) old.t = Math.max(old.t, t);
  else c.doused.push({ id, t });
  return !old;
};

/** A hit that douses: a drum is out for good, a heat plant and a field kitchen for a while. */
export function douse(m: Match, t: Target, w: Weapon): void {
  const c = m.cold;
  if (!c || !w.douses || t.side !== 0 || t.hp <= 0) return;
  const told = (): void => void m.events.push({ type: 'doused', side: 0, x: t.x, y: t.y });
  if (t.cat === 'unit') {
    if (t.kind === 'kitchen' && keepOut(c, t.id, DOUSE.kitchen)) told();
    return;
  }
  if (!t.done) return;
  if (t.kind === 'brazier') {
    [t.hp, t.burnt] = [0, true];
    return told();
  }
  if (t.kind !== 'heater') return;
  const was = burns(t);
  keepOut(c, t.id, DOUSE.heater);
  t.lit = false;
  if (was) told();
}

/** Whether a heat plant or a kitchen has been put out and cannot burn yet. */
export const isDoused = (c: Cold, id: number): boolean => c.doused.length > 0 && c.doused.some((d) => d.id === id);

/** Whether a fire of the commander's burns for a snuffer to go for: a drum, a heat plant, a field kitchen. */
export const snuffable = (t: Target): boolean => (t.cat === 'unit' ? t.kind === 'kitchen' : burns(t) || (t.kind === 'brazier' && t.done));

/** A storm caller blows its horn, standing: not while one is blown, a blizzard blows or the last one is too fresh. */
export function callSnow(m: Match, side: Side, id: number): Refusal | null {
  const u = m.byId.get(id);
  const c = m.cold;
  if (!c || u?.cat !== 'unit' || u.side !== side || u.hp <= 0 || !UNITS[u.kind].callsSnow) return 'kind';
  if (c.horn || blowing(m) || m.time < c.hornFrom) return 'locked';
  c.horn = { id, t: HORN.blows };
  Object.assign(u, { order: { type: 'stop' }, target: 0, moving: false });
  m.events.push({ type: 'horn', side, x: u.x, y: u.y });
  return null;
}

/** One tick of the horn (it ends with its blower, or when that one is sent off) and of the fires that were put out. */
export function stepDoused(m: Match, c: Cold, dt: number): void {
  if (c.doused.length > 0) {
    for (const d of c.doused) d.t -= dt;
    c.doused = c.doused.filter((d) => d.t > 0);
  }
  if (!c.horn) return;
  const u = m.byId.get(c.horn.id);
  if (u?.cat !== 'unit' || u.hp <= 0 || u.order.type !== 'stop') {
    [c.horn, c.hornFrom] = [null, m.time + HORN.failed];
    return;
  }
  c.horn.t -= dt;
  if (c.horn.t > 0) return;
  [c.horn, c.hornFrom] = [null, m.time + HORN.every];
  if (blowing(m)) return;
  Object.assign(c.storm, { left: BLIZZARD.lasts, told: true });
  m.events.push({ type: 'blizzard', side: 0, phase: 'on' });
}
