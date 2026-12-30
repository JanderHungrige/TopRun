---
id: 179-rts-campaign-balance
title: RTS Campaign Balance - The Commander Bot Plays World 1 on Four Difficulties, the Mission Tunes, the Live Check
edition: TopRun
depends_on: [173-rts-missions, 174-rts-campaign-maps, 176-rts-mission-scene, 177-rts-command-map, 172-rts-roles-balance]
relates: [173-rts-missions, 176-rts-mission-scene, 158-rts-warpack-ai, 164-rts-steward-ai]
source_files:
  - src/data/rts/missions.ts
  - src/data/rts/mission-types.ts
  - src/game/rts/mission.ts
  - src/game/rts/bot-tech.ts
routes: []
models: []
test_files:
  - tests/unit/rts-campaign-balance.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, campaign, balance, bot, playtest, difficulty, ground-command]
path: RTS/Campaign/Balance
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Campaign Balance

## Purpose
World 1 goes live with this wave, so its six missions are checked the way the skirmish was (docs 144, 158, 164,
172): the steady commander bot plays each one as a player would, on all four difficulties, and the missions' enemy
tunes are set by what it does. Then the production build and the live check.

## The bot in a mission
- The same steady bot (`BOT_STEADY`, doc 126) as in the skirmish, against the mission's brain (`missionBrain`, doc
  173), from the mission's start (its standing buildings, units and minerals) on the mission's map, with
  `tickMission` judging the goals: build and train goals are met on its way, "destroy the camp/beacon" is its attack
  on the enemy main, "hold" its defence.
- **It keeps to the unlocks.** The simulation refuses a banned kind anyway (doc 173); the bot also skips a banned
  role unit (medics, ambulance, buggy, snipers, Stomper — doc 172) and trains its standard unit instead, so it does
  not wait on a refusal. Banned buildings (armoury, lab, airfield, defences) are refused at the order and it carries on.

## Targets
- **Easy and Normal:** the bot wins every mission on every seed, inside the mission's par for that difficulty (the
  "within" bonus time, doc 173) — the time band. Mission 1 (the tutorial) in under 10 minutes.
- **Hard:** the teaching missions (1, 2) are won (most seeds); from mission 3 on the bot wins few or none — left to a
  good player.
- **Brutal:** the bot wins the teaching missions; the finale is out of its reach (the test).
- The outcome is close to fixed per tune (seeds 1–3 often play alike, doc 172's sweeps had the same), so a tune is
  judged on four seeds and on not turning the order of the difficulties upside down.

## Measured (steady bot, seeds 1–2, before the tunes)
| Mission | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| 1 | 2/2, 6.5 min | 2/2, 6.5 | 2/2, 6.5 | 2/2, 6.6 |
| 2 (hold 10 min) | 2/2 | 2/2 | 2/2 (4 seeds 3/4) | 2/2 |
| 3 | 2/2, 11.7 | **1/2** (4 seeds 1/4) | 0/2 (4 seeds 1/4) | 0/2 |
| 4 | 2/2, 9.0 | 2/2, 10.3–10.6 | 1/2 | 0/2 |
| 5 | 2/2, 9.9–10.6 | 2/2, 16.3–19.2 | 0/2, lost at 8.6 | 0/2 |
| 6 | 2/2, 9.9 | 2/2, 15.0–17.7 | 0/2 | 0/2 |

Mission 3 lost on Normal: without the armoury, rockets and artillery (they open in mission 4) the bot's tanks and
riflemen break on the camp. Mission 5 on Hard fell faster (8.6 min) than the finale (9–10 min).

## Tunes tried (4 seeds)
- **Mission 2** on Hard and Brutal with the family's raids, walkers and renown back: no change (3/4 and 4/4) — left.
- **Mission 3:** the first wave two minutes later (instead of one) and renown not before 7 min: **worse** (Normal
  0/4 at 10.7, Hard 0/4 at 8.4) — a camp left alone grows and the bot's attack breaks on it. Two minutes and the
  gap between waves 30 s longer: the same. The camp mining less: ×0.9 Normal 0/4 but Hard 4/4 and Brutal 4/4;
  ×0.85 Easy, Normal, Hard and Brutal all 4/4 (Brutal in 9.3 min); ×0.8 the same. Easing all difficulties turns
  their order upside down (Brutal's early waves die on the bot's defence, then the camp is empty), so the tune now
  knows the difficulty and eases only Easy and Normal: **×0.85 on Easy and Normal.**
- **Mission 5** on Hard: the first wave 90 s later: lost at 11.5–13 min or a 45-minute standoff instead of 8.6;
  without the raids the same; with the Stewards mining ×0.95 too: 4/4 with three stars — too easy. Taken: **the first
  wave 90 s later on every difficulty** (the time to meet the new enemy with the buggy first; Easy and Normal won as
  before).
- **Mission 6** on Hard: the first wave a minute later, no raids: no change (0/4 at 9.1–9.9) — left; the finale on
  Hard is a good player's job.

- **2026-12-30:** the maps' outlines wander now; the whole table was measured anew in doc 240.

## The tune knows the difficulty
`EnemyTune`'s functions take the difficulty as a second argument (`(p, d) => …`); `missionBrain` passes the level
it reads. Only mission 3 uses it (`low(d)`: Easy or Normal). A tune that ignores it is written as before.

## Results (steady bot, seeds 1–4, after the tunes; wins, minutes of the wins)
| Mission | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| 1 *Boots in the Sand* (par 15/15/19/23) | 4/4, 6.5–6.9, ★★★ | 4/4, 6.5–6.9, ★★★ | 4/4, 6.5–7.0 | 4/4, 6.6–7.0 |
| 2 *Hold the Line* (hold 10) | 4/4 | 4/4 | 3/4 (lost at 8.0) | 4/4 |
| 3 *Black Gold* (par 22/22/28/33) | 4/4, 9.0 | 4/4, 13.3–13.7 | 1/4, 10.5 | 0/4 (lost at 8.5) |
| 4 *The Ringleader* (par 25/25/31/38) | 4/4, 9.0–9.1 | 4/4, 10.3–11.5, ★★★ | 1/4, 9.9 | 0/4 (11.7–13.0) |
| 5 *The Glass Desert* (par 25/25/31/38) | 4/4, 10.6–12.0 | 4/4, 16.3–19.2, ★★★ | 0/4 (two 45-min standoffs) | 0/4 (8.4) |
| 6 *The Gate* (par 30/30/38/45) | 4/4, 9.9 | 4/4, 14.1–17.7 | 0/4 (9.1–9.9) | 0/4 (7.6) |

Every target holds: Easy and Normal 24 of 24, all well inside the par (the slowest, mission 5 on Normal, 19.2 of 25
min); Hard wins the teaching missions and 2 of 16 after them; Brutal none after mission 2. The stars the bot misses
are the ones a child is meant to try again for: no squad lost in mission 1 on Hard, a bunker in mission 2 (it builds
none), no vehicle lost in mission 3, the renewal gate in mission 6 (it goes straight for the beacon).

**Since doc 229** (new reflexes, new tables, the full camps held back on Hard and Brutal, shorter pars; steady bot, two
seeds; wins, minutes):

| Mission | Easy | Normal | Hard | Brutal | casual bot: Normal | Hard |
|---|---|---|---|---|---|---|
| 1 | 2/2, 6.5 | 2/2, 6.5 | 2/2, 6.8 | 2/2, 7.1 | 2/2, 7.1 | 2/2, 7.5 |
| 2 | 2/2, 10.0 | 2/2, 10.0 | 2/2, 10.0 | 2/2, 10.0 | 2/2, 10.0 | 2/2, 10.0 |
| 3 | 2/2, 8.8 | 2/2, 9.2 | 2/2, 12.9 | 0/2, 7.0 | 2/2, 9.7–10.2 | 2/2, 20.8 |
| 4 | 2/2, 9.2–9.5 | 2/2, 9.9–10.2 | 2/2, 15.9–19.5 | 0/2, 25.0–31.6 | 2/2, 12.1–12.3 | 1/2, 18.7–27.4 |
| 5 | 2/2, 10.0–10.4 | 2/2, 15.8–16.1 | 2/2, 14.3–17.8 | 0/2, 7.1 | 2/2, 14.1 | 2/2, 17.6–21.8 |
| 6 | 2/2, 9.8 | 2/2, 10.2–10.6 | 0/2, 22.7–24.5 | 0/2, 7.8 | 2/2, 16.2 | 0/2, 16.1–33.8 |

## Test plan (`tests/unit/rts-campaign-balance.test.ts`)
1. For each world-1 mission, the steady bot wins seed 1 on Easy and on Normal inside the mission's par.
2. The steady bot does not win the finale (c1m6) on Brutal.
3. After mission 3 on Normal, every side-0 unit and building is a kind the mission allows.

## The live check
After the merge the site serves the new build: the base's command post opens COMMAND, its chunk loads, mission 1
starts, and the flying campaign is untouched.
