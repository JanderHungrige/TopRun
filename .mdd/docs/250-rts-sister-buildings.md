---
id: 250-rts-sister-buildings
title: RTS Sister Buildings - Every Kind Recognisable at a Glance, Told Apart Only by Details
edition: TopRun
depends_on: [237-rts-living-buildings, 145-rts-art-sets]
relates: [218-rts-enemy-defences, 246-rts-picture-buttons, 249-rts-building-sites]
source_files:
  - tools/blender/rts/kit/twin.py
  - tools/blender/rts/kit/around.py
  - tools/blender/rts/kit/camp.py
  - tools/blender/rts/kit/build.py
  - tools/blender/rts/kit/growth.py
  - tools/blender/rts/kit/scrap.py
  - tools/blender/rts/kit/lumen.py
  - tools/blender/rts/render.py
  - src/render/rts/art-variant.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-variant.test.ts
  - tests/unit/rts-art-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, art, blender, buildings, variants, readability, ground-command]
path: RTS/Art/Buildings
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Sister Buildings

## Purpose
Owner, 2026-12-30: *"Es ist doch gut, gleiche Gebäude zu haben, um zu erkennen, was man da hat. Behalte aber die Bilder für
spätere Erweiterungen. Außer HQ, das darf immer anders aussehen. Mach aber dennoch für jedes Gebäude zwei weitere Varianten,
die sich aber nur in Details, Farbabweichung, leicht anderer Stellung unterscheiden."* And, a little later: *"Bunker, MG etc.
darf auch unterschiedlich sein. Nur die Produktionsgebäude, Energie, Unterkünfte, … gleich."*

Owner, 2026-12-31, after seeing the sisters: *"Können sich die Details drumherum (Boxen, Zeug, das rumliegt, …) noch etwas
mehr unterscheiden? Die Hauptstruktur wie jetzt in kleiner Variation, drumherum abwechslungsreicher."*

For what a base is made of this replaces rule 2 of doc 237 ("several looks, not several paints").

## Rules
1. **One kind, one building:** generator, quarters, pump, barracks, depot, armoury, lab, airfield, and what the families
   produce with (nest, tap, pit, yard, chamber, spire, cradle, renewal, rift). Walls, roof and outline of a kind are always the same: its first look (doc 237). That is what
   the picture button and the building site show too (docs 246, 249).
2. **Two sisters.** Each kind has two more pictures of the same building:
   - *surroundings:* everything loose on the ground round the building is another: the first picture's boxes, drums and
     washing are left out and each sister is dealt her own from one deck, so that the two share no piece;
   - *details:* on the building itself other windows are lit, other patches sit on the roof, what stands up there is moved a
     little; what belongs to it (sandbags, ladder, the generator's slabs, a lorry in its bay) stays;
   - *colour:* each paint a little warmer, cooler, brighter or more faded, never another paint;
   - *stance:* a few degrees turned.
3. **The main building may differ:** the HQ keeps its three looks, the families' own (hive, camp, beacon) their two.
4. **So may what defends:** MG nest, bunker, tower, flak and the families' guns keep all their looks (docs 182, 218, 237);
   lines, trench and camo net stay as they are.

The cell picks the picture as before (`art-variant.ts`), the frames keep their names (`done`, `done_v1`, `done_v2`).

## Kept for later
The other looks of doc 237 are not in the game's download. Their sheets lie in `tools/blender/rts/later/<set>/`, their
models stay in the assets, and `render.py <asset> --later --out DIR` renders them again. Ideas: a stage of an upgrade, the
buildings of a later world.

## How
`kit/twin.py` holds the number of the sister being built (0 = the building itself). With 0 nothing changes, so the first
picture stays the one known. For a sister `C.put` moves, turns and reseeds what belongs to the building and leaves out what
lies loose (`twin.LOOSE`, on the ground only); `twin.rng` reseeds a look's own chance; `twin.shades` shifts the paints.

Then `kit/around.py` fills up: a deck of 18 larger pieces (stacked crates, drums, sacks, a load under a tarpaulin,
tyres, timber, a bench, a table, a fire, a barrow, washing, …) and 12 small ones is shuffled by the building's name and
dealt alternately to the two sisters. The model's ground plan is remembered in cells of 5 cm; a piece goes where one of
the first picture's stood, or else to a free place before or beside the building, never into a wall, before a door, on a
duckboard or the landing pad, or into another piece. The number grows with the building's size, up to about two per cell
of its width of each sort.

The families do the same with their own things: of a Warpack's sisters one camps (war drum, fire barrel, weapon rack, pot),
the other hoards (cage, stolen drums and crates, a totem); of the Swarm's one has a brood at its foot, the other shed
shells, bones and thorns; of the Stewards' one a shoal of splinters in the air, the other low stones and lenses of light.

## Test plan
- `rts-art-variant.test.ts`: three pictures for every kind of rule 1, the old number for the others.
- `rts-art-sets.test.ts`: every named frame is in the sheets; the download and memory budgets hold.
- A sheet of all kinds with their sisters, looked at; a base in the browser.
