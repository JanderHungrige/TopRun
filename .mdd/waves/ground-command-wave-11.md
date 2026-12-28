---
id: ground-command-wave-11
title: "Wave 11: The COMMAND campaign, world 1"
initiative: ground-command
initiative_version: 11
status: complete
depends_on: ground-command-wave-10
demo_state: "From the home base a COMMAND door opens the campaign map of its own; world 1 (the desert) shows six missions on a path, worlds 2–5 locked; the first visit plays the opening (the admiral, then Major Brennan) and asks for the difficulty, which the pause menu can change later; each mission has a briefing with its objectives, starts on its own map with only what has been unlocked so far, tells its objectives and radio lines (Brennan, Captain Ortega in a defence) while it runs, and ends in a debrief with up to three stars; the player picks a camo scheme (three open, four unlocked by stars); leaving a mission saves it and CONTINUE picks it up where it was; on the iPad a long press opens a big radial order menu while time slows; the commander bot wins every mission on Easy and Normal inside its time band; the campaign is live on the site."
created: 2026-12-28
hash: a7b8cb1a
---

# Wave 11: The COMMAND campaign, world 1

## Demo-State
On the live site (and the dev server before the merge):
- **The door:** the home base has a COMMAND door on every base look; it opens the COMMAND campaign map. No flying map
  needs to be done first; progress is per pilot.
- **The campaign map:** world 1, the desert, with six missions on a path (each opens when the one before is won);
  worlds 2–5 (jungle, steppe, winter, city) shown locked, "coming later". A briefing panel shows Major Brennan, the
  mission's story, its objectives and bonus objectives, the best stars, and LAUNCH (or CONTINUE for a mission left
  half-way). A camo picker shows the seven schemes: three open, four unlocked by stars.
- **The opening:** the first visit plays a short opening (the admiral hands the pilot a ground command, then Brennan),
  then asks for the difficulty (Easy, Normal, Hard, Brutal) — kept per pilot and changeable in the pause menu.
- **Six missions** (owner: the Warpacks in 1–4, the Stewards in 5–6; the Swarm is kept for the jungle):
  1. *Boots in the Sand* — the tutorial: a generator, a barracks, three rifle squads, then a sleepy scavenger camp.
  2. *Hold the Line* — the tower-defence mission: walls, sandbags, MG nests and a bunker against timed Warpack waves.
  3. *Black Gold* — fuel: pumps on the vents, the depot, tanks and the ambulance against a Warpack camp.
  4. *The Ringleader* — the full Warpack brain on the dunes: armoury, lab, rockets, artillery, flak.
  5. *The Glass Desert* — first contact with the Stewards: the scout buggy and its flare, snipers, the spires.
  6. *The Gate* — the finale on the salt pan: the Stomper, gunships, the full Steward brain with its renewal gate.
- **In a mission:** an objectives list (ticked as they are met), radio lines on triggers (Brennan; Captain Ortega in a
  defence), only the buildings and units unlocked so far (a new one marked NEW), the pause menu with RESUME, RESTART,
  QUIT to the campaign map and the difficulty; the debrief shows the result, the objectives and up to three stars
  (one for the win, one for each of two bonus objectives) and offers the next mission.
- **Continue:** leaving a mission (QUIT, the home button, closing the tab) saves it; CONTINUE replays it to where it
  was, with a progress bar.
- **Touch for children:** a long press on the ground opens a big radial order menu (move, attack here, stop, retreat,
  whole army) while time runs at a quarter; a double tap still selects every unit of a kind.
- **Balance:** the commander bot wins every mission on Easy and Normal inside its time band; Hard and Brutal stay hard.

*(This wave is not complete until this can be manually demonstrated.)*

Owner (2026-12-28, question round): enemies *"Rotten 1–4, Aufseher 5–6"*; the officers *"Brennan und Ortega"* (the
existing ground-base major and outpost captain, the admiral opens); saving in a mission *"Ja, automatisch"*; camo
*"Mit Sternen freischalten"* (three open, four by stars).

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-missions (the mission table and rules in the simulation: map, family, start, unlocks, how the enemy is tamed, objectives, bonus objectives, stars) | 173-rts-missions | complete | — |
| 2 | rts-campaign-maps (the new maps of missions 1, 2, 3 and 5; 4 on the dunes, 6 on the salt pan) | 174-rts-campaign-maps | complete | rts-missions |
| 3 | rts-command-save (the pilot's COMMAND progress: difficulty, camo, stars, the opening seen, a mission in progress as a seed and a command log; resume by replay) | 175-rts-command-save | complete | rts-missions |
| 4 | rts-mission-scene (the match as a mission: objectives list, radio lines, unlocks shown, pause menu with QUIT, autosave, the debrief) | 176-rts-mission-scene | complete | rts-command-save |
| 5 | rts-command-map (the door in the home base, the campaign map, briefings, the opening, difficulty, the camo picker, the lazy-loaded chunk) | 177-rts-command-map | complete | rts-mission-scene |
| 6 | rts-touch-radial (the long-press radial order menu with slowed time, bigger targets) | 178-rts-touch-radial | complete | rts-mission-scene |
| 7 | rts-campaign-balance (the bot plays every mission on four difficulties; time bands; the live check) | 179-rts-campaign-balance | complete | rts-command-map |

## Open Research
- **Resume by replay:** the simulation is deterministic and every player change goes through `issue()` (checked:
  no `Math.random` or clock in `src/game/rts/`, the scene changes the match only through `order()`); the enemy brains
  keep state in closures, so a snapshot would miss it — a seed and a command log replayed from tick 0 rebuild both.
  Measured: 0.13–0.20 ms a tick on the Mac (a bot match against the Warpacks, 46–51 units), so 30 minutes (36 000
  ticks) replay in under 10 s on the Mac; the iPad does it in slices with a progress bar.
- **Taming the enemy per mission:** every family brain takes its parameters through a getter (`enemyBrain`), so a
  mission tunes the difficulty table it is played on (no first wave in the tutorial, early timed waves in the defence,
  a capped renown or ascension) without new AI code.
- **Unlocks:** the simulation refuses a kind with `missing()` (`'locked'`); a mission adds its own ban list to that
  check, so the commander bot and the panel both follow it.
- **Stars and the flying campaign:** COMMAND stars stay apart from the flying progress (`save.progress` keeps only
  flying ids, feeds the ladder and medals); they unlock camo schemes only.
