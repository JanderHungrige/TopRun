---
id: 228-rts-world-handbook
title: RTS World Handbook - How a Ground Command World Wave Is Built, Checked and Shipped (the Handover After Wave 22)
edition: TopRun
depends_on: [121-rts-art-pipeline, 179-rts-campaign-balance, 186-rts-terrain-art, 216-rts-full-test-report, 223-rts-thickets, 224-rts-jungle-art, 225-rts-jungle-maps, 226-rts-jungle-campaign, 227-rts-jungle-cinema]
relates: [220-rts-field-base, 221-rts-newsreels, 222-rts-ribbon-ceremony]
source_files:
  - dev/rts/world-balance.probe.ts
  - dev/mdd-rehash.py
  - dev/fnlen.py
  - tools/blender/rts/render.py
  - tools/blender/rts/terrain_render.py
  - dev/field-plates.py
  - dev/camp-plates.py
  - dev/reel-plates.py
  - dev/ceremony-sets.py
  - dev/inpaint-plate.py
routes: []
models: []
test_files:
  - tests/unit/rts-campaign-balance.test.ts
  - tests/unit/rts-terrain-export.test.ts
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-skirmish.test.ts
data_flow: reads-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, handbook, handover, world-wave, balance-probe, blender, comfyui, live-check, deploy, ground-command]
path: RTS/Handbook
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues:
  - "The probe's bot never uses a world's trick on purpose (it does not burn a firebreak), so a mission built on the trick reads harder for it than for a player; tune Hard and Brutal by the probe, but keep the order of the difficulties."
  - "dev/fnlen.py is a rough line counter (it can miss a function whose header spans lines); the 300-line file rule is checked with wc -l."
---

# RTS World Handbook

## Purpose
Everything a new session — or a new model — needs to carry on with Ground Command from wave 23 without the
conversation that built waves 1–22: where things stand, what a world wave consists of, the order that worked, the
tools and their commands, the checks, how a wave ships and is checked live, the pitfalls wave 22 found, and the
owner's decisions that still hold. The feature docs stay the source of truth for what each part does; this doc says
how the next world is made.

## Where things stand (2026-12-31)
- **Waves 1–22 complete and live** on https://topgun.questenterprise.de/. Wave 22 (world 2, the jungle) shipped in
  three deploys: the wave (`de651fc`), the camera start on the HQ (`fb38bcc`), the view kept on the map and each
  world's tone under the ground (`55fbf65`); live bundle `index-CQD4T1lP.js`. Branch `feat/ground-command-wave-22`.
- **Wave 22b, the second full test, complete** (docs 229–234; branch `feat/ground-command-full-test-2`): units that
  turn on their attacker and help each other, sites that can be cancelled, matchups on the panel, attacks beaten off,
  the debrief and skirmish records, battlefield sound and music, doctrines, an enemy that bleeds dry, balance on every
  level. A new world inherits all of it and brings its own songs, air and answers (pitfalls below).
- **Wave 22c, the camp, complete** (docs 235–239; branch `feat/ground-command-wave-22c`): full or reduced pictures, tracks
  that last for minutes, every building on bare ground in several looks, lines that bend, clutter and trodden ways that
  gather in a camp. All of it works in any world without new art; what a world may add is clutter of its own (doc 239).
- **Wave 22d, the land, complete** (docs 240–244; branch `feat/ground-command-wave-22d`): maps whose outlines wander, rock that
  breaks in blocks, thirty trees and an undergrowth, ruins and formations, dunes and ground pieces, swaying plants and small
  animals. What a new world must bring for it stands under *The land of a new world*.
- **Wave 22e, the front line, complete** (docs 245–258; branch `feat/newsreel-future`): the newsreel redone, faces that answer,
  picture menus, building sites, sister buildings, manned trenches, defences seen from behind, **worlds 8 and 9 on the globe**,
  maps that end in the land, rally points. What a new world must bring for it: its place in `game/field-worlds.ts`, how
  each side of its maps ends (`RIMS` in `data/rts/rims.ts`) with what grows there (`rim-growth.ts`), a set of faces in its
  own camouflage (doc 245), the scheme its army wears (`WORLD_CAMO`, doc 175), a storm of its own kind (doc 248), its packed earth (`WorldLook.way`).
- **Wave 23, world 3 (world 10 on the globe), the steppe** (docs 260–266; branch `feat/ground-command-wave-23`): tall grass that hides who goes
  on foot, wind that carries fire, smoke and dust, two families allied against the commander, an outpost to reach and keep, maps of up to 96 cells.
  What it left behind for the next world stands under *What wave 23 added*.
- **Wave 24, world 4 (world 11 on the globe), the winter** (docs 267–276; branch `feat/ground-command-wave-24`), live since 2027-01-01: cold and heat, lakes that
  break, frozen nests, blizzards, ground the Stewards keep mild, the Ice Hewers as a fourth people. See *What wave 24 added*.
- **The bursts** (doc 277; branch `feat/ground-command-bursts`), live since 2027-01-01, between the waves: every hit throws up the ground it lands on,
  by its calibre, in three looks, and leaves a crater that stays. A new world needs its own ground there: its earth in `GROUND`
  (`tools/blender/rts/kit/burst_mats.py`), its shadow in `SHADOW` and, if its river has a colour of its own, that in `RIVERS`
  (`kit/burst_grade.py`), its six calibres in three looks with their craters drawn by `burst_render.py` (plan hours for it), and
  its lines in `GROUND` and `WET` (`src/data/rts/burst-art.ts`).
- **Next: wave 25** the city and the campaign's finale, 26 balance, honours, music and polish (initiative
  `ground-command`, Waves); each only when the owner says so.
- **Carried to wave 26:** Hard in the skirmish for an average player and Brutal for everybody (doc 229);
  the campaign's Brutal beyond the second mission is for a very good player (docs 179, 226, 229; measured by the bots,
  not played by hand).

## A world wave: five docs (the jungle as the template)
| Part | The jungle's doc | What it holds |
|---|---|---|
| The world's own rule | 223 thickets | one mechanic that changes how the world plays, for every family, on the minimap, with its order and research (the jungle: the green hides, slows and burns; BURN; Incendiary Shells) |
| The art | 224 jungle art, 241–243 | the Blender set (ground tile, props, plants, land, resources), the terrain look per world, `MapArt` (ground, props, trees, plants, land, resources, `groundFill`), minimap tones. Buildings need nothing: they stand on bare ground (doc 237) |
| The maps | 225 jungle maps | six maps with `world: '<id>'`, sizes, starts, patches; the skirmish's row |
| The campaign | 226 jungle campaign | six missions (`c<world>m1–6`), unlocks, radio, the world's tab on the campaign map, the balance table |
| The cinema | 227 jungle cinema | the world's camp (one notch darker), its Frontier Reel, its ribbon and the ceremony stage |
Plus the wave file (`.mdd/waves/ground-command-wave-<n>.md`), the initiative's row, and the five lines in
`.mdd/.startup.md`. All in English, both languages in the game (`ui-en`/`ui-de`, `lines-command-en`/`-de`).

## The land of a new world (wave 22d)
| What | Where | Notes |
|---|---|---|
| A seed for every map | `wild(MAP, seed)` in `src/data/rts/maps.ts` | the rectangles stay in the map's data, `terrainOf` bends them (doc 240); pick a seed whose outline neither folds nor runs straight, then the reachability tests and the terrain export |
| Plants | `plants_<world>.py`, `SMALL`, `DENSITY` in `src/data/rts/plants.ts` | many kinds in small numbers; tall ones get `tall` |
| Ground pieces | `land_<world>.py`, `LAND` in `plants.ts` | their colour close to the ground tile's, edges that thin out; anything paler reads as paving; `nodust` on their materials |
| Formations and ruins | `rocks_<world>.py`/`ruins_<world>.py` with `kit/rockform.py`, `FORMS`, `RUINS_OF`, `RUINS` in `src/data/rts/ruins.ts` | they stand on the map's `rocks`, so nothing changes in play; at least two ruins a map |
| Animals | `CRITTERS`, `LIVES_IN` in `src/data/rts/critters.ts`, drawn in `critter-look.ts` | drawn in code |

## What wave 23 added
| For a new world | Where | Notes |
|---|---|---|
| Its green's own numbers | `GREENS` in `src/data/rts/greens.ts` | whom it hides, pace, burn, spread, whether it grows back (doc 260) |
| Wind | `game/rts/wind.ts`, `Wind` on the match | a world whose green has `windy` has it; fire, smoke, dust, the vane and the sway all read the one wind |
| Two enemies on a map | `MatchMap.ally`, `Mission.ally` | a second start with patches and a vent; `campBrain` runs the families' brains unchanged (doc 261) |
| A base cut off | `Mission.outpost`, goals `reach` and `keep` | held things see and shoot but take no orders until contact (doc 262) |
| What the enemy has at the start | `Mission.guard` | pickets, a ring round the outpost |
| Its floor shade, paint and storm | `FLOOR`, `WORLD_CAMO`, the storm's table | one entry a world; the compiler asks for most of them |
| Flat pieces that keep apart | `apart` in `LAND` | anything with a shape one remembers, or it looks stamped (doc 266) |
| Its cloth | `dev/<world>-cloth.py`, `dev/crew-mend.py` (first: skin, trim, specks), `dev/crew-cloth.py`, `dev/reel-cloth.py` | faces are generated in a plain violet jacket, the pattern is drawn by a script and laid on it: one camouflage for everybody (doc 265) |

## What wave 24 added
| For a new world | Where | Notes |
|---|---|---|
| Warmth and heat | `game/rts/cold.ts`, `heat.ts`, `data/rts/cold.ts` | only where `m.cold` is (the world `winter`); other worlds draw no random number for it (doc 267) |
| Ground that changes under a fire | `render/rts/thaw-look.ts`, the second ground tile | the circle of warmth is the land itself, no line over it (doc 273) |
| Things only one world can make | `WINTER_KINDS` | the panels list them nowhere else |
| Terrain that breaks | `game/rts/ice.ts` | lakes carry a load a cell and heal (doc 268) |
| A people of one world only | `familiesOn(map)` in `skirmish.ts` | the Ice Hewers are offered on winter maps alone (docs 274–276) |
| A new enemy family | `<family>-kinds.ts`, `-ai.ts`, `-mix.ts`, `difficulty-<family>.ts`, `hewer/` sheets, `portraits_<family>.py` | the compiler asks for its panel, sounds and wrecks; measure it in the fight lab (`fight-lab.ts`) warm **and** cold |
| A voluntary mission | `Mission.extra` | on the map beside the line, opens nothing (doc 271) |
| The world's cloth | `dev/winter-cloth.py` | darker than one thinks: a white pattern clips to a blank jacket |

**A camp's fire:** never a furnace with a chimney, least of all beside huts or a watchtower. The winter's is an army heating machine with hoses.
**White fur under a warm sun turns brown:** give it a blue tone in the material (doc 276).

**Faces from another world's:** the photographs behind the portraits are the desert's. Say outright what is gone (*"no sand, no dunes, no hills, only a
straight horizon line"*), or dunes come through; look at every background.
**Film scenes and history:** farmers beside grain trains, a round helmet and a long coat at a railway halt: check every plate for what it recalls. Ours
is an army of the future in its own camouflage.

## The order that worked
1. The five docs and the wave file first (draft), with the darkening notch decided up front (doc 227's *The notch*).
2. The world's rule as pure functions in `src/game/rts/` with their tests; then the maps' data and the terrain
   export (`RTS_WRITE=1 npx vitest run tests/unit/rts-terrain-export.test.ts` writes `tools/blender/rts/maps/*.json`).
3. The Blender renders — long, so in a background agent while the missions are written; one render at a time.
4. The missions, then the balance probe and the tunes (below), recorded in the campaign doc.
5. The cinema pictures through Couch (slow machines: start early, run while other work goes on).
6. In-game checks on the dev server, the full checks, the merge, the live check, the fixes it finds.

## Tools
### Blender (docs 121, 186, 224)
- Sprite sheets: `blender --background --factory-startup --python tools/blender/rts/render.py -- <asset…> [--out DIR]`
  (`--preview PNG` for one quick frame). A world's set is `assets/ground_<world>.py`, `props_<world>.py`,
  `resources_<world>.py` registered in `render.py`; shared plants in `assets/kit/flora.py`, `flora_mats.py`.
- Terrain: `blender --background --factory-startup --python tools/blender/rts/terrain_render.py -- <map> [--world …]`
  → `src/assets/rts/terrain/<map>.{json,webp,shadow.webp}`. A new world adds its name to `--world`'s choices,
  `terrain_mats.all_mats(world)`, a `terrain_mats_<world>.py` and `terrain_<world>.py`.
- Buildings are put together from kits: `kit/camp.py`, `camp_life.py`, `dress.py`, `crew.py` (the army), `scrap_camp.py`
  (Warpacks), `growth.py` (Swarm), `lumen.py` (Stewards). `sheet(..., variants=n)` calls `model(r, mat, v)` for each look and
  names the frames `done_v1` …; the number of looks stands in `src/render/rts/art-variant.ts`. **No slab under anything:** what
  is not building stays transparent, `footprints.ts` paints the trodden patch (doc 237).
- `dev/rts/camp-view.ts` sets up a camp, lines and a patrol in the browser lab to look at new art in play.
- **The land beyond the edge** (doc 254): the same call with `--rim` writes `<map>_rim`; render it anew whenever the map's outline or
  `RIMS` changes (first `RTS_WRITE=1 npx vitest run tests/unit/rts-terrain-export.test.ts`).
- **Terrain: two renders at a time** at most (16 GB); more run out of GPU memory. Buildings and
  lines go two at a time. A map of 48 cells takes about 2 minutes, one of 64 cells up to 11, all thirteen about 1.6 hours. `--preview PNG --region x0,y0,x1,y1` shows a piece of a map in under a minute.
- The packer's webp quality is per sheet (`q` in `kit/atlas.py`, `kit/sheets.py`; 88, the jungle's ground 66). The
  art test (`rts-art-sets.test.ts`) holds every sheet's path and the 24 MB download budget. Frames laid edge to edge need
  `bleed`, or the lossy colour draws hairlines between them (doc 241).
- A ground tile wraps on a torus: compare the mean step across its wrap edge with the step between neighbouring
  columns (the jungle: 4.4 against 1.7, invisible in play). Set `groundFill` to the tile's mean tone.

### Couch and ComfyUI (docs 33, 220–222, 227)
Workflows in Couch's *Top Gun* folder, by title (each one's notes hold its node numbers and lessons):
- *Top Gun pixel scene 16:9* — a new plate from a prompt (320 × 180, 48 colours).
- *Top Gun pixel scene – frozen edit 16:9* — stage A keeps a plate's composition and changes what the prompt says;
  evening and night always from the frozen day plate, never chained.
- *Top Gun pixel scene – relight from output 16:9* — the same on a render still on the machine (`<file> [output]`),
  no upload needed.
- **Each world's camp gets a layout of its own** (owner, 2026-12-30, on two camps made from one plate: *"damit die
  Lager unterschiedlich sind"*): then its areas, lamp, beacon, wisps and lit tents in `FIELD_CAMPS`.
- **A camp picture shows an empty army camp in a few big shapes** (owner, 2026-12-31: *"die Roboter/Menschen stören. Sieht auch nicht wie ein
  Armeelager aus"*): no people, no nets, no clutter; drawn like the films, not rendered. Show the owner about three drafts, then correct the day with
  *relight from output* at 1.0, evening and night from it at 0.8, then `dev/camp-plates.py` (map, film, pixels). The rules are in doc 220.
- *Top Gun pixel scene – inpaint 16:9* — one masked region (`dev/inpaint-plate.py` pastes it back).
- *Top Gun ceremony crew salute (crop edit)* — node 1 the plate (`rts-reel/<file> [output]`), node 5 the crop's
  x/y (384 × 144 on the 768 × 432 frame), node 26 the prompt, node 33 the seed, 37/38 the prefixes.
The M1 holds the game's inputs and takes about 4 minutes an image; the GTX 1080 PC is faster. Local steps:
`python3 -I dev/field-plates.py --world <w> <day> <evening> <night> src/assets/rts/field`, `dev/reel-plates.py`,
`dev/ceremony-sets.py` (its `STAGES` table; it regenerates `src/data/ceremony-sets.ts` — never edit that by hand).
Every frame: no text, logos, flags, insignia, blood or children; kids shown as adults; original faces only.

### The balance probe (doc 179's method)
`dev/rts/world-balance.probe.ts`: the steady commander bot plays each mission of a world on each level and seed.
```bash
cp dev/rts/world-balance.probe.ts tests/unit/zz-world-balance.test.ts
RTS_WORLD=3 npx vitest run tests/unit/zz-world-balance.test.ts && cat reports/balance-world-3.txt
```
Then move the copy out of `tests/unit` (no probe stays there). `RTS_LEVELS`, `RTS_SEEDS`, `RTS_MISSIONS` narrow a run
(a tune of one mission: `RTS_MISSIONS=c3m2 RTS_LEVELS=hard,brutal RTS_SEEDS=1,2,3,4`). Targets (doc 179): Easy and
Normal won on every seed inside the par; Hard and Brutal for a good player; never Hard easier than Normal or Brutal
easier than Hard. A whole world (six missions, four levels, two seeds) takes a little over two minutes; `rts-campaign-balance.test.ts` then guards the result.

### In the browser (dev)
`npm run dev`; `window.__toprun.go({ to: 'commandSkirmish', map, family, level })` opens a skirmish, `step(n)` runs
frames in a background tab, `scene().inner.r.s.cam` moves the camera; Vite serves `await import('/src/….ts')` for
probes in the page. After a reload the match may sit behind the Paused overlay: RESUME.

## Checks before the merge
- `npm test`, `npm run typecheck`, `npm run build`. The whole-match bot tests are slow; one timing out under load
  (`rts-hold-the-base`) passes on a rerun. CI runs them about twice as slow as a Mac.
- `python3 dev/fnlen.py <changed .ts>` prints nothing when every function is within 50 lines; `wc -l` ≤ 300.
- A test that plays minutes of a match needs a time limit of its own (`}, 30_000);`): the CI runner takes more than twice as long as the Mac, and
  5 s is the default. Wave 23's first deploy stopped on one that takes 2.3 s here (the site kept the old version).
- The deploy runs the tests **without** `tools/`, `dev/` and `.mdd/` (`.dockerignore`): a test that reads one of them needs
  `skipIf(!existsSync(…))`, or the build fails after everything was green here (wave 22c).
- Every variant of a line key carries the same `{placeholders}` (`i18n.test.ts`).
- Any change to the simulation or its tables raises `RULES_VERSION` (`src/data/rts/rules-version.ts`, doc 231): a
  mission left half-way under other rules starts anew instead of replaying into nonsense.
- After editing a wave or the initiative: `cd .mdd && python3 ../dev/mdd-rehash.py waves/<wave>.md
  initiatives/ground-command.md`.
- Never commit `reports/`, `research_notes/`, `.claude/launch.json`, or a probe in `tests/unit`.

## Shipping
The owner's standing go-ahead: every finished wave goes live once the checks are green and the live check passes.
Merge and deploy as in `.mdd/ops/deploy-toprun.md` (Step 3a merges from a clean detached checkout of `origin/main`;
Step 5 is the live check with the local ADMIN pilot). The live check found two of wave 22's bugs; do it every time,
on a map of the new world, not only on the first one.

## Pitfalls wave 22 found (check each in every new world)
- **Scatter in rows:** a weak hash repeated every few cells and the green stood like a plantation — the integer mix
  in `thicket-look.ts`, a stray of 0.42 cells, sizes from half to one and a fifth, and a second plant on six cells of ten (0.22
  cells and one plant a cell still showed rows, wave 22d).
- **Nothing that catches the eye goes into the ground tile** (a puddle, a big stone): it comes round every 32 cells. It becomes a
  loose piece of the `land` sheet (doc 243).
- **Right angles in a map's data stay right angles** wherever bridges, fords, ramps or fields stand close: the wandering field is
  nothing there. Draw rivers and canyons on the slant (doc 240).
- **Fire too small:** a building's fire at a bush's size is a spark — `drawBushFire` in `burning.ts`.
- **A tree on every blocked cell:** a wall of crowns — one giant and something beside it a piece (`land-stands.ts`).
- **A re-made plate's night light:** Camp Promise's tent glow sat beside Camp Patience's tent — `tentGlows` per camp.
- **The camera start:** the skirmish opened in the south-west, on fog where a map's base sits elsewhere, and later
  over the map's edge — `startCamera` (on the HQ, the view on the map), tested on every map.
- **The colour under the ground:** the desert's brown showed as a hairline where two jungle tiles meet —
  `MapArt.groundFill`.
- **The desert under everything:** buildings stand on bare ground (doc 237: no slab, no skirt of sand), but vehicles and the
  feet of walls carry a little desert dust — look at a tank, a bunker and the footprints on the new ground (the footprint
  cache is keyed by its colour, doc 229).
- **The ears:** a world needs its field and battle songs (`music-songs-field.ts`), its air (`world-sound.ts`) and its
  two pools of answers, the troops' (`src/i18n/barks.ts`) and the staff's (`barks-staff.ts`), each a notch darker (docs
  233, 245).
- **The faces:** a new unit type of the commander's needs a person (`CREW` in `field-crew.ts`, four lines, three frames in
  `src/assets/portraits/field/`, doc 245); the compiler and `rts-barks.test.ts` ask for it.
- **The film:** realistic pixel art like the campaign map's intros, one world a film, the satire in the words (doc 221).
- **Pure for the tests:** the tests run in node without `document`; anything a test needs (the camera start) lives in
  a pure function, not in the session that builds the effects.
- **Paths in `art.ts`** must match the sheets' folders (`'jungle/resources'`); the art test catches it.

## The owner's decisions that hold for the remaining worlds
- The ground worlds are the campaign's next worlds, on the globe like the flown ones: 8 desert, 9 jungle, 10 the steppe, 11 the winter …
  (doc 253). Worlds never mix: no jungle in a desert picture and the other way round.
- One recognisable building a kind for production, power and housing, with sisters that differ in details only; the HQ and
  the defences may look different each time (doc 250). Our defences are seen from behind (doc 255).
- The army is young, wears one camouflage a world and helmets a little ahead of today's (doc 245).
- Darker world by world: everything more run-down, the faith in being right shaken; the desert was the bright start,
  each world steps its camp, reel and ribbon down a notch (Promise → Patience → …). The jungle reel's last line
  promises the steppe: "Wide open spaces — finally!"
- No labels in the camp (*"Keine Beschriftung im Camp"*). Full detail from the start (*"Gleich voller
  Detailgrad"*); new units come for the enemies too (*"Auch alle Gegner"*). Match length 12–20 minutes on Normal.
  The content is designed in the wave (*"Du entwirfst sie"*); a report and its fixes go straight in (*"Bericht +
  Fixes direkt"*).
- Original names and looks only. Families: Warpacks ash-grey-brown, no green, no tusks; Stewards violet-black and
  magenta with a floating ring; Swarm oxblood, bone, acid-green glow. Medics wear a green first-aid sign. Satire
  without gore, real peoples, real symbols or historical terms.
