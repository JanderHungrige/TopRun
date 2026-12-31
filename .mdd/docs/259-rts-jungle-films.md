---
id: 259-rts-jungle-films
title: RTS Jungle Films - A Welcome Reel for World 9 and the Victory Reel Painted Anew
edition: TopRun
depends_on: [221-rts-newsreels, 227-rts-jungle-cinema, 253-worlds-8-and-9]
relates: [220-rts-field-base]
source_files:
  - src/data/rts/reels.ts
  - src/game/rts/newsreel.ts
  - src/game/tapes.ts
  - src/render/rts/reel-air.ts
  - src/render/rts/newsreel.ts
  - src/i18n/lines-command-en.ts
  - src/i18n/lines-command-de.ts
  - src/i18n/ui-en-command.ts
  - src/i18n/ui-de-command.ts
  - src/assets/rts/reels/
  - dev/reel-plates.py
  - dev/reel-cloth.py
routes: []
models: []
test_files:
  - tests/unit/rts-newsreel.test.ts
  - tests/unit/tapes.test.ts
  - tests/unit/field-worlds.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, newsreel, frontier-reel, jungle, satire, comfyui, tapes, ground-command]
path: RTS/Campaign/Jungle Cinema
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Jungle Films

## Purpose
The jungle world had a victory reel (doc 227) whose pictures were still the old, comic-like ones, and no welcome of its own.
Owner, 2026-12-31, asked whether it should get both in the look of the desert's reels: *"Ja"*. The look is doc 221's —
realistic pixel art like the first worlds' intros —, the mood one notch darker than the desert (doc 227): rain, mud, mist.

## Rules for the frames
Those of doc 221, and: one world a film, so no sand and no desert here; the troops are a young army in the jungle's
camouflage with the field crew's modern helmets (doc 245), never World War kit; the sky has the world's two moons.

## The welcome (`jwelcome`) — on the first way into world 9
| Shot | Picture | Brandt |
|---|---|---|
| a | A dropship on its engines over a burnt, muddy clearing in the rain, a squad wading out, giant trees all round | untouched for a million years — "we're about to fix that!" |
| b | The squad up to the waist in a brown swamp, tired faces, small green eyes in the dark behind them | "fresh air, fresh water and exercise every day" |
| c | The beetles at home under roots like a cathedral: a calm line carries glowing fruits, small ones tend mushrooms | "crawling with vermin … and not one of them pays rent!" |
| d | Three rusty clearing machines before giant trees, a fallen trunk with one glowing flower | "brings light into the dark … ten thousand happy families park tomorrow!" |

Card: `reel.issue2` ("No. 2") and `reel.slogan.jwelcome` ("Make room for tomorrow!" / „Mach Platz für morgen!“).

## The victory (`jungle`), painted anew
The four motifs and Brandt's lines of doc 227 stay; the pictures are new: a the column through the burnt strip, b the parade
before an empty grandstand, c the beetles at the great flowers while flamethrowers come in from the left, d the empty stilt
village, the horizon on fire.

## How
- `reelDue(c, world)`: each world's own welcome (`WELCOME`) until it has been seen; the TV's tape of world 9 has two sides
  (`tapes.ts`); the camp's shelf lists it between the desert's and the jungle's special editions.
- `air` knows `rain`: three depths of slanting drops and their splashes, on the plate's coarse grid. Fires and engines flicker
  as before. The signal is worse than in the desert (`SIGNAL`), but better than in the jungle's victory reel.
- Pictures: "Top Gun pixel scene 16:9" on the PC (soldiers of the near future, twenties, two moons named first in the prompt),
  96 colours a plate since the dusk's dark greens and reds turn grey in 48, `dev/reel-plates.py <raw-dir> src/assets/rts/reels jwelcome jungle`.
- The soldiers in the flooded wood (`jwelcomeb`) and in the tired row (`jungleb`) wear the jungle's cloth of doc 245:
  `dev/reel-cloth.py` lays it on their sleeves and trousers, which are outlined by hand in the script, at a third of its
  size and paled by the rain. Run it once after the plates are made. The men in the mist stay grey.

## Test plan
- `rts-newsreel.test.ts`: each world's welcome is due until seen; plates 320 × 180; fires in sight; the shelf's order.
- `tapes.test.ts`: world 9's tape has a welcome once the reel was seen.
- In the browser: both reels end to end in both languages.
