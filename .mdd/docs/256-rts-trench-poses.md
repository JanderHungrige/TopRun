---
id: 256-rts-trench-poses
title: RTS Trench Poses - Squads That Stand Down in the Trench
edition: TopRun
depends_on: [252-rts-trench-duty, 217-rts-detail-commander]
relates: [145-rts-art-sets, 255-rts-defences-from-behind]
source_files:
  - tools/blender/rts/kit/figure.py
  - src/render/rts/dug-poses.ts
  - src/render/rts/trench-figures.ts
  - src/render/rts/draw-unit.ts
  - src/data/rts/art.ts
  - src/assets/rts/army/rifleman_dug.json
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-trench-duty.test.ts
data_flow: reads-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, art, blender, infantry, trench, animation, ground-command]
path: RTS/Art/Units
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Trench Poses

## Purpose
Owner, 2026-12-30: *"Wenn Truppen im Schützengraben: braucht es neue Animation, dass es aussieht, als ob sie im Graben sind."*
A squad in a trench stood on it as on open ground.

## How it looks
- Each kind on foot has a second sheet `<kind>_dug` with four poses in sixteen directions: at rest below the edge, aiming over
  it with the elbows on the earth, firing, and ducking to load. Whatever is below the ground is cut away in the picture.
- The squad's figures line up along the trench's run, east–west or north–south, with their own small shifts, and look over the
  edge towards the enemy; without one they look out to the north, now and then somebody ducks or turns.
- The trench's near edge is drawn over them.
- The paint schemes work as on the standing sheets.

## Test plan
- `rts-art-sets.test.ts`: a sheet for everyone who fits into a trench and for their leaders, four poses, sixteen directions,
  a paint mask.
- In the browser: both runs of a trench, resting and firing.
