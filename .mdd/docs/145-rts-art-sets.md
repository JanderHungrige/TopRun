---
id: 145-rts-art-sets
title: RTS Art Sets - Every Unit and Building Drawn From Blender Sheets, Loaded by Set; Poses, Building States, Joining Pieces, Portraits
edition: TopRun
depends_on: [121-rts-art-pipeline, 127-rts-match-scene]
relates: [146-rts-infantry-art, 147-rts-vehicle-art, 148-rts-base-art, 149-rts-defence-art, 150-rts-swarm-art, 132-rts-battle-marks]
source_files:
  - src/data/rts/art.ts
  - src/data/rts/look-test-art.ts
  - src/render/rts/sheet.ts
  - src/render/rts/sheet-store.ts
  - src/render/rts/art-pose.ts
  - src/render/rts/line-pieces.ts
  - src/render/rts/building-look.ts
  - src/render/rts/draw-unit.ts
  - src/render/rts/draw-building.ts
  - src/render/rts/burning.ts
  - src/render/rts/line-shadows.ts
  - src/render/rts/match-art.ts
  - src/render/rts/standins-tech.ts
  - src/scenes/rts/match-view.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-scene.ts
  - tools/blender/rts/render.py
  - tools/blender/rts/kit/sheets.py
  - tools/blender/rts/kit/atlas.py
  - tools/blender/rts/kit/scene.py
routes: []
models: []
test_files:
  - tests/unit/rts-sheet.test.ts
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-art-pose.test.ts
  - tests/unit/rts-line-pieces.test.ts
  - tests/unit/rts-building-look.test.ts
data_flow: writes-existing
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, sprites, sheets, lazy-loading, animation, poses, portraits, ground-command]
path: Game/RTS/Art/Sets
integration_contracts: []
satisfies_contracts: []
known_issues: []
initiative: ground-command
wave: ground-command-wave-6
wave_status: complete
---

# RTS Art Sets

## Purpose
Initiative ground-command, wave 6: *"Blender renders for every unit, building and alien that waves 2–5 drew as
stand-ins, in the look of wave 1."* This doc is the runtime and the parts of the pipeline every asset shares. It covers:
- how the match finds, loads and draws the renders;
- how a unit picks its pose;
- how a building shows its site, damage and fire;
- how wall pieces join;
- the portraits in the panel.

The assets themselves are docs 146–150.

## Sets and loading
- Three sets under `src/assets/rts/`:

  | set | what |
  |---|---|
  | `army` | the commander's units, buildings and defences (on every world) |
  | `hive` | the Swarm of world 1 |
  | `desert` | world 1's ground, rocks, mineral patches and fuel vents |

  The look test's `test` set is split into these sets (the tank into `army`, the ground and props into `desert`); the
  look test reads them from there.
- `src/data/rts/art.ts` maps every `UnitKind` and `BuildingKind` to its sheets. It finds the manifests with a lazy
  `import.meta.glob`: each JSON becomes its own small chunk, and the images are URLs. The match scene is itself loaded
  on demand, so none of this reaches the main bundle.
- `SheetStore` (`render/rts/sheet-store.ts`) loads a sheet the first time it is asked for: first the manifest, then
  the image (and the camo mask). Until then `ready(id)` returns `null`, and the drawing falls back to the wave 2–5
  stand-in, so a slow network never shows a hole. When the match opens, the scene asks (`want`) for the sheets of what
  is on the map (`sheetsOnMap`, `render/rts/match-art.ts`), vehicles in new paint. A wear level, or a kind nobody has
  trained yet, loads when it first shows. A sheet that fails to load is logged and stays on its stand-in.
- Budget: the three sets download **≤ 12 MB** in all; decoded memory of a busy match is measured in the browser and
  noted here. Re-set to **≤ 16 MB** for what one match can load in doc 191 (wave 14): the sheets load lazily, one
  when its kind first shows, and the content-hashed files stay in the browser's cache.
- **Measured (2026-12-27, Mac, Chrome):**
  - the three sets are **9.6 MB** (army 4.6, hive 4.4, desert 0.6); none of it is in the production bundle while the
    match is a dev lab (wave 11 opens it);
  - a match with all twelve unit kinds loads 23 sheets: **188 MB** of decoded images, 36 MB of camo masks and 35 MB of
    tinted copies (canvases), about 260 MB; the ground is 43 MB of it, the six Swarm creatures about 105 MB. Each wear
    level that shows adds about 18 MB (tank, artillery, gunship);
  - 289 units on screen at once: a frame draws in 8.4 ms median (9.6 ms p95), measured with a GPU read-back after each
    frame, which itself costs time; a tick of the rules stays under 1 ms.
- If an older iPad runs short of memory, the atlas step can scale sheets to 96 px a cell (the iPad shows a cell at
  about 82–102 device px), which cuts the decoded size by 44 % without a re-render of the models.

## Manifests with poses
- A sheet may carry `poses: string[]`. Its frames are then `dirs × poses`, pose-major: frame = `pose × dirs + dir`.
  Every frame of the sheet shares one crop box and one anchor, so a unit does not jump between poses.
- `parseSheet` checks the count; `poseFrame(m, pose, dir)` finds the frame and falls back to pose 0 for an unknown
  pose.
- Ground units have 7 poses: `stand`, `walk0`–`walk3`, `act0`, `act1`.
- A flier's sheet has a matching **shadow sheet**: the same frames, holding only the shadow on the ground.

## Poses by state (`render/rts/art-pose.ts`, pure)
- **walk** while the unit moved this tick. The cycle runs at `speed × STRIDE` frames a second (4 frames a stride), and
  each unit starts at its own point of the cycle (from its id), so a squad does not march in step.
- **act** while it fights:
  - `act1` for 0.15 s after a shot (the recoil, a bite or a slash);
  - `act0` while it has a target in reach (aiming).
- **act** while an engineer or a drone works a patch, a pump or a site: `act0` and `act1` swap twice a second.
- **stand** otherwise.
- A flier is never in `stand`: it hovers or flaps through its walk cycle (a glider beats its wings, a gunship hovers).

## Buildings: site, whole, damaged, burning (`render/rts/building-look.ts`, pure)
- **Site** (the commander): the finished render as a **blueprint**.
  - The part already built is drawn solid, rising from the ground with `progress`.
  - The rest is drawn faint and cool-tinted, with a bright line at the build edge.
  - The scaffold poles and the progress bar of the stand-in stay.
- **Growing** (the Swarm): the render grows from 35 % to full size and fades in, as in the stand-in.
- **Damaged** below half health: the building's `damaged` frame.
- **Burning** below a quarter: also fire and smoke (`render/rts/burning.ts`).
  - Flames and puffs are a pure function of the match time and the building's id, at three points on its roof.
  - Hive buildings ooze green instead of burning.
- **Breathing** (the Swarm): a finished growth has a soft green glow over it that waxes and wanes (doc 150).
- **Remembered** enemy buildings (doc 139) are drawn from the same frames; the fog layer over them darkens them.

## Line pieces (`render/rts/line-pieces.ts`, pure)
- **Join groups:** fences, walls, sandbags and trenches join their neighbours of the same group; a gate joins walls
  and fences.
- **Pieces** (fence, wall, sandbags): a cell shows its `post` and one arm toward each joining neighbour (N, E, S, W).
  - Drawing order: north arm, west, east, post, south, so arms nearer the camera cover farther ones.
  - A cell with no joining neighbour shows its post alone.
  - A **straight run** (exactly N+S or exactly W+E) shows no post, so a long wall reads as one wall; a damaged one keeps
    its broken post.
- **Trench cells:** a trench is a hole, and holes cannot be layered from pieces. Each cell is one whole frame for the
  way it joins: `m<mask>` with n = 1, e = 2, s = 4, w = 8 (16 frames, plus `_dmg`).
- **Gates:** a gate's axis follows its neighbours (east–west unless it joins only north or south). It shows `open`
  while one of the commander's units outside a bunker is within 1.2 cells of its middle. Frames
  `{ew,ns}_{closed,open}[_dmg]`.
- **Damaged** pieces below half health.
- **Shadows:** line pieces are rendered without a baked shadow. Their shadows are one code-drawn path per frame, from
  each piece's footprint pushed east-north-east by its height, filled once, so the shadows of joined pieces never
  darken each other where they overlap. (Baked shadows doubled up at every joint.) `render/rts/line-shadows.ts` sweeps
  each piece's boxes toward the sun of the renders (azimuth 250°, 45° high) and fills them as two paths: walls, gates
  and sandbags dark, fences faint through their mesh. Trenches cast none.

## Turrets and fliers
- The MG nest, the cannon tower, the flak and the commander's vehicles draw a base and then a turret sheet, turned to
  `aim` / `turret`. The turret's frames are rendered with the base's camera and share its anchor (the ground point),
  so both are drawn at the same point; `pivotDy` only says where shots leave.
- A flier:
  - draws its shadow sheet on the ground, then itself `AIR_RISE` cells higher;
  - the gunship adds a code-drawn **rotor**: a blurred disc and two blades that turn with time.

## Portraits
- `army_portraits` and `hive_portraits` hold one close render per unit kind.
- When the selection holds units of one kind, the bottom panel shows it at the left, framed (80 × 80 logical px, the
  most the panel's height allows), and the name and health move right of it. The commander's portraits are tinted
  with the camo scheme.

## Business Rules
- Every unit and building kind has art; a test checks that each one's sheets exist and parse.
- Nothing about the rules changes: art is chosen from the match state and never written back.
- Draw cost: one `drawImage` per unit (two with a turret, three for a flier), plus 1–5 per line piece; only what is on
  screen is drawn.
- The stand-in modules stay for the fallback until every sheet is in; the look test keeps working.

## Pipeline additions (`tools/blender/rts/`)
- `render.py` is split: `kit/sheets.py` renders the kinds of sheet, and `render.py` reads the options and picks the
  assets.
- **Sheet kinds:**
  - `items`: separate frames, each cropped to itself;
  - turning sheets: `dirs`, optionally `part`;
  - **posed sheets**: `poses`, with the asset's `pose(model, name)`;
  - **shadow-only sheets**: the model is hidden from the camera but casts its shadow;
  - **no-catcher sheets**: line pieces with no ground and no baked shadow.
- Each asset names its set (`SET`). Its sheets go to `src/assets/rts/<SET>/`.
- `--samples` can be set per sheet (small units render at 48 samples with the denoiser).
- Persistent render data keeps the scene loaded between frames.
- `render.py <asset> <asset> …` renders several assets one after the other and logs each one's time; `all` and
  `set:<name>` pick many.
- **Anchor fix:** `kit/scene.py`'s `camera()` updates the view layer before it returns. Without it, item sheets
  projected their anchors through a stale (identity) camera matrix, so every anchor was the frame's centre; the look
  test had hidden this with a hand-tuned offset for the HQ, which is gone now.
- `kit/atlas.py` clears denoiser specks (faint pixels with nothing solid within 8 px) before it crops, so a frame is
  cut to the model and not to a stray pixel in a corner.

## Test plan
- `rts-sheet.test.ts`: a manifest with `poses` needs `dirs × poses` frames; `poseFrame` finds pose × dir and falls
  back to pose 0; the look test's sheets read from the `army` and `desert` sets.
- `rts-art-sets.test.ts`:
  - every `UnitKind` and `BuildingKind` has an entry;
  - every sheet the table names exists in its set and parses;
  - the sets stay under the download budget.
- `rts-art-pose.test.ts`:
  - walking, aiming, recoil after a shot, working at a patch and standing pick their poses;
  - the walk frame advances with time and differs between units;
  - fliers never stand;
  - a gunship faces its aim (`bodyFacing`), every other unit its hull.
- `rts-building-look.test.ts`: site, growth, damaged and burning looks; fire spots fixed per building; a mineral
  patch's frame by what is left (doc 148).
- `rts-line-pieces.test.ts`:
  - walls join walls and gates, not sandbags;
  - arms point to joining neighbours, in drawing order;
  - a lone piece has only its post, a straight run none;
  - a trench cell's frame is its mask;
  - a gate's axis follows its neighbours;
  - a gate opens for the commander's units only;
  - the damaged state applies below half health;
  - a shadow sweep is one convex outline, pushed away from the sun.
