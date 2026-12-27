---
id: ground-command-wave-3
title: "Wave 3: Hold the base - supply and power, defences, alien gliders, repairs and battle marks"
initiative: ground-command
initiative_version: 4
status: complete
depends_on: ground-command-wave-2
demo_state: "In the dev match (?lab=rts-match) the commander needs quarters for supply and generators for power (too little power slows training and switches the towers off); engineers build fences, walls, sandbags and trenches as lines, MG nests, bunkers that riflemen enter, cannon towers and flak, and repair what is damaged; the hive's waves grow and bring gliders that fly over walls, and aliens that find the base walled in break through the wall; shells leave craters and burnt buildings scorch marks. A headless test shows a base with defences holding out far longer than one without."
created: 2026-12-27
hash: 51ea74a1
---

# Wave 3: Hold the base - supply and power, defences, alien gliders, repairs and battle marks

## Demo-State
In the dev match (`?lab=rts-match`) the commander needs quarters for supply and generators for power (too little power
slows training and switches the towers off); engineers build fences, walls, sandbags and trenches as lines, MG nests,
bunkers that riflemen enter, cannon towers and flak, and repair what is damaged; the hive's waves grow and bring
gliders that fly over walls, and aliens that find the base walled in break through the wall; shells leave craters and
burnt buildings scorch marks. A headless test shows a base with defences holding out far longer than one without.
*(This wave is not complete until this can be manually demonstrated.)*

The owner's wish from the start: *"Ich will dazu noch ein bisschen Element Tower Defence … bei dem man sein Lager
verteidigen muss (Türme, Zäune, Mauern, Sandsackverschläge, Schützengräben, Flugabwehr, MG-Stellungen, Bunker …)"*,
and *"Techtree mit Forschung, Energie"*. Owner (2026-12-27, after wave 2): *"Mach gerne weiter."* Still mechanics
before looks: everything new is drawn in code as a stand-in.

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-supply-power (supply for units from the HQ and quarters; power made by the HQ and generators and drawn by buildings; short power slows training and switches towers off) | 128-rts-supply-power | complete | — |
| 2 | rts-defences (fences, walls, sandbags and trenches built as lines; cover; MG nests, cannon towers, flak; bunkers to garrison; engineers repair; aliens break through walls that shut them out) | 129-rts-defences | complete | rts-supply-power |
| 3 | rts-air (alien gliders that fly over walls and rocks; weapons that hit ground, air or both) | 130-rts-air | complete | rts-defences |
| 4 | rts-hold-the-base (the hive's growing waves with gliders, the bot commander building supply, power and defences, a headless hold-out test and the balance numbers) | 131-rts-hold-the-base | complete | rts-air |
| 5 | rts-battle-marks (craters and scorch marks, wear from age and battles, the scene's new menus, line placement, bunker and repair taps, stand-ins for the new buildings and the glider) | 132-rts-battle-marks | complete | rts-defences |

## Open Research
- Gates: one grid serves both sides, so a gate cannot be open for one side only. Until pathing per side exists
  (wave 5), a gap in the wall is the gate.
- How much a wall ring delays a wave, and what defences cost against what an army costs: measured in doc 131 — a
  base with defences and no army held all 40 minutes on Normal, one without fell at 5.8; the hive does not yet
  escalate, which research (wave 4) and difficulties (wave 5) must change.
