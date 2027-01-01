---
id: 277-rts-bursts
title: RTS Bursts - Earth Fountains for Every Calibre, Clods That Lie Where They Fell, Craters That Stay
edition: TopRun
depends_on: [121-rts-art-pipeline, 127-rts-match-scene, 132-rts-battle-marks]
relates: [191-rts-units-1-art, 195-rts-mines, 196-rts-commando, 268-rts-ice, 273-rts-winter-art]
source_files: []
routes: []
models: []
test_files: []
data_flow: writes-existing
last_synced: 2027-01-01
status: draft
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
verschiedenen Kaliber. Von Handgranate, Minenexplosion, Mörser, 155er …"*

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
| `grenade` | a grey puff, few clods, quick | 0.95 | 0.17 | rockets on the ground, a Warpack's thrown charge |
| `tank` | a short crown | 1.75 | 0.27 | tank, cannon tower, a plane's rocket salvo (four of them) |
| `mine` | narrow and steep: the earth above it goes straight up | 2.7 | 0.36 | a mine |
| `mortar` | opens like a star | 2.35 | 0.42 | mortar team, the Warpacks' hurler |
| `gun155` | a high tower of earth | 5.0 | 0.78 | artillery, a blimp's bomb |
| `charge` | wide and highest, fire in its foot | 6.4 | 1.15 | a commando's charge, a barrel runner, a falling building |

## Grounds
Each world has its own: `snow` (white crown, black earth), `sand`, `jungle` (wet brown earth, leaves), `steppe` (black soil
under pale grass). On a frozen lake (doc 268) and on water a hit throws up water, and leaves no crater.

## In the game
- The shot event says its calibre (`calibreOf(kind)`, a table in `src/data/rts/calibres.ts`), a pure function with a test.
- A burst belongs to the scene alone: nothing in the simulation changes, `RULES_VERSION` stays.
- Bursts are sorted with the units by their foot, so a tank in front of one stands in front of it.
- Several pictures a calibre, mirrored at random, so that a barrage does not repeat itself.
- Craters are stamped into a layer of their own that does **not** fade; a dust storm covers them as it covers tracks (doc
  248). A new crater lies over an old one. Near the steppe's and the winter's sleeping things nothing changes.
- Every world loads its own ground's sheets only; with reduced pictures (doc 235) half the size and every second frame.

## Limits
- At most 24 bursts on screen; past that the smallest are left out and only their crater is stamped.
- The download stays within the budget of `rts-art-sets.test.ts`.

## Test plan
- `calibreOf` names a calibre for every weapon that hits the ground, none for the ones that do not; the table and the sheets
  agree; a burst ends; the limit drops the smallest first; craters survive the fading and not the storm.
- In the browser: each calibre in each world, a barrage of artillery with the frame time measured.
