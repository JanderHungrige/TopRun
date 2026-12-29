---
id: 173-rts-missions
title: RTS Missions - The COMMAND Campaign's Mission Table and Rules in the Simulation (Unlocks, the Tamed Enemy, Objectives, Stars)
edition: TopRun
depends_on: [123-rts-match-core, 134-rts-tech-tree, 154-rts-enemy-families, 158-rts-warpack-ai, 164-rts-steward-ai, 165-rts-maps]
relates: [174-rts-campaign-maps, 175-rts-command-save, 176-rts-mission-scene, 179-rts-campaign-balance]
source_files:
  - src/data/rts/mission-types.ts
  - src/data/rts/missions.ts
  - src/game/rts/mission.ts
  - src/game/rts/objectives.ts
  - src/game/rts/match-tech.ts
  - src/game/rts/match-types.ts
  - src/i18n/ui-en-command.ts
  - src/i18n/ui-de-command.ts
routes: []
models: []
test_files:
  - tests/unit/rts-missions.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, campaign, missions, objectives, stars, unlocks, ground-command]
path: RTS/Campaign/Missions
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Missions

## Purpose
The COMMAND campaign's world 1 is six missions in the desert (owner: the Warpacks in 1–4, the Stewards in 5–6). A
mission is the skirmish match of waves 2–10 with a frame round it: its own map and start, only what the campaign has
unlocked so far, an enemy tamed to the mission's lesson, objectives that win it and two bonus objectives that earn
stars. Everything that decides the outcome is pure and tested here; the scene (doc 176) only shows it.

## The mission table (`src/data/rts/missions.ts`)
A `Mission` holds:
- `id` (`'c1m1'` … `'c1m6'`), `world: 1`, `number` (1–6);
- `map` (doc 174) and `family` (the map's own);
- `start`: the minerals (when not the map's), side-0 buildings already standing (kind and top-left cell) and units
  (kind, position);
- `unlocks`: the kinds (buildings, units, research) this mission adds; what a mission allows is every unlock of it
  and the missions before (`allowedIn`), the HQ always;
- `enemy`: the family's difficulty table tuned for the mission — a function from the table the difficulty gives (and
  the difficulty, for a tune that eases only Easy and Normal, doc 179) to the one the brain plays, so the difficulty
  still counts;
- `goals`: the objectives that win it; `bonus`: exactly two objectives that earn a star each;
- `par`: seconds for a "within" bonus on Normal (Hard × 1.25, Brutal × 1.5, Easy × 1); in minutes 12, 10 (the hold),
  17, 21, 25, 25 since doc 229 (before 15, 10, 22, 25, 25, 30: twice what a steady player needs, so a gift);
- text keys: `rts.c.<id>.name`, `.brief`, and one per objective (`rts.c.<id>.g<n>`, `.b<n>`).

| # | Mission | Map | Enemy, tamed | Unlocks | Goals | Bonus |
|---|---|---|---|---|---|---|
| 1 | *Boots in the Sand* / *Stiefel im Sand* | landing | Warpacks that never attack (no waves, no scouts, no expansion, no renown, no kites) | generator, quarters, barracks, sandbags; crawler, pioneers, riflemen | build a generator; build a barracks; train 3 rifle squads; destroy the camp | lose no squad; within par |
| 2 | *Hold the Line* / *Die Linie halten* | pass | early timed waves every 75 s (half the usual gap), growing; renown 1 after 6 min (ringleaders, barrel runners); no expansion, no kites | fence, wall, gate, trench, MG nest, bunker; medics | hold for 10 minutes | lose no building (fences, walls, gates, sandbags, trenches apart); build a bunker |
| 3 | *Black Gold* / *Schwarzes Gold* | vents | the usual waves a minute later, renown 1 only (no walkers), no kites; on Easy and Normal the camp mines 5 % less than its table (15 % in doc 179, before doc 229 eased the table) | pump, depot; tanks, ambulance | build 2 pumps; destroy the camp | lose no vehicle (crawlers apart); within par |
| 4 | *The Ringleader* / *Der Rädelsführer* | dunes | the full Warpack brain; on Hard and Brutal the first wave a minute later and 15 % less mining (doc 229) | armoury, lab, tower, flak; rockets, artillery; weapons and armour research, ballistics | destroy the camp | kill 2 ringleaders; within par |
| 5 | *The Glass Desert* / *Die Glaswüste* | flats | Stewards at ascension 1 at most (no bulwarks), no renewal gate, no rifts; the first wave 90 s later (doc 179) | scout buggy, sniper team | destroy the beacon | destroy 3 spires; within par |
| 6 | *The Gate* / *Das Tor* | saltpan | the full Steward brain; on Hard and Brutal the first wave a minute later and 15 % less mining (doc 229) | airfield; Stomper, gunship; fusion | destroy the beacon | destroy a renewal gate; within par |

Starts: mission 1 the map's start (an HQ, crawlers, a pioneer team, 300 minerals); mission 2 a barracks standing and
two rifle squads, 600 minerals; mission 3 a barracks standing; missions 4–6 the map's start.

## Unlocks in the simulation
`Match.allowed` is the set of kinds side 0 may build, train and research, or `null` (the skirmish: everything).
`banned(m, side, kind)` is true for side 0 when the set exists and lacks the kind; `missing()` and `researchRefusal()`
refuse a banned kind with `'locked'` like an unmet prerequisite, so every order, the commander bot (doc 179) and the
panel (doc 176) follow the same rule. The enemy is never banned.

## The tamed enemy
`missionBrain(mission, level)` builds the family's brain (`enemyBrain`, doc 154) with the getter
`() => tune(TABLE[level()], level())`: the tuning is applied to the table of the difficulty picked now, so a change mid-match
applies at once (doc 141). "Never attacks" is a first wave at 10⁹ s; "no renown" an empty `renownAt`; "no kites" or
"no bulwarks" a share of 99.

## Objectives (`src/game/rts/objectives.ts`)
| Objective | Met when |
|---|---|
| `build` kind, count | side 0 has that many finished buildings of the kind (met once, stays met) |
| `train` kind, count | side 0 has trained that many (counted from `trained` events) |
| `destroy` `main` | the enemy's main building is gone |
| `destroy` kind, count | that many enemy buildings of the kind have fallen (`death` events) |
| `kill` kind, count | that many enemy units of the kind have fallen |
| `hold` seconds | the match time reaches it |
| `noLoss` squads / buildings / vehicles | (bonus, at the win) side 0 lost none of them |
| `within` | (bonus, at the win) the match time is at most `par` × the difficulty's factor |

A `Run` keeps what the events add up to: trained and fallen counts by kind, side 0's losses (squads: infantry units;
buildings: all but fences, walls, gates, sandbags and trenches; vehicles: all but crawlers), the goals met, the
difficulty played (the hardest one picked during the mission counts for the par, so switching to Easy at the end does
not shorten it) and the radio cues said (doc 176).

`stepMission(m, mission, run)` runs after every tick (the scene, the replay of doc 175 and the bot tests all use
`tickMission`, which ticks the match and then this): it adds the tick's events to the run, ticks off goals, and wins
the match (`m.result = 'won'`) once every goal is met. The simulation's own rules still hold: losing the HQ loses and
the enemy's main building falling wins, whatever the goals say.

**Stars** (`missionStars`): none for a loss; one for the win and one for each bonus met — at most three.

## Texts
Mission names, briefings and objective texts are UI keys (`t()`) in `src/i18n/ui-en-command.ts` and
`ui-de-command.ts` (spread into the RTS tables); progress is added by the scene as "(1/3)".

## Tests (`tests/unit/rts-missions.test.ts`)
- The table: six missions in order, each map's family, two bonus objectives each, every objective's text key in both
  languages; `allowedIn` grows mission by mission and holds the HQ.
- A banned kind is refused (`'locked'`) for side 0, the same kind allowed in a later mission is not; the enemy is never
  banned; the skirmish (`allowed = null`) bans nothing.
- Each objective type: met and not met, from crafted events and buildings; `hold` wins at its time.
- `stepMission` wins once all goals are met and not before; a loss stays a loss.
- Stars: 0 for a loss, 1–3 by the bonuses; `within` uses the hardest difficulty picked.
- The tamed brain: in mission 1 the Warpacks send no wave in 15 minutes; the tuning follows a difficulty change.
- `makeMissionMatch` builds the start (buildings standing, units, minerals) and the allowed set.
