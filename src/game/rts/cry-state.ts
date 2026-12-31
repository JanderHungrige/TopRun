import { familyOfKind } from '../../data/rts/families';
import { anyone } from './allies';
import type { Match, Unit } from './match-types';
import { isSquad } from './squads';

// The war cry's effects (doc 156), read by movement and combat: whether the Warpacks storm, and a ringleader's aura.
// Stepping the meter is war-cry.ts's.

export const CRY_MAX = 100;
export const STORM_TIME = 15;
export const STORM_SPEED = 1.3;
export const STORM_DAMAGE = 1.25;
export const AURA_REACH = 5;
export const AURA_DAMAGE = 1.2;

/** Whether an enemy family has a war cry. */
export const cries = (m: Match): boolean => anyone(m, 'cries');

export const storming = (m: Match, side: number): boolean => side === 1 && m.cry.storm > 0;
/** A storm carries the Warpacks alone, not an ally (doc 261). */
const carried = (m: Match, u: Unit): boolean => storming(m, u.side) && (m.camps.length === 0 || familyOfKind(u.kind) === 'warpack');

/** What a unit's speed is multiplied by: the storm's. */
export const stormPace = (m: Match, u: Unit): number => (carried(m, u) ? STORM_SPEED : 1);

/** A Warpack squad within a ringleader's aura (auras do not stack). */
export const inAura = (m: Match, u: Unit): boolean =>
  u.side === 1 && isSquad(u.kind) && (m.camps.length === 0 || familyOfKind(u.kind) === 'warpack') && m.cry.leaders.some((l) => Math.hypot(l.x - u.x, l.y - u.y) < AURA_REACH);

/** What a shooter's damage is multiplied by: the storm, and a ringleader's aura. */
export const cryDamage = (m: Match, u: Unit): number => (carried(m, u) ? STORM_DAMAGE : 1) * (inAura(m, u) ? AURA_DAMAGE : 1);
