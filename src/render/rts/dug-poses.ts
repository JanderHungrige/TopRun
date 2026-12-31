import { UNITS } from '../../data/rts/match-kinds';
import type { Unit } from '../../game/rts/match';
import { RECOIL } from './art-pose';

// What a soldier does down in a trench (doc 256), pure: with something to shoot at, aims over the edge, fires, and ducks
// to load (a slow gun after every shot, a fast one now and then, never the whole squad at once); with nothing in sight,
// keeps a lookout, sees to the gun, or sits against the front wall for a while. It rises to shoot and sinks to load.

export type DugPose = 'aim' | 'fire' | 'load' | 'rest';

export interface DugAct {
  pose: DugPose;
  /** How far below the ground it stands (cells): on the step to look over the edge, on the floor otherwise. */
  sink: number;
}

/** On the step, on the floor (cells below the ground). */
export const STEP_SINK = 0.29;
export const FLOOR_SINK = 0.4;
/** A gun that takes this long between shots is loaded in cover after each (s). */
const SLOW = 1.2;
const EASE = 0.22;
/** A fast gun: one spell in cover in each round (s); on the lookout: a round, its rest and its look at the gun. */
const ROUND = 5.5;
const LOAD = 1.3;
const WATCH = 17;
const REST = 6;
const CHECK = 1.6;

export type DugUnit = Pick<Unit, 'id' | 'kind' | 'target' | 'cooldown' | 'heals'>;

/** Where in its round a soldier is: each starts at its own point, a squad's evenly apart. */
const phase = (id: number, slot: number, round: number): number => (((id * 0.618034 + slot * 0.381966) % 1) * round);

/** 0 outside a spell from 0 to `long`, 1 inside it, eased at both ends. */
function spell(t: number, long: number): number {
  if (t < 0 || t > long) return 0;
  return Math.min(1, t / EASE, (long - t) / EASE);
}

const act = (down: number, low: DugPose): DugAct => ({ pose: down > 0.5 ? low : 'aim', sink: STEP_SINK + (FLOOR_SINK - STEP_SINK) * down });

export function dugAct(u: DugUnit, slot: number, time: number): DugAct {
  if (u.heals !== 0) return act(1, 'load'); // a medic bent over its work
  const w = UNITS[u.kind].weapon;
  if (u.target > 0) {
    const since = w.cooldown - u.cooldown;
    if (u.cooldown > 0 && since < RECOIL) return { pose: 'fire', sink: STEP_SINK };
    if (w.cooldown >= SLOW) return act(u.cooldown > 0 ? spell(since - RECOIL, w.cooldown - RECOIL - 0.35) : 0, 'load');
    return act(spell((time + phase(u.id, slot, ROUND)) % ROUND, LOAD), 'load');
  }
  const t = (time + phase(u.id, slot, WATCH)) % WATCH;
  return t < REST ? act(spell(t, REST), 'rest') : act(spell(t - REST - 4, CHECK), 'load');
}
