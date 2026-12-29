---
id: ground-command-wave-14
title: "Wave 14: Commander units I and the free skirmish"
initiative: ground-command
initiative_version: 14
status: complete
depends_on: ground-command-wave-13
demo_state: "From the campaign map a SKIRMISH button opens a choice of the seven maps, the three enemy families and the four difficulties, and starts a match with the whole roster; in it (and in the campaign once unlocked) the flame team burns infantry out of cover, the mortar team lobs shells over cliffs at what its side sees, the infantry carrier drives a squad of up to five figures and lets it out where it is told, and the flak tank follows the army and shoots down fliers; all four are Blender-rendered on the shared gear-and-wear kit with portraits; the counter matrix holds their pairs; the four unlock over desert missions 2-5; all of it is live."
created: 2026-12-29
hash: d2957de2
---

# Wave 14: Commander units I and the free skirmish

## Demo-State
On the live site (and the dev server before the merge):
- **Skirmish:** the campaign map has a SKIRMISH button (*GEFECHT*). It opens a choice of the seven maps, the three
  enemy families and the four difficulties (the pilot's own first); START opens the match with every unit and building
  open. The pause menu's LEAVE and the end screen's MAP go back to the campaign map; AGAIN plays the same choice anew.
- **Flame team** (*Flammenwerfertrupp*, two figures, barracks): a short jet of fire that burns several figures of a
  squad at once and ignores sandbags and trenches; weak against armour; it burns the Stewards' glow.
- **Mortar team** (*Mörsertrupp*, two figures, barracks, needs the armoury): lobs shells over cliffs and walls at
  what its side sees, with a minimum range; cheaper and shorter than the artillery.
- **Infantry carrier** (*Schützenpanzer*, depot): an armoured carrier with an MG that carries one squad of up to five
  figures; a tap on it with infantry selected puts them in, UNLOAD lets them out; if it is destroyed they get out
  hurt (or fall with it from a blown bridge).
- **Flak tank** (*Flakpanzer*, depot, needs the armoury): twin autocannons that hit only fliers, with splash; it
  keeps up with the army where a flak tower cannot.
- **Look:** the four are rendered in Blender at full detail on a shared gear-and-wear kit (webbing, pouches, packs,
  radios, chipped paint, dust, scratches, dents), with portraits, a flame jet and a lobbed shell with its whistle.
- **Campaign:** the flame team unlocks in mission 2, the carrier in 3, the mortar in 4, the flak tank in 5.
- **Balance:** the counter matrix holds the new pairs; the campaign and skirmish bands still hold.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| Flame team and mortar team: rules | 188-rts-flamers-mortars | 152, 162, 169 | complete |
| Infantry carrier and flak tank: rules, carrying | 189-rts-carrier-flak | 129, 152 | complete |
| The free skirmish from the campaign map | 190-rts-skirmish | 176, 177 | complete |
| Art: the gear-and-wear kit, four units, portraits, effects | 191-rts-units-1-art | 171, 186 | complete |
| Counters, unlocks, bands | 192-rts-units-1-balance | 153, 172, 187 | complete |

## Order
188 → 189 (rules and tests) → 192 (counters and unlocks) → 190 (the skirmish) → 191 (art, rendered in the background
while the rest settles) → in-game check → live.

## Decisions (no question round: the owner's answers of 2026-12-29 cover it)
- The units are the owner's pick (*"Infanterie: Flammenwerfer + Mörser, Fahrzeuge: Schützen- + Flakpanzer"*), designed
  here (*"Du entwirfst sie"*) at full detail (*"Gleich voller Detailgrad"*), in skirmish and campaign
  (*"Gefecht + Kampagne"*).
- The skirmish opens the whole roster, as a melee match does; the campaign opens units mission by mission.
- The commander bot does not train the new units yet: it learns the whole new roster in wave 19's full test, once the
  enemies have theirs (waves 16–18); until then the fight lab and the counter matrix check the new units on the real
  rules, and the bands stay comparable with wave 13's.
- The download budget is re-set for the roster growth of waves 14–18 (doc 191).

## Done (2026-12-29)
All five docs complete. The four units are on the real rules with tests (docs 188, 189), measured in the fight lab
(doc 192: the flame team beats riflemen, warriors and brawlers and loses to tanks; the mortar was tuned to 18 damage
every 3 s with 1.2 cells of splash so it beats the lobbers it is meant for; the flak tank shreds every flier and
cannot shoot the ground), unlocked over desert missions 2–5, and drawn in Blender at 96 px a cell with portraits, a
flame jet, a lobbed shell and their sounds (doc 191). The skirmish opens from the campaign map on any of the seven
maps against any family on any difficulty and is never saved (doc 190). The download budget is re-set to 16 MB for
the roster of waves 14–18 (doc 191). Left for wave 19: the commander bot learning the new roster, the skirmish length.
