---
id: 233-rts-battlefield-sound
title: RTS Battlefield Sound - Music that Follows the Fight, Every Gun Heard, the Air of a World, Troops that Answer
edition: TopRun
depends_on: [159-rts-warpack-art, 176-rts-mission-scene]
relates: [221-rts-newsreels, 228-rts-world-handbook, 229-rts-full-test-2]
source_files:
  - src/core/music.ts
  - src/core/music-songs.ts
  - src/core/music-songs-field.ts
  - src/core/sfx-recipes.ts
  - src/core/sfx-layers.ts
  - src/core/sfx-field.ts
  - src/game/rts/battle-heat.ts
  - src/game/rts/barks.ts
  - src/game/rts/earshot.ts
  - src/data/rts/world-sound.ts
  - src/render/rts/bark-look.ts
  - src/scenes/rts/match-sound.ts
  - src/scenes/rts/match-events.ts
  - src/scenes/rts/match-core.ts
  - src/game/rts/mission-cues.ts
  - src/i18n/barks.ts
routes: []
models: []
test_files:
  - tests/unit/rts-battle-heat.test.ts
  - tests/unit/rts-field-sound.test.ts
  - tests/unit/rts-barks.test.ts
  - tests/unit/rts-mission-cues.test.ts
data_flow: mixed
last_synced: 2026-12-29
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, sound, music, atmosphere, radio, barks, ground-command]
path: RTS/Match/Sound
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Battlefield Sound

## Purpose
Full test 2 (doc 229): the field looked alive and sounded empty. The hangar's menu anthem ran on through the battle;
rifles, machine guns, tank guns, falling buildings and finished work made no sound at all; on a seventeen-minute mission
the radio spoke four times.

## Music
Two songs for each world, in the game's own synthesised band: **field** while things are quiet, **fight** when it burns.
`battle-heat.ts` (pure) turns shots near the commander's things and near the camera into a heat from 0 to 1; above
`HOT` = 0.5 the fight song comes in, below `COOL` = 0.15 for `CALM_AFTER` = 10 s the field song returns. The music
crossfades. A win or a loss plays its stinger, then silence.
- Desert: a jaunty propaganda march — brass, a snare that means well.
- Jungle: the same march tired: slower, minor, drums far off, a melody that does not finish its sentence.
- The calm songs are long and mostly empty, the fights have four sections; the jungle's calm remembers the desert tune
  and breaks it off.
- Later worlds step down from there (owner's rule, doc 228). A world without songs of its own uses the one before.

## Guns and works
- New sounds: a rifle volley, a machine-gun burst, a tank gun, a building coming down, work finished, a unit
  reporting, the alarm, a promotion, an attack beaten off.
- **Where it happens is heard:** volume falls with the distance from the middle of the screen and with zooming out,
  and left and right pan (`earshot.ts`, `EARSHOT` = 1100 screen pixels). A shot too far off to be told apart joins one
  low rumble (`farGuns`), so a battle beyond the screen is heard as a battle, not as silence.
- `match-events.ts` names a sound for **every** weapon effect; the compiler rejects a silent one.
- Rapid ones are rate-limited like the shooter's (`SPAM`), so the iPad's audio budget holds (doc 01, bug B1).
- **Levels** were measured by rendering every sound and song offline through the game's own mixer: loudest tenth of a
  second for effects, mean of eight bars for songs. Rifle −30 dB, machine gun −26, tank gun −17 beside the shooter's gun
  at −34 and its small explosion at −20; the fights −19 to −26 dB, the calm songs −27 to −30, the menu −17 to −24.

## The air of a world
Quiet procedural sounds every few seconds: wind over the desert, insects and a far bird in the jungle. They stop while a
menu is open.

## Troops that answer
Selecting or ordering own troops brings a short burst of radio babble in the kind's own pitch and, now and then, a line
on a small tag over its head (`bark-look.ts`) — two for each kind and a pool for each world. The desert's are cheerful and dim; the
jungle's have stopped believing the brochure. At most one line every `BARK_EVERY` = 6 s; never in the replay.

## More radio
New cues for Brennan and Ortega (`mission-cues.ts`, `battleCues`): the first enemy down, an attack beaten off, a building
lost, a squad promoted to the top rank, the enemy's second base seen, the enemy main under fire. Each comes at most once or with a long
pause, so the radio stays news.
