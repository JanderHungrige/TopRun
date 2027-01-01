---
id: 275-rts-hewer-brain
title: RTS Ice Hewer Brain - Waves That Wait for the Snow, Snuffers Sent at the Brightest Fire, and Their Balance
edition: TopRun
depends_on: [274-rts-hewers, 158-rts-warpack-ai, 141-rts-difficulty, 153-rts-balance-kit]
relates: [271-rts-winter-campaign, 218-rts-enemy-defences]
source_files:
  - src/game/rts/hewer-ai.ts
  - src/game/rts/hewer-mix.ts
  - src/data/rts/difficulty-hewers.ts
  - src/game/rts/enemy-brain.ts
  - src/data/rts/counters.ts
routes: []
models: []
test_files:
  - tests/unit/rts-hewer-ai.test.ts
  - tests/unit/rts-counters.test.ts
data_flow: writes-existing
last_synced: 2027-01-01
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, hewers, ai, difficulty, balance, blizzard, ground-command]
path: Game/RTS/Ice Hewer Brain
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Ice Hewer Brain

## Purpose
`hewerBrain` plays by the rules through `issue()` like the others and shares their steps (waves, scouting, raids, expanding, guards). Its own character: **it goes with the snow.**

## The brain
- **Economy:** cutters mine; the hall and the yard give blue ice by themselves. Lodges when supply runs short, a second one at a set time, the yard at deep frost 1, a second hall at the difficulty's time.
- **Mix:** axe bearers and block throwers by a ratio (more throwers against fliers and tanks); from deep frost 1 snuffers for the commander's fires (one squad for every two that burn), drift stalkers by a share, one storm caller, sleds against vehicles,
  birds by a share; from deep frost 2 shagbacks by a share and glacier slings against hard points.
- **Waves with the snow:** a wave that is due within 45 s goes at once when a blizzard begins (from Normal). A storm caller that walks with a wave blows its horn within 14 cells of the commander's things, if no blizzard blows.
- **Snuffers** go in pairs of squads for the commander's outermost fire (`brightest`, doc 267), again and again at the difficulty's gap; on Easy never on their own.
- **Drift stalkers** wait in the snow by the ways to the mineral fields (the skulkers' step, doc 201) and strike what passes.
- **Scouting and raids:** a cutter, then a bird; birds raid the miners on Hard and Brutal.

## Difficulties (`src/data/rts/difficulty-hewers.ts`)
The Warpacks' steps (doc 158): Easy late and small, no yard before 12 minutes, never deep frost 2, never expands; Normal plays the plain rules; Hard earlier, more, expands and raids; Brutal has the open cheats (income, no fog).

## Balance
Doc 153's bands at equal value in the fight lab, **on cold ground and once more on warm ground**: on warm ground every Hewer must lose clearly to what it beats in the cold. The numbers are the exchange (value they lose / value we lose; above 1 we win), measured 2027-01-01:

| ours | against | cold | warm |
|---|---|---|---|
| rifles | axe bearers | 0.66 | 3.3 |
| rifles | block throwers | 0.99 | 2.85 |
| rifles | shagback | 0.79 | 1.6 |
| rifles | storm caller | 2.5 | |
| rifles | chase sled | 5.4 | |
| rifles | glacier sling (reached) | 1.09 | |
| rifles | storm bird | 7.5 | |
| rockets | axe bearers, block throwers | 0.26, 0.34 | |
| rockets | shagback | 2.5 | |
| tank | axe bearers | 1.11 | 4.0 |
| tank | block throwers | 0.74 | 2.4 |
| tank | chase sled | 0.49 | |
| tank | glacier sling (reached) | 2.1 | |
| tank | shagback | | 2.7 |

So each side has its own answer: sleds and block throwers hold tanks up, rifles shoot sleds and birds, rockets are for the beast, and flame throwers beat nearly all of them, which is the point of the whole people. Twenty-three counter tips (`counters.ts`) say so in the game.

**A band without fields.** In the last stove (doc 271) they mine nothing: `stipend` gives them so many minerals a second from elsewhere, the band that comes out of the night. The word that the enemy is bled dry (`bledDry`, doc 201) is therefore only said where a map had fields for it at all.

**In the campaign** the steady test commander's results are in doc 271.

## Tests
`rts-hewer-ai.test.ts`: it mines, builds lodges and a yard, reaches deep frost, trains the mix; goes with a blizzard; snuffers reach and douse a drum; the caller calls a blizzard near the front; the steady test commander beats Easy and Normal (`rts-campaign-balance.test.ts`, missions 1 and 2 of the winter).
