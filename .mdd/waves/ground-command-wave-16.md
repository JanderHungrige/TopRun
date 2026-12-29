---
id: ground-command-wave-16
title: "Wave 16: The Warpacks at 18 units — eleven new orc-like units, their brain use, art and balance"
initiative: ground-command
initiative_version: 16
status: complete
depends_on: ground-command-wave-15
demo_state: "In a skirmish against the Warpacks (and in world 1's Warpack missions as they bring them in) the pack fields eighteen kinds: pipe gunners, torchers, harpooners that snare tanks, skulkers that ambush from hiding, patchers that mend packs, the drummer whose beat makes them fire faster, dust racers that raid the miners, rattlers that shoot fliers, scrap haulers that carry packs to the walls, bomb blimps and scrap hurlers; all eleven Blender-rendered with portraits, shots and sounds; the counter matrix and the Warpack and campaign bands hold; all of it is live."
created: 2026-12-29
hash: a77f363c
---

# Wave 16: The Warpacks at 18 units

## Demo-State
On the live site (and the dev server before the merge), in a skirmish against the Warpacks on Normal:
- The pit trains **pipe gunners** from the start; after renown 1 **torchers**, **harpooners**, **skulkers**,
  **patchers** and a **drummer**; the scrapyard **dust racers**, **rattlers** and **scrap haulers**; after renown 2
  **bomb blimps** and **scrap hurlers** — each when the brain has a reason (doc 201).
- A harpoon hit holds a tank at half speed (a chain shows it); packs near the drummer fire faster; patchers stop
  next to hurt packs and mend them; skulkers vanish where they wait; racers raid the crawlers; a hauler drives two
  packs to the walls and lets them out; rattlers open up on a gunship; a blimp drops barrels on the base; a hurler
  outranges the towers.
- All eleven are Blender-rendered at 96 px a cell with portraits; their shots (slug, harpoon, bomb, hurl) have
  effects and sounds.
- World 1 brings them in by mission (doc 201): gunners in mission 2, harpooners and racers in 3, all in 4.
- The counter matrix holds the new pairs; the Warpack bands and the campaign's still hold.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| The pit's six: gunners, torchers, harpooners (snare), skulkers, patchers, the drummer (beat) | 199-rts-warpack-pit-2 | 155, 152, 168, 169 | complete |
| The yard's five: racer, rattler, hauler, blimp, hurler; new shot looks | 200-rts-warpack-yard-2 | 155, 189 | complete |
| The pack brain uses them: mix, support, raids, the missions' tunes | 201-rts-pack-brain-2 | 158, 199, 200 | complete |
| Art: eleven units, portraits, snare and beat in code, shots, sounds | 202-rts-warpack-art-2 | 159, 197 | complete |
| Counters and bands | 203-rts-warpack-balance-2 | 153, 158, 179 | complete |

## Order
199 → 200 (rules and tests: data, snare, beat, looks) → 203 (counters in the lab) → 201 (the brain, then the bands by
bot playtests) → 202 (art, rendered in the background) → in-game check → live.

## Decisions (no question round: the owner's answers of 2026-12-29 cover it)
- Eleven units, designed here (*"Du entwirfst sie"*, *"Auch alle Gegner"*), at full detail, in skirmish and campaign;
  each wave goes live when every check is green (*"Ja, jede Welle live"*).
- Each new unit fills a gap a StarCraft-sized roster has and the Warpacks lacked (basic ranged, anti-armour, healer,
  aura, fire, ambusher, raider, anti-air, transport, bomber, long-range siege) and has an answer in the commander's
  army.
- New rules are kept few: the **snare** (half speed for a few seconds) and the **beat** (a quarter faster fire);
  everything else reuses rules that exist (squads, heal, camo and ambush, burns, carrier, air, minimum range).
- No new Warpack building: the pit and the scrapyard train them, renown gates them.
- The brain is told only what it already reads (the commander's units and buildings).

## Done (2026-12-29)
- **Rules** (docs 199, 200): the eleven are data in `warpack-kinds.ts` on rules that exist (squads, heal, camo and
  ambush, burns, the carrier, fliers, minimum range) plus two new ones: the **snare** (`snares.ts`: a harpoon hit holds
  a vehicle or large ground unit at half speed for 2.5 s) and the **beat** (`drums.ts`: own units within 5 cells of a
  drummer cool down at 0.8). Either side's infantry may now board its own carriers (the hauler).
- **Lab** (doc 203): the gunner was too strong (down to 170 hp, 5 every 1 s), the harpooner did not beat the tank
  (190 hp, +32 vs large); torch and hauler are specialists like the commander's flame team and carrier; 25 new
  counters, two of them moved between soft and hard by the money test.
- **Brain** (doc 201): shares per difficulty (`mix`), the support (followers, haulers, skulkers in wait), racer raids;
  the campaign brings them in by mission (none in 1, gunners and patchers in 2, harpooners and racers in 3, all in 4).
  The Warpack and campaign bands held at the first run.
- **Art** (doc 202): eleven Blender models on two new kits, sheets at 96 px, portraits, the beat ring and the snare
  chain in code, four new shots, the bomb's and the hurl's sounds.
- The Warpacks have **18 kinds** now.
