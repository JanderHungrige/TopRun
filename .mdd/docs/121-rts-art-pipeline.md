---
id: 121-rts-art-pipeline
title: RTS Art Pipeline - Headless Blender Renders of Worn Military Models in 16 Directions, Packed Into WebP Atlases
edition: TopRun
depends_on: []
relates: [122-rts-look-test]
source_files:
  - tools/blender/rts/render.py
  - tools/blender/rts/kit/scene.py
  - tools/blender/rts/kit/materials.py
  - tools/blender/rts/kit/paint.py
  - tools/blender/rts/kit/shapes.py
  - tools/blender/rts/kit/atlas.py
  - tools/blender/rts/assets/tank_light.py
  - tools/blender/rts/assets/hq.py
  - tools/blender/rts/assets/props.py
  - tools/blender/rts/assets/ground_desert.py
  - src/render/rts/sheet.ts
  - src/render/rts/tint.ts
  - src/data/rts/camo.ts
  - src/data/rts/look-test-art.ts
routes: []
models: []
test_files:
  - tests/unit/rts-sheet.test.ts
  - tests/unit/rts-tracks-tint.test.ts
data_flow: greenfield
last_synced: 2026-12-27
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, sprites, atlas, rendering, ground-command]
path: Game/RTS/Art
integration_contracts: []
satisfies_contracts: []
known_issues: []
security_read_sites: []
sister_projects: []
initiative: ground-command
wave: ground-command-wave-1
wave_status: active
---

# RTS Art Pipeline

## Purpose
Owner (2026-12-27): *"Optik soll military space sein. Worn-down Star Wars. Detaillierte Modelle, Landschaft und
Gebäude mega Optik. Hier mit Blender arbeiten?"* — question round: *"Blender, Schrägansicht"*.

The real-time strategy campaign (initiative ground-command) is drawn from **renders of 3D models**, not from canvas
paths: every unit, building, prop and piece of ground is modelled by a Python script in Blender, rendered under one
fixed sun through one fixed camera, and packed into a WebP atlas with a JSON manifest the game reads. The scripts live
in the repo, so every picture can be rebuilt and changed; no model, texture or photo is downloaded.

Round 2 of the look test (owner, 2026-12-27): units *"einen Tick kleiner"*, **camouflage schemes** (meant for
the player to choose; since 2027-01-01 each world has one of its own, doc 175), and **five wear levels** — *"neu, mittel, erfahren, veteran, heruntergekommen. Je nachdem wie
lange sie schon draußen sind / wie oft im Gefecht."*

## Architecture
- **Headless:** `blender --background --factory-startup --python tools/blender/rts/render.py -- <asset> [--out DIR]`
  builds one asset's scene from scratch, renders its frames with Cycles and writes `<asset>.webp` + `<asset>.json`
  to `src/assets/rts/<set>/` (the look test's set is `test`). `all` renders every asset of the set.
- **One world for all renders** (`kit/scene.py`): 1 grid cell = 1 Blender unit; +Y is north. The camera is
  orthographic, looks straight north and down at **40°** (the look test compared 50° and 40°: at 40° the fronts of
  buildings and the sides of vehicles show, at 50° roofs dominate). The sun shines from the **west-south-west
  (250°) at 45°** elevation, so the faces the camera sees are lit and shadows fall to the right; a cool fill light
  without shadows and a pale sky lift the shaded sides. Colour: Cycles with the **AgX** view transform, look
  *Punchy*. Nothing changes between assets, so every sprite fits every other one.
- **Screen scale:** at zoom 1 a cell is 64 logical px wide and 64 × sin 40° ≈ 41 px deep; one unit of height is
  64 × cos 40° ≈ 49 px. Units, buildings and props are rendered at **2×** (128 px a cell) so they stay sharp when
  zoomed in and on the iPad's retina screen — the ground piece too (4096 × 2633 px for 32 × 32 cells; at 1× it
  looked soft when zoomed in). A real map will be larger than one image can be: later waves draw the ground from
  tiles or chunks. Blender (x, y) is the game's
  (col = x, row = 32 − y) on the ground piece: the image's top-left is cell (0, 0).
- **Buildings face the camera:** they are modelled facing north and turned 180°. A camera that looks straight north
  never sees an upright east or west wall, so buildings use **sloped and stepped walls** (`shapes.frustum`), whose
  sides catch the sun or the shade and give the form.
- **Directions:** units in **16 directions**, index 0 facing north (away from the camera), counting clockwise in
  22.5° steps; vehicles render hull and turret as two sheets (the turret turns on its own). Buildings and props in
  one direction.
- **Shadows** are baked into every frame: a shadow-catcher plane under the model, transparent film, so a frame holds
  the model and its shadow as soft black alpha. The catcher leaves a faint haze (alpha 1–2) and denoiser specks over
  the whole frame; the packer clears alpha below 8, or the haze would darken a rectangle on the ground. Shadows fall
  east-north-east, so frames are rendered wider on the east side (props: +1.4 cells, moved 0.55 east) and the packer
  warns when a picture touches its frame's edge. A vehicle's turret frames use the hull as a shadow catcher, so the
  turret's shadow on the hull and ground turns with the turret.
- **Atlas** (`kit/atlas.py`): a turning sheet's frames are trimmed to one shared box (so the anchor is the same pixel
  in every frame), a prop sheet's frames each to their own; frames are laid out in rows at most 2048 px wide, saved
  as PNG by Blender and converted with `cwebp -q 88` (alpha kept). The manifest lists every frame's rectangle and
  **anchor** (the pixel of the model's ground point, drawn at the unit's position), `dirs`, `pxPerCell`, for a turret
  `pivotDy` (the pivot's height above the anchor in sheet px, negative = up), for the ground `cells` and
  `anchorCell`.
- **Runtime** (`src/render/rts/sheet.ts`): `parseSheet(json)` checks a manifest (throws on anything off),
  `new Sheet(manifest, url).load()` downloads the atlas, `sheet.draw(ctx, frame, x, y, zoom)` draws a frame with its
  anchor at logical (x, y), scaled by `sheetScale` = 64 × zoom / pxPerCell. `frameIndex(m, name)` finds a prop.
  `src/data/rts/look-test-art.ts` lists the look test's sheets and loads them; only the dev-only look test imports
  it, so the art stays out of the main bundle.

## Units: size, wear levels, camouflage
- **Size:** vehicles are built at their design size and scaled by the asset's `SCALE` (the light tank: 0.85, so it is
  about 1.15 × 0.75 cells and 1.4 cells to the muzzle). Texture space scales with the model.
- **Wear levels:** a unit sheet is rendered once per level, `<sheet>_w0` … `<sheet>_w4`. The level changes the paint
  (`paint.WEAR`) and the model (`build(level)`):

  | level | name (DE / EN) | paint | model |
  |---|---|---|---|
  | 0 | Neu / New | clean, a little dust on the tracks, sharp edges, no rust | factory kit |
  | 1 | Mittel / Seasoned | dust up the sides, rubbed edges, a few chips | — |
  | 2 | Erfahren / Experienced | chips on every edge, grime streaks, first rust | jerrycans, ammo box, rolled tarp |
  | 3 | Veteran / Veteran | heavy chipping, scratches, rust streaks, dust | welded patch plates, spare track links, kill rings on the gun |
  | 4 | Heruntergekommen / Run-down | rust patches, soot, primer showing, faded paint | a side skirt missing, a bent fender, broken antenna, hatch open |

  When a unit moves up a level is a game rule (time in the field, battles), settled with combat in wave 2.
- **Camouflage by mask:** the paint is rendered **neutral** (light grey), and every unit frame gets a second,
  pixel-aligned **mask** render (the paint's emission only, Standard view transform, no light): **R** = how much of
  the pixel is clean paint (1 − chips, rust, dust, scratches, soot), **G** = the *blotch* pattern, **B** = the
  *splinter* pattern, each pattern in three tones (0, 128, 255). The packer crops the mask with the frame's box and
  writes `<sheet>_wN.mask.webp` beside the atlas (opaque, same layout; the manifest's `mask` names it). In the game
  (`render/rts/tint.ts`, pure) a scheme (`data/rts/camo.ts`: a pattern and three colours) tints the atlas once:
  `out = base × lerp(1, colour[tone], R)`; markings, metal, rust and dust keep their rendered colour. Run-down and
  veteran paint fades toward a pale khaki (`WEAR_FADE`). Any number of schemes costs no extra render or download.
- **Schemes (look test):** Desert (blotch: sand, khaki, brown), Jungle (blotch: green, brown, black-green), Steppe
  (splinter: olive, khaki, brown), Winter (blotch: white, grey, olive), Urban (splinter: light grey, grey, slate),
  Olive and Sand (plain; gone since 2027-01-01). Each world's army wears its world's scheme (doc 175).
- **Cost:** a unit with five levels downloads ten atlases and ten masks (about 2 MB for the light tank). A tinted atlas
  is a canvas the size of the atlas, made when a level of that unit first shows: about 5 MB of memory each, 50 MB for
  the light tank's ten. A full roster needs less (1× tints far out, levels not on the map dropped); wave 2 measures
  it on the iPad with the first roster.

## Look (style kit)
Worn-down military of a space-faring army ("used future"): original designs, no copies of any film's or game's
vehicles, logos or markings.
- **Paint** (`materials.worn_paint`): desert sand / olive drab base, mottled; **rubbed edges** found with the Bevel
  node (sun-bleached, chipped down to dark primer), bolted **panel seams** with a per-panel tint, **grime** in the
  creases (Ambient Occlusion), rain **streaks**, **rust** blotches, **dust** rising from the bottom, fine
  **scratches**, stencilled numbers. Texture space is the model's root, so the wear stays put while the model turns.
- **Materials:** worn paint, gun metal, rubber (tracks, tyres), concrete with stains, canvas (tarps, sandbags), glass,
  small warm and cold lights (emissive).
- **Shapes:** chamfered, bevelled plates; bolted panels, hatches, vents, antennae, cables, stowage boxes, jerrycans,
  spare track links, sandbags on the hull — enough small parts ("greebles") to read as detailed at 64 px.

## The look-test sheets (`src/assets/rts/army/`, `desert/`)
Wave 6 (doc 145) split the look test's `test` set into the world sets: the tank and the HQ went to `army`, the props
and the ground to `desert`. The look test reads them from there.

| sheet | what | frames |
|---|---|---|
| `tank_hull_w0` … `_w4` | a light tank's hull in the five wear levels, each with its camo mask: tracks with road wheels, sloped front, stowage, sandbags | 16 each |
| `tank_turret_w0` … `_w4` | its turret: angled armour, gun with muzzle brake, hatch, antenna, smoke dischargers | 16 each |
| `hq` | the command HQ (rendered about 4 × 3 cells and scaled by 0.65 into its 3 × 3 footprint since wave 6, doc 148): sloped armoured block with buttresses on a concrete pad, stepped command cabin with a lit window band, vehicle bay with hazard stripes and amber beacons, roof railing, radar dish, guyed antenna mast with a red light, containers, fuel tank, generator and pipes, floodlights, sandbags, "CMD-01" stencil | 1 |
| `props` | `rock_a`, `rock_b`, `rock_c` (layered sandstone), `crates`, `drums`, `sandbags` (a curved wall), `wreck` (the light tank burnt out, turret thrown off), `fence` (chain link with barbed wire), `mast` (lattice comms mast) | 9 |
| `ground_desert` | a 32 × 32-cell piece of desert: dunes, wind ripples, redder and paler patches, cracked hardpan, gravel beds, pebbles and stones with real shadows, dry grass and thorn bushes, tread marks | 1 (opaque) |

## Business Rules
- Every sheet is rebuilt by its script alone; a script never reads files outside `tools/blender/rts/`.
- Same camera, sun and scale for every asset; a change to them re-renders the whole set.
- Manifests are checked by `parseSheet` (`src/render/rts/sheet.ts`): a malformed manifest is a build error in the
  test, never a crash in the game.
- The look-test sheets stayed under **5 MB** (round 2 added four wear levels and the masks); since wave 6 the budget is
  doc 145's: the three world sets under 12 MB in all.
- Turning sheets: frame `i` faces `i × 360° / dirs` clockwise from north; every frame has the same size and anchor.
- Render settings can be tried without editing the kit: `RTS_PITCH`, `RTS_SUN_AZ`, `RTS_SUN_EL`, `RTS_VIEW`,
  `RTS_LOOK` (environment), `--preview PNG` renders one frame (a prop sheet: one PNG per prop), `--whole` shows hull
  and turret together, `--samples N`, `--dirs N`.
- `tools/` is not part of the Docker build context (`.dockerignore`).
- CLAUDE.md gets the exception: the RTS art is rendered from these Blender scripts.

## Data Flow
`tools/blender/rts/assets/*.py` → (Blender, Cycles) → frames in a temp folder → `kit/atlas.py` packs →
`src/assets/rts/<set>/<sheet>.webp` + `.json` → Vite imports (`?url` for the image, the JSON as a module) →
`parseSheet()` → `new Sheet(m, url).load()` → `sheet.draw(ctx, frame, x, y, zoom)`; a unit sheet with a mask:
`sheet.tinted(scheme, fade)` builds the tinted canvas once (base and mask pixels through `tintPixels`) and
`sheet.draw(…, source)` draws from it.

## Dependencies
Blender 5.2 (installed for every project, see the owner's global notes); its bundled Python and numpy. No new npm
package.

## Security
No downloads; the scripts only read their own folder and write `src/assets/rts/`.

## Known Issues

## Bugs
