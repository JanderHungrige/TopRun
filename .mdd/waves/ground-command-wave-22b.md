---
id: ground-command-wave-22b
title: "Wave 22b: The second full test — logic, balance, fun, units, progression and atmosphere, played, measured and improved"
initiative: ground-command
initiative_version: 22
status: complete
depends_on: ground-command-wave-22
demo_state: "On the live site units help each other and turn on whoever shoots them, a building site can be cancelled for its money, attacks beaten off are counted, the debrief names the unit of the battle and what was unlocked, skirmish records are kept, guns, troops and the worlds are heard with music of their own in the field and in a fight, a doctrine is picked for each mission with stars, and Hard is a level between Normal and Brutal in the campaign too."
created: 2026-12-29
hash: 548f955d
---

# Wave 22b: The second full test

The owner, 2026-12-29, before the steppe: *"erstmal folgendes auf Herz und Nieren testen und verbessern: die
Spiellogik, Balance, Spaßfaktor (Challenge vs. Erfolge), Einheiten, Spielprogression, Atmosphäre"*. An extra wave
between 22 and 23; the later waves keep their numbers.

## Demo-State
- A unit shot at turns on whoever shoots it, and idle units near it come to help, on both sides (doc 230).
- A building site cancelled gives its money back; the panel says what a unit is good and bad against, and what was met
  of the enemy (doc 231).
- "Attack beaten off — n enemies down"; the debrief with the unit of the battle, the enemy's losses and what is new;
  the skirmish's best times and its count of combinations won (doc 232).
- Rifles, guns, claws and tanks are heard, the troops answer, each world has its air, a calm and a fight song (doc 233).
- The DOCTRINE button on the campaign map: eight small advantages, one per mission, opened by stars (doc 234).
- An enemy bled dry storms once more and the game says so (doc 229).
- The report with the numbers before and after is doc 229.
- Live on the site.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| The report: method, findings, balance before and after | 229-rts-full-test-2 | 215, 216, 226 | complete |
| Combat sense: turning on the attacker, helping, fair starts | 230-rts-combat-sense | 124, 129, 139 | complete |
| Control clarity: cancelled sites, matchups on the panel, alarms | 231-rts-control-clarity | 127, 143, 153, 173 | complete |
| The field report: attacks beaten off, the debrief, records | 232-rts-field-report | 127, 152, 176, 190 | complete |
| Battlefield sound: guns, troops, the worlds' air, music for field and fight | 233-rts-battlefield-sound | 159, 176 | complete |
| Doctrines | 234-rts-doctrines | 173, 175, 177 | complete |

## Order
Test everything first (both bots on every map, family and level; the campaign; the unit audit; hand play in the
browser) → the report's findings → logic → clarity → rewards → sound → progression → balance on the new logic →
re-measure → live.

## Decisions (designed here under *"Bericht + Fixes direkt"* and *"Du entwirfst sie"*)
- The new worlds inherit all of it: a world wave sets its `soil`, its songs, its air and its troops' answers (doc 228).
- Balance follows the logic: better reflexes help a Swarm more than a player, so the enemies' numbers were eased and
  only then measured.
- A tower base is a fair way to hold, not a way to win: the match is decided when the enemy bleeds dry.
