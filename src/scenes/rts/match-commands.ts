import { BASE_KINDS, BUILDINGS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import type { ResearchKind } from '../../data/rts/research';
import { armyIds } from '../../game/rts/control-groups';
import { bridgeNear } from '../../game/rts/bridges';
import { isBuilding, isUnit, type Building } from '../../game/rts/match';
import { carries } from '../../game/rts/carrier';
import { brushAt, GREEN } from '../../game/rts/thickets';
import { boxSelect, intentAt, sameKind, thingAt } from '../../game/rts/match-intent';
import { rallies, ralliesOf, rallyThing } from '../../game/rts/rally';
import { builderFor } from '../../game/rts/site-help';
import { fitsTrench, trenchNear } from '../../game/rts/trench-duty';
import { screenToWorld, type Point } from '../../game/rts/view';
import { panelButtons, PANEL_TOP } from './match-panel';
import { placeTap, placing, startPlacing, type Mode } from './match-place';
import { order, say, type Session } from './match-session';
import type { Box } from './touch-camera';
import { t } from '../../i18n/i18n';

// The player's commands in the match (docs 127, 132, 143, 152, 223): taps on the ground, boxes, the panel's buttons (by
// tap or hotkey), and stepping back with Escape.

const DOUBLE_TAP = 0.4; // seconds

/** Every own fighter, so an iPad player can send the whole army with one tap. */
export function selectArmy(s: Session): void {
  s.selected = armyIds(s.m);
  s.mode = { type: 'normal' };
}

export const panelShown = (s: Session): boolean => s.selected.length > 0 || s.mode.type !== 'normal';

/** A second tap on the same unit selects every own unit of its kind on screen. */
function select(s: Session, ids: number[]): void {
  const one = ids.length === 1 ? s.m.byId.get(ids[0] ?? 0) : undefined;
  const again = isUnit(one) && one.side === 0 && !one.held && s.lastPick.id === one.id && s.time - s.lastPick.time < DOUBLE_TAP;
  s.lastPick = { id: one?.id ?? 0, time: s.time };
  if (!again || !isUnit(one)) {
    s.selected = ids;
    return;
  }
  const a = screenToWorld(s.cam, 0, 56);
  const z = screenToWorld(s.cam, 1280, PANEL_TOP);
  s.selected = sameKind(s.m, 0, one.kind, a.x, a.y, z.x, z.y);
}

/** A tap (or right click, `alt`) on the ground at world point w. */
export function ground(s: Session, w: Point, alt: boolean): void {
  if (s.mode.type === 'flare' || s.mode.type === 'smoke') {
    const type = s.mode.type;
    s.mode = { type: 'normal' };
    if (!alt) order(s, { type, ids: s.selected, x: w.x, y: w.y });
    return;
  }
  if (s.mode.type === 'bridge') return bridgeTap(s, w, alt);
  if (s.mode.type === 'mines' || s.mode.type === 'charge') return raidTap(s, s.mode.type, w, alt);
  if (s.mode.type === 'burn') return burnTap(s, w, alt);
  if (s.mode.type === 'rally') return rallyTap(s, s.mode.all, w, alt);
  if (s.mode.type === 'burnDown') s.mode = { type: 'normal' };
  const attack = s.mode.type === 'attack';
  const intent = intentAt(s.m, 0, s.selected, w.x, w.y, { attack, command: alt });
  if (attack) s.mode = { type: 'normal' };
  switch (intent.type) {
    case 'select':
      return select(s, intent.ids);
    case 'order':
      order(s, intent.command);
      s.fx.ping(w.x, w.y, intent.command.type === 'attack' || intent.command.type === 'attackMove');
      return;
    case 'none':
      if (!alt) s.selected = [];
      return;
    default:
      throw new Error(`unhandled: ${intent satisfies never}`);
  }
}

/** A tap in Bridge mode: the pioneers go to blow or mend the bridge nearest it (doc 185). */
function bridgeTap(s: Session, w: Point, alt: boolean): void {
  s.mode = { type: 'normal' };
  if (alt) return;
  const i = bridgeNear(s.m, w.x, w.y);
  if (i < 0) return say(s, t('rts.m.bridgeNone'));
  order(s, { type: 'bridge', ids: s.selected, bridge: i });
  s.fx.ping(w.x, w.y, s.m.ground.bridges[i]?.up ?? false);
}

/** A tap in Mines mode (a field there, doc 195) or Charge mode (the enemy building under it, doc 196). */
function raidTap(s: Session, kind: 'mines' | 'charge', w: Point, alt: boolean): void {
  s.mode = { type: 'normal' };
  if (alt) return;
  if (kind === 'mines') {
    order(s, { type: 'mines', ids: s.selected, x: w.x, y: w.y });
    return s.fx.ping(w.x, w.y, false);
  }
  const hit = thingAt(s.m, w.x, w.y) ?? undefined;
  if (!isBuilding(hit) || hit.side === 0) return say(s, t('rts.m.chargeNoTarget'));
  order(s, { type: 'charge', ids: s.selected, target: hit.id });
  s.fx.ping(hit.x, hit.y, true);
}

/** A tap in Burn mode: the burners set the green there alight (doc 223). */
function burnTap(s: Session, w: Point, alt: boolean): void {
  s.mode = { type: 'normal' };
  if (alt) return;
  if (brushAt(s.m.ground, s.m.cells, w.x, w.y) !== GREEN) return say(s, t('rts.m.burnNone'));
  order(s, { type: 'burn', ids: s.selected, x: w.x, y: w.y });
  s.fx.ping(w.x, w.y, true);
}

/** The selected building that sends its troops to a rally point. */
export function rallying(s: Pick<Session, 'm' | 'selected'>): Building | null {
  const b = s.selected.length === 1 ? s.m.byId.get(s.selected[0] ?? 0) : undefined;
  return isBuilding(b) && b.side === 0 && !b.held && rallies(b) ? b : null;
}

/** A tap in rally mode: the troops of the building, or of all of its kind, gather there (doc 258). */
function rallyTap(s: Session, all: boolean, w: Point, alt: boolean): void {
  s.mode = { type: 'normal' };
  const b = rallying(s);
  if (alt || !b) return;
  const patch = rallyThing(s.m, 0, w.x, w.y);
  for (const x of ralliesOf(s.m, b, all)) order(s, { type: 'rally', id: x.id, x: w.x, y: w.y, patch });
  s.fx.ping(w.x, w.y, false);
}

/** The buttons of rally mode: for all of the kind, and no rally point any more. */
function rallyPress(s: Session, id: string): void {
  const b = rallying(s);
  if (!b || s.mode.type !== 'rally') return;
  if (id === 'rallyAll') return void (s.mode = { type: 'rally', all: !s.mode.all });
  for (const x of ralliesOf(s.m, b, s.mode.all)) order(s, { type: 'unrally', id: x.id });
  s.mode = { type: 'normal' };
}

export function boxed(s: Session, b: Box): void {
  const a = screenToWorld(s.cam, b.x0, b.y0);
  const z = screenToWorld(s.cam, b.x1, b.y1);
  s.selected = boxSelect(s.m, 0, a.x, a.y, z.x, z.y);
  s.mode = { type: 'normal' };
}

/** The selected infantry gets down into the nearest trench (doc 252). */
function intoTrench(s: Session): void {
  const units = s.m.units.filter((u) => s.selected.includes(u.id) && fitsTrench(u) && u.order.type !== 'man');
  const near = trenchNear(s.m, units);
  if (near) order(s, { type: 'man', ids: units.map((u) => u.id), trench: near.id });
}

/** The site's own button: the nearest free builder goes on with it (doc 251). */
function goOn(s: Session, id: number): void {
  const site = s.m.byId.get(id);
  const u = isBuilding(site) ? builderFor(s.m, 0, site) : null;
  if (u) order(s, { type: 'resume', ids: [u.id], site: id });
}

/** The selected bunkers and carriers UNLOAD empties. */
function unloadable(s: Session): number[] {
  return s.selected.filter((id) => {
    const t = s.m.byId.get(id);
    return (isUnit(t) && carries(t) > 0) || (isBuilding(t) && (BUILDINGS[t.kind].holds ?? 0) > 0);
  });
}

function cancel(s: Session): void {
  if (placing(s.mode) || s.mode.type === 'rally' || s.mode.type === 'burnDown') {
    s.mode = { type: 'normal' };
    return;
  }
  const b = s.selected[0];
  if (b !== undefined) order(s, { type: 'cancel', id: b });
}

function modeFor(id: string, mode: Mode): Mode | null {
  if (id === 'attack') return mode.type === 'attack' ? { type: 'normal' } : { type: 'attack' };
  if (id === 'flare' || id === 'bridge' || id === 'mines' || id === 'charge' || id === 'burn' || id === 'smoke') return mode.type === id ? { type: 'normal' } : { type: id };
  if (id === 'build' || id === 'defend') return { type: 'menu', menu: id };
  if (id === 'back') return { type: 'normal' };
  if (id === 'rally') return { type: 'rally', all: false };
  if (id === 'burnDown') return { type: 'burnDown' };
  return null;
}

/** A panel button: `kind:arg` ids train, research or place; the rest are plain commands. */
export function press(s: Session, id: string, enabled: boolean, why: string | undefined): void {
  const [kind, arg] = id.split(':');
  if (!enabled) return void (why && say(s, why));
  if (kind === 'b') return void (s.mode = startPlacing(s.m, s.selected, arg as BuildingKind) ?? s.mode);
  const b = s.selected[0] ?? 0;
  if (kind === 't') return order(s, { type: 'train', id: b, kind: arg as UnitKind });
  if (kind === 'r') return order(s, { type: 'research', id: b, kind: arg as ResearchKind });
  if (id === 'resume') return goOn(s, b);
  if (id === 'rallyAll' || id === 'unrally') return rallyPress(s, id);
  if (id === 'scrap') return order(s, { type: 'scrap', id: b });
  if (id === 'stoke') return order(s, { type: 'stoke', id: b });
  if (id === 'burnSure') return void (order(s, { type: 'burnDown', id: b }), s.mode = { type: 'normal' });
  if (id === 'stopResearch') return order(s, { type: 'cancelResearch', id: b });
  s.mode = modeFor(id, s.mode) ?? s.mode;
  if (id === 'man') return intoTrench(s);
  if (id === 'climb') return order(s, { type: 'climb', ids: s.selected });
  if (id === 'stop') order(s, { type: 'stop', ids: s.selected });
  if (id === 'reinforce' || id === 'retreat') order(s, { type: id, ids: s.selected });
  if (id === 'cancel') cancel(s);
  if (id === 'leave') for (const u of unloadable(s)) order(s, { type: 'unload', id: u }); // bunkers and carriers (doc 189)
}

/** The panel button at place i (a hotkey). */
export function pressSlot(s: Session, i: number): void {
  const b = panelButtons(s.m, s.selected, s.mode)[i];
  if (b) press(s, b.id, b.enabled !== false, b.why);
}

export function place(s: Session, w: Point): void {
  const { mode, command } = placeTap(s.m, s.mode, w);
  s.mode = mode;
  if (command) order(s, command);
}

/** Escape: placing → its menu → the selection → nothing; false when there was nothing to step back from. */
export function stepBack(s: Session): boolean {
  const m = s.mode;
  if (m.type === 'place' || m.type === 'line') s.mode = { type: 'menu', menu: BASE_KINDS.includes(m.kind) ? 'build' : 'defend' };
  else if (m.type !== 'normal') s.mode = { type: 'normal' };
  else if (s.selected.length > 0) s.selected = [];
  else return false;
  return true;
}
