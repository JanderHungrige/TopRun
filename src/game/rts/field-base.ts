import { FIELD_CAMPS, type FieldArea, type FieldAreaId, type FieldCamp } from '../../data/rts/field-base';
import { MEDAL_IDS, MEDALS, type MedalId } from '../../data/medals';
import { MISSIONS } from '../../data/rts/missions';
import type { LineKey } from '../../i18n/lines-en';
import type { WorldNo } from '../../data/rts/mission-types';
import type { CommandSave } from '../command-save';
import type { Route } from '../state';

// The field bases (docs 220, 227): which camp is a world's base, which area a point is on, ←/→ through the areas,
// where each one leads and what Brennan says. Pure.

/** Each world's base (doc 253): Camp Promise in the desert, Camp Patience in the jungle, Camp Confidence in the steppe (doc 265), Camp
 * Comfort in the snow (doc 272). */
const CAMP_OF: Readonly<Record<WorldNo, FieldCamp>> = { 1: FIELD_CAMPS.promise, 2: FIELD_CAMPS.patience, 3: FIELD_CAMPS.confidence, 4: FIELD_CAMPS.comfort };
export const campOf = (world: WorldNo): FieldCamp => CAMP_OF[world];

/** Brennan's greeting: the camp's first one until the campaign (or, in the later worlds, their first mission) has begun. */
export function greetingKey(c: CommandSave, world: WorldNo): LineKey {
  const camp = campOf(world);
  if (camp.id === 'promise') return c.opened ? camp.hello : camp.first;
  const begun = MISSIONS.some((m) => m.world === world && (c.stars[m.id] !== undefined || c.play?.mission === m.id));
  return begun ? camp.hello : camp.first;
}

export const fieldArea = (camp: FieldCamp, id: FieldAreaId): FieldArea =>
  camp.areas.find((a) => a.id === id) ?? (camp.areas[0] as FieldArea);

export function fieldAreaAt(camp: FieldCamp, p: { x: number; y: number }): FieldAreaId | null {
  const a = camp.areas.find(({ hot: r }) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
  return a?.id ?? null;
}

/** The camp's next area left or right, staying at the ends. */
export function stepArea(camp: FieldCamp, id: FieldAreaId, dir: -1 | 1): FieldAreaId {
  const i = camp.areas.findIndex((a) => a.id === id);
  return camp.areas[Math.max(0, Math.min(camp.areas.length - 1, i + dir))]?.id ?? id;
}

/** What an area opens: the campaign map leaves the base; the billboard and the board open a panel on it. */
export type FieldAction = { kind: 'go'; route: Route } | { kind: 'panel'; panel: 'reels' | 'ribbons' };

export function fieldAction(id: FieldAreaId, world: WorldNo): FieldAction {
  switch (id) {
    case 'map': return { kind: 'go', route: { to: 'command', world } };
    case 'reels': return { kind: 'panel', panel: 'reels' };
    case 'ribbons': return { kind: 'panel', panel: 'ribbons' };
    default: throw new Error(`unhandled: ${id satisfies never}`);
  }
}

/** The Ground Command's ribbons in catalogue order (the ribbon board's rows). */
export const COMMAND_RIBBONS: readonly MedalId[] = Object.freeze(MEDAL_IDS.filter((id) => MEDALS[id].group === 'command'));

const RIBBON_LINE: Readonly<Partial<Record<MedalId, LineKey>>> = { frontier1: 'cmd.base.ribbon1', frontier2: 'cmd.base.ribbon2', frontier3: 'cmd.base.ribbon3', frontier4: 'cmd.base.ribbon4' };

/** Brennan at the ribbon board: about the newest ribbon on it, or how one gets there. */
export function ribbonLine(earned: readonly MedalId[]): LineKey {
  const newest = [...COMMAND_RIBBONS].reverse().find((id) => earned.includes(id));
  return (newest && RIBBON_LINE[newest]) ?? 'cmd.base.ribbons';
}
