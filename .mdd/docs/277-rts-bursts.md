---
id: 277-rts-bursts
title: RTS Bursts - Earth Fountains for Every Calibre, Clods That Lie Where They Fell, Craters That Stay
edition: TopRun
depends_on: [121-rts-art-pipeline, 127-rts-match-scene, 132-rts-battle-marks]
relates: [191-rts-units-1-art, 195-rts-mines, 196-rts-commando, 268-rts-ice, 273-rts-winter-art]
source_files: [src/data/rts/calibres.ts, src/data/rts/burst-art.ts, src/game/rts/bursts.ts, src/render/rts/burst-look.ts, src/render/rts/match-fx.ts, src/render/rts/shell-fx.ts, src/scenes/rts/match-bars.ts, tools/blender/rts/burst_render.py, tools/blender/rts/kit/burst.py, tools/blender/rts/kit/burst_mats.py, tools/blender/rts/kit/burst_scene.py, tools/blender/rts/kit/burst_crater.py, tools/blender/rts/kit/burst_grade.py]
routes: []
models: []
test_files: [tests/unit/rts-bursts.test.ts, tests/unit/rts-burst-look.test.ts, tests/unit/rts-art-sets.test.ts]
data_flow: writes-existing
last_synced: 2027-01-01
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, art, blender, explosions, craters, calibre, ground-command]
path: RTS/Art/Bursts
integration_contracts: []
satisfies_contracts: []
known_issues: []
---

# RTS Bursts

## Purpose
The owner (2027-01-01): *"Explosionen/Einschläge hätte ich gerne super animiert … tolle hohe Explosionsfontänen. Und danach
Krater im Boden. Auch Erde, die sich in Brocken aufgewühlt verteilt. Vor allem im Schnee sieht das sicher gut aus, aber auch
bei den anderen Welten. Die Krater dürfen ruhig stehen bleiben."* And: *"Am Ende brauchen wir natürlich welche für die
verschiedenen Kaliber. Von Handgranate, Minenexplosion, Mörser, 155er …"* And: *"… noch 3 Varianten pro Explosion, die dann
random eingesetzt wird."*

Until now a hit was a bright blob and a small stamped hollow (docs 127, 132).

## The picture
One burst is worked out as numbers first (`kit/burst.py`, no Blender in it): fingers of earth thrown up in a cone, the
ground's own skin (snow, sand, leaves, grass) thrown low and wide, clods that tumble, a column of dust that hangs and drifts
with the wind, a skirt of dust along the ground, and a flash for the first three frames. Every path is a formula of the time,
so any frame can be drawn alone. Blender draws it with the kit's camera and sun, the shadow with it.

The crater is drawn from the **same** burst: a torn bowl with a rim, earth thrown out of it in rays, soot in its middle, and
the clods lie where that burst's clods came down.

## Calibres
| Calibre | Shape | Height (cells) | Crater (radius) | Who |
|---|---|---|---|---|
| `grenade` | a grey puff, few clods, quick | 0.95 | 0.17 | rockets on the ground, a Warpack's thrown charge, the stomper |
| `tank` | a short crown | 1.75 | 0.27 | tank, cannon tower, a plane's rocket salvo (four of them) |
| `mine` | narrow and steep: the earth above it goes straight up | 2.7 | 0.36 | a mine |
| `mortar` | opens like a star | 2.35 | 0.42 | mortar team, the Warpacks' hurler |
| `gun155` | a high tower of earth | 5.0 | 0.78 | artillery, a blimp's bomb |
| `charge` | wide and highest, fire in its foot | 6.4 | 1.15 | a commando's charge, a barrel runner, a fallen HQ |

## Three looks
Every calibre has three looks on every ground (`VARIANTS` in `kit/burst.py`): the plain one, one that is lower, opens wider
and leans a little with the wind, and one that is higher, narrower and leans against it. Each has its own seed, so its
fingers, clods and crater are its own. A hit picks one by chance (by its place and time, so a replay looks the same), and its
crater is the same look's.

## Grounds
Each world has its own: `snow` (white crown, black earth), `sand`, `jungle` (wet brown earth, leaves), `steppe` (black soil
under pale grass). In a river or a ford a hit throws up water in the river's own colour: clear `water` on the steppe and in the
winter, the jungle's `mud`, the desert's green `brine`. On a frozen lake (doc 268) it throws up water and broken `ice`. None of them
leaves a crater. `mud` and `brine` are the pictures of `water`, coloured when packed (`RIVERS` in `kit/burst_grade.py`). Water has four calibres (grenade, tank, mortar, gun155): a charge there borrows the gun155's, a mine the
mortar's.

## Drawing them
`tools/blender/rts/burst_render.py FRAMES GROUND CALIBRES` draws the single pictures into a folder (one that is there is not
drawn again, so a broken run goes on), `--craters` the craters, `--pack` the sheets in `src/assets/rts/bursts/`. Pictures
are drawn larger than they are kept: 64 px a cell for the small calibres, 52 for mine and mortar, 40 for the gun155, 30 for the
charge, 56 for craters. Every look is a sheet of its own (`<ground>_<calibre>_<look>`), the craters of a ground share one. 18 pictures a second while the earth goes up, 12 while it falls, 6 once only dust is left; a frame's name says
its number. The shadow is in the picture: a pass of its own would double the drawing and add a quarter to the memory.
Packing gives it the world's own shadow colour and strength, and lifts the jungle's earth, which would vanish before the dark forest
floor (`kit/burst_grade.py`; seen in the game, 2027-01-01).

## In the game
- A shot event says who fired, whether at a flier, and how big a building it hit; `calibreOf` (`src/data/rts/calibres.ts`)
  makes a calibre and a flight time of it: the burst goes off where and when the shell lands.
- A burst belongs to the scene alone: nothing in the simulation changes, `RULES_VERSION` stays.
- Bursts are sorted with the units by their foot, so a tank in front of one stands in front of it. The flash lights the
  ground round it.
- A hit on a building bursts on its front and leaves no crater, nor does one on a bridge. A building that falls goes up
  in a burst of its size: 2 cells a mortar's, 3 a gun155's, 4 a charge's; a fence post in none.
- A crater needs earth all round it: none reaches over a cliff's edge or into a river.
- Craters do **not** fade. A bigger one swallows the smaller ones in it, a shell that falls into a bigger one leaves none.
  While the burst is in the air its crater shows bare; when the clods have come down it shows with them lying where they fell.
  A storm (doc 248) or a blizzard (doc 267) fills them. They are looks only: nothing drives round one or hides in it.
- The shot effects (docs 127, 191, 197, 202) end where the burst begins; until its sheet has arrived a puff of dust stands in.
- A gun no longer draws a line across the map (`src/render/rts/shell-fx.ts`): fire and smoke come out of its muzzle, a tank's
  round is a short streak, and a howitzer's shell drops onto its mark from high above, 0.24 s after the shot.
- Every world loads its own ground's sheets only, and water's or ice's where the map has some. The first look of every calibre comes
  with the match; the other two are fetched when a hit first picks them, and until they are there the first one stands in. With
  reduced pictures (doc 235) there is only the first look.

## Limits
- At most 24 bursts on screen; past that the smallest go unseen and leave only their crater. At most 260 craters, the
  oldest go first.
- Download and memory stay within the budgets of `rts-art-sets.test.ts`.
- Frame time (2027-01-01, First Snow, 1920 × 1080, this Mac with Blender running beside it, the picture finished by the graphics card): calm
  2.5 ms, with 298 craters in view 4.8 ms, with 24 mortar, gun155 and charge bursts on top 5.8 ms, of 16.7 ms for 60 a second.

## Test plan
- `calibreOf` names a calibre for every weapon that hits the ground, none for the ones that do not; every sheet has three
  looks of every picture; the looks come up equally often; a burst ends; the limit drops the smallest first; craters stay
  and do not survive the storm; water and ice keep none.
- In the browser: each calibre in each world, a barrage of artillery with the frame time measured.
