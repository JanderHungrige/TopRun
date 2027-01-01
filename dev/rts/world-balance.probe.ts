// The world balance probe (docs 179, 228): the steady commander bot plays every mission of one world on each
// difficulty and seed as a player would (the mission's start, only what is unlocked) and writes one line a match to
// RTS_OUT (default reports/balance-world-<n>.txt; reports/ is never committed). Vitest 5 hides a passing test's
// console, hence the file. Not a test of its own — copy it into tests/unit to run it, then move the copy out again
// (no probe stays there):
//   cp dev/rts/world-balance.probe.ts tests/unit/zz-world-balance.test.ts
//   RTS_WORLD=2 npx vitest run tests/unit/zz-world-balance.test.ts && cat reports/balance-world-2.txt
//   mv tests/unit/zz-world-balance.test.ts <scratchpad>/
// RTS_LEVELS (default easy,normal,hard,brutal), RTS_SEEDS (default 1,2), RTS_MISSIONS (default the whole world, e.g.
// c2m2). Hard and Brutal run to 1.5 × the par. A whole world on four levels and two seeds takes a little over two
// minutes. RTS_BOT=casual: the average player (doc 216) instead of the steady one; hold: one who stays at home (doc 271).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { it } from 'vitest';
import type { Difficulty } from '../../src/data/rts/difficulty';
import { MISSIONS } from '../../src/data/rts/missions';
import { BOT_CASUAL, BOT_HOLD, BOT_STEADY, commanderBot } from '../../src/game/rts/bot-commander';
import { tickMission } from '../../src/game/rts/mission';
import { parSeconds } from '../../src/game/rts/objectives';
import { startMission } from '../../src/game/rts/replay';

const list = (v: string | undefined, d: string): string[] =>
  (v ?? d).split(',').map((s) => s.trim()).filter((s) => s !== '');

it('world balance probe', () => {
  const world = Number(process.env['RTS_WORLD'] ?? '2');
  const levels = list(process.env['RTS_LEVELS'], 'easy,normal,hard,brutal') as Difficulty[];
  const seeds = list(process.env['RTS_SEEDS'], '1,2').map(Number);
  const only = list(process.env['RTS_MISSIONS'], '');
  const out = process.env['RTS_OUT'] ?? `reports/balance-world-${world}.txt`;
  const bot = { casual: BOT_CASUAL, hold: BOT_HOLD }[process.env['RTS_BOT'] ?? ''] ?? BOT_STEADY;
  const rows: string[] = [];
  for (const mission of MISSIONS.filter((m) => m.world === world && (only.length === 0 || only.includes(m.id)))) {
    for (const d of levels) {
      for (const seed of seeds) {
        const live = startMission(mission, seed, d);
        const brains = [...live.brains, commanderBot(bot)];
        const cap = parSeconds(mission, d) * (d === 'hard' || d === 'brutal' ? 1.5 : 1) + 5;
        while (!live.m.result && live.m.time < cap) tickMission(live.m, brains, mission, live.run);
        const m = live.m;
        const own = m.units.filter((u) => u.side === 0).length;
        rows.push(`${mission.id} ${d.padEnd(6)} s${seed} ${String(m.result).padEnd(5)} t=${Math.round(m.time)}s ` +
          `par=${parSeconds(mission, d)} burnt=${live.run.burnt} met=${live.run.met.join(',')} own=${own}`);
      }
    }
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, rows.join('\n') + '\n');
}, 3_600_000);
