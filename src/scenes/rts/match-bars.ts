import { BUILDINGS, UNITS } from '../../data/rts/match-kinds';
import type { Building, Unit } from '../../game/rts/match';
import { AIR_RISE } from '../../game/rts/match-intent';
import { shieldMax } from '../../game/rts/shields';
import { isSquad, rank, squadSize } from '../../game/rts/squads';
import { CELL_PX, worldToScreen } from '../../game/rts/view';
import { drawColdMark, warmthBar } from '../../render/rts/cold-look';
import { bars, chevrons } from '../../render/rts/health-bars';
import { drawRally } from '../../render/rts/rally-look';
import { spreadOf } from '../../render/rts/squad-figures';
import { buildingHeight } from '../../render/rts/standins';
import { drawFear } from '../../render/rts/war-cry-look';
import { shown } from './match-scenery';
import type { MatchView } from './match-view';

// What the match writes over its units and buildings: health, shields, warmth, rank and fear, and the flag of a rally point.

type At = (u: Unit) => { x: number; y: number };

/** Whether a thing's bars show: hurt, shield down or selected. */
const barred = (v: MatchView, t: Unit | Building, max: number): boolean =>
  t.hp < max || t.shield < shieldMax(t) || v.selected.has(t.id);

export function drawBars(ctx: CanvasRenderingContext2D, v: MatchView, at: At): void {
  const s = CELL_PX * v.cam.zoom;
  for (const u of v.m.units) {
    const max = UNITS[u.kind].hp;
    if (u.inside !== 0 || !barred(v, u, max) || !shown(v.m, u)) continue;
    const p = at(u);
    const g = worldToScreen(v.cam, p.x, p.y - (UNITS[u.kind].air ? AIR_RISE : 0));
    const top = g.y - s * (u.kind === 'tank' ? 0.95 : isSquad(u.kind) ? 0.75 + spreadOf(squadSize(u.kind)) : 0.75);
    bars(ctx, g.x, top, s * 0.6, u, max);
    if (v.selected.has(u.id)) warmthBar(ctx, v.m, u, g.x, top, s * 0.6);
    drawColdMark(ctx, v.m, u, g.x - s * 0.44, top);
    const r = rank(u);
    if (r > 0) chevrons(ctx, g.x, top - 7, r);
    drawFear(ctx, u, g.x, top - (r > 0 ? 12 : 4), v.m.time);
  }
  for (const b of v.m.buildings) {
    const max = BUILDINGS[b.kind].hp;
    if (!b.done || !barred(v, b, max) || !shown(v.m, b)) continue;
    const g = worldToScreen(v.cam, b.x, b.cy);
    bars(ctx, g.x, g.y - buildingHeight(b, v.cam) - 8, s * b.size * 0.8, b, max);
  }
}

/** The flag of the selected building's rally point (doc 258). */
export function drawRallies(ctx: CanvasRenderingContext2D, v: MatchView): void {
  for (const id of v.selected) {
    const b = v.m.byId.get(id);
    if (b?.cat === 'building' && b.side === 0) drawRally(ctx, v.cam, b, v.m.time);
  }
}
