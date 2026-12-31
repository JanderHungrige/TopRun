import { armyIds } from './control-groups';
import { isUnit, type Match } from './match';
import { mainOf } from './brain-kit';
import type { Command } from './match-orders';
import type { Point } from './view';

// The touch radial (doc 178): a long press on the field opens a ring of five big orders around the finger while time runs
// at a quarter. Pure: where the ring sits, which wedge a tap is on, and what an order does.

export type RadialChoice = 'attack' | 'move' | 'retreat' | 'stop' | 'army';

/** Clockwise from the top. */
export const RADIAL_CHOICES: readonly RadialChoice[] = ['attack', 'move', 'retreat', 'stop', 'army'];
/** The ring's inner and outer radius (logical px). */
export const RADIAL_IN = 46;
export const RADIAL_OUT = 150;
/** How fast the match runs while the ring is open. */
export const RADIAL_SLOW = 0.25;

const WEDGE = (Math.PI * 2) / RADIAL_CHOICES.length;

/** The ring's centre for a press at p: moved inward so every wedge stays on screen, below the top bar and above the
 *  panel (its top at y 618). */
export const radialCentre = (p: Point): Point => ({ x: Math.max(160, Math.min(1120, p.x)), y: Math.max(210, Math.min(460, p.y)) });

/** The angle (from the top, clockwise) of a wedge's middle. */
export const wedgeAngle = (i: number): number => i * WEDGE;

/** The cancel button in the middle, a wedge in the ring, or null outside it. */
export function wedgeAt(c: Point, p: Point): RadialChoice | 'cancel' | null {
  const d = Math.hypot(p.x - c.x, p.y - c.y);
  if (d < RADIAL_IN) return 'cancel';
  if (d > RADIAL_OUT) return null;
  const a = (Math.atan2(p.x - c.x, c.y - p.y) + Math.PI * 2 + WEDGE / 2) % (Math.PI * 2);
  return RADIAL_CHOICES[Math.floor(a / WEDGE)] ?? null;
}

/** Whom an order goes to, and the commands: the selection's own units, else the whole army. */
export function radialOrders(m: Match, selected: readonly number[], choice: RadialChoice, at: Point): { ids: number[]; commands: Command[] } {
  const own = selected.filter((id) => {
    const u = m.byId.get(id);
    return isUnit(u) && u.side === 0 && !u.held;
  });
  const ids = choice === 'army' || own.length === 0 ? armyIds(m) : own;
  if (ids.length === 0) return { ids, commands: [] };
  switch (choice) {
    case 'attack':
    case 'army':
      return { ids, commands: [{ type: 'attackMove', ids, x: at.x, y: at.y }] };
    case 'move':
      return { ids, commands: [{ type: 'move', ids, x: at.x, y: at.y }] };
    case 'stop':
      return { ids, commands: [{ type: 'stop', ids }] };
    case 'retreat': {
      const hq = mainOf(m, 0);
      return { ids, commands: hq ? [{ type: 'move', ids, x: hq.x, y: hq.y + 3 }] : [] };
    }
    default:
      throw new Error(`unhandled: ${choice satisfies never}`);
  }
}
