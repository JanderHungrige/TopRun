import { ICE } from '../../data/rts/cold';
import { UNITS } from '../../data/rts/match-kinds';
import type { Mission } from '../../data/rts/mission-types';
import { seesThing } from './fog';
import { burns, mayBurn } from './heat';
import { hewn } from './ice-coat';
import type { Match } from './match';
import type { Cue } from './mission-cues';
import type { Run } from './objectives';

// The winter's radio (doc 271), pure: somebody of ours has gone cold, a blizzard is near, the ice cracks, a frozen nest is
// seen and wakes, the Ice Hewers, their snuffers and their horn (doc 274), a heat plant goes out, the Stewards' mild ground and the first of their lights that falls, the post at the
// road's end, the stove's night. Each is said once (mission-cues.ts).

/** Glow from which the Stewards' ground counts as lit (heat.ts). */
const LIT = 128;
/** When the far post calls first. */
const POST_AT = 14;

const ours = (m: Match) => m.units.filter((u) => u.side === 0 && u.hp > 0 && u.inside === 0 && !u.held);
const cellOf = (m: Match, x: number, y: number): number => Math.floor(y) * m.cells + Math.floor(x);

/** The ice under one of ours has begun to crack. */
function cracking(m: Match): boolean {
  const c = m.cold;
  if (!c || c.lake.length === 0) return false;
  const lake = new Set(c.lake);
  return ours(m).some((u) => {
    const i = cellOf(m, u.x, u.y);
    return !UNITS[u.kind].air && lake.has(i) && (c.ice[i] ?? ICE.full) < ICE.warns;
  });
}

/** What the cold, the ice and the nests give to say; looked at twice a second. */
export function winterCues(m: Match, run: Run): Cue[] {
  const c = m.cold;
  if (!c) return [];
  const out: Cue[] = [];
  const say = (id: string, speaker: Cue['speaker'], key: Cue['key']): void => void out.push({ id, speaker, key });
  const people = ours(m);
  if (c.storm.told) say('storm', 'ortega', 'cmd.w.storm');
  if (people.some((u) => !UNITS[u.kind].air && u.warm <= 0)) say('cold', 'major', 'cmd.w.cold');
  if (cracking(m)) say('crack', 'ortega', 'cmd.w.crack');
  if (c.nests.some((n) => { const b = m.byId.get(n.id); return b?.cat === 'building' && seesThing(m, 0, b); })) say('nest', 'ortega', 'cmd.w.nest');
  if (m.units.some((u) => u.side === 1 && hewn(u) && u.hp > 0 && seesThing(m, 0, u))) say('hewers', 'ortega', 'cmd.w.hewers');
  if (c.doused.length > 0) say('doused', 'ortega', 'cmd.w.doused');
  if (c.horn) say('horn', 'major', 'cmd.w.horn');
  if (c.woken > 0) say('woke', 'ortega', 'cmd.w.woke');
  if (m.buildings.some((b) => b.side === 0 && b.kind === 'heater' && b.done && !b.held && !b.off && !burns(b))) say('out', 'ortega', 'cmd.w.out');
  if (people.some((u) => (m.glow[cellOf(m, u.x, u.y)] ?? 0) >= LIT)) say('warmer', 'ortega', 'cmd.w.warmer');
  if ((run.fallen.spire ?? 0) + (run.fallen.beacon ?? 0) > 0) say('colder', 'ortega', 'cmd.w.colder');
  return out;
}

/** The sergeant of the post at the road's end: at the start, under fire, and when the soup has come. */
export function postCues(m: Match, hit: boolean): Cue[] {
  const out: Cue[] = [];
  if (m.time >= POST_AT) out.push({ id: 'outStart', speaker: 'nyland', key: 'cmd.ny.start' });
  if (hit) out.push({ id: 'outHit', speaker: 'nyland', key: 'cmd.ny.hit' });
  if (m.outpost?.relieved) out.push({ id: 'outIn', speaker: 'nyland', key: 'cmd.ny.in' });
  return out;
}

/** A night's half time, its last minute, and the last hut that could be burnt. */
export function nightCues(m: Match, hold: number): Cue[] {
  const out: Cue[] = [];
  if (m.time >= hold / 2 && m.time < hold - 60) out.push({ id: 'half', speaker: 'ortega', key: 'cmd.w.half', params: { min: Math.ceil((hold - m.time) / 60) } });
  if (m.time >= hold - 60 && m.time < hold) out.push({ id: 'last', speaker: 'ortega', key: 'cmd.w.last' });
  if ((m.cold?.burnt ?? 0) > 0 && !m.buildings.some((b) => b.kind !== 'heater' && mayBurn(m, b))) out.push({ id: 'hut', speaker: 'ortega', key: 'cmd.w.hut' });
  return out;
}

/** After the valley has fallen: the nearest anybody comes to saying it. */
export const afterwards = (mission: Mission): Cue[] => (mission.id !== 'c4m6' ? [] : [
  { id: 'yesterday', speaker: 'ortega', key: 'cmd.w.yesterday' }, { id: 'subject', speaker: 'major', key: 'cmd.w.subject' },
]);
