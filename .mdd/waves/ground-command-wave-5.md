---
id: ground-command-wave-5
title: "Wave 5: The alien AI by difficulty, fog of war, minimap, control groups and hotkeys, gates"
initiative: ground-command
initiative_version: 5
status: complete
depends_on: ground-command-wave-4
demo_state: "In the dev match (?lab=rts-match) the player picks Easy, Normal, Hard or Brutal before the match and can change it in the MENU; the map starts black, units and buildings uncover it, enemies in the fog are hidden and enemy buildings stay as they were last seen; a minimap shows the map, the fog, both sides and the camera, and a tap on it moves the camera; units go into control groups (keys and a touch strip), every panel button has a hotkey; gates in a wall let the commander's units through and stop the aliens; the hive scouts, expands to a second hive and times its attacks, harder on each level. Headless bot matches measure match length and win rate per difficulty."
created: 2026-12-27
hash: 6fd0cff0
---

# Wave 5: The alien AI by difficulty, fog of war, minimap, control groups and hotkeys, gates

## Demo-State
In the dev match (`?lab=rts-match`) the player picks **Easy, Normal, Hard or Brutal** before the match starts and can
change it during the match in the MENU. The map starts dark: units and buildings uncover what they see, enemies in
the fog are hidden, enemy buildings stay as they were last seen. A **minimap** shows the map, the fog, both sides and
the camera's view; a tap on it moves the camera. Units go into **control groups** (keys 1–9, and a strip of group
buttons for touch), and every panel button has a **hotkey**. **Gates** in a wall let the commander's units through
and keep the aliens out. The hive **scouts**, **expands** to a second hive and **times its attacks** — more of each on
every level. Headless bot matches measure match length and win rate per difficulty.
*(This wave is not complete until this can be manually demonstrated.)*

Owner (2026-12-27, after wave 4): *"Mega. Mach einfach weiter."* The initiative's wave 5: *"The alien AI on Easy,
Normal, Hard and Brutal (scouts, expands, times its attacks); fog of war and a minimap; control groups and hotkeys;
balance by bot playtests (match length and win rate per difficulty)."* Gates were left open in wave 3 (doc 129: "until
pathing per side exists, a gap in the wall is the gate") and were promised to the owner for this wave.

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-fog (what each side sees and has explored, enemy buildings remembered as last seen, fighting only what is seen, artillery needs spotters) | 139-rts-fog | complete | — |
| 2 | rts-gates (paths per side; the gate: a wall segment the commander's units pass and the aliens must break) | 140-rts-gates | complete | — |
| 3 | rts-difficulty (Easy, Normal, Hard, Brutal hive tables; the hive scouts, expands to a second hive, times its attacks and raids with gliders; Brutal mines faster and sees through the fog) | 141-rts-difficulty | complete | rts-fog |
| 4 | rts-minimap (the map, fog, both sides, the camera's view and alerts in a corner; tap to move the camera, right-click to send units) | 142-rts-minimap | complete | rts-fog |
| 5 | rts-control (control groups by keys and a touch strip, a hotkey on every panel button, arrow keys pan, the MENU with difficulty, and the difficulty chooser at the start) | 143-rts-control | complete | rts-difficulty |
| 6 | rts-ai-balance (bot matches on every difficulty: win rate and match length measured and tuned) | 144-rts-ai-balance | complete | rts-difficulty |

## Open Research
- Line of sight: wave 5 has no high ground; sight is a circle. Ridges blocking sight can come with the worlds' maps.
- The bot commander does not scout: it stands in for a player who has, and knows where the hive's buildings are.
- Expanding for the commander (a second HQ at the field) works by the rules already; the bot does not do it yet.
- The hive's scout and raiders are left out of its waves, but a wave that breaks does not wait for them.
- Hard's first wave needs 10 aliens: smaller first waves made Hard easier than Normal for the steady bot (doc 144).
