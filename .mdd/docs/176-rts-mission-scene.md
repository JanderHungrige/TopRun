---
id: 176-rts-mission-scene
title: RTS Mission Scene - A Campaign Mission Played - Objectives, Radio, Unlocks in the Panel, Leave and Continue, the Debrief
edition: TopRun
depends_on: [173-rts-missions, 175-rts-command-save, 141-rts-difficulty, 143-rts-control]
relates: [177-rts-command-map, 179-rts-campaign-balance]
source_files:
  - src/scenes/rts/match-core.ts
  - src/scenes/rts/match-scene.ts
  - src/scenes/rts/mission-scene.ts
  - src/scenes/rts/mission-hud.ts
  - src/scenes/rts/mission-end.ts
  - src/scenes/rts/match-menu.ts
  - src/scenes/rts/match-session.ts
  - src/scenes/rts/match-panel.ts
  - src/scenes/rts/match-panel-tech.ts
  - src/game/rts/mission-cues.ts
  - src/game/rts/replay.ts
  - src/i18n/lines-command-en.ts
  - src/i18n/lines-command-de.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-types.ts
  - src/main.ts
routes: []
models: []
test_files:
  - tests/unit/rts-mission-cues.test.ts
  - tests/unit/rts-replay.test.ts
  - tests/unit/rts-missions.test.ts
  - tests/unit/rts-command-save.test.ts
data_flow: writes-existing
last_synced: 2026-12-31
status: complete
phase: 1
mdd_version: 11
tags: [rts, campaign, mission, objectives, radio, debrief, autosave, replay, ground-command]
path: RTS/Campaign/Mission Scene
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Mission Scene

## Purpose
The skirmish scene (docs 127–143) plays one match against a brain on a difficulty picked first. A campaign mission
(doc 173) plays the same match with more around it: the mission's start and unlocks, its objectives on screen, Major
Brennan and Captain Ortega on the radio, a pause menu that can leave the mission (it is saved and continues later,
doc 175), and a debrief with stars that leads on to the next mission.

## One core, two scenes
`MatchCore` (`match-core.ts`) holds what every match needs: the sheets, the shadows, the fog/glow/salt layers and the
minimap of a round, the fixed 20 Hz tick, sounds of events, footprints and Stomper steps, keys, taps, the camera and
the drawing of the world and HUD. Two scenes build on it:
- `MatchScene` (the skirmish, unchanged in play): the difficulty chooser first, MENU with RESTART, the end screen.
- `RtsMissionScene` (`mission-scene.ts`): a mission of the COMMAND campaign.

The core asks its scene for: one tick (`stepOnce`), the difficulty shown, the camo scheme, what a tap on the overlay or
the end screen does, and what to draw on top (objectives, radio, debrief).

## The mission scene
**Start.** The difficulty is the pilot's COMMAND difficulty (doc 175; Normal if none), the camo scheme theirs. A play of
this mission in the save is continued: the overlay *replay* shows a bar while `advanceReplay` runs slices of 100 ticks
for up to 40 ms a frame (so the bar moves smoothly on an iPad); then Brennan welcomes the player back. A log that
breaks the replay starts the mission afresh. Otherwise a new seed, an empty log, and Brennan's or Ortega's go line. The
camera starts on the HQ.

**Orders are logged.** The session's `log` hook (`match-session.ts`) passes every order through `tidy` (x and y to
1/100 of a cell, so the log stays short) and records it before it is issued — the logged order is the one played, so a
replay plays exactly the same. A difficulty change in the menu is logged too and counts for the par (doc 173).

**Won by goals.** A mission match (`byGoals`, doc 173) is not won when the enemy HQ falls — only when its goals are
met (`stepMission`); losing the own HQ still loses. The skirmish keeps the HQ rule.

**Saved.** The play (doc 175) goes into the save when the player leaves through the menu, when the window loses focus
or the tab is hidden (`onBlur`, the iPad's home button included — the match then waits behind the MENU), and every
60 s of match time. A difficulty picked in the MENU also becomes the pilot's COMMAND difficulty. RESTART drops it and
starts a new seed. A finished mission records its stars (`recordResult`) and drops the play.

**Objectives** (`mission-hud.ts`): a panel on the left under the control groups — the goals with a box or a tick and
their count (`2/3`, a hold as a clock), the bonuses below in a dimmer colour (a within-par as the minutes left, a
no-loss crossed out once broken). A tap on its header folds it to the header.

**Radio** (`mission-cues.ts`, pure): after each tick `dueCues` returns the cues now due that were not said yet (kept in
the run's `said`):

| Cue | When | Who |
|---|---|---|
| `go` | 1.5 s in | Ortega in a hold mission, else Brennan; a line per mission |
| `goal:i` | goal *i* met, while goals are left | Brennan |
| `contact` | an enemy unit within 14 cells of the HQ, the first time | Ortega |
| `hq` | the HQ under half its health | Ortega |
| `half` / `last` | a hold mission: half the time, then one minute left | Ortega |
| `ringleader` | a ringleader within 12 cells of a player unit | Ortega |
| `won` / `lost` | the end | Brennan |

Checked every 10 ticks except goals and the end. After a replay the cues already due are marked said without a word.
The lines are in `lines-command-en/de.ts` (nested in the steppe tables), spoken through one `SpeechBox` in the radio
style bottom-left above the panel.

**The panel** shows only kinds the mission allows (`banned`, doc 173): build menus, trains and researches leave the
rest out; a kind new in this mission (`Match.fresh`, from `newIn`) carries a gold NEW tag.

**The MENU** adds QUIT (save and back to the campaign map, doc 177) to the four difficulties, RESUME and RESTART.

**The debrief** (`mission-end.ts`) comes up 2.5 s after the end, so Brennan's last line on the radio is read over the
battlefield first (a tap skips the wait); the stars are recorded at once. It shows MISSION ACCOMPLISHED or MISSION FAILED, the mission's name, three stars (gold as
earned, the best so far shown when it is higher), the goals and bonuses ticked or crossed, the time against the par,
a camo scheme the new stars opened; NEXT MISSION (won, and a next one exists), RETRY and CAMPAIGN.

## Dev
`?lab=rts-mission&mission=c1m3` opens a mission directly in the dev build (the campaign map opens it in the game,
doc 177).

## Tests
- `rts-mission-cues.test.ts`: the go line by mission type, goal cues only while goals are left and once, contact and
  the HQ at half health once, hold cues at half time and one minute left, the ringleader near a player unit, the end
  cues, nothing said twice, the cue lines exist in both languages.
- `rts-replay.test.ts`: `tidy` rounds positions to 1/100 and leaves orders without a point alone; a scripted mission
  replays to the same checksum.
- `rts-missions.test.ts`: `fresh` holds the kinds new in the mission (none in mission 1 and the skirmish); a mission
  is won by its goals, not by the enemy HQ falling, and lost with its own HQ.
- `rts-command-save.test.ts`: `camoOpened` names the schemes a result opened, for the debrief.

## Since then
- 2026-12-31: The goals can be hidden and shown again with a tap (doc 257).
