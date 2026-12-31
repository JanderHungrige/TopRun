import { createRng, type Rng } from '../../core/rng';
import { BIRD_OF, CRITTERS, CRITTERS_MOST, LIVES_IN, type CritterKind, type Haunt } from '../../data/rts/critters';
import { UNITS } from '../../data/rts/match-kinds';
import { MAPS } from '../../data/rts/maps';
import { sees, seesThing } from './fog';
import type { Match, Unit } from './match';
import { KIND } from './terrain';

// The land's small life (doc 244), pure: insects, small animals and drifting things near what the commander looks at.
// They live from their own random numbers and only read the match, so replays and saves never notice them. They turn
// up where the commander sees, get out of the way of units, and birds burst out of the green when somebody comes
// through or something blows up near it.

export interface Critter {
  kind: CritterKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds since it came and until it goes. */
  age: number;
  left: number;
  /** Seconds until it stops or starts moving. */
  turn: number;
  moving: boolean;
  /** Its own number, 0 to 1: size, colour, beat. */
  own: number;
}

/** The part of the map on the screen, in cells. */
export interface View {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Wildlife {
  list: Critter[];
  rng: Rng;
  next: number;
  /** Blocks of the green (4 x 4 cells) whose birds are up, and until when. */
  up: Map<number, number>;
  tick: number;
}

export const FADE = 0.6;
const EVERY = 0.3;
/** Tries when a match opens, so the land is alive at once. */
const FIRST = 60;
/** With fewer than this about (the view has jumped), more is tried at once. */
const FEW = 10;
const BLOCK = 4;
const BIRDS_BACK = 50;
/** Cells beyond the view something may be before it is let go. */
const BEYOND = 6;
const LOUD = 7;

export const newWildlife = (seed = 1): Wildlife => ({ list: [], rng: createRng(seed), next: -Infinity, up: new Map(), tick: -1 });

const between = (r: Rng, [a, b]: readonly [number, number]): number => a + r.next() * (b - a);
const cellOf = (m: Match, x: number, y: number): number => {
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  return cx < 0 || cy < 0 || cx >= m.cells || cy >= m.cells ? -1 : cy * m.cells + cx;
};
const free = (m: Match, i: number): boolean => i >= 0 && m.grid.blocked[i] === 0;
const isWater = (m: Match, i: number): boolean => m.ground.kind[i] === KIND.river || m.ground.kind[i] === KIND.ford;

/** Whether a haunt is found at a point. */
function haunted(m: Match, haunt: Haunt, x: number, y: number): boolean {
  const i = cellOf(m, x, y);
  if (i < 0) return false;
  switch (haunt) {
    case 'open':
      return free(m, i) && m.ground.kind[i] === KIND.open && m.ground.brush[i] !== 2;
    case 'green':
      return m.ground.brush[i] === 1;
    case 'water':
      return isWater(m, i);
    case 'bank':
      return free(m, i) && !isWater(m, i) && [1, -1, m.cells, -m.cells].some((d) => isWater(m, i + d));
    case 'wreck':
      return m.wrecks.some((w) => Math.hypot(w.x - x, w.y - y) < 0.6);
    case 'none':
      return false;
    default:
      throw new Error(`unhandled: ${haunt satisfies never}`);
  }
}

const feet = (m: Match): Unit[] => m.units.filter((u) => u.inside === 0 && !UNITS[u.kind].air && (u.side === 0 || seesThing(m, 0, u)));
const nearest = (units: readonly Unit[], x: number, y: number, r: number): Unit | undefined =>
  units.find((u) => Math.abs(u.x - x) < r && Math.abs(u.y - y) < r && Math.hypot(u.x - x, u.y - y) < r);

function born(r: Rng, kind: CritterKind, x: number, y: number): Critter {
  const s = CRITTERS[kind];
  return { kind, x, y, vx: 0, vy: 0, age: 0, left: between(r, s.life), turn: between(r, s.rest), moving: false, own: r.next() };
}

/** Where the wind blows to: a world's own wind (doc 260), else east. */
const windward = (m: Match): number => (m.wind ? ((m.wind.dir - 2) * Math.PI) / 4 : 0);

/** Points it another way: anywhere, except what the wind drives, which goes with it (`lee`). */
function head(r: Rng, c: Critter, lee: number, away?: number): void {
  const wind = c.kind === 'tumbleweed' || c.kind === 'dustdevil';
  const a = away ?? (wind ? lee + (r.next() - 0.5) * 0.9 : r.next() * Math.PI * 2);
  const v = CRITTERS[c.kind].speed * (0.8 + c.own * 0.4);
  [c.vx, c.vy] = [Math.cos(a) * v, Math.sin(a) * v];
}

/** Lets something turn up somewhere in the view, if the place suits it. */
function appear(m: Match, w: Wildlife, v: View, units: readonly Unit[]): void {
  if (w.list.length >= CRITTERS_MOST) return;
  const r = w.rng;
  const kinds = LIVES_IN[MAPS[m.map].world ?? 'desert'];
  let left = r.next() * kinds.reduce((sum, k) => sum + CRITTERS[k].share, 0);
  const kind = kinds.find((k) => (left -= CRITTERS[k].share) < 0);
  if (!kind || w.list.filter((c) => c.kind === kind).length >= CRITTERS[kind].most) return;
  const wreck = kind === 'flies' ? m.wrecks[Math.floor(r.next() * m.wrecks.length)] : undefined;
  const x = wreck?.x ?? v.x0 + r.next() * (v.x1 - v.x0);
  const y = wreck?.y ?? v.y0 + r.next() * (v.y1 - v.y0);
  if (!haunted(m, CRITTERS[kind].haunt, x, y) || !sees(m, 0, x, y) || nearest(units, x, y, CRITTERS[kind].shy + 1)) return;
  w.list.push(born(r, kind, x, y));
}

/** Birds burst out of the green at a point, once in a while a block. */
function burst(m: Match, w: Wildlife, x: number, y: number): void {
  if (m.ground.brush[cellOf(m, x, y)] !== 1) return;
  const block = Math.floor(y / BLOCK) * m.cells + Math.floor(x / BLOCK);
  if ((w.up.get(block) ?? 0) > m.time) return;
  w.up.set(block, m.time + BIRDS_BACK);
  const n = 2 + Math.floor(w.rng.next() * 4);
  const away = w.rng.next() * Math.PI * 2;
  for (let i = 0; i < n && w.list.length < CRITTERS_MOST; i++) {
    const c = born(w.rng, BIRD_OF[MAPS[m.map].world ?? 'desert'], x + w.rng.next() - 0.5, y + w.rng.next() - 0.5);
    head(w.rng, c, 0, away + (w.rng.next() - 0.5) * 1.3);
    w.list.push({ ...c, moving: true, turn: 9 });
  }
}

/** What startles the birds: a unit on its way through the green, a blast near it. */
function startle(m: Match, w: Wildlife, units: readonly Unit[]): void {
  if (w.tick === m.tick) return;
  w.tick = m.tick;
  for (const u of units) if (Math.hypot(u.x - u.px, u.y - u.py) > 0.01 && w.rng.next() < 0.04) burst(m, w, u.x, u.y);
  for (const e of m.events) {
    const blast = e.type === 'mine' || (e.type === 'charge' && e.blast) || (e.type === 'death' && e.building);
    if (!blast || !sees(m, 0, e.x, e.y)) continue;
    for (let i = 0; i < 12; i++) burst(m, w, e.x + (w.rng.next() * 2 - 1) * LOUD, e.y + (w.rng.next() * 2 - 1) * LOUD);
  }
}

/** One creature's way for `dt`: go and rest in turn, away from whoever comes too near, never onto blocked ground. */
function live(m: Match, w: Wildlife, c: Critter, units: readonly Unit[], dt: number): void {
  const s = CRITTERS[c.kind];
  c.age += dt;
  c.left -= dt;
  c.turn -= dt;
  const foe = s.shy > 0 ? nearest(units, c.x, c.y, s.shy) : undefined;
  if (foe) {
    head(w.rng, c, 0, Math.atan2(c.y - foe.y, c.x - foe.x) + (w.rng.next() - 0.5) * 0.6);
    [c.moving, c.turn, c.left] = [true, 0.3, Math.min(c.left, 1.6)]; // off, and into its hole
  } else if (c.turn <= 0) {
    c.moving = !c.moving || s.rest[1] === 0;
    c.turn = Math.max(0.05, between(w.rng, c.moving ? s.go : s.rest));
    if (c.moving && c.kind !== 'bird' && c.kind !== 'lark') head(w.rng, c, windward(m));
  }
  if (!c.moving || s.speed === 0) return;
  const [x, y] = [c.x + c.vx * dt, c.y + c.vy * dt];
  if (s.walks && !free(m, cellOf(m, x, y))) {
    if (s.rest[1] === 0) c.left = Math.min(c.left, FADE); // driven against a rock: it ends there
    else c.moving = false;
    return;
  }
  [c.x, c.y] = [x, y];
}

/** The land's life for this frame. */
export function stepWildlife(m: Match, w: Wildlife, v: View, dt: number): void {
  const units = feet(m);
  startle(m, w, units);
  for (const c of w.list) live(m, w, c, units, dt);
  w.list = w.list.filter((c) => c.left > 0 && c.x > v.x0 - BEYOND && c.x < v.x1 + BEYOND && c.y > v.y0 - BEYOND && c.y < v.y1 + BEYOND);
  w.next -= dt;
  if (w.next > 0) return;
  const opening = w.next === -Infinity;
  const tries = opening ? FIRST : w.list.length < FEW ? 4 : 1;
  for (let i = 0; i < tries; i++) appear(m, w, v, units);
  if (opening) for (const c of w.list) c.age = FADE;
  w.next = EVERY;
}

/** How strongly one shows, 0 to 1. */
export const critterAlpha = (c: Critter): number => Math.max(0, Math.min(1, c.age / FADE, c.left / FADE));
