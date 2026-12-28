import type { PackParams } from '../../data/rts/difficulty-packs';
import { BUILDINGS, UNITS } from '../../data/rts/match-kinds';
import { explored } from './fog';
import type { Building, Match, Unit, Wreck } from './match';
import { issue } from './match-orders';
import { buildingsOf, unitsOf } from './brain-kit';
import { isWreck } from './wrecks';

// The Warpacks' scrap (doc 158): a loot crew on the wrecks and heaps near a drop-off, growing with renown, and from
// Normal two scavs sent out to fresh battle wrecks the pack has seen, while no enemy is near them.

const SIDE = 1;
const HOME = 18; // cells from a drop-off that count as home
const FIELD = 2;
const SAFE = 8; // no commander unit this close to a field wreck

const dropOffs = (m: Match): { x: number; y: number }[] =>
  buildingsOf(m, SIDE).filter((b) => b.done && (b.kind === 'camp' || b.kind === 'yard'));

const homeDistance = (m: Match, w: { x: number; y: number }): number =>
  Math.min(Infinity, ...dropOffs(m).map((d) => Math.hypot(d.x - w.x, d.y - w.y)));

/** The wreck a scav is looting, if any. */
function lootOf(m: Match, u: Unit): Wreck | null {
  if (u.order.type !== 'gather') return null;
  const t = m.byId.get(u.order.patch);
  return t && isWreck(t) ? t : null;
}

/** No commander unit near a wreck and no armed building of its in range of it (with a cell to spare). */
function safe(m: Match, w: Wreck): boolean {
  if (m.units.some((u) => u.side === 0 && u.hp > 0 && Math.hypot(u.x - w.x, u.y - w.y) < SAFE)) return false;
  const reach = (b: Building): number => (BUILDINGS[b.kind].weapon?.range ?? -Infinity) + b.size / 2 + 1;
  return !m.buildings.some((b) => b.side === 0 && Math.hypot(b.x - w.x, b.y - w.y) < reach(b));
}

/** The wrecks a looter may go to: home ones by distance, or (field) seen battle wrecks out of home and safe. */
function wrecksFor(m: Match, field: boolean): Wreck[] {
  const ok = (w: Wreck): boolean =>
    field ? w.battle && homeDistance(m, w) >= HOME && explored(m, SIDE, w.x, w.y) && safe(m, w) : homeDistance(m, w) < HOME;
  return m.wrecks.filter(ok).sort((a, b) => homeDistance(m, a) - homeDistance(m, b));
}

/** Sends `n` more scavs that mine minerals (not carrying) to the wrecks in `list`, nearest scav first. */
function send(m: Match, n: number, list: readonly Wreck[]): void {
  const free = unitsOf(m, SIDE).filter((u) => UNITS[u.kind].worker && !lootOf(m, u) && u.carry === 0 && u.order.type === 'gather');
  for (let i = 0; i < n && list.length > 0; i++) {
    const w = list[i % list.length];
    if (!w) return;
    free.sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y));
    const u = free.shift();
    if (!u) return;
    issue(m, SIDE, { type: 'gather', ids: [u.id], patch: w.id });
  }
}

/** Keeps the loot crew at its size for the renown level, and from Normal two scavs on the battlefield. */
export function loot(m: Match, p: PackParams): void {
  const wrecks = unitsOf(m, SIDE).flatMap((u) => lootOf(m, u) ?? []);
  const homeCrew = wrecks.filter((w) => homeDistance(m, w) < HOME).length; // by where they loot, not where they are
  const want = p.lootCrew[m.levels[SIDE].renown] ?? 0;
  if (homeCrew < want) send(m, want - homeCrew, wrecksFor(m, false));
  if (!p.fieldLoot) return;
  const out = wrecks.length - homeCrew;
  if (out < FIELD) send(m, FIELD - out, wrecksFor(m, true));
}

/** Scavs the loot crew counts on, so the brain trains them on top of its miners. */
export const crewSize = (m: Match, p: PackParams): number => (p.lootCrew[m.levels[SIDE].renown] ?? 0) + (p.fieldLoot ? FIELD : 0);
