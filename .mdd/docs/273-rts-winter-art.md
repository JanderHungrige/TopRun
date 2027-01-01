---
id: 273-rts-winter-art
title: RTS Winter Art - Snow, Spruce and Ice, Ground That Thaws Round Every Fire, Heat Plant, Field Kitchen, Fire Drum
edition: TopRun
depends_on: [266-rts-steppe-art, 121-rts-look-test]
relates: [267-rts-cold, 268-rts-ice, 270-rts-winter-maps]
source_files:
  - src/render/rts/snowfall.ts
  - src/render/rts/hearths.ts
  - src/render/rts/ground-layers.ts
  - src/render/rts/ground-mask.ts
  - src/render/rts/thaw-look.ts
  - src/render/rts/ice-look.ts
  - src/render/rts/cold-look.ts
  - src/render/rts/thermometer.ts
  - src/data/rts/plants.ts
  - src/data/rts/ruins.ts
  - tools/blender/rts/assets/ground_winter.py
routes: []
models: []
test_files:
  - tests/unit/rts-winter-art.test.ts
data_flow: writes-existing
last_synced: 2027-01-01
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, art, blender, winter, snow, ice, thaw, ground-command]
path: RTS/Art/Winter
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Winter Art

## Purpose
The winter's look: **blue-white snow under a low sun, black spruce, and wherever there is a fire, wet brown earth.** The warm circle round a fire is not drawn as a circle: the ground itself thaws.

## Colours
| | value |
|---|---|
| ground, mean tone (`groundFill`) | snow in the shade, `#abb2b7`, the rendered ground's mean; never pure white: troops and smoke must still show on it |
| snow in the sun | `#e4e9ee`; drifts' shadows `#93a2b8` |
| thawed ground | wet earth `#4a4038`, flattened straw `#7d7150`, puddles |
| mild ground (the Stewards') | young grass `#5f7a48`, small white and violet flowers |
| ice | `#8fb0bd` over deep `#2f4a59`, white cracks |
| stone | blue-grey with snow on every ledge, icicles |
| wood | spruce `#25332f`, bark `#3a302a` |
| shadow | blue `28,38,62` at 0.5 |

## The army's camouflage
The scheme `winter` (docs 121, 175): snow `300,314,330`, pale blue-grey `226,238,252`, stone `112,122,134`; `WORLD_CAMO.winter` wears it. Troops carry darker packs and weapons and a blue shadow, so they stand out from the snow (measured as in doc 121).

The sheets' neutral paint is a warm grey: multiplied by plain white it stayed drab and the troops looked olive in the snow. The scheme's light tones
therefore stand above 255 (300, 314, 330) and lift it; straps, rifles, packs and boots stay dark, so a squad still shows on the snow.

## Sheets (set `winter`, camera, sun and scale of docs 121, 224)
- `ground_winter`: 32 × 32 cells, tiling: wind-packed snow, soft ridges, a few stalks and stones showing through; `ground_thaw`: the same size: wet earth, flattened dead grass, puddles; `ground_mild`: the same size: short green grass with flowers.
- `props`: formations under the usual frame names, snow-capped; ruins: `ruin_hut` (3 × 2, a log hut, roof down), `ruin_sledge` (2 × 2), `ruin_mast` (2 × 3, a fallen weather mast), `ruin_snowcat` (3 × 2, half buried), `ruin_greenhouse` (3 × 2, broken panes, dead vines), `ruin_boat` (3 × 2, a boat frozen in), `ruin_shelter` (2 × 2).
- `trees`: `spruce_a … spruce_h` (tall, snowed in; two broken), `pine_a/b/c`, `birch_a/b/c` (bare, rime), `larch_a/b`, `snag_a/b`, `stump_a/b`.
- `plants`: young spruce for the thickets `brush_a … brush_l`; small growth: `tuft_a/b/c` (stalks through snow), `berry_a/b` (red berries), `heather_a`, `icebush_a/b`, `cone_a`, `rock_a/b`, `bones_a`; burnt `ash_a/b`.
- `land` (flat): `drift_a … drift_d`, `windrow_a/b`, `crust_a/b`, `bare_a/b` (stony patches blown free), `trail_a` (an old sledge trail), `icepatch_a`.
- `resources`: the crystals in snow, the vent in a ring of thawed, steaming ground.
- Army: `heater` (a boiler house on skids: a round boiler, firebox glowing at the front, a tall pipe, drums beside it; snow slides off its warm side), three looks; `kitchen` (a small truck with a field stove on its bed, a short chimney, pots), 16 directions, `brazier` (an oil drum with holes, embers), lit and burnt out; portraits and menu pictures for all three.
- Swarm: `cocoon` in three looks and three stages (asleep, sweating, broken).

## Terrain (`terrain_winter.py`, `terrain_mats_winter.py`)
Rock steps of blue-grey stone under an overhanging lip of snow with icicles; gullies drifted half full; rivers black with ice along both banks; fords of stones with water between ice; ramps of trodden, sanded snow. Lakes are not in the sheets: the ice changes during the match and is drawn by the game.

## In the game
- **Thaw (`thaw-look.ts`)**: the ground is the snow; where `m.cold.heat` says warm, the thawed ground comes through a soft, ragged mask that grows over a few seconds and freezes again slowly. The Stewards' ground shows `ground_mild` the same way; over it their violet sheen (doc 166) is only a breath, or it would turn the grass brown (`glow-layer.ts`, `MEADOW`). The masks (`ground-mask.ts`) have four pixels a cell and are painted anew only when a cell has changed, at most four times a second.
- **Ice (`ice-look.ts`)**: pale ice with drifted snow, cracks by strength, open water with floes.
- **Cold (`cold-look.ts`)**: breath over standing squads, rime over a cold unit (drawn once more through a small sheet of its own), a snowflake mark, a selected unit's warmth as a thin bar. **Fires (`hearths.ts`)**: light on the ground round every fire, flames in the drum, smoke over the heat plant, steam over the kitchen, what fell burning on, and the glow of the enemy's fires through the fog.
- **The thermometer (`thermometer.ts`)** where the steppe has its vane.
- Falling snow (`snowfall.ts`): three layers, thicker in a blizzard; tracks are blue hollows in the snow (`WORLD_LOOK.winter.snow`, `mark-stamps.ts` `chill`); where it has thawed and on the meadows (`heatAt`) they are brown ones in earth, as elsewhere. Storm button (doc 248): a whiteout.
- Critters: snow hare, fox, raven, snow bunting; no insects but on the mild ground (butterflies).

## Checks
As doc 266, for `winter`; the download budget holds; 60 pictures a second with the thaw on the largest map; troops' contrast on snow measured.
