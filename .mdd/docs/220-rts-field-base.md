---
id: 220-rts-field-base
title: RTS Field Base - Camp Promise, the Ground Command's Own Base Picture Between the Command Post and the Campaign Map
edition: TopRun
depends_on: [177-rts-campaign-map, 176-rts-campaign-missions, 92-heli-base-picture]
relates: [221-rts-newsreels, 222-rts-ribbon-ceremony, 82-ground-base, 95-jungle-camp-picture, 148-rts-base-art]
source_files:
  - src/game/state.ts
  - src/scenes/routes.ts
  - src/scenes/command-load.ts
  - src/scenes/rts/command-entry.ts
  - src/scenes/rts/command-map.ts
  - src/scenes/rts/field-base.ts
  - src/render/rts/field-base.ts
  - src/data/rts/field-base.ts
  - src/game/rts/field-base.ts
  - src/scenes/rts/mission-scene.ts
  - src/game/base-hangar.ts
  - src/i18n/ui-en-command.ts
  - src/i18n/ui-de-command.ts
  - src/i18n/lines-command-en.ts
  - src/i18n/lines-command-de.ts
  - dev/field-plates.py
  - dev/camp-plates.py
  - src/assets/rts/field/day.png
  - src/assets/rts/field/evening.png
  - src/assets/rts/field/night.png
routes: []
models: []
test_files:
  - tests/unit/rts-field-base.test.ts
  - tests/unit/base-docks.test.ts
  - tests/unit/base-hangar.test.ts
data_flow: reads-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, field-base, hub, backdrops, day-night, ambient, comfyui, satire, ground-command]
path: RTS/Campaign/Field Base
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Field Base — Camp Promise

## Purpose
Owner 2026-12-29: *"we need a new base picture and in mission Animation (ribbon ceremony) as well as welcome and win
video. The overall story goes a bit that we conquer a distant world and need to get rid of the people living there as
we see it as our right to take the land. Kind of Starship Troopers humour / criticism of society. As always, please use
Couch for that."* Question round: **an own field base** for the Ground Command (entered from the command post, before
the campaign map, with day, evening and night like the helicopter base), the ribbon ceremony **after each world won**,
the satire as a **cheerful propaganda newsreel** whose pictures quietly show that the "raiders" simply live there, and
the films as **pixel key frames** made on Couch.

Until now the home base's command post opened the campaign map directly. Camp Promise is the Ground Command's own
place: the commander arrives there, Major Brennan greets them, and from it go the map, the newsreels and the ribbon
board.

## The story frame (shared with docs 221 and 222)
- The Fleet's **Ground Command** lands an expedition on the desert world. Official line (the newsreel, the billboard,
  the camp's name): the world is "ours by right", the families living there are "raiders" and "squatters", and the
  campaign is "tidying the frontier" for settlers.
- The pictures never agree with the words: the clay-dome village beyond the canyon cooks, gardens and weaves; the
  "mud forts" are homes. Nobody in the game ever says the satire out loud; the contrast does the work.
- Limits: no blood or gore, no real peoples, symbols, flags, uniforms, slogans or historical terms; no children in any
  picture; original names only (nothing from Starship Troopers or other films and games).
- **The arc over the five worlds** (owner 2026-12-29, after the desert reel's first frames: *"über die 5 welten … sollte
  die Stimmung düsterer werden. Alles etwas abgerissener. Der Glaube an das Richtige etwas erschüttert."*): the desert
  is the bright start — sunshine, clean kit, cheering crowds, a confident announcer. Each later world (jungle, steppe,
  winter, city; waves 22–25) steps it down a notch: dimmer, colder light; camps, tents, vehicles and uniforms more
  patched and worn; fewer and thinner crowds; Brandt's cheer more strained and over-insistent, the slogans hollower;
  the pictures contradicting the words harder; Brennan quieter and more tired. Faith in being in the right is shaken,
  never preached — the limits above still hold. Each world's field base, reel and ribbon write their step into their
  own doc first.

## The picture (an army desert fort, 2026-12-31)
What a camp picture has to be, learnt on three of them for this camp:
- **Nobody in it.** Owner, 2026-12-31, on the desert's and the steppe's camp built in Blender with the game's small soldiers: *"Das Lager finde ich nicht
  ansprechend. Eigentlich das von der Wüste auch nicht sooo. Ich glaube die Roboter/Menschen stören. Sieht auch nicht wie ein Armeelager aus."*
- **Few big shapes, army first:** a tent, a vehicle, a wall, a tower, the table; no scatter of small things. Camp Patience has always worked that way.
- **No camouflage net** from a prompt (*"Tarnnetze sehen wie Wäscheleinen aus"*, 2026-12-30): an awning, a truck's hatch.
- **Drawn like the films** (doc 259), not rendered: the Blender scene had the right things in it, but in 320 × 180 its many small parts turned to noise.
  It is gone from the tree (last state in commit `d344ac1`: `tools/blender/camp`, `dev/pixel-plate.py`).
- **Drafts first:** six pictures, three for each world; the owner picked *"3 und 5"*.

**What stands where**, left to right: the big sand-coloured **command tent** with the **ribbon board** on its front and a field radio on crates; a wall of
sandbags; a steel **watchtower** on guy wires, its red light on; an **armoured car** on its own tracks; the **cinema screen** between two posts, on it the
welcome reel's picture; the radio mast; low tents; in front on the right the **map table** under an awning; dunes, red mountains, two **moons**.

**How it is made**
1. **The day:** Couch, "Top Gun pixel scene 16:9", 1280 × 720; the mistakes in it (a beach parasol, a night-blue sky) taken out with "relight from output
   16:9" at denoise 1.0, naming everything that stays and then the few things that change.
2. **Evening and night:** the same workflow at 0.8, both from the finished day, never one from the other; the prompt names the lamps that go on.
3. **`dev/camp-plates.py <camp> <raw-dir> src/assets/rts/field`** lays over all three what the model cannot know: the map on the table (nobody's country, drawn
   there) and the film on the screen, both in the picture's own light and behind whatever stands before them; takes out a moon too many; hangs the lamp
   under the awning; keeps the day's ribbon board at night and makes the desert's night a night (it came out as a brown afternoon); then the 320 × 180
   grid with 96 colours.

## The first picture (2026-12-29, replaced; its layout lives on in Camp Patience)
"Top Gun pixel scene 16:9" (FLUX.2 klein 4B, 4 steps), 1280 × 720 → the 320 × 180 art grid, 48 colours
(`dev/field-plates.py`, like `dev/dock-plates.py`). The scene, left to right:
- a big olive command tent with its flap rolled open, sandbags, ammo crates and a field radio;
- the **ribbon board** beside it, a wooden notice board with rows of small ribbons;
- the **map table** in the middle under a hanging lamp, a dusty track behind it leading between prefab huts to a fuel
  pump and a radar mast;
- on the right a light tank by oil drums, and the **billboard**: a huge painted soldier pointing at the horizon, no
  lettering (the newsreel's poster);
- far behind, across a canyon, the **village of clay domes** with gardens and chimney smoke, two pale moons.

Day is the first render (seed 7). Evening and night come from it through the frozen edit workflow ("Top Gun pixel
scene – frozen edit 16:9", stage A, denoise 0.75, doc 91's measured setting), so the camp stays the same.

## In the game (`FieldBaseScene`, route `{ to: 'commandBase' }`)
- **Areas** (`src/data/rts/field-base.ts`, rectangles in logical px on the picture's own objects, per camp, left to
  right). **The camp carries no labels** (owner, 2026-12-29: *"Keine Beschriftung im camp"*): the
  objects in the picture are the buttons, and a pulsing gold outline shows only once ←/→ has picked one:
  - **MAP** — the map table: the campaign map (`{ to: 'command' }`).
  - **NEWSREELS** — the cinema screen (Camp Patience: the billboard): the reel shelf, the films already seen (doc 221).
  - **RIBBONS** — the ribbon board: the Ground Command's ribbons, earned ones in colour with their citations, the rest
    as empty outlines (doc 222).
  - **BACK** — the rooms' BACK button bottom right and Esc: the home base.
- ←/→ picks an area and ENTER opens it; a tap opens the area under it at once; V or the eye shows the picture without
  Brennan and the buttons. The shelf: ←/→ and ENTER, or a tap on a reel, plays it again (`then` Camp Promise); CLOSE or Esc.
- **Major Brennan** (in the steppe's sand camouflage, `crewLook(7)`) speaks in the speech box once a session; his
  portrait is there only while he speaks (owner, 2026-12-30: *"oben links in der ecke... was macht der mechaniker
  da??"*). He says the first-visit line (`cmd.base.first`) while the campaign has not been opened, else a hello (`cmd.base.hello`, three
  variants); a line each when the shelf (`cmd.base.reels`) or the board opens (`cmd.base.ribbons`, or
  `cmd.base.ribbon1` once the desert ribbon hangs there).
- **Light:** the game's base light (`game.baseLight`, doc 91); each finished Ground Command mission draws a new one.
- **Ambient** (code-drawn on the 4 px grid, `src/render/rts/field-base.ts`): smoke curling from the village's
  chimneys and the kitchen's stovepipe, steam from the soup pot, dust drifting across the foreground, the film on the
  screen flickering with a bright line running down it, as in the reels (doc 221; after dark it lights the sand before it), the map lamp's glow swaying (stronger in the
  evening and at night; faint in Camp Promise, whose picture carries the lamp's own light: `glow`), a
  red light blinking on the watchtower (on Camp Patience's radar mast); at night lanterns glow in the open tents.
- **The way in:** the home base's command post now opens Camp Promise (`areaRoute('command')` → `{ to: 'commandBase' }`),
  the campaign map's BACK (button and Esc) returns to it, and while the welcome reel is unseen (`reelDue`) the
  `commandBase` route opens the reel first with `then` = Camp Promise (doc 221).

## Test plan
- `rts-field-base.test.ts`: every area's rectangle lies on the screen and they do not overlap; the area order for
  ←/→ and the ends; the area under a tap; the action of each area; the base's command post leads to Camp Promise;
  the board lists the `command` ribbons; Brennan's lines exist in both languages with the same variant counts.
- `base-docks.test.ts`, `base-hangar.test.ts`: the command post's route.
- In the browser: the three lights, the hotspots (no labels; the outline only after ←/→), the ambient, Brennan's lines, the eye; no console errors.

## Since then
- 2026-12-31: The camp is reached from its world on the globe (BASE on world 8 or 9), no longer from a post in the
  home base, and leads back there (doc 253).
