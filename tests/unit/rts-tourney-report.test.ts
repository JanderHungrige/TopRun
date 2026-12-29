import { writeFileSync } from 'node:fs';
import { describe, it } from 'vitest';
import { COMMANDER_UNITS, type CommanderUnit } from '../../src/data/rts/commander-kinds';
import type { Difficulty } from '../../src/data/rts/difficulty';
import { FAMILIES, FAMILY, type Family } from '../../src/data/rts/families';
import type { UnitKind } from '../../src/data/rts/match-kinds';
import type { MapId } from '../../src/data/rts/match-map';
import { MAPS } from '../../src/data/rts/maps';
import { BOT_CASUAL, BOT_STEADY } from '../../src/game/rts/bot-commander';
import { playEntry, summarize, type Played, type Summary } from '../../src/game/rts/tourney';

// The full test's tournament report (doc 215): every family on every map and difficulty, RTS_SEEDS seeds each, the
// steady commander bot against the family's brain (RTS_BOT=casual: the average player, doc 216). Skipped unless
// RTS_TOURNEY=1; RTS_TOURNEY_OUT writes the results as JSON; RTS_MAPS / RTS_FAMILIES / RTS_LEVELS (comma-separated)
// narrow it.

const list = <T extends string>(env: string | undefined, all: readonly T[]): T[] =>
  env ? (env.split(',') as T[]).filter((x) => all.includes(x)) : [...all];
const LEVELS: readonly Difficulty[] = ['easy', 'normal', 'hard', 'brutal'];
const OURS = Object.keys(COMMANDER_UNITS) as CommanderUnit[];

const pct = (x: number): string => `${Math.round(x * 100)}%`.padStart(5);
const f1 = (x: number): string => (Number.isNaN(x) ? '  —' : x.toFixed(1).padStart(5));
const kinds = (r: Partial<Record<UnitKind, number>>): string =>
  (Object.entries(r) as [UnitKind, number][]).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');

function line(label: string, s: Summary): string {
  return `${label.padEnd(22)} n${String(s.n).padStart(3)} won${pct(s.won)} lost${pct(s.lost)} open${pct(s.open)} ` +
    `len ${f1(s.length[0])}/${f1(s.length[1])}/${f1(s.length[2])} shot${f1(s.firstShot)} hit${f1(s.firstHit)} ` +
    `lull${f1(s.lull)} trade ${s.exchange.toFixed(2)} army@3/6/10/15 ${s.windows.map((w) => f1(w)).join('/')}`;
}

function report(ps: Played[], families: Family[], maps: MapId[], levels: Difficulty[]): string {
  const out: string[] = [];
  const of = (f: (p: Played) => boolean): Played[] => ps.filter(f);
  for (const family of families) {
    const theirs = FAMILY[family].units;
    out.push(`== ${family}`);
    for (const level of levels) out.push(line(level, summarize(of((p) => p.family === family && p.level === level), [OURS, theirs])));
    for (const map of maps) {
      out.push(line(`normal ${map}`, summarize(of((p) => p.family === family && p.level === 'normal' && p.map === map), [OURS, theirs])));
    }
    const all = summarize(of((p) => p.family === family), [OURS, theirs]);
    out.push(`  commander made: ${kinds(all.made[0])}`, `  commander never: ${all.unused[0].join(', ')}`);
    out.push(`  ${family} made: ${kinds(all.made[1])}`, `  ${family} never: ${all.unused[1].join(', ')}`);
    out.push(`  stuck: ${kinds(all.stuck) || 'none'}`);
  }
  return out.join('\n');
}

describe.skipIf(!process.env['RTS_TOURNEY'])('RTS full-test tournament (doc 215)', () => {
  it('plays every family on every map and difficulty', () => {
    const maps = list(process.env['RTS_MAPS'], Object.keys(MAPS) as MapId[]);
    const families = list(process.env['RTS_FAMILIES'], FAMILIES);
    const levels = list(process.env['RTS_LEVELS'], LEVELS);
    const seeds = Array.from({ length: Number(process.env['RTS_SEEDS'] ?? 3) }, (_, i) => i + 1);
    const bot = process.env['RTS_BOT'] === 'casual' ? BOT_CASUAL : BOT_STEADY;
    const ps: Played[] = [];
    for (const family of families) for (const map of maps) for (const level of levels) for (const seed of seeds) {
      ps.push(playEntry({ map, family, level, seed }, bot));
    }
    const out = process.env['RTS_TOURNEY_OUT'];
    if (out) writeFileSync(out, JSON.stringify(ps.map((p) => ({ ...p, stats: { ...p.stats, trail: undefined, stuckIds: undefined } }))));
    console.log(report(ps, families, maps, levels));
  }, 3_600_000);
});
