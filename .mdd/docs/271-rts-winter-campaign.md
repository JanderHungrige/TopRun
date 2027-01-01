---
id: 271-rts-winter-campaign
title: RTS Winter Campaign - Six Missions of World 11 Against the Cold, and the Voluntary Last Stove
edition: TopRun
depends_on: [264-rts-steppe-campaign, 270-rts-winter-maps, 262-rts-rescue]
relates: [267-rts-cold, 268-rts-ice, 269-rts-sleepers, 272-rts-winter-cinema]
source_files:
  - src/data/rts/missions-winter.ts
  - src/data/rts/missions.ts
  - src/game/command-save.ts
  - src/game/field-worlds.ts
  - src/game/rts/objectives.ts
routes: []
models: []
test_files:
  - tests/unit/rts-winter-missions.test.ts
  - tests/unit/rts-extra-mission.test.ts
data_flow: writes-existing
last_synced: 2027-01-01
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, campaign, missions, winter, world-11, extra-mission, balance, ground-command]
path: RTS/Campaign/World 4
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Winter Campaign

## Purpose
World 4 inside COMMAND, **world 11** on the globe: six missions and one that nobody has to play. The steppe taught width; the winter teaches to carry what one needs.

## The story's notch
The announcer calls it *"a brisk spring"*. Wherever the Stewards have a light it is green and mild; wherever the Fleet has won, it snows. Nobody in the game draws the line between the two. Ortega comes closest, once,
after the finale: *"Strange. It was warm here yesterday."* Brennan changes the subject.

## The missions (`src/data/rts/missions-winter.ts`)
| # | Mission | Map | Enemy | Unlocks | Goals | Bonus |
|---|---|---|---|---|---|---|
| 1 | *Bring a Coat* / *Bringen Sie einen Mantel mit* | snowfall | Ice Hewers (doc 274), tamed: axe bearers and block throwers, no waves before 5 min | the steppe's kit up to its mission 2, **heat plant, fire drum** | build a heat plant; destroy the camp | lose no building; within par |
| 2 | *From Fire to Fire* / *Von Feuer zu Feuer* | firelight | Ice Hewers with sleds, birds and the horn, deep frost 1 at most | **field kitchen**, ambulance, infantry carrier, tower | bring a field kitchen to the cut-off post; destroy the camp | lose no vehicle; within par |
| 3 | *Night Shift* / *Nachtschicht* | boiler | Swarm: three hives round the plant, a nest and guards at each | armoury, lab, flak, rocket team, artillery, weapons and armour, smoke | hold until morning (12 min, a degree colder every minute) | lose no building; kill 3 brutes |
| 4 | *Thin Ice* / *Dünnes Eis* | thinice | Stewards in full | airfield, gunship, transport helicopter, flak tank, commando | destroy the beacon | lose no vehicle; within par |
| 5 | *Let Them Sleep* / *Lasst sie schlafen* | hatchery | Swarm | Stomper, Incendiary Shells | destroy the hive | wake two nests at most; within par |
| 6 | *The Sun Under the Ice* / *Die Sonne unter dem Eis* | sunwell | Stewards in full | ground-attack plane, fusion | put out 5 of their lights; destroy the beacon | lose no building; within par |
| extra | *The Last Stove* / *Der letzte Ofen* | laststove | Ice Hewers, a band that comes out of the night for the fire | – | keep the stove burning; hold until morning (10 min) | burn at most four buildings; lose two squads at most |

## New in the missions' rules
- `reach` may ask for a **kind** (`Outpost.by: 'kitchen'`): the post is ours when a field kitchen stands at its gate. A post that is not besieged (`quiet`) is not on the waves' list. If its command post falls before, the mission is lost.
- `Mission.cold`: degrees at the start, degrees lost a minute, a command post whose boiler is out.
- Goal **`stove`**: a heat plant of ours burns; out for 40 seconds on end, or destroyed, loses the mission.
- **Vigils last.** `keep` and `stove` are judged after all other goals of the same tick: the minute that ends the night also ends the watch, and whoever held to the end has won.
- Goal **`lights`**: light sources of the Stewards put out (spires and beacons).
- Bonus **`letSleep`**, **`burnt`** (own buildings burnt for heat), `noLoss` with a number (`most`).

## The voluntary mission
`Mission.extra`: on the campaign map it hangs beside the road on a dashed line with a lantern for a number, open once mission 3 has a star. It counts for stars, not for winning the world; world 12 does not wait for it;
it keeps its own campaign number out of the count (shown as `E`). Its kit is given, not trained: nothing can be built there but drums and sandbags.

## The radio
A go line a mission; cues: **cold** (the first squad that is out of warmth), **storm** (20 s before the first blizzard), **crack** (the ice under one of ours), **nest** (the first frozen nest seen), **woke** (the first that wakes), **out** (a heat plant goes out for want of fuel),
**green** is silent here; **warmer** (our first unit on the Stewards' mild ground: Ortega takes his gloves off), **colder** (their first light falls), Sergeant Nyland of the post at the road's end (start, contact), and the stove's watch in the extra mission (half time, last building).

## The campaign map and the globe
`FIELD_WORLDS` gets world 11, missions 229–234; its ground: blue-white, spruce woods, a frozen lake with cracks, in the north one green valley that is white too once mission 6 has a star.

## Balance
Doc 179's method with the steady test commander, which learned what it must: a heat plant beside its base, a second by the front of it, a kitchen with the army, drums never. When the main building has fallen it goes for whatever still stands (`remnant`, `bot-goals.ts`), so no two lights are forgotten in a corner. Measured 2027-01-01:

| mission | Easy | Normal | Hard | Brutal | par on Normal |
|---|---|---|---|---|---|
| 1 Bring a Coat | won 615 s | won 587 s | lost 508 s | lost 376 s | |
| 2 From Fire to Fire | won 468 s | won 533 s | won 618 s | lost 287 s | |
| 3 Night Shift, staying at home | held 3 of 3 | held 3 of 3 | held 3 of 3 | held 3 of 3, with 3–20 units left | 720 s |
| 3 Night Shift, going out | held or won after 420 s | held or won after 336 s | 1 of 3 lost (556 s) | 2 of 3 lost (530–566 s) | |
| 4 Thin Ice | won 502–629 s | won 593–838 s | lost 1313–1611 s | | 1440 s |
| 5 Let Them Sleep | won 814 s | won 778–861 s | lost 1200–1308 s | | 1440 s |
| 6 The Sun Under the Ice | won 586–646 s | won 833–850 s | 1 of 5 won, lost 1190–2148 s | lost 506 s | 1800 s |
| The Last Stove | held | held | held | falls at 599 s | 600 s |

A commander who does nothing clever wins Easy and Normal and needs ideas from Hard on, like in the steppe (c3m4 lost there on Hard after 1216–1325 s). Only the commander pays for the cold, so the Stewards of missions 4 and 6 get three quarters of their pay and start 75 s later from Normal on (`fullLight`). In mission 6 their whole valley glows from the first second (doc 267), so their commander raises
chambers where it used to raise spires: with the same pay Hard fell after 540 s on every seed; a fifth less from Hard on (`lastLight`) brings the long fight back.

**Mission 3 is a holding mission, and the night has to come to the player.** With a single hive next door the starting squads burnt it down after 95 seconds and the hold was over. Now three hives stand round the plant, each with a nest, lashers and guards that **stay** (`guard.units[].stays`: held, so no wave takes them along, and they fight what comes near). Whoever does as the briefing says holds on every level (`BOT_HOLD`, `RTS_BOT=hold` in the balance probe); whoever goes out can end the night early and, from Hard on, loses the base more often than not. Easy and Normal get their first wave after 190 seconds, a wave every three quarters of the usual gap, growing by one.

## Tests
`rts-winter-missions.test.ts` as for the steppe, plus every commander kind allowed by mission 6, the goals `stove`, `lights`, `letSleep`, `burnt`; the post that wants a kitchen. `rts-extra-mission.test.ts`: opens after mission 3, the world is won without it, its stars count, the save keeps it, numbering is unchanged.
