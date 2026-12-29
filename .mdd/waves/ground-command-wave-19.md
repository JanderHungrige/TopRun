---
id: ground-command-wave-19
title: "Wave 19: The full test — every family, map and difficulty by bot tournament, a report against what makes a good RTS, and the fixes"
initiative: ground-command
initiative_version: 19
status: complete
depends_on: ground-command-wave-18
demo_state: "A tournament of the full-roster commander bot against all three families on all seven maps and four difficulties runs headless and prints win share, match length, first contact, lulls, unit use and stuck units; the report (doc 216) holds the findings against the RTS criteria and the fixes; on Normal the casual bot's matches run 12–13 minutes and no family is a walkover; the units no match called for and the turtle that outlasts Normal are listed in doc 216 and carried to waves 21 and 26; all of it is live."
created: 2026-12-29
hash: a61f0dc9
---

# Wave 19: The full test

## Demo-State
- `RTS_TOURNEY=1 npx vitest run tests/unit/rts-tourney-report.test.ts` plays the steady commander bot — able to train
  every fighting kind, by what it has seen (doc 214) — against the Swarm, the Warpacks and the Stewards on all seven maps and
  four difficulties, three seeds each, and prints per family and difficulty: the share won, lost and open; match
  length; the first shot and the first hit on the commander; the longest lull; the trade; units made and never made on
  each side; stuck units (doc 215).
- The report (doc 216) compares the numbers with the RTS criteria (fairness, match length 12–20 minutes on Normal,
  first attack later on easier levels, every unit used, counters, terrain and pathing, pacing) and lists the fixes;
  the tournament after the fixes shows them working (doc 216's after tables; `RTS_BOT=casual` for the average
  player).
- Live on the site.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| The bot plays the whole roster, by what it has seen | 214-rts-bot-roster | 126, 137, 172, 187, 189, 193, 196 | complete |
| Match statistics and the tournament | 215-rts-full-test-harness | 126, 144, 153, 154 | complete |
| The full-test report and its fixes | 216-rts-full-test-report | 214, 215, 144, 213 | complete |

## Order
215 (statistics, tournament) → baseline tournament (the old bot) → 214 (the whole roster) → second tournament →
216 (report, fixes, the bands of doc 144 re-measured) → third tournament → full suite, build → live.
