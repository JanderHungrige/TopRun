---
id: ground-command-wave-8
title: "Wave 8: The Warpacks, the orc-like enemy family"
initiative: ground-command
initiative_version: 8
status: in_progress
depends_on: ground-command-wave-7
demo_state: "In the dev match (?lab=rts-match) the desert is held by the Warpacks (Rotten): ash-grey-brown scrap-armoured brutes rendered in Blender. Scavengers mine and loot scrap from heaps and battle wrecks; brawler packs and lobbers come in waves, from renown 1 with ringleaders, barrel runners that blast walls and scrap gliders, from renown 2 with scrap walkers. The war-cry meter in the HUD fills at the front and with kills; full, the packs storm (faster, harder hitting) with a roar; a fallen ringleader makes its packs break and flee. Wrecks lie where vehicles and buildings died and both sides gather from them. The pack brain plays on Easy, Normal, Hard and Brutal to the same targets as the Swarm, and the counter matrix shows the new pairs inside their bands. &family=swarm still plays the Swarm."
created: 2026-12-28
hash: 60dff3ea
---

# Wave 8: The Warpacks, the orc-like enemy family

## Demo-State
In the dev match (`?lab=rts-match`):
- **The desert is held by the Warpacks** (*Rotten*): ash-grey-brown, scrap-armoured brutes, rendered in Blender.
- **Economy:** scavengers mine minerals and loot scrap from heaps and battle wrecks; engineers can salvage the same
  wrecks for minerals.
- **Army:** brawler packs and lobbers come in waves; from renown 1 also ringleaders, barrel runners that blast walls
  and scrap gliders; from renown 2 scrap walkers.
- **War cry:** a meter in the HUD fills at the front and with kills. Full, the packs storm — faster, harder hitting,
  with a roar. A fallen ringleader makes its packs break and flee.
- **Balance:** the pack brain plays on Easy, Normal, Hard and Brutal to the same targets as the Swarm; the counter
  matrix shows the new pairs inside their bands.
- `&family=swarm` still plays the Swarm.

*(This wave is not complete until this can be manually demonstrated.)*

Owner (2026-12-28): the family is called *"Rotten / Warpacks"*, looks *"aschgrau-braun"*, gets *"ja, ein
Schrottgleiter"* as its flier, and the Swarm is *"als dritte Familie behalten"*.

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-enemy-families (one family per match; main building, worker, builds and brain by family; the Swarm kept) | 154-rts-enemy-families | complete | — |
| 2 | rts-warpacks (seven units, three buildings, renown; barrel runner's blast; faster ranks) | 155-rts-warpacks | complete | rts-enemy-families |
| 3 | rts-wrecks (battle wrecks and scrap heaps; scavs loot scrap, engineers salvage minerals) | 157-rts-wrecks | complete | rts-warpacks |
| 4 | rts-war-cry (meter, storm, ringleader aura and break, HUD telegraph) | 156-rts-war-cry | complete | rts-warpacks |
| 5 | rts-warpack-ai (pack brain, four difficulties, fight-lab counters, bot balance) | 158-rts-warpack-ai | complete | rts-wrecks, rts-war-cry |
| 6 | rts-warpack-art (Blender set, wrecks, meter look, roar and blast sounds) | 159-rts-warpack-art | in_progress | rts-warpacks |

## Open Research
- Whether brawlers beat riflemen in the open by a soft counter or stay even: settled in the fight lab.
- How often the storm should come: start with the meter's rates in doc 156, settled by the bot playtests (a storm
  every 3–5 minutes in a Normal match feels right).
- Whether Warpack squads reinforce (the brain does not in this wave).
- Idle packs scuffling at home when the meter is full (cosmetic): later, if there is time.
