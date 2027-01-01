import { BROODS, NEST_WAKES } from '../../data/rts/cold';
import type { MatchMap } from '../../data/rts/match-map';
import { BUILDINGS } from '../../data/rts/match-kinds';
import type { Cold, Nest } from './cold-types';
import { addBuilding, addUnit, setCells } from './match';
import { OURS } from './heat';
import { orderGroup } from './match-move';
import type { Building, Match, Unit } from './match-types';

// The Swarm's frozen nests (doc 269), pure: lumps of ice with a brood asleep in them. The commander's fires wake them, and so does
// noise; what comes out is wild: no brain commands it, it goes for the nearest thing of the commander's.

/** How often the wild ones look for somewhere to go, in steps of a quarter second, and how far they look. */
const ROAM_EVERY = 40;
const ROAM = 40;

/** Puts a map's frozen nests on the ground. */
export function layNests(m: Match, map: MatchMap): void {
  if (!m.cold) return;
  for (const s of map.sleepers ?? []) m.cold.nests.push({ id: addBuilding(m, 1, 'cocoon', s.cx, s.cy, true).id, brood: s.brood, warm: 0 });
}

/** How near a frozen nest is to waking, 0 … 1: for how it sweats. */
export function stirring(m: Match, id: number): number {
  const n = m.cold?.nests.find((x) => x.id === id);
  const b = n ? m.byId.get(n.id) : undefined;
  if (!n || b?.cat !== 'building') return 0;
  return Math.min(1, Math.max(n.warm / NEST_WAKES.warmth, (BUILDINGS.cocoon.hp - b.hp) / NEST_WAKES.noise));
}

function warmed(m: Match, c: Cold, b: Building): boolean {
  for (let y = b.cy; y < b.cy + b.size; y++) for (let x = b.cx; x < b.cx + b.size; x++) if ((c.heat[y * m.cells + x] ?? 0) & OURS) return true;
  return false;
}

/** The ice bursts: the nest is gone and its brood stands where it was. */
function wake(m: Match, c: Cold, n: Nest, b: Building): void {
  m.byId.delete(b.id);
  m.buildings = m.buildings.filter((x) => x !== b);
  setCells(m, b.cx, b.cy, b.size, false);
  c.woken += 1;
  m.events.push({ type: 'woke', side: 1, x: b.x, y: b.y });
  BROODS[n.brood].forEach((kind, i) => {
    const u = addUnit(m, 1, kind, b.cx + 0.45 + (i % 3) * 0.55, b.cy + 0.5 + Math.floor(i / 3) * 0.9);
    u.wild = true;
  });
}

/** The nearest living thing of the commander's to a wild one. */
function preyOf(m: Match, u: Unit): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let least = ROAM;
  for (const t of [...m.units, ...m.buildings]) {
    if (t.side !== 0 || t.hp <= 0 || (t.cat === 'unit' && t.inside !== 0)) continue;
    const d = Math.hypot(t.x - u.x, t.y - u.y);
    if (d < least) [best, least] = [t, d];
  }
  return best;
}

function roam(m: Match): void {
  for (const u of m.units) {
    if (!u.wild || u.hp <= 0 || u.order.type !== 'idle' || u.target !== 0) continue;
    const at = preyOf(m, u);
    if (at) orderGroup(m, [u], at.x, at.y, true);
  }
}

/** One step of the nests (`dt` seconds): warmth adds up beside our fires and fades in the cold; warmth or noise wakes. */
export function stepNests(m: Match, c: Cold, dt: number): void {
  if (c.nests.length === 0 && c.woken === 0) return;
  for (const n of [...c.nests]) {
    const b = m.byId.get(n.id);
    if (b?.cat !== 'building' || b.hp <= 0) {
      c.nests = c.nests.filter((x) => x !== n); // shot to pieces in one blow: nobody wakes
      continue;
    }
    n.warm = warmed(m, c, b) ? n.warm + dt : Math.max(0, n.warm - dt * NEST_WAKES.fades);
    if (n.warm < NEST_WAKES.warmth && b.hp > BUILDINGS.cocoon.hp - NEST_WAKES.noise) continue;
    c.nests = c.nests.filter((x) => x !== n);
    wake(m, c, n, b);
  }
  if (c.woken > 0 && Math.round(m.tick / 5) % (ROAM_EVERY / 5) === 0) roam(m);
}
