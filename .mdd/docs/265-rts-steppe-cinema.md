---
id: 265-rts-steppe-cinema
title: RTS Steppe Cinema - Camp Confidence, the Steppe's Two Reels, Its Ribbon and Its Faces
edition: TopRun
depends_on: [220-rts-field-base, 221-rts-newsreels, 222-rts-ribbon-ceremony, 245-rts-field-voices, 259-rts-jungle-films]
relates: [227-rts-jungle-cinema, 264-rts-steppe-campaign]
source_files:
  - src/data/rts/field-base.ts
  - src/game/rts/field-base.ts
  - src/data/rts/reels.ts
  - src/game/rts/newsreel.ts
  - src/data/rts/field-crew.ts
  - src/data/ceremony-sets.ts
  - tools/blender/camp/steppe_scene.py
routes: []
models: []
test_files:
  - tests/unit/rts-newsreel.test.ts
  - tests/unit/rts-field-base.test.ts
  - tests/unit/world-medals.test.ts
  - tests/unit/ceremony-sets.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: draft
phase: 1
mdd_version: 11
tags: [rts, field-base, camp-confidence, newsreel, ribbon, ceremony, satire, portraits, steppe, ground-command]
path: RTS/Cinema/Steppe
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Steppe Cinema

## Purpose
The frame round world 3 (docs 220–222, 245, 259), one more notch down the arc. The jungle was wet and dim; the steppe is dry, wide, cold and
empty. The limits hold (doc 227): no blood, no real peoples, symbols, flags or terms, no children, no labels in the camp, original faces.

## The notch
- **Light:** late autumn. A huge pale sky, low sun without warmth, long shadows, wind in everything. At night the two moons.
- **Kit:** half the tents are patched with other tents; vehicles stand on blocks, one is stripped for parts; the fence is made of
  farm gates; the cinema screen has a tear in it. What works is mended by hand, well.
- **People:** fewer than in the jungle. They sit out of the wind.
- **Words:** the announcer is as sure as ever; the pictures show who is not there.

## Camp Confidence (Lager Zuversicht)
World 10's field base: a scene of its own (`tools/blender/camp/steppe_scene.py`, from the kit of doc 220), on an abandoned farm: a wind wheel with
two blades missing, a silo with a hole as the watch tower, tents in the lee of a barn wall and of a wagon, nets that flap, a field stove, tyre tracks
in black earth, tall grass to the horizon, a burnt strip in it. Day, evening, night; areas, lamp, beacon, wisps and lit tents in `FIELD_CAMPS`; its
weather `chaff` (straw and dust on the wind). Brennan's lines `cmd.base.sfirst`, `cmd.base.shello` (three), `cmd.base.ribbon3`.

The layout is its own: the road runs out of the picture's middle to an empty horizon, grass living on between its ruts and last night's rain standing in
them; on the left the map table under the net and the cinema before the barn, on the right the ribbon board, the kitchen and the silo with the lookout; between
them a buggy on blocks. Tents are patched with cloth from the desert's and the jungle's. The two moons stand on the right here, beside the wind wheel.
Made with `steppe_land.py` (ground, grass, poplars, telegraph poles), `steppe_farm.py` (the farm, gates, patches, the torn sheet, vehicles, lookout) and the desert
kit; `dev/pixel-plate.py steppe-day …` lays the steppe's own skies behind it (`dev/plate_sky.py`).

## The reels (realistic pixel art like doc 259)
Drawn by the PC like doc 259's (workflow "Top Gun pixel scene 16:9", the raw at 1280 × 720), put on the 320 × 180 grid by `dev/reel-plates.py` with 96 colours;
the eyes round the outpost keep their colour by `LIGHTS` there. `dev/reel-cloth.py` lays the camouflage on the soldiers of `steppea`, `steppeb` and `stepped` (where it also turns
a round old helmet into one of ours).

**Welcome** (`steppew`, before the first mission): a grain field to the horizon; settlers' farmhouse with the door open and nobody there; a column on a dead
straight road, past a car on blocks; the outpost at night, one lamp, and red and violet eyes all round it in the grass. Words: *"Fresh air! Wide open spaces! Four thousand farms, ready to move in — some
hardly used."*
**Victory** (`steppe`): the burnt plain with the first new fence; the relieved company, thin, saluting, one looks away; two kinds of wreck side by side in the grass, the
Warpacks' and the Stewards'; the railway in the first snow, a train leaving full of our crystals and a
single soldier in a parka waiting at the halt beside a suitcase; that the trains come back empty is only said (no villagers and no grain: hungry farmers beside a grain train would be somebody's real history). Last line: *"Next week: snow. Bring a coat — headquarters is out of them."*

## The Steppe Frontier Ribbon (`frontier3`)
"For reopening the breadbasket." Straw, black earth, a thin steel blue. Ceremony on **Camp Confidence's** ground, stage `confidence`; of five soldiers four salute, the fifth stands and looks away. The picture is `dev/ceremony-sets.py`'s
like the others'; `dev/ceremony-cloth.py` then dresses the row, and its salute, in the steppe's cloth and gives the dark picture 112 colours instead of 48.

## The faces (doc 245)
The same people in the steppe's camouflage: the owner's pick (2026-12-31): a dry-land pattern of big soft clouds — cream sand, stone grey-brown, dull olive, a little dark umber — fading into each other without a line; no splinter —, wind-burnt, dust goggles up, scarves in the
same camouflage, a flat plain of straw under a slate-grey sky with far smoke behind them. 21 faces × 3 frames in `src/assets/portraits/field/steppe/`, made from the desert's like the jungle's: the jacket painted plain violet, the pattern
drawn by `dev/steppe-cloth.py` laid on it by `dev/crew-cloth.py`; shown to the owner before live. The texts say outright that no sand, dune or hill is left: the
photographs behind them are the desert's, and it came through otherwise.
**Captain Halvorsen** of the outpost gets a portrait of her own the same way (`src/assets/portraits/halvorsen*.png`): lantern light, a grey scarf, an old scar.
Answers of the troops and the staff for world 3, a notch drier (`barks.ts`, `barks-staff.ts`).

## Sound
Field and battle songs of its own (wide, sparse: a low drone, plucked strings, a far bell), the air: wind in grass, a creaking wheel, larks by day in the first minutes, none later.

## Tests
As doc 227's, for `steppe`, `frontier3`, `confidence`.
