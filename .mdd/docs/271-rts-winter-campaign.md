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
| 1 | *Bring a Coat* / *Bringen Sie einen Mantel mit* | snowfall | Warpacks, tamed, no waves before 5 min | the steppe's kit up to its mission 2, **heat plant, fire drum** | build a heat plant; destroy the camp | lose no building; within par |
| 2 | *From Fire to Fire* / *Von Feuer zu Feuer* | firelight | Warpacks | **field kitchen**, ambulance, infantry carrier, tower | bring a field kitchen to the cut-off post; destroy the camp | lose no vehicle; within par |
| 3 | *Night Shift* / *Nachtschicht* | boiler | Swarm | armoury, lab, flak, rocket team, artillery, weapons and armour, smoke | hold until morning (12 min, a degree colder every minute) | lose no building; within … *kill 3 brutes* |
| 4 | *Thin Ice* / *Dünnes Eis* | thinice | Stewards in full | airfield, gunship, transport helicopter, flak tank, commando | destroy the beacon | lose no vehicle; within par |
| 5 | *Let Them Sleep* / *Lasst sie schlafen* | hatchery | Swarm | Stomper, Incendiary Shells | destroy the hive | wake two nests at most; within par |
| 6 | *The Sun Under the Ice* / *Die Sonne unter dem Eis* | sunwell | Stewards in full | ground-attack plane, fusion | put out 5 of their lights; destroy the beacon | lose no building; within par |
| extra | *The Last Stove* / *Der letzte Ofen* | laststove | Warpacks | – | keep the stove burning; hold until morning (10 min) | burn at most four buildings; lose two squads at most |

## New in the missions' rules
- `reach` may ask for a **kind** (`Outpost.by: 'kitchen'`): the post is ours when a field kitchen stands at its gate. A post that is not besieged (`quiet`) is not on the waves' list. If its command post falls before, the mission is lost.
- `Mission.cold`: degrees at the start, degrees lost a minute, a command post whose boiler is out.
- Goal **`stove`**: a heat plant of ours burns; out for 40 seconds on end, or destroyed, loses the mission.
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
Doc 179's method (`RTS_WORLD=4`), filled in when measured. The steady bot learns what it must: a heat plant beside its base, a second by the front of it, a kitchen with the army, drums never.

## Tests
`rts-winter-missions.test.ts` as for the steppe, plus every commander kind allowed by mission 6, the goals `stove`, `lights`, `letSleep`, `burnt`; the post that wants a kitchen. `rts-extra-mission.test.ts`: opens after mission 3, the world is won without it, its stars count, the save keeps it, numbering is unchanged.
