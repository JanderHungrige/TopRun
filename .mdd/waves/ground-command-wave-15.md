---
id: ground-command-wave-15
title: "Wave 15: Commander units II — the transport helicopter, the ground-attack plane, the minelayer, the commando team"
initiative: ground-command
initiative_version: 15
status: complete
depends_on: ground-command-wave-14
demo_state: "In a skirmish (and in the campaign once unlocked) the transport helicopter lifts up to eight figures over cliffs and canyons and sets them down on a plateau, the ground-attack plane fires rocket salvoes at armour and buildings and circles while it waits, the minelayer lays hidden minefields that the enemy walks into, and the commando team moves unseen and blows up an enemy building with a charge; all four are Blender-rendered with portraits, effects and sounds; the counter matrix holds their pairs; the commander has 20 units; all of it is live."
created: 2026-12-29
hash: a72d8ce4
---

# Wave 15: Commander units II

## Demo-State
On the live site (and the dev server before the merge):
- **Transport helicopter** (*Transporthubschrauber*, `lifter`, airfield): unarmed, carries up to **8 figures** (a rifle
  squad and a team) over anything — cliffs, canyons, rivers, walls. A tap on it with infantry selected puts them in (it must
  hover where they can walk to); UNLOAD sets them down where it hovers, or on the nearest ground a figure can stand
  on. Shot down, it takes its riders with it.
- **Ground-attack plane** (*Erdkampfflieger*, `strafer`, airfield, needs the lab): a fast plane that fires a salvo of
  four rockets at a ground target — strong against armour and buildings — then reloads; it cannot hit fliers and
  is fragile against flak. While it waits it circles.
- **Minelayer** (*Minenleger*, `minelayer`, depot, needs the armoury): a tracked vehicle that, sent with MINES to a
  spot, drives there and lays a field of four mines (50 minerals). The enemy does not see mines; an enemy ground unit
  that steps on one sets it off (splash). Fliers and the commander's own units pass safely.
- **Commando team** (*Kommandotrupp*, `commando`, barracks, needs the lab): two figures with silenced carbines that
  stay hidden while they move as long as they hold their fire and no enemy is close; CHARGE plants a demolition
  charge on an enemy building beside them (4 s, then a 5 s fuse) that tears out a large share of its hit points.
- **Look and sound:** the four rendered in Blender at 96 px a cell with portraits; mines (own side only), the rocket
  salvo, the charge's blinking light and its blast; rotor, jet and charge sounds.
- **Campaign:** the minelayer unlocks in mission 3, the commando team in 5, the helicopter and the plane in 6 (with the
  airfield). The skirmish has everything.
- **Balance:** the counter matrix holds the new pairs; the campaign and skirmish bands still hold.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| Transport helicopter: rules, lifting over terrain | 193-rts-lifter | 189, 184 | complete |
| Ground-attack plane: rules, salvo, circling | 194-rts-strafer | 152, 189 | complete |
| Minelayer and minefields | 195-rts-mines | 184, 169 | complete |
| Commando team: moving camouflage, charges | 196-rts-commando | 169, 185 | complete |
| Art: four units, portraits, mines, effects, sounds | 197-rts-units-2-art | 191 | complete |
| Counters, unlocks, bands | 198-rts-units-2-balance | 192 | complete |

## Order
193 → 194 → 195 → 196 (rules and tests, one after the other: they touch the same step and order files) → 198
(counters and unlocks, measured in the fight lab) → 197 (art, rendered in the background) → in-game check → live.

## Decisions (no question round: the owner's answers of 2026-12-29 cover it)
- The units are the owner's pick (*"Luft: Transporthubschrauber + Erdkampfflieger, Spezial: Minenleger +
  Kommandotrupp"*), designed here (*"Du entwirfst sie"*) at full detail (*"Gleich voller Detailgrad"*), in skirmish
  and campaign (*"Gefecht + Kampagne"*).
- As in wave 14 the commander bot does not train them yet (wave 19); the fight lab and the counter matrix check them on
  the real rules.
- Mines hurt only the enemy (friendly fire would only frustrate children); they are spent when they go off.
- The plane is a flier like the gunship in the rules (it can stop over a spot); its circling is drawn, so the rules
  stay simple and deterministic.

## Done (2026-12-29)
- **Rules** (docs 193–196): the helicopter is the carrier's rules for a flier that sets its riders down within 2 cells
  or refuses (*"It can't land here."*) and takes them down with it; the plane is plain data with a rocket salvo
  (no splash) and a drawn circle while it waits; mines and charges are new match state (`mines.ts`, `charges.ts`)
  stepped after the riders, with MINES and CHARGE on the panel and tap modes; the commando hides on the move and never
  opens fire on a building by itself.
- **Lab** (doc 198): the plane keeps the gunship's frailty (rifles 0.10, rockets 0.07, flak 0.18) and wins by rule
  against everything that cannot shoot up; the commando is a raider (soft winner against rockets, soft loser to the
  sniper and the flame team); *flak > plane* is hard.
- **Art** (doc 197): four new Blender models (the helicopter reworked once so it reads as its own machine), portraits,
  mines and the charge's blinking light drawn in code, tandem rotors in code (`rotor-look.ts`), the salvo's trails and
  its rocket sound.
- The commander has **20 kinds** now. The bots learn them in wave 19.
