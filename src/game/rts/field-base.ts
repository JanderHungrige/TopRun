import { FIELD_AREA_IDS, FIELD_AREAS, FIELD_CAMPS, type FieldArea, type FieldAreaId, type FieldCamp } from '../../data/rts/field-base';
import { MEDAL_IDS, MEDALS, type MedalId } from '../../data/medals';
import { MISSIONS } from '../../data/rts/missions';
import type { LineKey } from '../../i18n/lines-en';
import { missionOpen, type CommandSave } from '../command-save';
import type { Route } from '../state';

// The field bases (docs 220, 227): which camp the command post opens, which area a point is on, ←/→ through the areas,
// where each one leads and what Brennan says. Pure.

/** Camp Patience once the jungle's first mission is open, else Camp Promise. */
export const campOf = (c: CommandSave): FieldCamp => (missionOpen(c, 'c2m1') ? FIELD_CAMPS.patience : FIELD_CAMPS.promise);

/** Brennan's greeting: the camp's first one until the campaign (or, in the jungle, its first mission) has begun. */
export function greetingKey(c: CommandSave): LineKey {
  const camp = campOf(c);
  if (camp.id === 'promise') return c.opened ? camp.hello : camp.first;
  const begun = MISSIONS.some((m) => m.world === 2 && (c.stars[m.id] !== undefined || c.play?.mission === m.id));
  return begun ? camp.hello : camp.first;
}

export const fieldArea = (id: FieldAreaId): FieldArea => FIELD_AREAS.find((a) => a.id === id) ?? (FIELD_AREAS[0] as FieldArea);

export function fieldAreaAt(p: { x: number; y: number }): FieldAreaId | null {
  const a = FIELD_AREAS.find(({ hot: r }) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
  return a?.id ?? null;
}

/** The next area left or right, staying at the ends. */
export function stepArea(id: FieldAreaId, dir: -1 | 1): FieldAreaId {
  const i = FIELD_AREA_IDS.indexOf(id);
  return FIELD_AREA_IDS[Math.max(0, Math.min(FIELD_AREA_IDS.length - 1, i + dir))] ?? id;
}

/** What an area opens: the campaign map leaves the base; the billboard and the board open a panel on it. */
export type FieldAction = { kind: 'go'; route: Route } | { kind: 'panel'; panel: 'reels' | 'ribbons' };

export function fieldAction(id: FieldAreaId): FieldAction {
  switch (id) {
    case 'map': return { kind: 'go', route: { to: 'command' } };
    case 'reels': return { kind: 'panel', panel: 'reels' };
    case 'ribbons': return { kind: 'panel', panel: 'ribbons' };
    default: throw new Error(`unhandled: ${id satisfies never}`);
  }
}

/** The Ground Command's ribbons in catalogue order (the ribbon board's rows). */
export const COMMAND_RIBBONS: readonly MedalId[] = Object.freeze(MEDAL_IDS.filter((id) => MEDALS[id].group === 'command'));

const RIBBON_LINE: Readonly<Partial<Record<MedalId, LineKey>>> = { frontier1: 'cmd.base.ribbon1', frontier2: 'cmd.base.ribbon2' };

/** Brennan at the ribbon board: about the newest ribbon on it, or how one gets there. */
export function ribbonLine(earned: readonly MedalId[]): LineKey {
  const newest = [...COMMAND_RIBBONS].reverse().find((id) => earned.includes(id));
  return (newest && RIBBON_LINE[newest]) ?? 'cmd.base.ribbons';
}
