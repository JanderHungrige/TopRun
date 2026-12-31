---
id: 221-rts-newsreels
title: RTS Newsreels - The Frontier Reel, a Cheerful Propaganda Film at the Ground Command's Start and After the Desert World Is Won
edition: TopRun
depends_on: [220-rts-field-base, 97-world-intros, 64-world-celebrations]
relates: [245-rts-field-voices, 222-rts-ribbon-ceremony, 176-rts-campaign-missions, 33-image-portraits, 259-rts-jungle-films]
source_files:
  - src/game/state.ts
  - src/scenes/routes.ts
  - src/scenes/command-load.ts
  - src/scenes/rts/command-entry.ts
  - src/game/rts/newsreel.ts
  - src/game/command-save.ts
  - src/data/rts/reels.ts
  - src/scenes/rts/mission-scene.ts
  - src/scenes/rts/mission-end.ts
  - src/render/portraits/index.ts
  - src/scenes/minigames/piano-banter.ts
  - src/scenes/rts/newsreel.ts
  - src/render/rts/newsreel.ts
  - src/render/portraits/types.ts
  - src/ui/speech.ts
  - src/game/dialogue-scripts.ts
  - src/i18n/lines-command-en.ts
  - src/i18n/lines-command-de.ts
  - src/i18n/ui-en-command.ts
  - src/i18n/ui-de-command.ts
  - src/render/rts/reel-air.ts
  - dev/reel-plates.py
  - dev/crew-faces.py
  - src/assets/rts/reels/
  - src/assets/portraits/reel.png
routes: []
models: []
test_files:
  - tests/unit/rts-newsreel.test.ts
  - tests/unit/rts-command-save.test.ts
data_flow: writes-existing
last_synced: 2026-12-30
status: complete
phase: all
mdd_version: 11
tags: [rts, newsreel, cutscene, intro, finale, satire, comfyui, pixel-art, conrad-brandt, portraits, ground-command]
path: RTS/Campaign/Newsreels
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Newsreels — the Frontier Reel

## Purpose
The owner asked for a welcome film and a win film for the Ground Command in the conquest satire of doc 220. Question
round: **a propaganda newsreel** — a cheerful announcer full of slogans while the pictures quietly show that the
"raiders" simply live there — in **pixel pictures that move**.

## The announcer
**Conrad Brandt**, the voice of the Frontier Reel (DE: *Neuland-Rundschau*): a veteran anchor in his late fifties, silver
hair, a dark navy jacket buttoned to the chin, the restrained smile of a man who has read worse with a straight face.
Behind him the dim broadcast room of a warship and a porthole with stars — far future, no world of its own. The speaker
`'reel'`; he speaks only in the reels and **shows only in the speech box**. No camp, screen or poster carries his face
(owner, 2026-12-30: *"Der Sprecher sollte in den Camps nicht vorkommen"*), and he is nobody on the battlefield (doc 245).
- Chosen by the owner on 2026-12-30 out of five realistic faces (*"B ist super als Nachrichtensprecher"*); the other four
  talk on the battlefield. Before that a 1920s newsreel man (*"zu KI … eher 20er Jahre"*), an android and five Blender
  busts (*"too gimmicky, too comic like"*) were turned down: characters are **realistic pixel art** like the crew's.
- Made like the crew (docs 33, 245): an invented person as a photo, turned into the pixel portrait, then the mouth and the
  eyes changed; `dev/crew-faces.py` writes `reel{,-talk,-half,-blink}.png`, equal outside the mouth and the eyes.

## The two reels
Each: a 2 s signal test (3-2-1 in blocks inside a turning ring of light, drawn in code), four shots of 8 s panned at 5
logical px per art px (doc 97's timing, `introBeat`), one line per shot in the speech box, then the reel's title card
drawn in code; about 39 s in all. Any key or tap skips to the next shot, Esc ends it. Over the whole film the look of a
**far-off broadcast**: scan lines, a band of light that rolls down, now and then a few rows that slip sideways. The
signal gets worse from world to world (`SIGNAL` in `src/render/rts/newsreel.ts`): clean at the start, tearing later.

### The pictures: the world intros' look
Owner, 2026-12-30: *"I am thinking realistic pixel art. Same for the images. Check out the videos of the earlier maps."*
So the reels are made exactly like the welcome films of the campaign map (doc 97): four painted key frames a reel, a slow
camera, small things moving over them in code.
- **Key frames:** "Top Gun pixel scene 16:9" on the PC, the intros' gritty style sentence plus "realistic proportions" and
  "dramatic light and deep shadows"; never "slightly caricatured figures". `dev/reel-plates.py` puts them on the
  320 × 180 grid, 48 colours a shot, eight of them kept for small strong accents (the one green lawn in the desert, the
  red tape through the garden).
- **The satire stands in the words, not in the picture:** the frames are serious and beautiful; what they show simply
  does not fit what the announcer says.
- **One world a film.** Only the desert in the desert's films: sand, rock, clay, dry wood; no jungle green, no water.
- **What moves** (`air` in `src/data/rts/reels.ts`, drawn by `src/render/rts/reel-air.ts` on the same coarse grid): dust
  or blown sand, scraps of paper, rain (doc 259), and the light of fires and engines, which flickers and throws sparks.
- **Tried and turned down the same day:** the android CHET-7 and five busts and twelve moving shots built in Blender
  (*"too gimmicky, too comic like"*). The camp's own picture (doc 220) stays a Blender scene; the owner approved it.

### Welcome (`welcome`) — before the first visit to Camp Promise
| Shot | Picture | Brandt |
|------|---------|----------|
| a | A dropship on its engines over the dunes at dawn, its ramp opening, small figures waiting below, more ships in the haze, two moons | "This is the Frontier Reel! The Fleet has reached the desert world — and folks, it's all sunshine and opportunity!" |
| b | Endless ranks of helmets from behind, a tank rolling past in its dust, two walkers of the landing beside it, red mountains | "Volunteers by the thousand! Sign up today and earn your very own plot with a view of two moons!" |
| c | The clay-dome village: three big folk around a small fire, awnings, jars, laundry — a quiet evening | "But beware! Savage bands lurk out there in crude mud forts — squatting on minerals they don't even mine properly!" |
| d | Two bulldozers among the domes, a surveyor with his tripod, red tape across a dry garden, a villager in the doorway looking on | "The Ground Command will tidy up the land — where they scratch the dirt today, ten thousand happy families mow their lawns tomorrow!" |
Card: **FRONTIER REEL No. 1** — *The frontier is calling. Answer it!*

### The desert is ours (`desert`) — after the desert world's last mission is first won
| Shot | Picture | Brandt |
|------|---------|----------|
| a | A tank column between container houses, cheering crowds on the roofs, scraps of paper in the air | "Frontier Reel, special edition! The desert world is ours — the commander's columns roll through New Promise to cheers!" |
| b | The prefab colony from above: white boxes in rows, sprinklers, one neon-green lawn in all that sand — and one broken dome beside it | "And here come the settlers! Fresh lawns, fresh paint, fresh starts — the desert has never been this green!" |
| c | The same village empty at dusk: open doors, a cloth on a frame, tank tracks through the square, a fire still burning | "And the former tenants? Packed up and moved along. No hard feelings — they had a good run!" |
| d | The village's folk with their bundles, walking away along a dune by night under a huge moon | "Next week on the Frontier Reel: the jungle world. So much room to grow!" |
Card: **FRONTIER REEL — Special Edition** — *The desert is ours!*

German lines (same order): see `lines-command-de.ts`, *Neuland-Rundschau*; the card *Die Grenze ruft. Folge ihr!* and
*Die Wüste ist unser!*

## Rules for the frames
No text, letters, logos, insignia, flags or national markings, no blood, no children; the village's folk are big, calm
people in simple cloth. Realistic proportions and light, never comic-like, never gimmicky. One world a film.

## Seen once, replayed at the billboard
- `CommandSave.reels: ReelId[]` — the reels seen (`'welcome' | 'desert'`, later one per world). Parsed tolerantly; old
  saves have none.
- Welcome: while `reelDue(c, world)` names the world's own welcome reel (the desert's `'welcome'`, the jungle's `'jwelcome'`,
  doc 259; a world's pictures never mix with another's) the `commandBase` route opens the reel first, `then` Camp Promise. The
  reel counts as seen when it ends or is skipped with Esc (`markReelSeen`, kept in `REEL_IDS` order).
- Desert: `reelAfterMission(before, after)` is `'desert'` for the result that first gives every desert mission a star
  (and the reel is unseen); the debrief keeps it, and its MAP / NEXT go `afterDebrief` → the reel → the ribbon ceremony
  (doc 222) → Camp Promise.
- Camp Promise's NEWSREELS area (`shelfReels`) lists the reels seen — every one for the admin — and plays one again.
- Each finished mission also draws a new base light for Camp Promise (doc 220).

## Test plan
- `rts-newsreel.test.ts`: the beat timeline (signal test 3-2-1, shots, card, end) and the skip; the pans stay inside the
  plate; every plate has the art grid's size; every fire of `air` is in sight while its shot runs; every shot has a line in EN and DE; the welcome reel is due until seen; the desert reel comes exactly with the
  result that first wins the desert, and not once seen; `afterDebrief`'s route; the reels list parses (unknown ids
  dropped) and stays in order; the shelf (admin: all).
- In the browser: both reels end to end, skip, Esc, the card in EN and DE, no console errors.
