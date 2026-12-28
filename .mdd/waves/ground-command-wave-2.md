---
id: ground-command-wave-2
title: "Wave 2: A playable match - economy, building, units, combat and an alien hive"
initiative: ground-command
initiative_version: 4
status: complete
depends_on: ground-command-wave-1
demo_state: "On the dev server (iPad over Wi-Fi) a match opens on one desert map: engineers mine minerals and build generators, a barracks and a vehicle depot; riflemen and light tanks are trained; units are selected by tap or box and sent to move or attack-move; they fight with weapons and armour and die; an alien hive mines, grows warriors and spitters and attacks in waves; destroying the hive wins, losing the HQ loses. A headless bot match (a scripted commander against the hive AI) plays a whole game to its end in a unit test, the same every run."
created: 2026-12-27
hash: cdfcc328
---

# Wave 2: A playable match - economy, building, units, combat and an alien hive

## Demo-State
On the dev server (iPad over Wi-Fi) a match opens on one desert map: engineers mine minerals and build generators, a
barracks and a vehicle depot; riflemen and light tanks are trained; units are selected by tap or box and sent to move
or attack-move; they fight with weapons and armour and die; an alien hive mines, grows warriors and spitters and
attacks in waves; destroying the hive wins, losing the HQ loses. A headless bot match (a scripted commander against
the hive AI) plays a whole game to its end in a unit test, the same every run.
*(This wave is not complete until this can be manually demonstrated.)*

Owner (2026-12-27): *"Das Wichtigste ist ja erstmal das Grundspiel, die Mechanik, Balance … Optik machen wir
später"*, then *"Spielbare Partie zuerst"*. So this wave is about rules, not pictures: the light tank and the HQ use
their Blender sprites, everything else is drawn in code as a clear stand-in (wave 6 renders it).

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-match-core (the pure 20 Hz match: map, entities, players, commands, movement on flow fields with formation, minerals and mining, placing and constructing buildings, production queues, supply, win and loss; seeded and deterministic) | 123-rts-match-core | complete | — |
| 2 | rts-combat (weapons, armour, damage, targeting and retaliation, attack-move, stop, deaths; unit and building stats in one table) | 124-rts-combat | complete | rts-match-core |
| 3 | rts-hive-ai (the alien side: hive, brood nests, drones that mine, warriors and spitters; an AI that grows, builds and attacks in waves) | 125-rts-hive-ai | complete | rts-combat |
| 4 | rts-bot-match (a scripted human commander; a headless match of commander against hive that must finish; the first balance numbers and how long a match lasts) | 126-rts-bot-match | complete | rts-hive-ai |
| 5 | rts-match-scene (the playable dev scene: camera and touch from the look test, tap and box select, move and attack-move, build and train buttons, minerals and supply, stand-in art, win and loss screens) | 127-rts-match-scene | complete | rts-combat |

## Open Research
- Box select on a touch screen without losing one-finger pan: a long press (0.35 s) and then a drag draws the box, a
  quick drag pans (doc 127); checked in the browser with pointer events, the owner's iPad playtest is still open.
- Match length with the first numbers: the steady bot wins on Normal in 7–10 minutes (doc 126), short of the 12–20
  minute target; the target moves to waves 3–5 (defences, research and difficulties make matches longer).

## Status (2026-12-27)
All five features are built and tested (whole suite green, build clean). The owner saw the screenshots and the
report and said: "Mach gerne weiter. Commit und push wie es für die Entwicklung am besten ist." — the wave is
complete and the work goes on with wave 3; feedback from playing on the iPad flows into the next waves.
