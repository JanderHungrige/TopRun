---
id: 231-rts-control-clarity
title: RTS Control and Clarity - Taking Back a Site, What Beats What, Honest Alerts, Fair Starts
edition: TopRun
depends_on: [127-rts-match-scene, 143-rts-control, 153-rts-balance-kit, 173-rts-missions]
relates: [175-rts-command-save, 176-rts-mission-scene, 229-rts-full-test-2]
source_files:
  - src/game/rts/match-orders.ts
  - src/game/rts/match-works-orders.ts
  - src/game/rts/rules-version.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match-combat.ts
  - src/game/rts/matchups.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-panel-info.ts
  - src/scenes/rts/match-commands.ts
  - src/scenes/rts/match-events.ts
  - src/data/rts/missions.ts
  - src/data/rts/missions-jungle.ts
  - src/game/command-save.ts
routes: []
models: []
test_files:
  - tests/unit/rts-control-clarity.test.ts
  - tests/unit/rts-matchups.test.ts
  - tests/unit/rts-command-save.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, controls, panel, alerts, counters, missions, ground-command]
path: RTS/Match/Clarity
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Control and Clarity

## Purpose
What full test 2 (doc 229) found between the player and the rules: decisions that could not be taken back, knowledge
the game had but did not show, and messages that were not true.

## Taking back a site
A commander's unfinished building has one button, **CANCEL SITE**: it goes, the ground is free, and `SITE_REFUND` =
75 % of its price comes back. Command `{ type: 'scrap', id }`; refused (`kind`) for a finished or foreign building. The
crew stops working.

## What beats what (`matchups.ts`)
The counter table (doc 153) already knows every designed match-up; the panel now says it.
- **An enemy selected** (tap it with nothing selected): *Beaten by: Rocket troopers, Light tank* — the commander's kinds
  that counter it, hard counters first, at most three, only kinds this mission allows.
- **One own fighter selected:** *Strong against …* and *Weak against …*, of the family on this map, at most three each.
- **A barracks, depot or airfield selected:** *Against Brute: Rocket troopers* — the weightiest enemy kind met so far
  that this building can answer.
- For an enemy the table does not list (support and specialists) the kinds whose weapon fits it are named: what shoots
  up for a flier, the bonus against large bodies, the blast against the rest.

## Honest alerts
The `attacked` event says whether the **base** is hit — a building, a worker, or anything within `HOME` = 14 cells of the
HQ — or only troops in the field.
- Base: *"Our base is under attack!"*, the alarm, a ping on the minimap.
- Troops: a ping; the line *"Our troops are in contact!"* only when it happens off the screen.
- The two have their own ten-second pause, so a push at the enemy's gate never drowns the alarm at home.

## Fair starts
No mission starts above its supply cap. Mission 2 of the desert (13 of 10) and missions 1 (17 of 10) and 2 of the jungle
begin with quarters standing. A test checks every mission.

## Saved missions and rule changes
A mission left half-way is replayed from its orders (doc 175), so it only fits the rules it was played under. The save
carries `rules` (`RULES_VERSION`); a play from another version is dropped and the mission starts anew from the map.
Every change to the simulation or its tables raises the number.

## Small repairs
- The briefing's text no longer runs over the foot of Brennan's portrait.
- The briefing shows a par time only for missions with a bonus for speed; a hold ends when it ends.
- Panels that lie over other words (skirmish, camo, difficulty, doctrine, menu, end screens) are opaque:
  `COLORS.sheet`.
