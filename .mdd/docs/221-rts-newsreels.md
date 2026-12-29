---
id: 221-rts-newsreels
title: RTS Newsreels - The Frontier Reel, a Cheerful Propaganda Film at the Ground Command's Start and After the Desert World Is Won
edition: TopRun
depends_on: [220-rts-field-base, 97-world-intros, 64-world-celebrations]
relates: [222-rts-ribbon-ceremony, 176-rts-campaign-missions, 33-image-portraits]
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
  - dev/reel-plates.py
  - src/assets/rts/reels/
  - src/assets/portraits/reel.png
routes: []
models: []
test_files:
  - tests/unit/rts-newsreel.test.ts
  - tests/unit/rts-command-save.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: all
mdd_version: 11
tags: [rts, newsreel, cutscene, intro, finale, satire, key-frames, comfyui, portraits, ground-command]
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
"raiders" simply live there — made as **pixel key frames**, like the world intros (doc 97).

## The announcer
**Chet Holloway, the Voice of the Frontier Reel** (DE: *Neuland-Rundschau*) — an original character: a beaming
newsreel announcer with slicked hair, a pencil moustache, a loud checked jacket and a big studio microphone. A new
speaker `'reel'` with a generated 240 × 288 pixel portrait like the crew's (doc 33's crew workflow, original face) and
its talk, half and blink frames (`dev/face-frames.py`). He speaks only in the reels. His name tag is just
**CHET HOLLOWAY** (speaker names are not translated; "· FRONTIER REEL" read English in the German reel).
- Made 2026-12-29 on the M1: 'Top Gun pixel crew portrait' (an invented face; the backdrop came out as film cameras and a red curtain
  under a spotlight), then the face-edit workflow for the frames. The first half-open edit came back as the grin again;
  the second (seed 19, "open it halfway as if saying 'ah'") also relaxed the eyes and brows, so `reel-half.png` keeps the
  base above art row 118 — only the mouth and cheeks move between the frames.

## The two reels
Each: a 2 s film leader (a counting circle 3-2-1 in code), four key frames of 8 s panned at 5 logical px per art px
(doc 97's timing, `introBeat`), one line per shot in the speech box, then the reel's title card drawn in code; about
39 s in all. Any key or tap skips to the next shot, Esc ends it. Over the whole film: an old-film look in code —
grain specks and a scratch line on the 4 px grid, a slow flicker of the brightness and a vignette.

### Welcome (`welcome`) — before the first visit to Camp Promise
| Shot | Picture | Holloway |
|------|---------|----------|
| a | Troop landers coming down over golden dunes at dawn, two moons | "This is the Frontier Reel! The Fleet has reached the desert world — and folks, it's all sunshine and opportunity!" |
| b | A parade of soldiers past a reviewing stand, confetti, the giant pointing-soldier billboard | "Volunteers by the thousand! Sign up today and earn your very own plot with a view of two moons!" |
| c | The clay-dome village: big grey-brown folk cooking at a shared fire, tending gardens, weaving under an awning | "But beware! Savage bands lurk out there in crude mud forts — squatting on minerals they don't even mine properly!" |
| d | Surveyors planting stakes with little ribbons in the village's gardens, a planner's model of a prefab town on a table, bulldozers waiting | "The Ground Command will tidy up the land — where they scratch the dirt today, ten thousand happy families mow their lawns tomorrow!" |
Card: **FRONTIER REEL No. 1** — *The frontier is calling. Answer it!*

### The desert is ours (`desert`) — after the desert world's last mission is first won
| Shot | Picture | Holloway |
|------|---------|----------|
| a | A victory parade of troops and tanks down a brand-new prefab street, ticker tape | "Frontier Reel, special edition! The desert world is ours — the commander's columns roll through New Promise to cheers!" |
| b | Settlers (grown-ups) arriving at identical prefab houses with bright green lawns and sprinklers in the sand | "And here come the settlers! Fresh lawns, fresh paint, fresh starts — the desert has never been this green!" |
| c | The empty dome village at dusk: open doors, a loom with half-finished weaving, a cold fire pit, a survey stake with a ribbon in a dry garden | "And the former tenants? Packed up and moved along. No hard feelings — they had a good run!" |
| d | Far off, a long line of the village's folk walking away over the dunes with bundles, under two moons | "Next week on the Frontier Reel: the jungle world. So much room to grow!" |
Card: **FRONTIER REEL — Special Edition** — *The desert is ours!*

German lines (same order): see `lines-command-de.ts`, *Neuland-Rundschau*; the card *Die Grenze ruft. Folge ihr!* and
*Die Wüste ist unser!*

## Rules for the frames
The shared style sentence (doc 64: early-1990s point-and-click adventure background, flat colour areas, bold
outlines) plus: no text, letters, logos, insignia, flags or national markings, no blood, no weapons fired at anyone,
no children; the village's folk are big, calm, ash-grey-brown people in simple cloth (the Warpacks' skin, never green,
no tusks). One shared 48-colour palette per reel (`dev/reel-plates.py`, median cut, no dither), indexed PNGs
`src/assets/rts/reels/<reel><a–d>.png`, loaded with the RTS chunk.

## Seen once, replayed at the billboard
- `CommandSave.reels: ReelId[]` — the reels seen (`'welcome' | 'desert'`, later one per world). Parsed tolerantly; old
  saves have none.
- Welcome: while `reelDue(c)` is `'welcome'` the `commandBase` route opens the reel first, `then` Camp Promise. The
  reel counts as seen when it ends or is skipped with Esc (`markReelSeen`, kept in `REEL_IDS` order).
- Desert: `reelAfterMission(before, after)` is `'desert'` for the result that first gives every desert mission a star
  (and the reel is unseen); the debrief keeps it, and its MAP / NEXT go `afterDebrief` → the reel → the ribbon ceremony
  (doc 222) → Camp Promise.
- Camp Promise's NEWSREELS area (`shelfReels`) lists the reels seen — every one for the admin — and plays one again.
- Each finished mission also draws a new base light for Camp Promise (doc 220).

## Test plan
- `rts-newsreel.test.ts`: the beat timeline (leader 3-2-1, shots, card, end) and the skip; the pans stay inside the
  plate; every shot has a line in EN and DE; the welcome reel is due until seen; the desert reel comes exactly with the
  result that first wins the desert, and not once seen; `afterDebrief`'s route; the reels list parses (unknown ids
  dropped) and stays in order; the shelf (admin: all).
- In the browser: both reels end to end, skip, Esc, the card in EN and DE, no console errors.
