---
id: ground-command-wave-9
title: "Wave 9: The Stewards, the high-tech enemy family"
initiative: ground-command
initiative_version: 9
status: complete
depends_on: ground-command-wave-8
demo_state: "In the dev match on the salt pan (?lab=rts-match&map=saltpan) the Stewards (Aufseher) hold the east: few tall violet-black beings with magenta veins and a floating ring, rendered in Blender. Their beacon and shield spires spread a glowing magenta ground that pays their light and on which they build; the commander's shells and rockets burn it out and it withers when its source falls. Every Steward unit and building has a shield that soaks hits first and comes back after a few calm seconds, faster on their ground and by a spire. Callers open rifts through which new and waiting units step to the front; killing the caller or the rift closes it. The renewal gate brings fallen Stewards back after a while until it is destroyed. The steward brain plays on Easy, Normal, Hard and Brutal to the same targets as the other families, and the counter matrix shows the new pairs inside their bands. The desert map still plays the Warpacks and &family=swarm the Swarm."
created: 2026-12-28
hash: 4e4e2fc0
---

# Wave 9: The Stewards, the high-tech enemy family

## Demo-State
In the dev match on the salt pan (`?lab=rts-match&map=saltpan`):
- **The Stewards** (*Aufseher*) hold the east: few, tall, violet-black beings with magenta veins and a floating ring
  over each, rendered in Blender.
- **The glowing ground:** their beacon and shield spires spread a magenta ground that pays their light and on which
  they build. The commander's shells and rockets burn it out; it withers when its source falls.
- **Shields:** every Steward unit and building has a shield that soaks hits first and comes back after a few calm
  seconds — faster on their ground and next to a spire.
- **Rifts:** callers open rifts through which new and waiting units step to the front; killing the caller or the rift
  closes it.
- **The renewal gate** brings fallen Stewards back after a while — until it is destroyed.
- **Balance:** the steward brain plays on Easy, Normal, Hard and Brutal to the same targets as the other families;
  the counter matrix shows the new pairs inside their bands.
- The desert map still plays the Warpacks, `&family=swarm` the Swarm.

*(This wave is not complete until this can be manually demonstrated.)*

Demonstrated 2026-12-28 in the dev match on the salt pan: the Stewards' base on its glowing ground, a fight with
shield flashes, a rift and a renewal gate with pods (doc 166, Built); the bot balance is in doc 164's Final table.

Owner (2026-12-28): the family is called *"Aufseher / Stewards"*, wears *"violett-schwarz, Magenta"*, and its ground
is burnt out by *"Explosionen und Feuer"* (no new commander unit).

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-stewards (the family: six units, five buildings, ascension; light as its second resource) | 160-rts-stewards | complete | — |
| 2 | rts-shields (shield pools that soak hits first, calm regeneration, faster on glow and by a spire) | 161-rts-shields | complete | rts-stewards |
| 3 | rts-glow (the glowing ground: spread, withering, building on it, light income, burnt by explosions) | 162-rts-glow | complete | rts-stewards |
| 4 | rts-rifts-renewal (callers' rifts for reinforcements; the renewal gate bringing the fallen back) | 163-rts-rifts-renewal | complete | rts-shields |
| 5 | rts-maps (a map table; the salt pan as the Stewards' test map; the map picks its family) | 165-rts-maps | complete | rts-stewards |
| 6 | rts-steward-ai (steward brain, four difficulties, fight-lab counters, bot balance) | 164-rts-steward-ai | complete | rts-glow, rts-rifts-renewal, rts-maps |
| 7 | rts-steward-art (Blender set, glow look, beams, shield shimmer, rift and renewal sounds) | 166-rts-steward-art | complete | rts-glow, rts-rifts-renewal |

## Open Research
- How fast the glow spreads and how much light a cell pays: start values in doc 162, settled by the bot playtests
  (the Stewards should be weak before minute 6 and strong after minute 12, report: *"die Aufseher spät stark"*).
- Whether shields should take armour (they do not in this wave: a rifle's small calibre hurts a shield fully).
- Whether teleporting idle units through a rift is too strong; the rift's life and the caller's cooldown are the
  levers.
- A Steward–Warpack alliance (the report's shield aura on nearby packs) needs two families on one map: not in this
  wave (owner: one family per map).
