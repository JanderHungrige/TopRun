---
id: 226-rts-jungle-campaign
title: RTS Jungle Campaign - World 2's Six Missions, the Burn Objective, World Tabs on the Campaign Map, World Order in the Save
edition: TopRun
depends_on: [173-rts-missions, 175-rts-command-save, 176-rts-mission-scene, 177-rts-command-map, 179-rts-campaign-balance, 223-rts-thickets, 225-rts-jungle-maps]
relates: [224-rts-jungle-art, 227-rts-jungle-cinema, 190-rts-skirmish]
source_files:
  - src/data/rts/mission-types.ts
  - src/data/rts/missions.ts
  - src/data/rts/missions-jungle.ts
  - src/game/rts/objectives.ts
  - src/game/rts/mission-cues.ts
  - src/game/command-save.ts
  - src/game/command-map.ts
  - src/scenes/rts/command-map.ts
  - src/scenes/rts/command-map-view.ts
  - src/scenes/rts/command-map-ground.ts
  - src/scenes/rts/skirmish-panel.ts
  - src/i18n/ui-en-command.ts
  - src/i18n/ui-de-command.ts
  - src/i18n/lines-command-en.ts
  - src/i18n/lines-command-de.ts
routes: []
models: []
test_files:
  - tests/unit/rts-jungle-missions.test.ts
  - tests/unit/rts-missions.test.ts
  - tests/unit/rts-command-save.test.ts
  - tests/unit/rts-command-map.test.ts
  - tests/unit/rts-campaign-balance.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, campaign, missions, jungle, objectives, burn, unlocks, command-map, worlds, save, balance, ground-command]
path: RTS/Campaign/Jungle
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Jungle Campaign

## Purpose
World 2 of the COMMAND campaign: six missions in the jungle (wave 22), the Swarm in 1–4 — the jungle is its home, as
the desert campaign promised (*"the Swarm waits for the jungle"*) — and the Warpacks in 5–6, scavenger clans living in
the green off the Fleet's own wrecks. The rules of doc 173 hold; this doc adds the missions, a new objective, the
worlds' order and the campaign map's second world.

## Worlds in order
- A world's first mission opens once **every mission of the world before has a star** (the world is won, doc 222);
  every later one once the one before it has a star, as before. The admin pilot opens everything.
- **Each world is a new landing:** what a mission may make is its unlocks and those of the missions before it **in its
  world** (`allowedIn`, unchanged). The jungle starts with a larger kit than the desert did — the commander has done it
  before — and brings the rest back over six missions in an order fit for the jungle.
- `nextMission` walks the worlds in order; the star total counts every world (`★ n / 36`).
- The difficulty stays the pilot's; the chooser on the campaign map changes it for both worlds.

## The missions (`src/data/rts/missions-jungle.ts`)
| # | Mission | Map | Enemy, tamed | Unlocks | Goals | Bonus |
|---|---|---|---|---|---|---|
| 1 | *Under the Canopy* / *Unter dem Blätterdach* | canopy | the Swarm never attacks (no waves, scouts, raids, expansion or evolution), four fifths of its pay (doc 229; half before); it trains drones, warriors and spitters (the brain's parameters cannot leave the spitters out) | HQ, generator, quarters, pump, barracks, depot, sandbags, fence, wall, gate, trench, MG nest, bunker; crawler, pioneers, riflemen, medics, flame team, scout buggy, sniper team | burn 12 cells of green; destroy the hive | lose no squad; within par |
| 2 | *Firebreak* / *Brandschneise* | firebreak | timed waves every half the usual gap from 75 s, growing; evolution 1 after 6 min; no expansion, no raids; on Easy and Normal growing by two and 5 % less mining than the table (doc 229) | camo net, mortar team, minelayer | hold for 10 minutes | burn 40 cells of green; lose no building |
| 3 | *Brown Water* / *Braunes Wasser* (the brief: a relief convoy is stuck in the delta) | delta | the usual waves a minute later, evolution 1 only; on Easy and Normal it mines 5 % less than its table (doc 229) | tank, ambulance, infantry carrier | destroy 2 nests; destroy the hive | lose no vehicle; within par |
| 4 | *The Hollow* / *Die Senke* | hollow | the full Swarm brain; on Hard and Brutal the first wave 90 s later and 15 % less mining (doc 229) | armoury, lab, tower, flak; rocket team, artillery, commando; weapons and armour research, ballistics, **Incendiary Shells** | destroy the hive | kill 2 Crushers (`brute`; a maw would be the bonus, but on Easy the Swarm never builds one, `NEVER_SHARE`) ; within par |
| 5 | *Stilt Town* / *Pfahldorf* | stilts | the Warpacks at renown 1 at most, no walkers; the first wave a minute later, on Hard and Brutal two (doc 229) | airfield; gunship, transport helicopter, flak tank | destroy the camp | destroy 2 pits; within par |
| 6 | *The Heart* / *Das Herz* | heart | the full Warpack brain; the first wave 90 s later, on Easy and Normal two minutes and a fifth less mining (doc 229) | Stomper, ground-attack plane, fusion | destroy the camp | burn 60 cells of green; within par |

Starts: mission 1 a barracks standing, two rifle squads, a flame team and a scout buggy, 400 minerals; mission 2 a
barracks and a depot standing, two rifle squads and a flame team, 600 minerals; missions 3–6 the map's start. Pars on
Normal: 13, 10 (the hold), 19, 23, 21, 21 minutes (doc 229; before 15, 10, 24, 26, 26, 30).

## The burn objective
`{ type: 'burn', count }`: met once the commander's fires have burnt that many cells of green (counted from `burnt`
events of side 0, doc 223; a fire that spread from the commander's counts, one the Warpacks lit does not). The scene
shows progress as "(12/40)" like the others. Texts `rts.c.burn` ("Burn {n} cells of jungle" / "{n} Felder Dschungel
abbrennen").

## The radio
Each mission has its go line (`cmd.go.c2m1` … `c2m6`). One cue more, for every jungle mission: **green** — the first
time an enemy unit is seen in the green within 8 cells of the commander's units, Ortega: they come out of the green.
The desert's cues (contact, the HQ hit, half time and the last minute of a hold, a ringleader seen, won, lost) hold.

## The campaign map
- **World tabs:** the five tabs along the top are buttons; a world's tab is open once its first mission is open (the
  admin: the desert and the jungle), the rest stay "later". A tap shows that world — its ground, its route and nodes —
  by selecting its mission (`worldSelected`: the one left half-way there, else its first open one without stars, else
  its last open one); ←/→ walk every open mission across the worlds, so the map follows. The map always shows the
  selected mission's world (`worldOfMission`); the top bar's title names it (`rts.c.title2` "COMMAND · WORLD 2:
  JUNGLE" / "COMMAND · WELT 2: DSCHUNGEL"). A locked first mission of a world says so (`rts.c.lockedWorld`).
- **The jungle's ground** (code-drawn, `command-map-ground.ts`): a dark green with canopy blobs, the rivers as olive
  lines with their fords, contour lines, the grid; one notch darker than the desert's sand.
- `NODES` holds all twelve missions; a world's route joins its own six.
- The briefing panel, the opening, difficulty and camo are unchanged; Brennan briefs the jungle too, a little more
  tired (doc 227).

## The skirmish
The skirmish panel (doc 190) lists the maps in two rows: the desert's seven, the jungle's six. Any family on any map.

## Balance (doc 179's method)
The steady commander bot plays each jungle mission as a player would (the mission's start, only what is unlocked);
doc 179's targets: Easy and Normal won on every seed inside the par; Hard and Brutal for a good player, the order of the
difficulties never upside down. The jungle's teaching mission is mission 1; mission 2's lesson (burn a ring round the
base so the waves are seen coming) is one the bot does not learn — it never burns on purpose.

**Measured (seeds 1–2, 2026-12-29, before the tune; wins, minutes):**
| Mission | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| 1 *Under the Canopy* (par 15/15/19/23) | 2/2, 8.3 | 2/2, 8.9–9.1 | 2/2, 8.8 | 2/2, 8.8 |
| 2 *Firebreak* (hold 10) | 2/2 | 2/2 | 0/2 (lost at 7.8) | 0/2 (7.0–7.8) |
| 3 *Brown Water* (par 24/24/30/36) | 2/2, 8.6 | 2/2, 10.1–11.6 | 1/2, 12.3 | 0/2 (9.8) |
| 4 *The Hollow* (par 26/26/33/39) | 2/2, 13.1–13.4 | 2/2, 10.9–11.5 | 0/2 (9.9) | 0/2 (6.8) |
| 5 *Stilt Town* (par 26/26/33/39) | 2/2, 11.5 | 2/2, 10.1 | 0/2 (7.9–8.2) | 0/2 (5.7) |
| 6 *The Heart* (par 30/30/38/45) | 2/2, 10.5 | 2/2, 14.0 | 0/2 (6.2) | 0/2 (5.2) |

Mission 1's burn goal (12 cells) falls to the bot's flame team on the way (19–42 cells burnt). Mission 2 on Normal
is held with little to spare: the bot keeps sixteen workers and two to five rifle squads, and its last squads fall
in the tenth minute.

**Tunes tried for mission 2 on Hard and Brutal (seeds 1–4):** the usual gap or two thirds of it, evolution later or
none, the first wave at 150 s, the hive's pay ×0.8 with four drones fewer, waves growing by two — each alone and the
pay with the growth or the late wave: 0/4 on Hard each (lost at 7.2–9.9), Brutal 0–1/4. All of them together with
the pay ×0.7 and the usual gap: Hard 4/4, Brutal 2/4 — but easier than Normal's waves, the order upside down.
**Taken:** on Hard and Brutal the pay ×0.75, four drones fewer, the first wave at 120 s, three quarters of the gap,
waves growing by two — Hard 2/4, Brutal 0/4 (lost at 8.8–9.1); Easy and Normal unchanged (2/2).

Every other target holds: Easy and Normal 24 of 24 inside the par (the slowest, mission 6 on Normal, 14 of 30 min);
Hard wins mission 1 and one of eight after mission 2; Brutal wins mission 1. Doc 179's test now covers both worlds
(`rts-campaign-balance.test.ts` walks every mission id).

**Since doc 229** (new reflexes, new tables, the full camps held back on Hard and Brutal, shorter pars; steady bot, two
seeds; wins, minutes):

| Mission | Easy | Normal | Hard | Brutal | casual bot: Normal | Hard |
|---|---|---|---|---|---|---|
| 1 | 2/2, 8.0–8.3 | 2/2, 8.1–8.4 | 2/2, 8.2–8.8 | 2/2, 4.8 | 2/2, 9.1 | 2/2, 9.2 |
| 2 | 2/2, 10.0 | 2/2, 10.0 | 2/2, 10.0 | 1/2, 8.6–10.0 | 2/2, 10.0 | 2/2, 10.0 |
| 3 | 2/2, 8.5 | 2/2, 11.2 | 2/2, 10.4 | 0/2, 8.3 | 2/2, 11.4–11.7 | 2/2, 12.2–18.6 |
| 4 | 2/2, 9.7 | 2/2, 10.7 | 2/2, 10.2–10.6 | 0/2, 7.4 | 2/2, 13.2–14.7 | 2/2, 11.9–12.5 |
| 5 | 2/2, 11.0 | 2/2, 9.8 | 2/2, 11.9 | 0/2, 6.6 | 2/2, 11.1 | 0/2, 8.3 |
| 6 | 2/2, 9.6 | 2/2, 9.6 | 2/2, 11.7–12.2 | 0/2, 6.0 | 2/2, 11.1 | 0/2, 7.4 |

## Tests
- `rts-jungle-missions.test.ts`: six missions in order with world 2, each on its map with the map's family; two bonus
  objectives each; every text key in both languages; `allowedIn` grows over the jungle from its own larger kit; every
  commander unit and building is allowed by the jungle's mission 6; `incendiary` only in the jungle from mission 4.
- The burn objective: met from crafted `burnt` events of side 0 only.
- `rts-command-save.test.ts`: the jungle's first mission locked until the desert is won, then open; `nextMission`
  moves to the jungle; stars parsed for the jungle's missions; the total counts both worlds.
- `rts-command-map.test.ts`: every node inside the map, none overlapping within a world; tabs open by the world rule;
  the mission a tab selects (`worldSelected`); a world's missions in order.
- `rts-jungle-missions.test.ts` also: each start builds on free ground; the burn objective counts side 0's `burnt`
  events only; the radio's green cue fires once for an enemy in the green near the commander's units.
- `rts-campaign-balance.test.ts`: the jungle's missions won by the bot on Normal within par × 1.5 (the slow suite, like
  the desert's).

## Since then
- 2026-12-31: The jungle is world 9 on the globe (missions 217–222) and opens when every desert mission has a star
  (doc 253).
