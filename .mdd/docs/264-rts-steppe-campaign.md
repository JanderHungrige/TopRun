---
id: 264-rts-steppe-campaign
title: RTS Steppe Campaign - World 3's Six Missions: the Wind, a Rescue, Two Enemies Who Agree on One Thing
edition: TopRun
depends_on: [173-rts-missions, 226-rts-jungle-campaign, 260-rts-grass-wind, 261-rts-two-enemies, 262-rts-rescue, 263-rts-steppe-maps]
relates: [265-rts-steppe-cinema, 253-worlds-8-and-9]
source_files:
  - src/data/rts/mission-types.ts
  - src/data/rts/missions-steppe.ts
  - src/data/rts/missions.ts
  - src/game/field-worlds.ts
  - src/data/rts/command-map-ground.ts
  - src/i18n/ui-en.ts
  - src/i18n/ui-de.ts
routes: []
models: []
test_files:
  - tests/unit/rts-steppe-missions.test.ts
  - tests/unit/rts-campaign-balance.test.ts
  - tests/unit/rts-command-map.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, campaign, missions, steppe, rescue, alliance, globe, balance, ground-command]
path: RTS/Campaign/Steppe
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Steppe Campaign

## Purpose
World 10 on the globe (world 3 of the ground campaign, missions 223–228, doc 253): six missions in the steppe. It opens when every jungle
mission has a star.

## The story's notch
The briefings talk of *"the breadbasket"*: farms, grain, room for everybody. What stands there is empty farms the Fleet once
settled and then forgot, and an outpost of ours that headquarters had already reported as "gloriously held to the last" — it is still
alive, which is awkward. The Warpacks and the Stewards, who have fought each other for ages, stand together at the end. Brennan: they have
found something they agree on. Us.

## The missions (`src/data/rts/missions-steppe.ts`)
| # | Mission | Map | Enemy | Unlocks | Goals | Bonus |
|---|---|---|---|---|---|---|
| 1 | *Long Grass* / *Hohes Gras* | longgrass | Warpacks, tamed, no waves before 5 min | the jungle's kit up to its mission 2, and the tank | burn 60 cells of grass; destroy the camp | lose no building; within par |
| 2 | *Cut Off* / *Abgeschnitten* | cutoff | Warpacks; every second wave besieges the outpost | ambulance, infantry carrier, tower | reach the outpost; keep its command post; destroy the camp | lose no building; within par |
| 3 | *The Granary* / *Die Kornkammer* | granary | Stewards | armoury, lab, flak, rocket team, artillery, weapons and armour, **Smoke Shells** | destroy 2 chambers; destroy the beacon | lose no vehicle; within par |
| 4 | *Dead Line* / *Totes Gleis* | deadline | Stewards in full | airfield, gunship, transport helicopter, flak tank, commando | destroy the beacon | destroy 2 spires; within par |
| 5 | *Common Cause* / *Gemeinsame Sache* | cause | both, tamed | Stomper, Incendiary Shells | hold for 12 minutes | lose no building; kill 3 walkers |
| 6 | *The Horizon* / *Der Horizont* | horizon | both | ground-attack plane, fusion | destroy the camp; destroy the beacon | burn 80 cells; within par |

**What the enemy has standing already** (`Mission.guard`): minerals, buildings and units on side 1 from the first second, besides its main
building and workers. Mission 1 has a small picket at the grass's edge; in mission 2 the ring round the outpost: two gun pits, six redoubts, scavs
and brawlers, so that the way to the outpost is a fight and not a drive.

`EnemyTune` gets an optional `ally` (a second family with its tune). The burn objective counts grass as it counts jungle. The numbers are
set by the probe (below) and written here.

## The radio
A go line a mission; cues: **wind** (the first strong wind: Ortega), **dust** (the first plume), the outpost's commander
**Captain Halvorsen** (start, hard pressed, contact), **both** (the first time both families are seen in one fight), **oneDown** (one of two mains fallen).

## The campaign map and the globe
`FIELD_WORLDS` gets world 10 (`FIELD_NO`), its missions 223–228, its land `steppe`; the ground of its map: pale straw with the settlers'
fields beside each other (worn plots, furrows, none on top of another), the railway as a broken line, a stream; one notch greyer than the jungle's; the names in dark
ink without a shadow.
**Leaving a skirmish** lands on the map it was opened from: the route carries the world, so a half-played mission of another world no longer
pulls the view there (found 2026-12-31).

## Balance
Doc 179's method (`RTS_WORLD=3`): the steady bot, two seeds a cell, measured 2026-12-31. Time to win in seconds; the bot is a middling player who
never burns grass on purpose, uses no smoke and no wind, so a human has more in hand than it shows.

| Mission | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| 1 Long Grass | 516, 524 | 549, 540 | 703, 710 | lost (412, 455) |
| 2 Cut Off | 551, 544 | 328, 328 | 551, 557 | 319, 319 |
| 3 The Granary | 563–604 | 659–692 | lost (about 550) | – |
| 4 Dead Line | 561–572 | 690–746 | lost (about 1200) | – |
| 5 Common Cause (hold 720 s) | won | won | one of two | one of two |
| 6 The Horizon | 612–640 | 722–742 | lost | – |

Easy and Normal are won by the steady bot, Hard is where it needs a player. In mission 2 it is quick on Normal because the outpost's own guns help it
once reached. **The outpost alone** falls at 374 s (easy), 369 s (normal) and 337 s (hard): time enough to get there, not enough to build at leisure. Its
siege begins by difficulty (`SIEGE_AT`: 330, 290, 260, 240 s); with the first waves earlier the bot lost the outpost at 258 s on Hard. The two allies of
missions 5 and 6 each earn a share of a normal camp's income (`alliedPack`, `alliedLight`), a larger one on Hard.

## Tests
`rts-steppe-missions.test.ts` as for the jungle, plus: the outpost's things stand on free ground; missions 5 and 6 have two families and maps with
two starts; every commander kind is allowed by mission 6. `rts-command-map.test.ts`: the return from a skirmish.
