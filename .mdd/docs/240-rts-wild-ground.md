---
id: 240-rts-wild-ground
title: RTS Wild Ground - Plateaus, Canyons, Rivers and Green with Wandering Outlines instead of Rectangles
edition: TopRun
depends_on: [184-rts-height-terrain, 187-rts-height-maps, 223-rts-thickets]
relates: [186-rts-terrain-art, 225-rts-jungle-maps, 231-rts-mission-save, 241-rts-cliff-art]
source_files:
  - src/game/rts/wild-ground.ts
  - src/game/rts/terrain.ts
  - src/data/rts/match-map.ts
  - src/data/rts/maps.ts
  - src/data/rts/rules-version.ts
  - src/data/rts/missions.ts
  - tools/blender/rts/maps/
routes: []
models: []
test_files:
  - tests/unit/rts-wild-ground.test.ts
  - tests/unit/rts-height-maps.test.ts
  - tests/unit/rts-terrain-export.test.ts
  - tests/unit/rts-campaign-balance.test.ts
data_flow: mixed
last_synced: 2026-12-30
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, maps, terrain, cliffs, rules, ground-command]
path: RTS/Maps/Ground
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Wild Ground

## Purpose
Owner, 2026-12-30: *"Ebenso die Rampen und die Klippen/Hänge nicht besonders schön. Natürlichste Bruchkante. Auch hier weniger
rechteckig."* Every plateau, canyon, river and thicket is a rectangle in the map's data, so however good the rock is, the map
reads as boxes. Art alone can move an edge by half a cell; the outline itself has to wander.

## One bend for the whole map
`wildGround(map)` gives every cell the point it takes its ground from: its own middle, pushed by a smooth field (two octaves of
value noise, about nine and four cells long, up to two and a half cells strong). Everything is read through the same field, so
a canyon keeps its width, a river its fords, a plateau stays clear of the canyon beside it, and nothing tears open. A plateau's
corners are rounded as well (two to five cells).

**What stands still.** The field is nothing round everything that has a place: ramps, bridges and their ends, fords, mains,
patches, vents, heaps, rocks and ruins; it grows from there over four cells. Ramps, bridges and fords come from their
rectangles as before.

**The same for both sides.** The field is odd about the middle of the map (`f(p) − f(turned p)`), so a turned map stays turned.

**The same on every device.** Whole-number hashes, `+ − × ÷` and `sqrt` only; no sine, no `hypot`.

A map turns it on with `terrain.wild` (its seed); the tests' own little maps leave it out and keep their straight edges.

## Rules
- The kinds, their costs, sight and height are doc 184's; only which cells they cover changes. `RULES_VERSION` 3: a mission left
  half-way starts anew (doc 231).
- The green (doc 223) bends with the rest and still keeps a cell's distance from every site.

## Checks
- `rts-wild-ground.test.ts`: nothing moves near a fixed thing; a turned map stays turned; no straight cliff longer than ten
  cells away from ramps; a canyon or river that ran from edge to edge still does (nobody slips through a corner).
- `rts-height-maps.test.ts` as before: sites on flat open ground, both bases and every patch reachable with every bridge down.
- The campaign balance test, and a probe of both worlds against doc 179's targets.

## Balance on the new ground (2026-12-30)
The probe (doc 179's method: the steady bot, two seeds, every mission of both worlds; minutes to the end):

| Mission | Easy | Normal | Hard | Brutal |
|---|---|---|---|---|
| c1m1 | won 6.5 | won 6.5 | won 6.8 | won 7.1 |
| c1m2 | held 10 | held 10 | held 10 | held 10 |
| c1m3 | won 9.4 | won 10.1 | won 13.6–13.7 | lost 6.5 |
| c1m4 | won 9.3–9.6 | won 10.4 | won 14.5 | lost 18.2–18.4 |
| c1m5 | won 9.9–10.5 | won 14.9–17.1 | won 19.1–19.7 | lost 7.1 |
| c1m6 | won 9.8 | won 9.9 | won 10.6–11.1 | lost 7.4 (retuned) |
| c2m1 | won 8.2 | won 8.2 | won 8.6 | won 5.0 |
| c2m2 | held 10 | held 10 | held 10 | held 10 |
| c2m3 | won 9.0 | won 9.2 | 1 of 2 | lost 6.9 |
| c2m4 | won 9.7 | won 10.7–10.9 | won 14.1–14.4 | lost 7.2 |
| c2m5 | won 9.8–10.0 | won 11.6 | lost 8.3 | lost 6.6 |
| c2m6 | won 9.4 | won 9.5 | won 9.9 | lost 6.1 |

Easy and Normal are won on every seed inside the par, Hard falls to a good player, Brutal stays out of the bot's reach. The one
change: the desert's finale on Brutal was won in 13 minutes with doc 229's easing (−15 % mining), so there it is −7 % now
(`lastCamp`); without any easing it was lost a minute sooner.
