---
id: 276-rts-hewer-art
title: RTS Ice Hewer Art - Blue-Grey Giants in White Pelts, Halls of Cut Ice, Sleds, a Beast and a Bird
edition: TopRun
depends_on: [274-rts-hewers, 159-rts-warpack-art, 273-rts-winter-art]
relates: [150-rts-swarm-art, 151-rts-grounding, 272-rts-winter-cinema]
source_files:
  - tools/blender/rts/kit/hewer_figure.py
  - tools/blender/rts/kit/hewer_mats.py
  - tools/blender/rts/render.py
  - src/data/rts/art.ts
  - src/render/rts/ice-fx.ts
  - src/assets/rts/hewer/
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2027-01-01
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, art, blender, hewers, winter, ice, portraits, sound, ground-command]
path: Game/RTS/Ice Hewer Art
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Ice Hewer Art

## Purpose
A set `hewer` of its own, loaded only against them, in the light, pitch and scale of the others. **New pictures are shown to the owner before they go live.**

## Look
- **Skin** blue-grey, darker over the brow and knuckles, pale scars. **Pelts** shaggy, white to warm grey, in long tufts that break the outline; the hem hangs in strands. **Ice** pale blue, clear at the edges, white where struck.
  **Iron** black, hand-forged, little of it. **Bone** yellowed. One accent: cords and painted marks in dark madder red. No green, no scrap metal, no camouflage cloth, no horned helmets.
- **Silhouette:** a broad block with a mane, arms to the knees, a small head low between the shoulders; where the Warpacks stoop, these stand planted. Seen on snow: dark skin, legs and iron against the white; seen on thawed earth: the white pelts.
- **The body** is the brute figure (doc 159) with other proportions: shoulders 1.6, thick forearms, short legs, a neck ruff, two lower tusks.
- Axe bearers: a long-handled axe with a blade of ice and a round shield of hide with an ice rim. Block throwers: a sling-frame on the back, a block in both hands over the head. Snuffers: a great sack of snow on the shoulder, shovel. Drift stalkers: flat under a white pelt with the head on, two ice picks.
  Storm caller: a third larger, a curled horn as long as an arm, a mantle to the ground, ice grown in the beard. Cutter: a saw as long as the man and a hook pole.
- **Sled** on bone runners with a harpoon bow, one driver, drawn by nothing (it slides before a pole-pusher's kick: two riders with poles). **Glacier sling:** a great frame with a counterweight of ice on a long sled. **Shagback:** six-legged, hair to the ground, a plough of bone before the brow, a saddle with lashings, no horns upward.
  **Storm bird:** white, grey wing tips, a short hooked beak, a rider lying flat in the mane.
- **Halls:** cut blocks of blue ice under a roof of pelts and whale-like ribs of some beast, snow banked against the walls, poles with red cords; cold light inside, no fire, no chimney, no smoke. Lodge: a low dome of pelts over ribs with an ice porch. Yard: an open slip with a sled half built, a saw pit, stacked blocks.
  Ice sling: a ring of blocks round a bent bow-arm. Spear mast: a mast with a crow's nest of ice and a bundle of spears of ice.
- One look a kind with sisters by details (doc 250): hall 2, lodge 3, yard 3, ice sling 2, spear mast 2; damaged and building states as the others. **Sites** rise block by block: no crates and no scaffold of pipes, but cut blocks of ice lying ready round the walls that get fewer as these grow,
  and dust in the colour of snow (`src/render/rts/ice-site.ts`, `iceBuilding`).
- **How it is built** (`tools/blender/rts/kit/`): `hewer_figure.py` the body, `hewer_gear.py` what they carry, `hewer_ride.py` runners, grown ribs, lashings and riders, `hewer_hall.py` courses of blocks, pelt roofs, snow banks. Bones are grown (thick, thin, bent), never tubes; cord is wound, never a ring.

## In the game
The coat's bar pale blue; a hit on the coat chips splinters, its break is a burst of them (`ice-fx.ts`); coated units glint. Blocks of ice fly in an arc and burst white; snow thrown by snuffers is a soft cloud; the horn sends rings over the ground. Their sounds: low voices, creaking ice, a horn; names for the panel in both languages.

## Checks
As doc 159: 16 directions, the poses of doc 146, the budget of one match's download, contrast on snow and on thawed ground.
