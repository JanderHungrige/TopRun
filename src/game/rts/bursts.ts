import type { Wet } from '../../data/rts/burst-art';
import { CALIBRE, calibreOf, collapseOf, type Calibre } from '../../data/rts/calibres';
import { BUILDINGS, type BuildingKind } from '../../data/rts/match-kinds';
import type { MatchEvent } from './event-types';
import type { GroundKind } from './terrain-types';

// The bursts on the battlefield and the craters they leave (doc 277), pure: which event throws up earth where, how many are
// shown at once, which craters stay. The scene's alone: nothing here changes the match.

export interface Burst {
  calibre: Calibre;
  x: number;
  y: number;
  /** The match's clock when it goes off (a shell in the air has yet to land). */
  at: number;
  /** Which of the calibre's pictures, 0 … 1. */
  pick: number;
  /** It leaves a crater: not where it hit a building, a bridge or water. */
  scar: boolean;
  /** It throws up water. */
  wet: Wet | null;
}

export interface Crater {
  calibre: Calibre;
  x: number;
  y: number;
  at: number;
  pick: number;
}

export interface BurstField {
  list: Burst[];
  craters: Crater[];
}

export const BURSTS_MAX = 24;
export const CRATERS_MAX = 260;
const SPREAD = 0.4; // cells round a squad's middle its figures fire from, as the shot effects draw them
const SALVO = 4;

export const newBursts = (): BurstField => ({ list: [], craters: [] });

type Shot = Extract<MatchEvent, { type: 'shot' }>;

/** A number between 0 and 1 that belongs to a place and a time: the same hit always looks the same. */
const pickAt = (x: number, y: number, n: number): number => {
  const v = Math.sin(x * 12.9898 + y * 78.233 + n * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

/** What lies where: the match's ground (`kindAt`). */
export type KindAt = (x: number, y: number) => GroundKind;

const burst = (calibre: Calibre, x: number, y: number, at: number, scar: boolean): Burst => ({ calibre, x, y, at, pick: pickAt(x, y, at), scar, wet: null });

const isEarth = (kind: GroundKind): boolean => kind === 'open' || kind === 'ramp';

/** Whether a crater has earth all round: one that reached over a cliff's edge or into a river would hang in the air. */
const fits = (on: KindAt, x: number, y: number, r: number): boolean => isEarth(on(x, y)) && [[r, 0], [-r, 0], [0, r], [0, -r]].every(([dx = 0, dy = 0]) => isEarth(on(x + dx, y + dy)));

/** A burst where it really lands: water and ice splash, and only earth keeps a crater. */
function grounded(b: Burst, on: KindAt): Burst {
  const kind = on(b.x, b.y);
  const wet = kind === 'ice' ? 'ice' : kind === 'river' || kind === 'ford' ? 'water' : null;
  return { ...b, wet, scar: b.scar && fits(on, b.x, b.y, CALIBRE[b.calibre].deep) };
}

/** Where the shells of one shot land: a squad's side by side, a salvo's one after another, a building's on its front. */
function landings(e: Shot, i: number): { x: number; y: number; later: number } {
  if (e.size) {
    const p = pickAt(e.x1, e.y1, e.x0 + e.y0 + i) - 0.5;
    return { x: e.x1 + p * e.size * 0.8, y: e.y1 + e.size * 0.42, later: 0 };
  }
  if (e.look === 'salvo') return { x: e.x1 + (i - 1.5) * 0.18, y: e.y1 + Math.abs(i - 1.5) * 0.05, later: i * 0.06 };
  if (i === 0) return { x: e.x1, y: e.y1, later: 0 };
  return { x: e.x1 + Math.sin(i * 2.4) * SPREAD * 0.8, y: e.y1 + Math.cos(i * 2.4) * SPREAD * 0.8, later: i * 0.07 };
}

function shotBursts(e: Shot, time: number): Burst[] {
  const c = e.air ? null : calibreOf(e.look, e.by);
  if (!c) return [];
  const n = e.look === 'salvo' ? SALVO : Math.min(3, Math.max(1, e.n));
  return Array.from({ length: n }, (_, i) => {
    const { x, y, later } = landings(e, i);
    return burst(c.calibre, x, y, time + c.flight + later, !e.size);
  });
}

/** What an event throws up, and where. */
export const burstsOf = (e: MatchEvent, time: number, on: KindAt): Burst[] => thrownBy(e, time).map((b) => grounded(b, on));

/** Whether an event throws up earth at all. */
export const bursts = (e: MatchEvent): boolean => thrownBy(e, 0).length > 0;

function thrownBy(e: MatchEvent, time: number): Burst[] {
  if (e.type === 'shot') return shotBursts(e, time);
  if (e.type === 'mine') return [burst('mine', e.x, e.y, time, true)];
  if (e.type === 'charge' && e.blast) return [burst('charge', e.x, e.y, time, true)];
  if (e.type !== 'death' || !e.building || e.burnt) return [];
  const falls = collapseOf(BUILDINGS[e.kind as BuildingKind].size);
  return falls ? [burst(falls, e.x, e.y + e.size * 0.3, time, false)] : [];
}

/** Adds bursts; past the limit the smallest go unseen and leave only their crater. */
export function addBursts(f: BurstField, more: readonly Burst[]): void {
  if (more.length === 0) return;
  for (const b of more) if (b.scar) addCrater(f, b);
  f.list.push(...more);
  if (f.list.length <= BURSTS_MAX) return;
  f.list = [...f.list].sort((a, b) => CALIBRE[b.calibre].deep - CALIBRE[a.calibre].deep || b.at - a.at).slice(0, BURSTS_MAX);
}

/** A new crater: lost in a bigger one it falls into, in the place of smaller ones it swallows; the oldest go at last. */
function addCrater(f: BurstField, b: Burst): void {
  const r = CALIBRE[b.calibre].deep;
  const apart = (c: Crater): number => Math.hypot(c.x - b.x, c.y - b.y);
  if (f.craters.some((c) => CALIBRE[c.calibre].deep > r && apart(c) < CALIBRE[c.calibre].deep * 0.7)) return;
  const kept = f.craters.filter((c) => CALIBRE[c.calibre].deep > r || apart(c) >= r * 0.7);
  kept.push({ calibre: b.calibre, x: b.x, y: b.y, at: b.at, pick: b.pick });
  f.craters = kept.slice(-CRATERS_MAX);
}

/** Lets the bursts go that are over. */
export function stepBursts(f: BurstField, time: number): void {
  if (f.list.some((b) => time > b.at + CALIBRE[b.calibre].life)) f.list = f.list.filter((b) => time <= b.at + CALIBRE[b.calibre].life);
}

/** A storm went over the ground (doc 248): the craters are filled. */
export function fillCraters(f: BurstField, time: number): void {
  f.craters = f.craters.filter((c) => c.at > time);
}
