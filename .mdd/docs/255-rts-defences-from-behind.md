---
id: 255-rts-defences-from-behind
title: RTS Defences From Behind - Bunker, MG Nest, Flak and Tower Turn Their Backs to Us
edition: TopRun
depends_on: [149-rts-defence-art, 182-rts-bunker-types]
relates: [180-rts-sandbag-art, 237-rts-living-buildings, 250-rts-sister-buildings, 256-rts-trench-poses]
source_files:
  - tools/blender/rts/assets/bunker.py
  - tools/blender/rts/assets/mg.py
  - tools/blender/rts/assets/flak.py
  - tools/blender/rts/assets/tower.py
  - tools/blender/rts/kit/sacks.py
  - src/assets/rts/army/bunker.json
  - src/assets/rts/army/mg.json
  - src/assets/rts/army/flak.json
  - src/assets/rts/army/tower.json
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
data_flow: reads-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, art, blender, bunker, mg, flak, tower, defences, ground-command]
path: RTS/Art/Buildings
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Defences From Behind

## Purpose
Owner, 2026-12-30: *"Achtung zu MG-Stellung und Bunker. Wir schauen von hinten drauf, also Bunker: hinten Eingang … MG-Stellung:
hinten zu uns Kisten, Munition, … nach vorne schöne Sandsäcke, mit MG, das darüber zielt."* The commander stands behind his
own lines, so his works show him their back.

## The looks
- **Bunker:** the way in with steps and a blast wall faces us, boxes and a bench beside it; roof, earth and nets slope away
  to the front, where the slits are. A barrel shows on the right-hand side.
- **MG nest:** a horseshoe of sandbags closed to the front, laid sack by sack; behind it, open to us, ammunition boxes,
  spent cases, a stool, a canteen. The gun aims over the sacks.
- **Flak and watchtower:** the same: ladder, shells and the crew's things on our side, cover to the front.
- Three or four looks each; these may differ freely, unlike the production buildings (doc 250).
- The enemy's defences face us as before.

## Kept
The old models and sheets, front to the camera, are in `tools/blender/rts/later/facing/` with a note on how to use them: for a
later fight of people against people, where the other army's works face us.

## Test plan
- `rts-art-sets.test.ts`: all frames and looks are there.
- In the browser: every one alone and beside a trench and a wall, in the desert and the jungle.
