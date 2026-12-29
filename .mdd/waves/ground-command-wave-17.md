---
id: ground-command-wave-17
title: "Wave 17: The Stewards at 17 units — eleven new high-tech beings, their brain use, art and balance"
initiative: ground-command
initiative_version: 17
status: complete
depends_on: ground-command-wave-16
demo_state: "In a skirmish against the Stewards (and in world 1's Steward missions as they bring them in) the family fields seventeen kinds: duelists with light blades, piercers against armour, binders that hold tanks, weavers that mend shields under fire, the shroud that hides the beings round it, glints that shoot fliers, the glimmer that sees hidden units, darts that hunt fliers, sails that beam the ground from the air, ferries that carry beings over cliffs, and the luminary; all eleven Blender-rendered with portraits, shots and sounds; the counter matrix and the Steward and campaign bands hold; all of it is live."
created: 2026-12-29
hash: bf8a1315
---

# Wave 17: The Stewards at 17 units

## Demo-State
On the live site (and the dev server before the merge), in a skirmish against the Stewards on Normal:
- The light chamber trains **duelists** and **glints** from the start; after ascension 1 **piercers**, **binders**
  and **weavers**, after ascension 2 the **shroud**; the cradle **glimmers**, **darts** and **ferries** (ascension 1),
  **sails** and the **luminary** (ascension 2) — each when the brain has a reason (doc 206).
- Duelists close in fast behind their shields; a binder's beam holds a tank at half speed; weavers keep shields coming
  back under fire; beings standing round a shroud vanish; glints and darts open up on a gunship; a glimmer gives the
  commander's hidden snipers and commandos away; a ferry sets lancers down on a plateau; a sail beams the base from the
  air; the luminary's chain beam leaps between targets.
- All eleven are Blender-rendered at 96 px a cell with portraits; their shots have effects and sounds.
- World 1 brings them in by mission (doc 206): duelists and glints in mission 5, the rest in 6.
- The counter matrix holds the new pairs; the Steward bands and the campaign's still hold.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| The chamber's six: duelist, piercer, binder (snare), weaver (mends shields), shroud (hides), glint | 204-rts-steward-chamber-2 | 160, 161, 169, 199 | complete |
| The cradle's five: glimmer (detects), dart, sail, ferry (carries), luminary (chain beam) | 205-rts-steward-cradle-2 | 160, 193 | complete |
| The Steward brain uses them: mix, support, the missions' tunes | 206-rts-steward-brain-2 | 164, 201, 204, 205 | complete |
| Art: eleven beings, portraits, the weave and the veil in code, shots, sounds | 207-rts-steward-art-2 | 166, 202 | complete |
| Counters and bands | 208-rts-steward-balance-2 | 153, 164, 179 | complete |

## Order
204 → 205 (rules and tests) → 208 (counters in the lab) → 206 (the brain, then the bands by bot playtests) → 207 (art,
rendered in the background) → in-game check → live.

## Decisions (no question round: the owner's answers of 2026-12-29 cover it)
- Eleven units, designed here (*"Du entwirfst sie"*, *"Auch alle Gegner"*), at full detail, in skirmish and campaign;
  the wave goes live when every check is green (*"Ja, jede Welle live"*).
- Each fills a gap a StarCraft-sized roster has and the Stewards lacked (melee, anti-armour, crowd control, support,
  cloaking, ground anti-air, detector, air superiority, air-to-ground, transport, a capital unit) and has an answer in
  the commander's army. Each is one being, as the family's rule (doc 160).
- Rules reused where they exist: the snare (doc 199) on the binder, the carrier and lifter rules (docs 189, 193) on the
  ferry, the camo net (doc 183) on the shroud, the spire's shield field (doc 161) on the weaver. New: a detector's
  reach (`detects`) and the chain beam (`chain`).
- No new Steward building: the chamber and the cradle train them, ascension gates them.
- Names are this game's own (no Protoss, Necron, Covenant, Scrin, Eldar or Mass Effect terms).

## Done (2026-12-29)
- **Rules** (docs 204, 205): the eleven are data in `steward-kinds.ts` on rules that exist (the snare on the binder's
  beam, the carrier rules on the ferry, melee, fliers) plus four new ones: **the weave** (`shields.ts`: own units
  within 4 cells of a weaver get 5 % of their shield a second back under fire), **the veil** (`recon.ts`: own ground
  units within 3 cells of a shroud may hide as under a camo net), **detection** (`detects`: a glimmer gives hidden
  enemies away within 7 cells) and **the chain** (`chain.ts`: the luminary's beam leaps to two more for half).
  Large beings cannot board a carrier.
- **Lab** (doc 208): the piercer lost to a tank (1.08) and was turned by rifles in 3/6 runs — now 100 hp, 90 shield,
  +44 vs large every 1.6 s: 2.11 over tanks, and rifles beat it hard; 16 new counters, three of them settled as hard
  or soft by the money test.
- **Brain** (doc 206): shares per difficulty (`mix`, none of the cradle's on Easy), the anti-armour before the seers,
  the support kit made family-neutral (weavers, shrouds and glimmers follow, ferries carry), the saving for the
  cradle and the renewal gate (the turtle test's gate at 489 s instead of 690 s); mission 5 brings duelists and glints,
  mission 6 all. The Steward and campaign bands held.
- **Art** (doc 207): eleven Blender models on the Steward kit, sheets at 96 px (four with shadow sheets), seventeen
  portraits, the weave's threads and the veil's ring in code, five new shots, the heavy beams' sound.

