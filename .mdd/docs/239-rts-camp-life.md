---
id: 239-rts-camp-life
title: RTS Camp Life - Clutter and Trodden Ways that Gather where Buildings Stand Together
edition: TopRun
depends_on: [151-rts-grounding, 236-rts-lasting-tracks, 237-rts-living-buildings]
relates: [122-rts-look-test, 145-rts-art-sets, 235-rts-picture-quality]
source_files:
  - src/data/rts/camp-clutter.ts
  - src/game/rts/camp-life.ts
  - src/game/rts/camp-ways.ts
  - src/scenes/rts/match-scenery.ts
  - src/scenes/rts/match-core.ts
  - src/scenes/rts/match-session.ts
  - tools/blender/rts/assets/clutter.py
routes: []
models: []
test_files:
  - tests/unit/rts-camp-life.test.ts
data_flow: greenfield
last_synced: 2026-12-30
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, atmosphere, camp, clutter, paths, ground-command]
path: RTS/Art/Camp
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - "Only the commander's camp grows; the enemies' buildings bring their clutter in their own pictures (doc 237)."
---

# RTS Camp Life

## Purpose
Owner, 2026-12-30: *"Lass bei mehreren Gebäuden, die zusammen aufgebaut werden, und bei Bewegung im Lager sich Details
hinzufügen. Kisten, Fässer, Pakete, Container, Fußspuren, Wagenspuren, getrampelte Wege … visuelle Kleinigkeiten, die Leben
reinbringen. Es soll ein Lager entstehen."*

## Clutter
Thirty-nine pieces (`army/clutter`, modelled in `kit/camp.py` and `kit/camp_life.py`): crates, drums, parcels, containers, tyres,
tents, washing, benches, a fire, a football …

- **Who leaves what.** `LEFT_ABOUT` lists each building's pieces: tyres and scrap by the depot, bottles by the lab, washing and
  a plant by the quarters, shells by the guns.
- **How much.** A building alone gathers 2, one more for every neighbour within 4 cells, 7 at most; a camp 160 at most. One piece
  a building every 16 seconds. In a camp every third piece stands out in the open between the buildings.
- **Where.** Close by the wall, never before the door (the middle of the south side); only on open ground nobody uses: not on a
  worn way (`GroundWear`), not by minerals or a vent, not in the green, on a ramp or a bridge.
- **It gives way.** A piece fades out when something is built on its spot, when a unit comes through, and when its building
  falls. Where a unit came through nothing is put for two minutes.
- **A match taken up again** is furnished at once with what would have gathered by then.

## Trodden ways
People nobody commands go from door to door: between a building and its two nearest neighbours a way is found that bows a
little and runs through no wall. Every half second one faint boot print falls somewhere on each way. The prints wear the ground
like everybody's (doc 236), so after a minute or two a path of trodden earth shows, and it fades when the building goes.

## Looks only
Clutter blocks nobody, hides nobody and cannot be shot. The functions read the match and change nothing in it, and take no
random numbers from it (a hash of the cell instead), so replays, saves and `RULES_VERSION` are untouched.

## Playtest
2026-12-30, dev lab (`dev/rts/camp-view.ts`), a camp of fifteen buildings:
- Dunes, one minute with a patrol: 48 pieces, the patrol's way worn dark. Canopy, 2:18 minutes: 72 pieces.
- Canopy, 301 units and the camp on screen: a frame takes 4.1 ms (median), 7.0 ms (95 %), 8 ms at most; 33 pieces were
  left, the units standing in the camp had cleared the rest.
- Both picture qualities (doc 235) looked at; no console errors.
