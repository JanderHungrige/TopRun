---
id: 245-rts-field-voices
title: RTS Field Voices - A Face for Every Unit Type and for the Base, Talking to the Commander on the Battlefield
edition: TopRun
depends_on: [233-rts-battlefield-sound, 33-image-portraits]
relates: [221-rts-newsreels, 176-rts-mission-scene, 228-rts-world-handbook]
source_files:
  - src/data/rts/field-crew.ts
  - src/game/rts/barks.ts
  - src/i18n/barks.ts
  - src/i18n/barks-staff.ts
  - src/scenes/rts/match-voices.ts
  - src/render/rts/comm-look.ts
  - src/scenes/rts/match-core.ts
  - src/scenes/rts/match-sound.ts
  - src/scenes/rts/mission-scene.ts
  - src/render/portraits/assets.ts
  - src/assets/portraits/field/
  - dev/crew-faces.py
  - dev/crew-desert.py
  - dev/jungle-cloth.py
  - dev/steppe-cloth.py
  - dev/crew-cloth.py
  - dev/crew-mend.py
routes: []
models: []
test_files:
  - tests/unit/rts-barks.test.ts
  - tests/unit/avatar-style.test.ts
data_flow: reads-existing
last_synced: 2026-12-31
status: complete
phase: all
mdd_version: 11
tags: [rts, portraits, radio, barks, crew, satire, atmosphere, comfyui, ground-command]
path: RTS/Match/Voices
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
sister_projects: []
---

# RTS Field Voices

## Purpose
Owner, 2026-12-30: *"B ist super als Nachrichtensprecher. A, D und E als Communicator auf dem Schlachtfeld, also z. B.
bei Auswahl des HQ A, bei Anwahl von Einheiten C, Verteidigungsanlagen D … dass verschiedene Leute mit einem reden"* and
*"Du kannst auch noch weitere erzeugen für jeden Einheitentyp."* So whoever is picked answers with a face, a name and a
voice. The small tag over a trooper's head (doc 233) is gone; the face replaces it.

## Who speaks
| Picked | Who |
|--------|-----|
| HQ, generator, quarters, pump, barracks, depot | **Vera Lindqvist**, the base's voice: controlled, always good news |
| Armoury, lab, airfield | **Lt. Kenji Mori**, the press officer: a little too smooth |
| MG nest, bunker, tower, flak, fence, wall, gate, sandbags, trench, net | **Mara Santos**, who runs the line |
| Rifle squad, and any group of several kinds | **Jonas Reck**: came to write about the war, was handed a rifle |
| Every other unit type | a person of its own, nineteen of them (`CREW` in `field-crew.ts`) |

The newsreel is read by **Conrad Brandt** (doc 221) and by nobody else; the field crew never shows in the camps or the
reels. All faces are invented.

**Each looks like their unit, and like the world they fight in** (owner, 2026-12-30: *"Die Einheitengesichter sollten
zur Einheit passen und entsprechend Wüstentarn und Hintergrund nutzen"*): the world's camouflage, the unit's own gear on
the head and shoulders, and behind them the machine or weapon they talk for, standing in that world. It is an army, so
they are young: Jonas, in his early forties, is the oldest below the command; only the headquarters may be older. The
person stays the same from world to world; only clothes and background change. Worlds never mix. Vera and Kenji sit
indoors at the base and have one picture for all worlds. Where a world has no pictures of the troops yet, their box
shows name and line without a face.

| World | Cloth | Behind them |
|-------|-------|-------------|
| Desert | pale sand with bars of reddish brown | their machine or weapon, dunes, a pale hazy sky |
| Jungle | foliage green: on pale khaki big soft clouds of green with darker hearts and brownish olive shadows, sprayed rather than printed, no hard edge and no reddish brown (owner, 2026-12-31, with a reference picture) | the same machines in dark olive with mud on them, giant wet leaves, mist and thin rain |
| Steppe | dry land: big soft clouds of cream sand, stone grey-brown, dull olive and a little umber, fading into each other without a line (owner, 2026-12-31, with a reference picture) | the same machines dusty in a flat plain of straw, a slate-grey sky with far smoke |

In the jungle everybody is damp and a little muddy, and some wear the cloth as a cape, a hood or a jungle hat as well.
Whoever stands behind the speaker wears the same cloth, too, at half its size and darker.

## What they say
`topicOf(match, selection)` (pure) finds who answers and about what: the kind; a group (`mixed`); a building still going up
(`site`); one without power (`dark`); a unit below `HURT` = 40 % of its health now and then says so (`hurt`). Every
third line is the world's: the desert's cheerful, the jungle's no longer believing it (owner's darkening arc, doc 228) —
one pool for the troops, one for the staff. Everybody begins with a line of their own, a different one each match. A new
world brings two new pools; without its own it uses the one before. Lines are at most 60 characters, so two short rows
hold them in both languages.

## When
- Picked or ordered: the voice's babble comes at once, as before (doc 233).
- The written answer with the face: somebody **new** answers at once (after `HANDOVER` = 0.8 s), the **same** person
  again at the earliest after `BARK_EVERY` = 8 s, so ordering an army about does not turn into chatter.
- The mission's radio goes first: while Brennan or Ortega talks nobody else does, and a face on screen gives way.
- Nothing during the replay of a saved mission, under a menu or after the end. It only listens: nothing touches the
  simulation.

## The look
Bottom left above the panel, where the mission radio sits: the portrait (120 × 144 units, one per pixel of its grid) in
its colours in the pixel frame, a slim text box beside it with the name on its edge, as wide as its text. The mouth
follows the text, the eyes blink (doc 33's frames). Brennan's and Ortega's radio stays green, so the story and the
troops are told apart at a glance.

## The pictures
- "Top Gun field crew: photo → pixel → talk → blink" (ComfyUI): an invented person as a photo, turned into the pixel
  portrait by the presets' edit (doc 33), and from that the open mouth and the closed eyes. The photo stage is never saved
  into the repo.
- `dev/crew-desert.py` first takes the green out of the desert strips (the model puts it into any camouflage), tames
  bright yellow and smooths away name tapes with letters.
- Everybody wears the same cloth: the pixel edit gets `tg_desert_camo.png` (a 48 × 48 swatch in the colours of Nico's
  jacket) as a second reference. Headgear and scarves may differ, the uniform may not (owner, 2026-12-30).
- Whoever wears a helmet wears one of the same modern family: an angular composite shell in sand, side rails, a small
  sensor or a pushed-up visor, scratched and dusty (owner, 2026-12-30: *"etwas moderner/futuristischer, aber immer noch
  passend im Stil"*). No old steel helmets, not in the background either.
- `dev/pixel-grid.py` redraws all three pictures on 120 × 144 square pixels, so they read as pixel art and not as
  photos.
- `dev/crew-faces.py` cuts the run's strip (base | talk | blink), makes the 64-colour base and keeps only the mouth's
  and the eyes' change (`face-frames.py`).
- The photo's prompt and seed stay the same for every world; the pixel edit dresses the person and sets the background.
- **The jungle's cloth is laid on by a script**, because the model invents another pattern for every jacket. Its workflow
  ("Top Gun field crew, jungle: …") paints the uniforms plain violet, which nothing else in the picture is;
  `dev/jungle-cloth.py` draws the cloth and `dev/crew-cloth.py` puts it where the violet is, anew on every panel between
  the seams, with the folds' light and shade kept. The steppe's comes from `dev/steppe-cloth.py`. New worlds go the same way: only the cloth's colours change.
- `src/assets/portraits/field/<world>/<who>{,-talk,-blink}.png` (`field/<who>` for the two indoors), 240 × 288, at most
  64 colours. Only the current world's load: when a match starts (the bases) and when somebody first speaks (the rest),
  not at the game's start.

## Test plan
- `rts-barks.test.ts`: every kind and every building of the commander's has somebody with lines in both languages, the
  enemy never answers; a group, a site, a dark building, a hurt unit; every third line is the world's and all come round;
  a new voice answers at once, the same one waits; no line is longer than 60.
- `avatar-style.test.ts`: a base, a talk and a blink frame for each of the crew, in the contract's format.
- In the browser: HQ, units, defences, a group, the mission radio cutting in, DE and EN, 1024 × 768.
