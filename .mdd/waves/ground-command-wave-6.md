---
id: ground-command-wave-6
title: "Wave 6: The art pass for world 1 — every unit, building and alien rendered in Blender"
initiative: ground-command
initiative_version: 6
status: complete
depends_on: ground-command-wave-5
demo_state: "In the dev match (?lab=rts-match) nothing is drawn as a stand-in any more: engineers, riflemen and rocket teams walk, aim and work in 16 directions in the player's camo; the light tank, the artillery and the gunship turn hull and gun, wear with time and battles and the gunship's rotor spins over its own shadow; every base building, defence and wall piece is a Blender render that rises as a blueprint while it is built, shows damage under half its health and burns under a quarter; walls, fences, sandbags and trenches join their neighbours and gates open for the commander's units; the Swarm's drones, warriors, spitters, gliders, brutes and bombard beetles crawl, flap and strike in 16 directions, their hive, nests and taps grow and pulse; mineral patches shrink as they are mined and fuel vents steam; the selection panel shows a portrait of the selected kind. The art loads by sets (army, hive, desert) when the match opens, and 300 units still run smoothly."
created: 2026-12-27
hash: 2ccc5847
---

# Wave 6: The art pass for world 1 — every unit, building and alien rendered in Blender

## Demo-State
In the dev match (`?lab=rts-match`) nothing is drawn as a stand-in any more:
- **Army:** engineers, riflemen and rocket teams walk, aim and work in 16 directions, in the player's camo scheme. The
  light tank, the artillery and the gunship turn hull and gun and wear with time and battles. The gunship's rotor
  spins over its own shadow.
- **Buildings and defences:** every base building, defence and wall piece is a Blender render. It rises as a
  blueprint while it is built, shows damage under half its health and burns under a quarter. Walls, fences, sandbags
  and trenches join their neighbours, and gates open for the commander's units.
- **The Swarm:** drones, warriors, spitters, gliders, brutes and bombard beetles crawl, flap and strike in 16
  directions. Their hive, nests and taps grow and pulse.
- **Map and panel:** mineral patches shrink as they are mined and fuel vents steam. The selection panel shows a
  portrait of the selected kind.
- **Loading and speed:** the art loads in sets (army, hive, desert) when the match opens, and 300 units still run
  smoothly.

*(This wave is not complete until this can be manually demonstrated.)*

Owner (2026-12-27, after wave 5): *"Super. Weiter"*. The initiative's wave 6: *"Art pass for world 1: Blender renders
for every unit, building and alien that waves 2–5 drew as stand-ins, in the look of wave 1."* Waves 2–5 put the rules
first (*"Das Wichtigste ist ja erstmal das Grundspiel … Optik machen wir denke ich später"*). This wave brings the look
of the approved look test (wave 1, round 2) to the whole roster.

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-art-sets (art sets loaded lazily; every unit and building drawn from sheets, stand-ins only until a sheet arrives; poses by state; blueprint, damaged and burning buildings; joining line pieces; turrets; fliers' shadows and the rotor; portraits in the panel) | 145-rts-art-sets | complete | — |
| 2 | rts-infantry-art (a jointed figure kit; engineer, rifleman and rocket team in 16 directions × 7 poses with camo masks) | 146-rts-infantry-art | complete | rts-art-sets |
| 3 | rts-vehicle-art (artillery and gunship in five wear levels with camo; the gunship's shadow sheet; the light tank moves into the army set) | 147-rts-vehicle-art | complete | rts-art-sets |
| 4 | rts-base-art (HQ, generator, quarters, pump, barracks, depot, armoury, lab, airfield — whole and damaged; mineral patches in three sizes and the fuel vent) | 148-rts-base-art | complete | rts-art-sets |
| 5 | rts-defence-art (fence, wall, sandbags and trench as joining pieces; gates open and shut; MG nest, bunker, cannon tower and flak with turning guns) | 149-rts-defence-art | complete | rts-art-sets |
| 6 | rts-swarm-art (the Swarm's look; drone, warrior, spitter, brute, bombard beetle and glider animated in 16 directions; hive, nest and tap; portraits) | 150-rts-swarm-art | complete | rts-art-sets |

## Open Research
- Memory on the iPad: a full roster decoded is far more than the look test's tank; sheets load only when a kind
  first shows, and the doc 145 budget is measured in the browser.
- Infantry and aliens have no wear levels. With five levels × 112 frames × masks, a kind would need five times the
  download, and infantry fall and are replaced too often for wear to show.
- Explosions, muzzle flashes and acid stay drawn in code (doc 132's effects); rendered effect sprites can come with the
  polish wave (12).
- The ground is still the look test's 32 × 32-cell desert piece, repeated across the 64 × 64 map; the campaign's maps
  (wave 7) bring their own ground.

## Result (2026-12-27)
Demonstrated in the dev match (`?lab=rts-match`) with a test base of every building, defence and line piece, a site,
damaged and burning buildings, all twelve unit kinds and 300 units in battle:
- every unit, building, defence, line piece, patch and vent draws from its Blender sheet; the stand-ins show only while
  a sheet downloads;
- infantry and creatures walk, aim, recoil and work in 16 directions; vehicles turn hull and gun in the desert camo;
  the gunship faces its aim, hovers over its shadow sheet and its rotor spins;
- a commander's site rises as a blueprint, buildings turn damaged under half health and burn under a quarter, the
  Swarm's growths ooze and breathe;
- walls, fences and sandbags join (straight runs without posts), trenches join as whole cells, the gate turns to its
  wall and opens for a rifleman, the line shadows are one code-drawn path;
- the panel shows the portrait of the selected kind, tinted in the camo;
- the sets are 9.6 MB; a busy match decodes about 260 MB; 289 units on screen draw in 8.4 ms a frame (doc 145).
- The look test reads its sheets from the new sets (a lookup bug found in the browser is fixed and tested).

Open for the owner: the look on the iPad (memory and speed), and the Swarm's look as a whole (concept pictures in the
report).
