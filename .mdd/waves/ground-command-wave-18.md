---
id: ground-command-wave-18
title: "Wave 18: The Swarm at 17 units — eleven new creatures, their brain use, art and balance"
initiative: ground-command
initiative_version: 18
status: complete
depends_on: ground-command-wave-17
demo_state: "In a skirmish against the Swarm the family fields seventeen kinds: bursters that run in and burst, quills that shoot fliers, delvers that hide in the sand, spinners whose webs hold tanks, nurses that heal the brood, borers against armour and the maw that feeds on what it bites; feelers that find hidden units, thorns that hunt fliers, bearers that carry the brood over cliffs and drifters that drip acid on the base; all eleven Blender-rendered with portraits, shots and sounds; the counter matrix and the bands hold; all of it is live."
created: 2026-12-29
hash: 84737709
---

# Wave 18: The Swarm at 17 units

## Demo-State
On the live site (and the dev server before the merge), in a skirmish against the Swarm on Normal:
- The nest grows **bursters** and **quills** from the start; after evolution 1 **spinners**, **nurses**, **borers**,
  **feelers**, **thorns** and **bearers**; after evolution 2 **delvers**, **drifters** and the **maw** — each when the
  brain has a reason (doc 211).
- Bursters run into rifle squads and burst; quills and thorns open up on a gunship; delvers sink into the sand on the
  way and ambush; a spinner's web holds a tank at half speed; nurses follow the brood and heal it; borers eat through
  armour; a feeler gives the commander's hidden snipers away; a bearer sets warriors down behind the walls; drifters
  drip acid on the base; the maw feeds on what it bites.
- All eleven are Blender-rendered at 96 px a cell with portraits; their shots have effects, the blast a sound.
- The counter matrix holds the new pairs; the difficulty bands still hold.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| Seven on the ground: burster, quill, delver (hides), spinner (snare), nurse (heals), borer, maw (feeds) | 209-rts-swarm-brood-2 | 125, 136, 155, 168, 169, 199 | complete |
| Four fliers: feeler (detects), thorn, bearer (carries), drifter | 210-rts-swarm-wings-2 | 125, 136, 193, 205 | complete |
| The hive brain uses them: mix, support | 211-rts-swarm-brain-2 | 125, 136, 141, 201, 206 | complete |
| Art: eleven creatures, portraits, shots, sound, the kit's cones put right | 212-rts-swarm-art-2 | 150, 207 | complete |
| Counters and bands | 213-rts-swarm-balance-2 | 153, 141 | complete |

## Order
209 → 210 (rules and tests) → 213 (counters in the lab) → 211 (the brain, then the bands by bot playtests) → 212 (art,
rendered in the background) → in-game check → live.

## Decisions (no question round: the owner's answers of 2026-12-29 cover it)
- Eleven units, designed here (*"Du entwirfst sie"*, *"Auch alle Gegner"*), at full detail, in skirmish (the Swarm
  has no world 1 missions); the wave goes live when every check is green (*"Ja, jede Welle live"*).
- Each fills a gap a StarCraft-sized roster has and the Swarm lacked (suicide runner, ground anti-air, ambusher,
  crowd control, healer, anti-armour, capital unit, detector, air superiority, transport, air-to-ground) and has an
  answer in the commander's army.
- Rules reused where they exist: the barrel runner's `once` (doc 155) on the burster, camo (doc 169) on the delver,
  the snare (doc 199) on the spinner, healing (doc 168) on the nurse, detection (doc 205) on the feeler, the lifter's
  rules (doc 193) on the bearer. New: the maw's `feeds`.
- No new Swarm building: the nest grows them, evolution gates them.
- Names and looks are this game's own (no Zerg, Tyranid, Starship Troopers or Alien terms or designs).

## Done (2026-12-29)
- **Rules** (docs 209, 210): the Swarm's seventeen moved into `swarm-kinds.ts`; the eleven are data on rules that
  exist plus one new: **feeding** (`feeds`, in `shoot`: the maw gets 30 % of the damage it deals back). A `once`
  weapon only prefers buildings when it is made for them (`vsBuilding`), so the burster goes for fighters.
- **Lab** (doc 213): the burster lost to rifles (2.22), the delver to everything and the borer to tanks — tuned to
  1.42 over rifles, 1.66 over rifles and 1.38 over tanks; 30 new counters, five settled as hard by the money test.
- **Brain** (doc 211): shares per difficulty (`mix`, none of the late ones on Easy), the anti-armour before the
  evolutions' big ones, the support kit's third use (nurses and feelers follow, bearers carry, delvers lie in wait).
  The difficulty bands held.
- **Art** (doc 212): eleven Blender models on the creature kit, sheets at 96 px (four with shadow sheets), seventeen
  portraits, five new shots, the blast's sound; the creature kit's cones put right and the six old creatures rendered
  again with it.
