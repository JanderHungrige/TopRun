---
id: 216-rts-full-test-report
title: RTS Full Test Report - Every Family, Map and Difficulty Against What Makes a Good RTS, and the Fixes
edition: TopRun
depends_on: [214-rts-bot-roster, 215-rts-full-test-harness, 144-rts-ai-balance, 213-rts-swarm-balance-2]
relates: [125-rts-hive-ai, 141-rts-difficulty, 158-rts-warpack-ai, 164-rts-steward-ai, 187-rts-height-maps]
source_files:
  - src/game/rts/hive-war.ts
  - src/game/rts/wave-intel.ts
  - src/game/rts/wave-siege.ts
  - src/game/rts/steward-mix.ts
  - src/game/rts/steward-ai.ts
  - src/game/rts/bot-commander.ts
  - src/data/rts/difficulty.ts
  - src/data/rts/difficulty-packs.ts
  - src/data/rts/difficulty-stewards.ts
  - src/i18n/ui-en-rts.ts
  - src/i18n/ui-de-rts.ts
routes: []
models: []
test_files:
  - tests/unit/rts-wave-fixes.test.ts
  - tests/unit/rts-difficulty.test.ts
  - tests/unit/rts-steward-ai.test.ts
  - tests/unit/rts-tourney-report.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, balance, playtest, full-test, difficulty, waves, pacing, ground-command]
path: Game/RTS/Balance/FullTest/Report
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - A full turtle holds 40 minutes on Normal on 11 of 21 family and map pairs (wave 21, 26) — since doc 229 the enemy bleeds dry against it and the match can be ended
  - The commander bot never trains the mortar, commando, artillery, buggy, Stomper, gunship, lifter or strafer (wave 26)
---

# RTS Full Test — Report and Fixes

## Purpose
The owner asked for a complete test of balance, fun and match structure with the new units and the 3D terrain
(canyons, plateaus, ramps), measured against what makes a good real-time strategy game (the research report: fair
factions, a match that builds up, no walkovers, every unit with a job, soft counters, terrain that matters, a first
attack that comes later on easier levels, 12–20 minutes on Normal). This doc holds the findings, the fixes and the
numbers before and after. The tools are doc 215 (statistics, tournament) and doc 214 (a bot that plays the whole
roster).

## Method
- **Tournament** (doc 215): the commander bot against the Swarm, the Warpacks and the Stewards on all seven maps and
  four difficulties, headless, fog on, 40-minute limit. Seeds gave near-identical results, so the baseline used one
  seed (84 matches a difficulty), the final one three (252 a bot).
- **Two reference players.** The *steady* bot (doc 126: 14 miners, attacks at 24 ± 6 supply, a few defences, all
  research) plays like a good, steady player and sets the win bands of doc 144. The *casual* bot (`BOT_CASUAL`: 10
  miners, attacks at 32 ± 6) is the average player; the match lengths are read off it. A human makes more mistakes
  than either, so real matches run longer still.
- **Levers.** One change at a time on Normal and Hard (21 matches each), the rest unchanged.
- **Lab fights** (doc 153) with the armies of a real match, to tell unit balance from behaviour.
- **Traces** of single matches: every 2 s, who stands where, fights and what each side lost.

## Findings (before the fixes)
1. **Waves fed in one by one.** The enemy brains sent every idle unit after the wave, counted units at home when
   judging whether a wave had broken, and fell back only at 30 %: what was trained during an attack walked to the
   front alone and died. On the dunes trace 13 aliens died at the commander's ramp for no commander loss (2 rifle
   squads, an MG nest at the ramp foot and sandbags).
2. **No home defence while a wave was out**, and a wave did not weigh the commander's defences it had seen.
3. **Hard was Normal for two families.** The steady bot won Hard 71 % (Swarm), 71 % (Warpacks) and 100 % (Stewards),
   then fell off a cliff to Brutal (29 / 43 / 14 %): Hard mined ×1.15 / ×1.2 / ×1.02, Brutal ×1.6 and sees everything.
4. **Normal ended at the first big push**: medians 9.2 (Swarm), 9.7 (Warpacks), 9.8 (Stewards) minutes; the bot's
   first attack at about 9–10 minutes won.
5. **Half the roster unused.** The bot never made 11–13 of its 23 kinds; the Swarm never made the quill, maw, thorn or
   bearer, the Warpacks the rattler, the Stewards the bulwark, glint, shroud, dart, ferry or luminary.
6. **Few stuck units** (10 or fewer a family over all matches): pathing on the new heights works.
7. **The first hit on the commander comes later on easier levels**, as it should: Easy 7.8, Normal 5.3–6.8, Hard
   4.3–5.6, Brutal 3.9 minutes.
8. **Wrong texts.** The Warpacks' and the Stewards' Brutal lines said "45 % more" and "a quarter more"; the code had
   ×1.6 for both since a later balance wave.

## What decides a match (the deeper test)
- **The length follows the player's attack, not the enemy's strength.** No single enemy lever moved the Normal
  median by more than about a minute (21 matches each, after the wave fixes below):

  | lever | median (min) | bot won |
  |---|---|---|
  | none | 11.1 | 100 % |
  | main building health ×2 | 11.3 | 100 % |
  | MG nest health 500 → 350 | 10.8 | 90 % |
  | waves 4 units bigger, a minute later | 10.9 | 100 % |
  | enemy mining ×1.15 | 11.3 | 90 % |
  | enemy expands at 8:00 | 11.3 | 100 % |
  | more workers, earlier second base (two steps) | 11.3 / 10.4 | 100 % |
  | three MG nests for the enemy (a stand-in for static defence) | +0.5–1 | 100 % |
  | waves wait for 2.5× / 4× strength against a held height | 11.1 / 10.9 | 95 / 100 % |
  | the commander without research | about +1 (Normal) | 100 % |
  | the bot attacks at 32 / 40 supply instead of 24 | 11.9 / 13.4 | 100 % |

- **Combined arms wins the decisive fight.** The trace of the dunes match: the Swarm's 13 defenders (2300 value) met
  the bot's 11 (2380) in the open below the hive and died in ten seconds for a rifleman squad and a rocket team (about
  400). Replayed in the lab with the same armies, the bot loses 300–500 when its infantry stands in front of its tanks
  (as it arrives in the match) and 900–1700 with the tanks in front: the formation alone triples the cost. Against
  infantry in front, every alien army of equal value loses 2.3 to 14 times as much (only the Warpacks' melee core
  comes near even). That is the good-player advantage of a mixed army with medics, and it is why the first push of a
  steady player wins.
- **Not the cause**: units fighting one by one at home (a gathered defence — rally between the main building and the
  danger, go in together — changed nothing measurable and was not kept), research (+1 minute at most), the plateau
  bonus, the size of the main building.
- **A full turtle** (`BOT_TURTLE`: never attacks, everything into defences) holds 40 minutes on Normal on most maps.
  The waves do come — on the salt pan the Swarm razed 43 of its buildings — but the turtle rebuilds and repairs, the
  Swarm lost 16,775 value for 1,025 and had mined its fields dry by minute 32. Neither patience nor shelling with the
  long guns on flat ground too (tried, not kept) changed that much; the turtle does not win either. The enemies'
  own static defences and a real siege are wave 21's.

## Fixes
1. **The bot plays the whole roster** (doc 214): flamers, mortars, commandos, carriers, flak tanks, minelayers, strafers
   and the lifter by what it has seen of the enemy.
2. **Waves** (`hive-war.ts`, all three families): a wave is the units that set out with it (`WaveState.ids`); what is
   trained while it is out stays home and guards the base; the base is defended while a wave is out; a wave falls back
   at half its size (`BREAK` 0.5, was 0.3); before setting out it weighs the commander's known defences
   (`wave-intel.ts`: every 50 of a seen, finished ground-armed building's cost or a bunker counts as one supply of
   army; flak does not count) as well as his army.
3. **Siege of a held height** (`wave-siege.ts`): against defences in front of the commander's base above the wave,
   its long guns (range 9 or more, damage to buildings: the bombard, the hurler) fire at the nearest defence while the
   rest wait 13 cells back, for 75 s at most.
4. **Patience** (`WaveParams.patience`): a due wave that is not strong enough goes anyway after 2 minutes on Normal and
   3 on Hard, with at least its first wave's size; Brutal waits for its chance (sending it in early made it weaker:
   the steady bot then beat Brutal Warpacks on seed 1). Without it a wave that weighs a fortress's towers never went.
5. **Hard ×1.4** for the Swarm and the Stewards, **×1.3** for the Warpacks (was ×1.15 / ×1.2 / ×1.02; at ×1.4 the
   Warpacks beat the steady bot by the eighth minute, under doc 144's 10–30), **the Warpacks' Brutal ×1.8** (was ×1.6).
   Every Hard and Brutal line now names its figure (doc 141: behaviour first, then an open bonus).
6. **The Stewards' cradle** trains the first of its wants it can pay for (`cradleKinds`, doc 206): a ferry it could
   not afford held it for the whole match, so it never trained a skimmer, a ferry or a bulwark.
7. **`BOT_CASUAL`**, the average player for match lengths; `RTS_BOT=casual` runs the report with it. Both bots attack
   once their army has stopped growing for 2 minutes (`STALL`): with its mines spent, the casual bot stood at 37 of
   the 38 supply it wanted for the rest of an Easy match on the landing zone.

## After the fixes
Bot wins and median length in minutes; before: the old bot and old waves, one seed (21 matches a cell); after: three
seeds (63 a cell, the Stewards' row re-run after the cradle fix).

**Steady bot** (doc 144's bands: Easy all inside 15, Normal ≥ 7/9, Hard 3–6/9 in 10–30 minutes, Brutal ≤ 2/9)

| family | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| Swarm | 100 % 10.0 → 100 % 10.2 | 71 % 9.2 → **100 % 12.1** | 71 % 11.5 → **43 % 10.9** | 29 % 6.5 → **0 % 7.5** |
| Warpacks | 100 % 9.7 → 100 % 9.9 | 86 % 9.7 → **100 % 10.5** | 71 % 10.3 → **43 % 12.2** | 43 % 9.9 → **14 % 10.4** |
| Stewards | 100 % 10.0 → 100 % 10.4 | 100 % 9.8 → 100 % 10.9 | 100 % 11.6 → **43 % 11.2** | 14 % 6.5 → 14 % 7.0 |

**Casual bot** — the average player, after the fixes

| family | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| Swarm | 100 % 12.6 | 81 % 13.0 | 24 % 12.0 | 14 % 7.7 |
| Warpacks | 100 % 11.5 | 71 % 12.1 | 24 % 8.8 | 0 % 6.7 |
| Stewards | 100 % 12.0 | 81 % 12.8 | 43 % 12.3 | 14 % 6.9 |

- **Seeds vary little**: most family and map pairs end the same way on all three seeds, so a cell is worth nearer 21
  matches than 63; the maps, not the dice, decide.
- **Every band of doc 144 holds** for the steady bot; the longest Easy match is 13.8 minutes. Brutal falls to it on the
  vents (Warpacks) and the mesas (Stewards) only.
- **Normal runs 12–13 minutes for the average player** (12.1 / 12.8 / 13.0; range 8.3–24.6), inside the 12–20 asked;
  it loses about one in five, mostly on the open maps (flats, salt pan) where the Warpacks and the Swarm rush. The
  steady bot is quicker (10.5–12.1), a human slower.
- **First hit on the commander** still comes later on easier levels: Easy 7.8–8.3, Normal 5.3–6.8, Hard 4.3–4.6,
  Brutal 3.8–4.7 minutes.
- **Roster use**: the commander bot uses 11–12 of its 20 kinds; never the mortar, commando,
  artillery, buggy, Stomper, gunship, lifter or strafer (and the sniper against Warpacks and Stewards) — they come
  late or answer what the matches did not show. The Swarm leaves out the quill, thorn and bearer (the maw is in now),
  the Warpacks the rattler, the Stewards the glint, shroud, dart, ferry and luminary (the bulwark is in now).
- **Stuck units**: at most 19 of a kind over 252 matches (tanks on the Warpack maps), none that block a match.

**Turtle and passive** (seed 1, the 21 family and map pairs; doc 144's targets)

| level | passive falls (target) | turtle (target) |
|---|---|---|
| Easy | 8.1–9.1 (8 or later) ✓ | holds 40 on 18, falls at 20–26 on 3 (25 or more) — nearly |
| Normal | 5.7–7.8 (inside 8) ✓ | falls at 15–31 on 10, holds 40 on 11 (14–25) ✗ |
| Hard | 4.7–6.1 (inside 7) ✓ | falls at 6–28 on 16, holds 40 on 5 (inside 15) ✗ |
| Brutal | 4.2–5.8, once 10.3 (inside 6) — nearly | falls at 5–29 on 18, holds 40 on 3 (inside 12) ✗ |

## Carried to later waves
- **A full turtle holds on Normal** (above): wave 21's static defences and siege for the enemies, wave 26's balance.
- **Static defences for the enemies** — none of the three families has any, so a base falls as soon as its army does
  and the commander's siege units (artillery, mortar) have little to do. A planned feature with rendered art: wave 21
  (the enemies' detail pass). Done in wave 21 (doc 218): two kinds per family, the Swarm's fewer and later; the tournament
  there.
- **Enemy army mixes** carry many one-of specialists (a Normal Swarm army of 13: nine kinds, four of them support); the
  core trades better. The balance pass (wave 26) looks at shares per army size.

## Test plan
- `tests/unit/rts-wave-fixes.test.ts`: known defences count tower + bunker + flak as 6.5; a unit trained while a wave
  attacks stays home; a wave falls back at half its size and the guard meets a raid; a wave waits against four
  towers, goes anyway after its 2 minutes of patience, and on Brutal (patience null) keeps waiting.
- `tests/unit/rts-difficulty.test.ts`: Brutal mines more than Hard, Hard more than 1.
- `tests/unit/rts-steward-ai.test.ts`: against the turtle the Stewards train every kind of their tier, the skimmer too
  (the cradle fix).
- `RTS_TOURNEY=1 RTS_SEEDS=3 npx vitest run tests/unit/rts-tourney-report.test.ts` (and `RTS_BOT=casual`): the bands
  in "After the fixes".
