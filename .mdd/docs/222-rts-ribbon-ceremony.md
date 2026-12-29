---
id: 222-rts-ribbon-ceremony
title: RTS Ribbon Ceremony - The Desert Frontier Ribbon Pinned at Camp Promise After the Desert World Is Won
edition: TopRun
depends_on: [221-rts-newsreels, 25-medal-ceremony, 75-world-ceremonies, 98-ceremony-looks]
relates: [220-rts-field-base, 24-medals, 110-steppe-ceremony]
source_files:
  - src/game/uniform-layout.ts
  - src/data/medals.ts
  - src/game/medals.ts
  - src/game/state.ts
  - src/scenes/ceremony.ts
  - src/game/ceremony-stage.ts
  - src/render/ceremony-stage.ts
  - src/data/ceremony-sets.ts
  - src/scenes/rts/mission-scene.ts
  - src/scenes/rts/field-base.ts
  - src/i18n/content.ts
  - src/i18n/medals-de.ts
  - src/render/medals/designs.ts
  - src/render/ceremony-card.ts
  - src/render/locker/card.ts
  - src/scenes/pilot-rating.ts
  - src/game/command-save.ts
  - src/game/rts/newsreel.ts
  - dev/ceremony-sets.py
  - src/assets/ceremony/field.png
  - src/assets/ceremony/field-crew-salute.png
routes: []
models: []
test_files:
  - tests/unit/rts-ribbons.test.ts
  - tests/unit/ceremony-sets.test.ts
  - tests/unit/medals.test.ts
  - tests/unit/ladder-client.test.ts
  - tests/unit/world-medals.test.ts
  - tests/unit/uniform-layout.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: all
mdd_version: 11
tags: [rts, ceremony, medals, ribbons, satire, comfyui, ground-command]
path: RTS/Campaign/Ribbon Ceremony
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Ribbon Ceremony

## Purpose
The owner asked for a ribbon ceremony in the Ground Command; question round: **after each world won**, like the medal
ceremonies after a flight world (docs 25, 75). The desert world is the only one so far; each later world (waves 22–25)
adds its ribbon the same way.

## The ribbon
A new medal group `command` (not `campaign`: the flight worlds' campaign medals are counted seven to a world, doc 64).
- **`frontier1` — Desert Frontier Ribbon** (DE *Wüstengrenz-Band*), shape `ribbon`, bronze, stripes sand, oxblood and
  sky blue. Citation, in the satire's straight face: *"For making the desert world ready for its new owners."*
  (DE: *„Dafür, dass die Wüstenwelt für ihre neuen Besitzer bereit ist."*)
- Earned when every desert mission (`c1m1`–`c1m6`) has at least one star (`commandWorldWon(save.command, 1)` through
  `COMMAND_MEDAL` in `earnedMedals`, derived like every medal — nothing new is stored). The locker's uniform shows it
  with the others; its medal face is the `moon` emblem in sand, oxblood and sky blue (`designs.ts`). Group label
  GROUND COMMAND / BODENKOMMANDO on the ceremony card and the locker card.
- **Not on the flight ladder:** the ladder's rating (doc 26) counts `RATING.maxMedals` = 60 flight medals and the ladder
  service runs the same code, so the pilot rating counts `ratedMedals` — every earned medal outside the `command` group.
  The ladder's numbers stay as they are; `MEDAL_IDS` now has 61 entries.
- **Not on the dress whites:** the locker's rack (`uniformLayout`, doc 72) leaves the `command` group out — the navy's
  dress whites hold 35 ribbons in seven rows and an eighth would rise over the shoulder boards; the Ground Command's
  ribbons are pinned on the field uniform in the ceremony and hang on Camp Promise's ribbon board. The locker's
  catalogue still lists them under GROUND COMMAND.

## The ceremony
- **When:** the desert reel (doc 221) ends, then the ceremony plays, then Camp Promise. Only the first time: when the
  ribbon is new (`newMedals`).
- **Where:** a new stage **`field`** — Camp Promise's parade ground, the tent and the pointing-soldier billboard behind,
  a row of soldiers in sand camouflage, the dome village far off. Generated like doc 98's stages
  (`dev/ceremony-sets.py`: the plate and the crew row's salute through the crop edit).
- **Who:** the admiral in the steppe's sand-camouflage outfit (`stageOutfit` `steppe`, doc 110) walks up and pins the
  ribbon on the commander; salute, the crew salutes, the close-up card with the citation. The existing timeline
  (`FIRST`, doc 25) and cut-outs; only the stage is new.
- **The route:** `{ to: 'ceremony', medals, then, stage? }` — the new optional `stage` picks the set; without it the
  ceremony follows the pilot's home base as before. The debrief's MAP / NEXT after the win that took the desert goes
  `afterDebrief('desert', …)` = the desert reel → `{ to: 'ceremony', medals: ['frontier1'], stage: 'field', then:
  { to: 'commandBase' } }`, so the commander lands on Camp Promise and sees the ribbon board.

## Test plan
- `rts-ribbons.test.ts`: the ribbon is not earned with five desert missions won and is with six; it is in group
  `command`, a bronze ribbon, named in both languages; `ratedMedals` leaves it out; the `field` stage uses the steppe
  outfit.
- `ceremony-sets.test.ts`: the `field` stage has its plate and saluting crew row on the 320 × 180 grid.
- `medals.test.ts` (61 medals), `ladder-client.test.ts` (the rated ones match `RATING.maxMedals`).
- In the browser: win c1m6 (admin) → the desert reel → the ceremony at Camp Promise → Camp Promise.
