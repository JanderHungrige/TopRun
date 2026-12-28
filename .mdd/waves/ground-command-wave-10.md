---
id: ground-command-wave-10
title: "Wave 10: New roles for the commander"
initiative: ground-command
initiative_version: 10
status: complete
depends_on: ground-command-wave-9
demo_state: "In the dev match (desert, salt pan and &family=swarm) the commander mines with mining crawlers and builds and repairs with pioneer teams; medic teams and the ambulance heal wounded squads and bring fallen figures back bit by bit; the scout buggy fires a flare that lights up a patch of fog for a few seconds, and the sniper team vanishes while it stands still and picks off infantry from far away; artillery only fires at what its side sees, so a spotter has to look for it; the Stomper, a slow, heavily armoured walker with an autocannon and rocket pods that also hit fliers, steps over sandbags and trenches. Every new unit has Blender art and a portrait, the counter matrix shows the new pairs inside their bands, and the commander bot still meets the difficulty targets against all three families."
created: 2026-12-28
hash: 852339dc
---

# Wave 10: New roles for the commander

## Demo-State
In the dev match (`?lab=rts-match`, the desert; `&map=saltpan`; `&family=swarm`):
- **Mining crawler** (*Abbauraupe*): a tracked hauler mines minerals and pumps fuel, more per trip than the old
  engineer; it cannot build or fight.
- **Pioneer team** (*Pioniertrupp*, three figures): builds, repairs buildings **and vehicles**, mends what is damaged
  nearby on its own while idle; it does not mine.
- **Medic team** (*Sanitätstrupp*, two figures, barracks) and **ambulance** (*Sanka*, depot): heal wounded infantry
  near them and bring fallen figures back bit by bit; unarmed.
- **Scout buggy** (*Späh-Buggy*, depot): fast, sees far, a light MG; every 30 s a **flare** lights up a patch of fog for
  a few seconds.
- **Sniper team** (*Scharfschützentrupp*, two figures, barracks): hidden while it stands still and has not fired for a
  moment (an enemy right next to it finds it), sees far, a long, heavy shot against infantry.
- **Artillery needs sight:** long guns only fire at what their side sees, buildings included — a spotter (buggy,
  sniper, flare) has to look for them; the minimum range stays.
- **Stomper** (*Stampfer*, depot, late and dear): slow, heavily armoured walker; an autocannon against vehicles and
  rocket pods that also hit fliers; it steps over sandbags and trenches.
- Every new unit has Blender art and a portrait; the counter matrix shows the new pairs inside their bands; the
  commander bot plays the new roles and still meets the difficulty targets against the Swarm, the Warpacks and the
  Stewards.

*(This wave is not complete until this can be manually demonstrated.)*

Owner (2026-12-28, question round): mech *"Schwerer Allrounder"*; recon *"1 und drei"* (the scout buggy with its flare
**and** the sniper-spotter team); medics *"1 und 2"* (the medic team on foot **and** the ambulance); the walker's name
*"Stampfer / Stomper"* (not "MechWarrior", a trademark).

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-crawler-pioneers (the worker split: mining crawler gathers, pioneer team builds and repairs, vehicles too) | 167-rts-crawler-pioneers | complete | — |
| 2 | rts-medics (medic team and ambulance: healing, figures coming back, unarmed units) | 168-rts-medics | complete | rts-crawler-pioneers |
| 3 | rts-recon (scout buggy and its flare, sniper team and its camouflage, long guns need sight) | 169-rts-recon | complete | rts-medics |
| 4 | rts-stomper (the heavy walker: two guns, striding over low cover) | 170-rts-stomper | complete | rts-recon |
| 5 | rts-roles-balance (counters, the commander bot's new roles, difficulty targets re-checked) | 172-rts-roles-balance | complete | rts-stomper |
| 6 | rts-roles-art (Blender art and portraits for the new units, the flare and healing effects, sounds) | 171-rts-roles-art | complete | rts-stomper |

## Open Research (answered)
- **Crawler haul and cost:** 50 minerals, 14 s, hauls 2 (twice an engineer's load and mining time); pioneers 75
  minerals, 18 s. The steady bot keeps 14 crawlers: 11 mine 630 minerals a minute and 16 mine 810, against 715 for
  wave 9's 16 engineers (doc 167).
- **Healing rate:** a medic team 6 hp/s by its figures alive, the ambulance 10; a squad short of figures heals at half
  the rate (`FALLEN_RATE` 0.5), so reinforcing stays worth it (doc 168).
- **A detector for the sniper's camouflage:** not needed in this wave — an enemy unit or building within 3 cells finds
  it, and firing gives it away (doc 169).
- **New in the playtests:** the roles made the steady bot too strong on Hard and Brutal, so the enemy mines more there
  (Hard ×1.15 / 1.2 / 1.02, Brutal ×1.6 / 1.45 / 1.25 for Swarm / Warpacks / Stewards; doc 172). The new vehicles
  have no wear levels: the 12 MB download budget (doc 171).
