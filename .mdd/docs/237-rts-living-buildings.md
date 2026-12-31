---
id: 237-rts-living-buildings
title: RTS Living Buildings - No Slab, Several Looks of Every One, a Crew at the Gun
edition: TopRun
depends_on: [145-rts-art-sets, 148-rts-base-art, 151-rts-grounding]
relates: [149-rts-defence-art, 150-rts-swarm-art, 159-rts-warpack-art, 166-rts-steward-art, 182-rts-bunker-types, 218-rts-enemy-defences, 235-rts-picture-quality, 239-rts-camp-life, 250-rts-sister-buildings]
source_files:
  - tools/blender/rts/kit/camp.py
  - tools/blender/rts/kit/camp_life.py
  - tools/blender/rts/kit/dress.py
  - tools/blender/rts/kit/crew.py
  - tools/blender/rts/kit/build.py
  - tools/blender/rts/kit/scrap.py
  - tools/blender/rts/kit/scrap_camp.py
  - tools/blender/rts/kit/growth.py
  - tools/blender/rts/kit/lumen.py
  - src/render/rts/art-variant.ts
  - src/render/rts/footprints.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-art-variant.test.ts
  - tests/unit/rts-grounding.test.ts
data_flow: greenfield
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, buildings, variants, atmosphere, ground-command]
path: RTS/Art/Buildings
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - "The Stewards' halls keep their black dais: it is how they build, not ground."
  - "The gun sheets of MG and flak catch their shadow on the first look's base; the redoubt's on a plain floor (`stand`)."
---

# RTS Living Buildings

## Purpose
Owner, 2026-12-30: *"Ich finde die Gebäude etwas detailarm und mit wenig Liebe zum Detail gemacht. Auch die mg Position. Von
allen bitte auch mehr als eine Variante um Abwechslung zu erzeugen. Können die Gebäude nicht transparenten back ground / Boden
haben?"* And: *"Vieles scheint auch rechtwinklig zu sein. Das wirkt unnatürlich."*

## Rules for a building's picture
1. **Bare ground.** No slab, no skirt of sand. What is not building is transparent; the ground, its tracks and its worn ways
   show through. A few broken concrete plates or a duckboard may lie before a door. The recolouring of sand per world
   (`resoil.ts`, doc 229) is gone with the sand.
2. **Several looks, not several paints.** *(Changed by doc 250: only main buildings and defences have several looks now;
   what a base produces with keeps look 1 with two sisters that differ in details. The other looks are kept for later.)* A second look is another building that does the same work: other walls, other roof,
   other things about it. The cell picks the look (`art-variant.ts`), so it never flickers and needs no save.
3. **Somebody works here.** Every look shows what the work needs (fuel, spares, tools) and what people leave behind (washing,
   a table with cards, a plant in a tin, a football).
4. **Nothing stands quite straight.** Pieces are turned by a few degrees, each look stands a little off the grid. The cells the
   rules use stay as they were: 2 × 2 and 3 × 3.
5. **No writing in the camp** apart from the old stencilled numbers (CMD-01, DEPOT-4, BKS-2, ARM-1, FUEL).

## The army's looks

| Building | Look 1 | Look 2 | Look 3 | Look 4 |
|---|---|---|---|---|
| HQ | armoured block with cabin and vehicle bay | the lander the regiment came down in | containers, gallery and radio mast | |
| Generator | reactor housing | two diesels under a tin roof | a reactor in a freight container | |
| Quarters | stacked containers | mess tent with a kitchen | small round hut with a lean-to | |
| Pump | pump jack | drill derrick | pump house and lying tank | |
| Barracks | two round huts | timber longhouse with a porch | tent row round a fire | |
| Depot | hangar with a gantry crane | open shed, trucks in pieces | sails between containers, engine on a hoist | |
| Armoury | workshop with shutters | magazine under sandbags | smithy with a forge | |
| Lab | dome | container and greenhouse | tent under a large dish | |
| Airfield | steel planking, tower on legs | timber deck, container tower | swept circle, radio truck | |
| MG nest | ring of sandbags | horseshoe of bags, crates, tyres | logs and earth | baskets of stones |
| Cannon tower | concrete | steel lattice with hung plates | log crib filled with earth | |
| Flak | concrete platform | sandbag pit, timber deck | trailer with its legs out | |

**A crew.** A gunner and a loader kneel at the machine gun and turn with it; the flak has a gunner in the seat. They are the
infantry's jointed soldier (doc 146) in plain olive (`kit/crew.py`).

## The enemies' looks
- **Warpacks** (camp, pit, yard, redoubt, skyhook): two looks each, the sand skirts gone, the war camp's fence a wandering ring.
  They get a clutter of their own (`kit/scrap_camp.py`): hide tents, totems of scrap faces, burning barrels, a cauldron, war
  drums, a cage, a weapon rack, a throne of tyres, and goods with the army's paint still on them.
- **Swarm** (hive, nest, tap, lasher, stalk): a second form, grown the other way round, with a brood of egg sacs at its foot.
- **Stewards** (all eight halls): a second form, turned, with a shoal of hull splinters standing on the air round it.

## The clutter kit
`kit/camp.py` and `kit/camp_life.py` hold about forty pieces, each a function `(o, m, rnd)` that builds round a holder on
z = 0; `put(r, m, piece, x, y, turn, scale)` hangs one on a model. `assets/clutter.py` renders the same pieces alone for the
camp that grows between buildings (doc 239). `kit/dress.py` has bodies (round huts, gabled houses, tin roofs, lattice masts,
lying tanks) and what is bolted to them.

## The ground under a building
`footprints.ts` paints the trodden ground as a rounded, wandering patch (four looks a size), not as a rectangle with a ragged
edge.

## Budget
Frames for the buildings grow from 2 to 4, 6 or 8 a sheet. A match loads only the kinds it shows. The download budget
(20 MB, doc 212) and the memory budget (1000 MB full, 250 MB reduced, doc 235) stay and are tested.

## Playtest
Looks only: no rule, cost, size or range changes, so `RULES_VERSION` stays.

## Since then
- 2026-12-31: The different looks of the buildings for production, power and housing were taken out again: one look a
  kind with two sisters that differ in details only, so that a building is recognised at a glance (doc 250). The HQ
  and the defences keep their different looks; the ones taken out are kept in `tools/blender/rts/later/`.
