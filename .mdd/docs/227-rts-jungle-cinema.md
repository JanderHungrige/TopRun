---
id: 227-rts-jungle-cinema
title: RTS Jungle Cinema - Camp Patience, the Jungle's Frontier Reel and the Jungle Frontier Ribbon, One Notch Darker
edition: TopRun
depends_on: [220-rts-field-base, 221-rts-newsreels, 222-rts-ribbon-ceremony, 226-rts-jungle-campaign]
relates: [33-portrait-pipeline, 259-rts-jungle-films]
source_files:
  - src/assets/rts/field/
  - src/assets/rts/reels/
  - src/assets/ceremony/
  - src/data/rts/field-base.ts
  - src/data/rts/reels.ts
  - src/data/ceremony-sets.ts
  - src/render/ceremony-stage.ts
  - src/game/ceremony-stage.ts
  - src/render/rts/field-base.ts
  - src/data/medals.ts
  - src/game/medals.ts
  - src/game/rts/newsreel.ts
  - src/game/rts/field-base.ts
  - src/scenes/rts/field-base.ts
  - src/i18n/lines-command-en.ts
  - src/i18n/lines-command-de.ts
  - dev/field-plates.py
  - dev/reel-plates.py
  - dev/ceremony-sets.py
routes: []
models: []
test_files:
  - tests/unit/rts-field-base.test.ts
  - tests/unit/rts-newsreel.test.ts
  - tests/unit/ceremony-sets.test.ts
  - tests/unit/world-medals.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, field-base, camp-patience, newsreel, frontier-reel, ceremony, ribbon, satire, comfyui, jungle, ground-command]
path: RTS/Campaign/Jungle Cinema
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Jungle Cinema

## Purpose
The story frame of docs 220–222 for world 2, one notch down the arc (owner: *"über die 5 welten … sollte die Stimmung
düsterer werden. Alles etwas abgerissener. Der Glaube an das Richtige etwas erschüttert"*). The desert was the bright
start; the jungle is wet, dim and long. The limits hold: no blood or gore, no real peoples, symbols, flags, slogans or
historical terms, no children, original names only.

## The notch
- **Light:** low grey sky, rain or its aftermath, steam; the colours greener and dimmer than the desert's.
- **Kit:** tents patched and sagging, mud to the ankles, duckboards, rust on the tank, a tarp over the map table; the
  billboard's soldier peeling in the damp.
- **The words and the pictures:** the Fleet "clears" the jungle — in the reel's words "making room", in its pictures a
  burnt strip where the green was and the Swarm's creatures tending great flowers, a stilt village left empty on the
  water. Brandt still cheers, a little too loudly; the crowds are a handful.
- **Brennan** is quieter and more tired: shorter hellos, no jokes about the coffee.

## Camp Patience (the field base in the jungle)
- The jungle's camp is **Camp Patience** / **Lager Geduld** (the names grow hollow world by world: Promise, then
  Patience). Once world 2's
  first mission is open, the command post opens Camp Patience instead of Camp Promise; it works like Camp Promise
  (doc 220): the map table, the billboard, the ribbon board, BACK, no labels, Brennan's lines.
- **The picture:** made from Camp Promise's day plate with the frozen edit workflow (stage A) at a high denoise, so
  the composition — tent left, ribbon board, map table under its lamp, the tank and the billboard right — stays where the
  areas are, and everything else becomes the jungle: wet olive tents, mud and duckboards, a wall of jungle behind the
  huts with a burnt strip in it, a river with a stilt village far behind, grey sky. Evening and night from the day plate
  like the desert's. `src/assets/rts/field/jungle-day.png`, `-evening`, `-night` (320 × 180, 48 colours,
  `dev/field-plates.py --world jungle`).
- `FIELD_CAMPS` (`src/data/rts/field-base.ts`): per camp its plates' prefix (`''`, `'jungle-'`), Brennan's first and
  hello keys, its weather (`dust`, `rain`), its wisps (chimney smoke, a soup pot's steam, the jungle wall's steam), the
  tents a lantern lights at night (`tentGlows`, a soft glow fading to the edges), its areas, its lamp, its beacon and,
  in the desert, the cinema screen its film flickers on (`screen`).
  Camp Promise got a layout of its own on 2026-12-30 (doc 220); Camp Patience keeps the first one.
- **Ambient:** rain streaks and drips instead of the desert's drift, steam rising from the jungle wall, the map lamp,
  the radar's lamp; no chimney smoke from the far village (it is empty).
- **Lines:** `cmd.base.jfirst` (until a jungle mission is begun — a star or a play in it), `cmd.base.jhello` (three
  variants, shorter and wearier), `cmd.base.ribbon2` once the jungle ribbon hangs (`ribbonLine`: the board's newest
  ribbon has its line).

## The jungle reel (`'jungle'`)
The special edition after world 2 is won, then the ribbon ceremony, then Camp Patience. Four key frames
(`src/assets/rts/reels/jungle{a–d}.png`) made like the desert's (doc 221) and darker:
| Shot | Picture | Brandt |
|---|---|---|
| a | Rain over a Fleet column of worn vehicles on a mud road through a burnt clearing, smoke on the tree line | the frontier marches on; the jungle is "ours, rain or shine" |
| b | A handful of soldiers in ponchos at a muddy parade, one waving a little flag-less pennant, mostly looking at the ground | "the boys love it here" — too loudly |
| c | Huge glowing flowers in the green and the Swarm's creatures gently tending them; a flamethrower's glow at the frame's edge | "pest control, folks — safe and thorough" |
| d | An empty stilt village on the brown water at dusk, its lamps out, the jungle burning far behind | "Next week on the Frontier Reel: the steppe. Wide open spaces — finally!" |
Card: `reel.special2` ("Special Edition No. 2 — The Jungle Is Ours") and `reel.slogan.jungle` ("Clear Land, Clear
Conscience"). The pans (`REELS.jungle.pans`): a along the column, b across the parade from the empty stand to the men, c from the creatures across
to the flamethrower's glow (so the flame comes last, on "pest control"), d down from the burning sky onto the village.

## The Jungle Frontier Ribbon (`frontier2`)
A `command` ribbon like `frontier1` (doc 222): *Jungle Frontier Ribbon* — "For clearing the jungle world for its new
owners." Colours deep green, ash grey, a thin ember orange. Earned when world 2 is won; not worn on the dress whites
(the `command` group stays off them). Its emblem: a palm in ash on the deep green, an ember edge. The ceremony after
the jungle reel plays on **Camp Patience's** parade ground: stage `patience` (`src/assets/ceremony/patience.png`, a
parade-ground render like the desert's `field` — a soaked tent, a camouflage net, a peeling recruiting billboard and a
rusted tank in the mud, the forest burning behind — and the saluting crew `patience-crew-salute.png` (six in wet
fatigues, one with a sling across the chest, made with the crew-salute workflow, crop at 60, 200 on the 768 × 432
frame, `dev/ceremony-sets.py`). Five of the six salute; the fifth stands with his arms down — the edit left him so
and he stays: the arc's first soldier who does not quite believe it any more); the officers wear the jungle
camouflage cut-outs (`stageOutfit('patience')` = `jungle`), then Camp Patience.

## Rules (`src/game/rts/newsreel.ts`, `field-base.ts`)
- `WORLD_REELS`: per world its reel, its ribbon and its stage (`desert` / `frontier1` / `field`, `jungle` /
  `frontier2` / `patience`).
- `reelAfterMission(before, after)`: the world reel of the first world this result won, if not seen.
- `afterDebrief(reel, then)`: that world's reel, then the ceremony of its ribbon on its stage, then the field base.
- `campOf(command)`: Camp Patience once the jungle's first mission is open, else Camp Promise.
- `REEL_IDS` adds `jungle` (parsed tolerantly as before). The billboard's shelf holds three reels a row.

## Tests
- `rts-newsreel.test.ts`: the jungle reel follows the result that wins world 2 and only once; the debrief route for it
  is the jungle reel → ceremony `frontier2` on `jungle` → the camp; the shelf lists it once seen.
- `rts-field-base.test.ts`: `campOf` and `greetingKey` by the world rule; `ribbonLine`; the jungle's lines exist in
  both languages with the same variant counts.
- `ceremony-sets.test.ts`: the `patience` stage's plate and crew.
- `rts-ribbons.test.ts`: `frontier2` earned with a star on every jungle mission, not rated; `stageOutfit('patience')`.
- `world-medals.test.ts`: `frontier2` earned when world 2 is won; the medal count and the dress-whites layout.
- In the browser: Camp Patience in its three lights, the jungle reel in both languages, the ceremony.

## Since then
- 2026-12-31: Which camp opens follows the world chosen on the globe: Camp Promise is world 8's, Camp Patience world
  9's (doc 253). Its reel is on the hangar TV's tape for world 9.
- 2026-12-31: The reel's four pictures were painted anew in the look of doc 221, and the jungle got a welcome reel of its
  own (doc 259).
