---
id: 272-rts-winter-cinema
title: RTS Winter Cinema - Camp Comfort, Two Reels, the Winter Ribbon, Faces in White
edition: TopRun
depends_on: [265-rts-steppe-cinema, 271-rts-winter-campaign]
relates: [220-rts-field-base, 221-rts-frontier-reels, 222-rts-ribbon-ceremony, 245-rts-crew-portraits]
source_files:
  - src/data/rts/field-base.ts
  - src/data/rts/reels.ts
  - src/game/rts/newsreel.ts
  - src/data/ceremony-sets.ts
  - src/game/crew-looks.ts
routes: []
models: []
test_files:
  - tests/unit/rts-field-base.test.ts
  - tests/unit/rts-newsreel.test.ts
data_flow: writes-existing
last_synced: 2027-01-01
status: in_progress
phase: 1
mdd_version: 11
tags: [rts, field-base, camp-comfort, newsreel, ribbon, portraits, winter, ground-command]
path: RTS/Cinema/World 4
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Winter Cinema

## Purpose
The frame round world 4 (docs 220–222, 245, 259), a notch further down. The limits hold (doc 227): no blood, no real peoples, symbols, flags or terms, no children, no labels in the camp, original faces; and here in particular **nothing that is anybody's real winter**:
no columns of beaten soldiers, no railway halts, no long coats with round helmets, no hungry crowds.

## The notch
- **Light:** blue and short. Day is a grey glow for a few hours, evening comes at once, at night the two moons on snow and a few small warm windows.
- **Kit:** everything is wrapped in something: pipes in blankets, engines in tarpaulin, guns in tape. Half the lamps are out to save fuel. Nothing is thrown away; some of it has been burnt.
- **People:** not seen. One sees where they were: trodden paths from door to stove, and none to the other tents any more.
- **Words:** the announcer has found a warm studio.

## Camp Comfort (Lager Geborgenheit)
World 11's field base: an army camp dug into the snow round **one army heating machine**, an insulated tank wrapped in quilted blankets with a glowing grille and fat silver hoses that run into the inflated tents close about it; the map table under the command truck's awning, the cinema screen hung with icicles, the ribbon board under a little roof, a radio mast. **No furnace, no chimney, no watchtower, no fence**, and no line about a camp and its stove in German: together they recall what this game must never touch. Nobody in the picture, no labels,
few big shapes. Day, evening, night. Drafts are **shown to the owner before live**.

**Where things are** (draft F, seed 23): the tank's half-buried steel shelter left, the heating machine on its melted circle in the middle with a bench and somebody's boots, two small lit tents under the cinema screen, the radio mast, the command truck, the ribbon board and the map table with its lamp right. `dev/camp-plates.py` lays a map of snow, rock and ice on the table (`land`) and the welcome reel on the screen; the lamp stands before the map (`before`), and the plates have the film's own kind of palette (`vivid`).

## The reels (realistic pixel art like doc 259)
**Welcome** (`winterw`): a low sun over a frozen lake, and our tank in the hole it made, its tracks leading straight there, a pair of skis beside it; crates of summer uniforms being unpacked; an army heating machine starting between inflated tents, snow sliding off a roof; the far green valley shimmering in the white. Words: *"Fresh powder! Bracing air! And a heating allowance for every man and woman who can prove they were cold."*
**Victory** (`winter`): the valley of the lights, green; the lights go out one by one; flowers under clear ice; our flagless column rolling through fresh snow past a stove that is still warm, and nobody at it. Last line: *"Next week: the city! Everybody has been told to leave. We are looking into where to."*

## The Winter Frontier Ribbon (`frontier4`)
"For exemplary heating." White, ice blue, a thin ember line. Ceremony at Camp Comfort, stage `comfort`: two soldiers are left in the row (nine in the desert, six in the jungle, five on the steppe), two tracks lead away from it into the snow, and nobody mentions it.

## The faces (doc 245)
The same people in the winter's camouflage: soft clouds of snow white, pale blue-grey and stone grey fading into each other, a little dark grey; goggles, hoods, scarves, red noses; behind them snowfields and spruces, no smoke and no chimney. 21 faces and the **field kitchen's driver** × 3 frames;
the driver in the other three worlds is not needed (the kitchen is winter's only). **Sergeant Nyland** of the far post. Shown to the owner before live.
Answers of the troops and the staff for world 4 (`barks.ts`, `barks-staff.ts`): shorter; about socks, soup and stoves.

## Sound
Field and battle songs of its own (glass-like bells, a low breathing drone, a slow frame drum), the air: wind over snow, a stove's crackle near any fire, ice that groans far off. Steps crunch.

## Tests
As doc 265's, for `winter`, `frontier4`, `comfort`.
