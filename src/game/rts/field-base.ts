import { FIELD_AREA_IDS, FIELD_AREAS, type FieldArea, type FieldAreaId } from '../../data/rts/field-base';
import { MEDAL_IDS, MEDALS, type MedalId } from '../../data/medals';
import type { Route } from '../state';

// Camp Promise (doc 220): which area a point is on, ←/→ through the areas and where each one leads. Pure.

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
