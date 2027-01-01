---
id: 270-rts-winter-maps
title: RTS Winter Maps - Seven Maps of World 4: Snow, Lakes, Stewards' Meadows, Frozen Nests
edition: TopRun
depends_on: [263-rts-steppe-maps, 267-rts-cold, 268-rts-ice, 269-rts-sleepers]
relates: [271-rts-winter-campaign, 273-rts-winter-art]
source_files:
  - src/data/rts/winter-maps.ts
  - src/data/rts/winter-maps-2.ts
  - src/data/rts/maps.ts
routes: []
models: []
test_files:
  - tests/unit/rts-winter-maps.test.ts
data_flow: writes-existing
last_synced: 2027-01-01
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, maps, winter, ice, skirmish, ground-command]
path: RTS/Maps/Winter
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Winter Maps

## Purpose
World 4's ground. The desert is stone and passes, the jungle a maze, the steppe wide; the winter is made of **distances between two fires**: every way is a little longer
than forty seconds on foot, unless one knows where the next warm place is.

## The maps (`src/data/rts/winter-maps.ts`, `winter-maps-2.ts`; `world: 'winter'`)
| Map | Mission | Size | Degrees | Enemies | Player | Enemy | What shapes it |
|---|---|---|---|---|---|---|---|
| `snowfall` *First Snow* | 1 | 64 | −12 | Ice Hewers | south-west, on a low bank | camp north-east | open snow with spruce woods; a frozen pond in the middle is the short way; the long way round it has two old shelters to fight from |
| `firelight` *From Fire to Fire* | 2 | 80 | −22 | Ice Hewers | west | camp north-east, a second start south-east | one long road from west to east, the cut-off post at its far end, three hollows on the way out of the wind |
| `boiler` *The Boiler House* | 3 | 64 | −18 | Swarm | the middle, on a bank with three ramps | hive north | fuel lies outside the walls; three ways in, one of them over ice |
| `thinice` *Thin Ice* | 4 | 80 | −20 | Stewards | south | beacon north | a lake from edge to edge with two islands; two causeways carry tanks, the ice carries everybody else |
| `hatchery` *Let Them Sleep* | 5 | 72 | −25 | Swarm | south-west | hive north-east | sixteen frozen nests between the two bases, and only three ways without one |
| `sunwell` *The Sun Under the Ice* | 6 | 96 | −8 | Stewards | south-west | beacon in the middle of a green valley, a second start north-east | half the map is mild ground round their lights: meadows, open water; it freezes as they fall |
| `laststove` *The Last Stove* | extra | 48 | −24 | Ice Hewers | the middle | camp far north-east | a camp on a knoll, no vents, no crystals, woods on three sides |

The rules of doc 225 hold (starts, patches and vents free, everything reachable without the ice). `firelight` and `sunwell` take two enemies in the skirmish (doc 261).
**Spruce thickets** are this world's green: they hide everybody, slow a little, and **keep the wind off** (the air bites only half in them); they burn well.

## Skirmish
A fourth row of six maps (the last stove is no skirmish map).

## How the maps end (doc 254)
Snow-laden spruce woods, rock walls with icicles, frozen rivers, long drops into white haze.

## Tests
`rts-winter-maps.test.ts`: the rules above for each; sizes; both mains reach each other, every patch and every vent of theirs without touching ice; sleepers on free ground, none within six cells of a start;
on foot over the lake of `thinice` is at least a quarter shorter than round it; `boiler` has its three ramps; `laststove` has neither patch nor vent.
