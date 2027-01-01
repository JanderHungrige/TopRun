import { UNITS } from '../../data/rts/match-kinds';
import type { Unit } from '../../game/rts/match';

// Which pose a unit's sprite shows (doc 145), from the match state alone: walking while it moves, aiming while it has
// something to shoot, the recoil (or bite, or slash) just after a shot, working at a patch, a pump or a site (a
// drummer beats his drum whenever he stands, doc 202), the horn at the mouth of who is blowing it (doc 274), standing otherwise. A flier never stands: it flaps or hovers through its walk cycle.

export type Pose = 'stand' | 'walk0' | 'walk1' | 'walk2' | 'walk3' | 'act0' | 'act1' | 'blow';

const WALK: readonly Pose[] = ['walk0', 'walk1', 'walk2', 'walk3'];
/** Walk frames per cell moved, and at most this many a second. */
export const STRIDE = 4;
export const MAX_STEP_RATE = 12;
/** How long the recoil frame shows after a shot, and how often a worker's pose swaps a second. */
export const RECOIL = 0.15;
export const WORK_RATE = 2;
/** A flier's wing beat or hover, frames a second. */
export const FLAP_RATE = 8;

export type PoseUnit = Pick<Unit, 'id' | 'kind' | 'moving' | 'target' | 'cooldown' | 'order' | 'heals'>;

/** Each unit starts its cycles at its own point, so a squad does not march in step. */
const phase = (id: number): number => ((id * 0.618034) % 1) * 4;

function walkFrame(u: PoseUnit, time: number, rate: number): Pose {
  const i = Math.floor(time * rate + phase(u.id)) % WALK.length;
  return WALK[i] ?? 'walk0';
}

/** Working: an engineer or drone mining, or building or mending what it stands at; a healer at work (doc 171). */
export function working(u: PoseUnit): boolean {
  if (u.moving) return false;
  if (u.heals !== 0) return true;
  switch (u.order.type) {
    case 'gather':
      return u.order.phase === 'mine';
    case 'build':
      return u.order.site > 0;
    case 'repair':
    case 'bridge':
    case 'mines':
    case 'charge':
      return true;
    case 'idle':
    case 'stop':
    case 'move':
    case 'attack':
    case 'enter':
    case 'man':
    case 'retreat':
    case 'smoke':
    case 'burn': // firing at the green is shooting, not work (doc 223)
      return false;
    default:
      throw new Error(`unhandled: ${u.order satisfies never}`);
  }
}

export function unitPose(u: PoseUnit, time: number, horn = 0): Pose {
  if (horn > 0 && u.id === horn) return 'blow';
  const stats = UNITS[u.kind];
  if (stats.air) return walkFrame(u, time, FLAP_RATE);
  if (u.target > 0 && !u.moving) {
    const since = stats.weapon.cooldown - u.cooldown;
    return u.cooldown > 0 && since < RECOIL ? 'act1' : 'act0';
  }
  if (u.moving) return walkFrame(u, time, Math.min(MAX_STEP_RATE, stats.speed * STRIDE));
  if (working(u) || stats.drums || stats.weave) return Math.floor(time * WORK_RATE + phase(u.id)) % 2 === 0 ? 'act0' : 'act1';
  return 'stand';
}
