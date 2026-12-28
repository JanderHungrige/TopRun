import { lightBuilding, livingBuilding } from '../../data/rts/families';
import type { Building } from '../../game/rts/match';

// How a building's render is shown (doc 145), pure: a site hammered up (the commander's and the Warpacks', doc 159) as
// a blueprint filling up from the ground, the Swarm's growth swelling from 35 %, the Stewards' forming of light fading
// in from 30 % with a shimmer (doc 166), the damaged frame below half health, fire (the Swarm's ooze, the Stewards'
// sparks) below a quarter; and a mineral patch by what is left.

export const DAMAGED_BELOW = 0.5;
export const BURNING_BELOW = 0.25;
export const GROW_FROM = 0.35;
export const FORM_FROM = 0.3;

export interface BuildingLook {
  frame: 'done' | 'damaged';
  /** How much of the commander's site stands (0–1), or null when it is finished or the Swarm's. */
  site: number | null;
  /** The Swarm's growth: drawn size and opacity (1 when finished). */
  grow: number;
  fade: number;
  /** A Steward building forming: the light shimmers over it. */
  shimmer: boolean;
  burning: 'fire' | 'ooze' | 'sparks' | null;
}

/** A mineral patch's frame by what is left of what it started with (doc 148). */
export function patchFrame(amount: number, start: number): 'minerals_full' | 'minerals_half' | 'minerals_low' {
  const left = start > 0 ? amount / start : 0;
  return left > 2 / 3 ? 'minerals_full' : left > 1 / 3 ? 'minerals_half' : 'minerals_low';
}

export function buildingLook(b: Pick<Building, 'kind' | 'done' | 'progress' | 'hp'>, maxHp: number): BuildingLook {
  const p = Math.max(0, Math.min(1, b.progress));
  const [living, light] = [livingBuilding(b.kind), lightBuilding(b.kind)];
  const base = { frame: 'done' as const, site: null, grow: 1, fade: 1, shimmer: false, burning: null };
  if (!b.done) {
    if (light) return { ...base, fade: FORM_FROM + (1 - FORM_FROM) * p, shimmer: true };
    if (!living) return { ...base, site: p };
    return { ...base, grow: GROW_FROM + (1 - GROW_FROM) * p, fade: 0.5 + 0.5 * p };
  }
  const health = b.hp / maxHp;
  const burning = health >= BURNING_BELOW ? null : living ? 'ooze' : light ? 'sparks' : 'fire';
  return { ...base, frame: health < DAMAGED_BELOW ? 'damaged' : 'done', burning };
}
