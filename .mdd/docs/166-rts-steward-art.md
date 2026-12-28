---
id: 166-rts-steward-art
title: RTS Steward Art - The Stewards in Blender, the Glowing Ground, Beams, Shield Shimmer and Their Sounds
edition: TopRun
depends_on: [160-rts-stewards, 161-rts-shields, 162-rts-glow, 163-rts-rifts-renewal, 145-rts-art-sets, 151-rts-grounding]
relates: [159-rts-warpack-art, 150-rts-swarm-art, 121-rts-art-pipeline]
source_files:
  - tools/blender/rts/render.py
  - tools/blender/rts/kit/lumen.py
  - tools/blender/rts/assets/
  - src/assets/rts/steward/
  - src/data/rts/art.ts
  - src/data/rts/families.ts
  - src/render/rts/glow-layer.ts
  - src/render/rts/salt-layer.ts
  - src/render/rts/steward-look.ts
  - src/render/rts/match-fx.ts
  - src/render/rts/building-look.ts
  - src/render/rts/draw-building.ts
  - src/core/sfx-recipes.ts
  - src/scenes/rts/match-events.ts
  - src/scenes/rts/match-view.ts
  - src/scenes/rts/match-scene.ts
routes: []
models: []
test_files:
  - tests/unit/rts-art-sets.test.ts
  - tests/unit/rts-steward-look.test.ts
  - tests/unit/rts-building-look.test.ts
  - tests/unit/rts-warpack-sounds.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, art, blender, stewards, glow, shields, sound, ground-command]
path: Game/RTS/Steward Art
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Steward Art

## Purpose
The Stewards rendered in Blender in the look of waves 6–8 (one light rig, shadows apart, doc 151), and the code-drawn
effects that make their mechanics readable: the glowing ground, beams and orbs, the shield shimmer, rifts and the
renewal gate's pods. Owner: *"violett-schwarz, Magenta"*.

## Look rules (report, Stardock's rules for alien units)
- **Hull:** near-black violet, glossy with a faint pearl sheen, worn only by hairline scratches (they are not "used
  future" like the commander); **one emission colour**, magenta, in thin veins, edges and the rings — never in the
  player's interface.
- **Shapes:** curves and sharp points; tall, narrow verticals; **a floating ring or orb over every unit** (the family
  mark, parts held apart by nothing); units hover, no feet — the opposite of the hunched Warpack trapezes and the
  compact human squads. Every unit must read as a black silhouette at game size.
- No Protoss gold and blue, no Necron green skeletons, no Covenant purple plasma armour, no Scrin tripods.

## Sheets (`src/assets/rts/steward/`)
Built with one kit, `kit/lumen.py`: the materials (`hull` violet-black with a coat, a thin-film pearl sheen and long
hairline scratches; `trim` pale violet-grey metal; `glow` and `core` magenta emission; `plate` the matt floor plates,
kept out of the dust pass that would bury them), the shapes (`torus`, `blade` — a diamond-section spike —, `crescent`,
`halo` — the floating ring with glowing studs, every unit's mark —), the shared `hover` poses and the building sheet
with its damage (blades and rings knocked askew or gone, cracks of light, hull shards on the plate).
- **Units, 16 directions × 7 poses** (stand, walk0–3, act0–1; units hover, so a walk frame is a bob, a lean into the
  move and the rings turning a step; act0 leans in to aim, act1 shows the shot's flash):
  gleaner (an orb with a glowing seam, three hanging blades that open to cut, a small ring; act shows its work beam),
  lancer (tall and narrow, pointed shoulder blades, a helm with a magenta slit, a ring over the head, a long lance-arm),
  seer (a slender column under a great eye-disc with a magenta iris, a ring of shards that tilts forward to cast),
  caller (taller, a skirt of hanging blades, a ring over its head and a great tilted one round its waist, a forked
  staff), skimmer (a crescent wing with a glowing edge, an orb at its heart, a ring standing over it; `skimmer_shadow`
  apart and lifted like the kite's), bulwark (a floating lens hull girded by a pale band, a dorsal spine, a great
  shield disc with a magenta rim held before it, a ring orbiting the whole at a tilt).
- **Buildings, done and damaged**, each on a matt violet floor plate with a magenta seam: beacon (three tall blades
  round a column of light, a ring and an orb over their points), chamber (a split shell with a slit of light and a
  lit door, two curved horns, a small ring over its crown), spire (a needle on three feet, a studded ring round its
  eye), cradle (four curved arms holding a great orb of light over a lit bowl, a ring round it), renewal gate (an arch
  of two leaning blades under a crescent, a back wall with four pod niches, a floor of light), rift (two curved blades
  standing round the swirl the game draws, a seam of light on the ground).
- **Portraits** for the six units (`steward_portraits`).
- Shadows rendered apart (doc 151) for everything but the skimmer, which has its own shadow sheet.

## Code-drawn effects
- **Glow layer** (`glow-layer.ts`): a map-sized picture redrawn once a glow step (a second), only over cells the
  commander has looked at (the fog dims what it does not see now): a violet sheen over lit cells, a fainter one where
  the glow is still growing, magenta veins running from each lit cell's knot to lit neighbours (which ones and where
  the knot sits come from the cell's hash, so the net is the same every time), a bright knot here and there, burnt
  cells dark. Laid stretched over the map after the ground, breathing slowly (alpha 0.64–1). Code-drawn: no vein tiles
  from Blender were needed.
- **Buildings formed of light** (`building-look.ts`, `steward-look.ts`): a Steward site or an opening rift fades in from
  30 % with a band of light sliding up it, no scaffold; below a quarter of its health it spits magenta sparks instead
  of burning; a renewal gate's niches light with the pods it holds; a rift's swirl turns between its blades, growing
  as it opens and flickering in its last 5 s.
- **Beams:** a thin magenta line with a white core for 0.1 s; **orbs:** a glowing ball on a high arc taking 0.8 s.
- **Flashes** (`steward-look.ts` via `match-fx.ts`): a shield's ellipse of light for 0.25 s on each `shield` event,
  shards and a burst when it breaks; a burst on `rift`; a short column of light on `stepped` and a tall one on
  `renewed`. The violet shield bar sits over the health bar (doc 161).
- **The salt flat** (`salt-layer.ts`, doc 165): on the salt pan 52 pale, soft-edged patches, each mirrored through the
  map's middle, drawn once into a map-sized picture and laid over the ground.

## Sounds (`sfx-recipes.ts`, WebAudio)
Played only where the commander sees them: `beam` (a short thin zing; at most four a second), `rift` (a hollow
rising swell), `renewed` (a soft three-note chime), `shieldBreak` (a glassy shatter, only when a shield breaks, not
on every hit), `podsLost` (a falling whine). None goes on the impact bus. The Warpack and commander sounds stay as
they are.

## Budget
What one match loads (army + desert + one family) stays under 12 MB (doc 145); the Steward set aims at 3 MB.

## Built (2026-12-28)
- The set is **2.8 MB** (the budget aimed at 3); one match on the salt pan loads army 6.1 + desert 0.8 + Stewards
  2.8 = 9.7 MB, under 12. Rendered in about 7 minutes on four Blender processes (the bulwark longest, 430 s).
- Checked in the dev match on the salt pan (Normal): the beacon, chambers and spires on the soft violet glow with its
  thin breathing veins, gleaners at work, lancers, seers, a caller, a skimmer and a bulwark fighting riflemen and a
  tank with shield flashes on hits, a rift opening and swirling, a renewal gate with three lit pods, a chamber forming
  from 30 % with its shimmer; 60 fps, no console errors.
- First look, then adjusted: the magenta was too pale (now `(1, 0.04, 0.5)`, emission 1.3, the cores 2.6); the
  floor plates were buried by the dust pass (now kept out of it); entrances faced away from the camera (fronts are +Y,
  as the building sheet turns the model to the camera); horns and rift blades stood edge-on (now facing the camera);
  the first vein net was far too thick (now 0.55 px veins at 55 % over a one-pixel-a-cell sheen).

## Test plan
- Every Steward unit and building kind has a sheet with its poses and shadows apart (art-sets test).
- Steward sites and opening rifts fade in from 30 % with a shimmer and no scaffold, burn with sparks; only the
  Stewards' buildings and the rift are formed of light; each shimmer runs on its own beat (steward-look test).
- The glow's cell tones; every lit cell's veins and knot are stable and inside it; salt only on the salt pan, mirrored.
- The flashes are short; `soundOf` maps beams, `rift`, `renewed`, `podsLost` and shield breaks only where seen; the
  beam is not on the impact bus (and is throttled by its gap).
- Per-match budget under 12 MB.
