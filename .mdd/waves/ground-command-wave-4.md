---
id: ground-command-wave-4
title: "Wave 4: Research and the tech tree - fuel, armoury and lab, new units, alien tiers"
initiative: ground-command
initiative_version: 4
status: complete
depends_on: ground-command-wave-3
demo_state: "In the dev match (?lab=rts-match) engineers build a pump on a fuel vent and carry fuel home; the BUILD menu shows what is still locked and what it needs; the armoury researches weapons and armour in three levels, the lab ballistics and fusion cells; rocket troopers, mobile artillery and gunships join the army as their buildings stand; the hive evolves twice, bringing brutes and gliders, then bombards that outrange the towers. Headless tests show the steady bot still winning most matches and a base that only builds defences falling once the hive reaches its third tier."
created: 2026-12-27
hash: e8132058
---

# Wave 4: Research and the tech tree - fuel, armoury and lab, new units, alien tiers

## Demo-State
In the dev match (`?lab=rts-match`) engineers build a pump on a fuel vent and carry fuel home; the BUILD menu shows
what is still locked and what it needs; the armoury researches weapons and armour in three levels, the lab ballistics
and fusion cells; rocket troopers, mobile artillery and gunships join the army as their buildings stand; the hive
evolves twice, bringing brutes and gliders, then bombards that outrange the towers. Headless tests show the steady bot
still winning most matches and a base that only builds defences falling once the hive reaches its third tier.
*(This wave is not complete until this can be manually demonstrated.)*

The owner's wish from the start: *"Techtree mit Forschung, Energie, … immer mal wieder neue Einheiten. Wie gesagt,
orientiere dich an StarCraft."* Owner (2026-12-27, after wave 3): *"Super. Weitermachen."* Still mechanics before
looks: everything new is drawn in code as a stand-in. Wave 3 left one balance gap open (doc 131): a base that only
builds defences held all 40 minutes because the hive never grew stronger; the alien tiers close it.

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-fuel (a second resource from fuel vents: the commander's pump, the hive's tap, workers carry fuel home; prices in minerals and fuel) | 133-rts-fuel | complete | — |
| 2 | rts-tech-tree (what each building, unit and research needs; the armoury's weapon and armour levels, the lab's ballistics and fusion cells; research runs in a building like training) | 134-rts-tech-tree | complete | rts-fuel |
| 3 | rts-new-units (rocket troopers, mobile artillery with a minimum range, gunships that fly and hit the ground; "large" targets) | 135-rts-new-units | complete | rts-tech-tree |
| 4 | rts-alien-tiers (the hive evolves twice: carapace armour, gliders and brutes at tier 2, bombards at tier 3; the hive brain taps fuel and evolves) | 136-rts-alien-tiers | complete | rts-new-units |
| 5 | rts-tech-balance (the bot commander pumps fuel, researches and trains the new units; measured matches; the turtle now falls) | 137-rts-tech-balance | complete | rts-alien-tiers |
| 6 | rts-tech-scene (FUEL in the top bar, vents and pumps, locked buttons with what they need, research buttons and progress, stand-ins for the new buildings and units) | 138-rts-tech-scene | complete | rts-tech-tree |

## Open Research
- Does the hive need a second resource of its own? Decided: no — both sides pump the same fuel (the hive with a tap
  a drone becomes), so maps stay symmetric and one economy rule serves both.
- How strong bombards may be: they must break a base that only builds towers, but not a base with an army; measured
  in doc 137 — the turtle (towers, no army) now falls at 16–18 minutes after the hive's second evolution, the steady
  bot (army plus research) won all nine seeds in 10.6–16.4 minutes.
- Fog of war is wave 5's: until then artillery and bombards can aim at anything in range.
