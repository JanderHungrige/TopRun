---
id: ground-command
title: Ground Command - A Real-Time Strategy Campaign Against the Aliens, Five Worlds
status: active
version: 26
hash: 2c9e98bf
created: 2026-12-27
---

# Ground Command

## Overview
Owner (2026-12-27): *"So als neues level gehen wir ein neues Konzept an. Echtzeitstrategie. Klassisch: Rohstoffe
abbauen (Mineralien), Basis aufbauen, Einheiten erstellen, gegnerische Lager angreifen. Hier kann man verschiedene
Schwierigkeitsstufen bei Beginn der Welt wählen und im Menü einstellen. Ich will dazu noch ein bisschen Element Tower
Defence. Aber eher Echtzeitstrategie, bei dem man sein Lager verteidigen muss (Türme, Zäune, Mauern,
Sandsackverschläge, Schützengräben, Flugabwehr, MG-Stellungen, Bunker …). Optik soll military space sein. Worn-down
Star Wars. Detaillierte Modelle, Landschaft und Gebäude mega Optik. […] Hier 5 Welten (Wüste, Dschungel, Steppe,
Winter, Stadt). Gut ausbalanciert. Lange Spielzeit (orientiere dich gerne an StarCraft). Mit einfacherem Start zum
Reinkommen. Alien-Gegner. Techtree mit Forschung, Energie, … immer mal wieder neue Einheiten."*

A real-time strategy campaign of its own, beside the flying campaign: the pilot becomes a field commander of the
Fleet's ground army. Mine minerals, build a base, power it, research, produce infantry, vehicles and aircraft, fortify
the base against alien raids (the tower-defence side: fences, walls, sandbags, trenches, MG nests, bunkers, flak,
towers) and destroy the alien nests. Five worlds — **desert, jungle, steppe, winter, city** — each with its own ground,
missions, units and alien kinds; a gentle start that teaches one thing at a time; a long campaign in StarCraft's
spirit (structure, pacing, depth of the tech tree) with **original** units, names, aliens and look.

## Decisions (question round, 2026-12-27)
- **Look: pre-rendered 3D, angled view.** Owner: "Blender, Schrägansicht". Units, buildings, props and ground are
  modelled and rendered in Blender (headless Python scripts kept in the repo, `tools/blender/rts/`) under one fixed
  sun and an orthographic camera looking north and down at 40° (settled in the look test); units in **16 directions** (vehicles: hull and turret
  apart), buildings with build-up and damage states. The game draws the renders with Canvas 2D like every other scene,
  so it runs on the iPad. Style: worn-down military space ("used future"): olive and sand paint, rust, dust,
  scratched numbers, patched armour, cables, antennae — original designs, no copies of any film or game.
  This is a new exception to the rule "art is drawn in code" (CLAUDE.md gets it in wave 1).
- **Own campaign, open from the start.** Owner: "Eigene Kampagne". A door in the home base opens the COMMAND campaign
  map with the five worlds; no flying map needs to be finished first. Progress is per pilot in the save.
- **Plan + look test first.** Owner: "Plan + Look-Test". Wave 1 builds the art pipeline and a look-test scene; the
  owner sees it on the iPad and approves the look before any later wave starts.
- **Touch first, mouse and keys too.** Tap selects, tap the ground moves, long press + drag draws a selection box,
  two fingers pan, pinch zooms, a minimap, big command buttons; on a computer: drag box, right click, hotkeys,
  control groups.
- **Difficulty** chosen when a world starts and changeable in the menu: Easy, Normal, Hard, Brutal (what each changes
  is settled in wave 5).
- **StarCraft as the model for structure only:** an economy of minerals and a second resource, supply, production
  buildings, a tech tree with research, new units every few missions, missions of 15–40 minutes, about 30 missions.
  Nothing is copied: names, units, aliens and art are this game's own.
- **Code layout:** the simulation is pure and runs at a fixed 20 ticks a second in `src/game/rts/` (economy, damage,
  pathing, research, AI — Vitest-tested, seeded random), scenes in `src/scenes/rts/`, drawing in `src/render/rts/`,
  tables in `src/data/rts/`, texts in `src/i18n/ui-en-rts.ts` / `ui-de-rts.ts`. Each world's sprites are a separate
  chunk loaded when the world opens.
- **Budget for the iPad:** at most about 300 units on a map, sprites from atlases, only what is on screen drawn,
  flow fields for group pathing; target 60 fps, 45 at worst on a 2019 iPad.
- **Live:** the campaign stays off the live site until world 1 is playable from start to finish (wave 11); after that
  each world goes live when it is done. Testing before then runs on the dev server, which the iPad opens over Wi-Fi.

- **Look test, round 2** (owner, 2026-12-27): 60 fps on the Mac; units a little smaller; units must not shove each
  other; **camouflage schemes** the player picks in the game; **five wear levels** — new, seasoned, experienced,
  veteran, run-down — by time in the field and battles; **tread tracks** in the ground; later **explosion craters**.
  Camo and wear are rendered once per unit (wear) and tinted in the game (camo), doc 121; tracks and craters share one
  ground-marks layer, doc 122.
- **A playable match first** (owner, 2026-12-27: *"Spielbare Partie zuerst"*): the waves were reordered so wave 2
  is a whole, simple match (economy, building, units, combat, an alien opponent), then defence, research, the AI's
  difficulty levels and balance, then the art pass, then the campaign.
- **Mechanics before looks** (owner, 2026-12-27, during round 2): *"Das Wichtigste ist ja erstmal das Grundspiel,
  die Mechanik, Balance … Optik machen wir denke ich später."* Wave 1 closes with round 2 as the art baseline (one
  tank in five wear levels and seven camo schemes, the HQ, props, desert, tracks). Until a later art pass, new units
  and buildings may use simple stand-in art so the game's rules, AI and balance come first.

- **Rework after the art pass** (owner, 2026-12-27, after wave 6): *"Die Objekte verschmelzen nicht mit dem
  Untergrund. Das muss sich besser einfügen. Kreiere nicht einzelne Soldaten sondern Trupps. Bitte noch weitere
  Einheitentypen. Abbau-Einheiten, Medic-Einheiten, Artillerie, Aufklärung, Mech Warriors. Die Gegner bitte auch mehr
  an Orcs und High-Tech-Aliens orientieren als an Ameisen. Aber wichtig vor allem: bitte recherchier ausgiebig zu
  Echtzeit-Strategiespielen."* The research is the report *Echtzeitstrategie Design und Balance* (kept outside the
  repo, in the main checkout's `reports/`); its findings drive the rework:
  - **Grounding first:** one light rig, shadows apart from the sprites and drawn as one tinted layer, contact shadows,
    building footprints and sand drift, a seamless ground ("unten erden, oben trennen").
  - **Squads** (owner: *"3–5 Figuren, gemeinsame LP"*): riflemen and rocket troopers fight as squads of 5 and 3 with
    one pool of health; figures fall at fixed thresholds; reinforce and retreat with one tap; veterancy.
  - **A balance kit before new content:** a fight lab on the real rules, a counter matrix with soft counters under 2:1,
    the Lanchester check.
  - **Two enemy families** (owner: *"Das sind zwei Gegnerfamilien. Auf einer Karte jeweils nur eine"*): an orc-like
    family (big scarred brutes in packs with a leader, scrap armour, loot wrecks, build scrap walkers; working name
    *Rotten*) and a high-tech alien family (few tall beings with regenerating shields, floating parts, rifts and a
    glowing ground they live on; working name *Aufseher* — its English name must not be "Overseer", a unit name in
    another game). Each map has one family; the insect Swarm of waves 2–6 is retired by them.
  - **New roles:** a mining crawler (the engineer becomes a pioneer team that builds and repairs), a medic, a recon
    unit, a mech walker (not called "MechWarrior", a trademark); artillery keeps its minimum range and needs another
    unit's sight.
  - Order (owner: *"Wie vorgeschlagen"*): grounding and squads, then the balance kit, the enemy families, the new roles,
    the touch scheme and the campaign.
- **The orc-like family** (owner, 2026-12-28, before wave 8): named *"Rotten / Warpacks"*; skin *"aschgrau-braun"*
  (no green, no tusks); a flier, *"ja, ein Schrottgleiter"*; the Swarm is *"als dritte Familie behalten"* — kept for
  later maps or a skirmish instead of being retired.
- **The high-tech family** (owner, 2026-12-28, before wave 9): named *"Aufseher / Stewards"*; a violet-black hull with
  *"Magenta"* as its one glow colour (the enemy's alone, never in the player's interface); the glowing ground they live
  on is burnt out by *"Explosionen und Feuer"* — shells, rockets and craters, and it withers when its tower falls — so the
  commander needs no new unit for it.
- **The new roles** (owner, 2026-12-28, before wave 10): the mech is a *"Schwerer Allrounder"* named *"Stampfer /
  Stomper"*; recon is *"1 und drei"* — the scout buggy with its flare and the sniper-spotter team; medics are *"1 und
  2"* — the medic team on foot and the ambulance.
- **The campaign, world 1** (owner, 2026-12-28, before wave 11): the desert's enemies *"Rotten 1–4, Aufseher 5–6"*
  (the Swarm waits for the jungle); the officers *"Brennan und Ortega"* — Major "Dozer" Brennan of the ground base
  briefs, Captain "Bastion" Ortega talks in a defence, the admiral opens the campaign; saving in a mission *"Ja,
  automatisch"* (leaving saves, CONTINUE replays); camo *"Mit Sternen freischalten"* (three schemes open, four by
  stars, picked per pilot on the campaign map; taken back on 2027-01-01: one camouflage a world, nothing to pick, doc 175). COMMAND stars stay apart from the flying campaign's.
- **Field works, detail and a StarCraft-sized roster** (owner, 2026-12-28, after wave 11 went live): sandbags and
  trenches *"bitte überarbeiten. Die sollen richtig gut aussehen"*; the bunker gets *"ein Tarnnetz halb drüberhängen …
  gerne 4 verschiedene Typen, damit nicht alle gleich aussehen"*; *"alle Einheiten jetzt nochmal überarbeiten mit mehr
  Details … mit Liebe zum Detail"*; *"mehr Einheiten hinzufügen, um an StarCraft heranzukommen"*. Question round:
  - roster size *"Wie StarCraft II: je 17–19"* — the commander grows from 12 to 20 units, each enemy family from 6–7
    to 17–18;
  - the commander's new units, all four pairs chosen: *flamethrower and mortar teams*, *an infantry carrier and a flak
    tank*, *a transport helicopter and a ground-attack plane*, *a minelayer and a commando team*;
  - camo nets *"Ja, als Bauwerk"* — a building of its own that hides what stands under it, besides the nets on bunkers.
  These come before the jungle (waves 12–19): the field works first, then the detail pass (it sets the standard every
  new unit is built to), then the new units; the worlds move to waves 20–23. New units are playable in the free
  skirmish (wave 15) as they come, and the worlds' missions unlock them over the campaign.

- **Height and the night's plan** (owner, 2026-12-29, after wave 12 went live): *"mit den neuen Einheiten und
  3D-Elementen (Schlucht, Plateau, …) bitte einen kompletten Test bzgl. Balance, Spaß, Spielaufbau etc. machen.
  Berücksichtige dabei das Wissen aus StarCraft etc."* Question rounds:
  - order *"Erst bauen, dann testen"* — height terrain, then the new units, then the full test; the detail passes
    after that;
  - height *"Wie StarCraft"* — plateaus with ramps, the low ground cannot see up; on *"Alle 6, mach aber 7 draus"*
    maps; bridges *"Sprengbar + Furten"*;
  - new units *"Auch alle Gegner"* before the test — the commander's eight and eleven more for each family, designed
    here (*"Du entwirfst sie"*), at *"Gleich voller Detailgrad"*, in the skirmish and the campaign
    (*"Gefecht + Kampagne"*);
  - the full test ends in a report with fixes made at once (*"Alles außer Streichen"*), a match on Normal lasting
    *"12–20 Minuten"*;
  - each finished wave goes live when every check is green (*"Ja, jede Welle live"*).

## Open Product Questions
- [x] Rendering — Blender, angled view, Canvas 2D (owner)
- [x] Where in the game — an own campaign from the home base (owner)
- [x] Start — plan, then the look test (owner)

## Later decisions (taken in their wave, not blocking wave 1)
- The look itself: approved or changed at the end of wave 1.
- Unit and building names and the alien faction's name: working names in wave 2; the aliens' look and concept
  pictures in wave 6 (art pass).
- Whether CC0 textures (Poly Haven / ambientCG) may be downloaded for more realism (each download needs the owner's OK).
- Saving in the middle of a long mission (tablet sessions are short) — wave 11: automatic, by replay (doc 175).
- What a wear level does in play (veteran bonuses? a run-down unit needs the workshop?) — wave 3.
- Which camo schemes a player can pick and where — settled 2027-01-01: none, each world has its own (doc 175).
- Story, the field commander's officers and their faces (generated portraits, doc 33's pipeline) — wave 11: Brennan and
  Ortega, whose portraits exist.
- The full test (wave 19, doc 216): the steady bot sets the win bands, a casual bot (10 miners, attacks at 32 supply)
  the match lengths; Hard ×1.4 (Warpacks ×1.3); the enemies' static defences go into wave 21.
- Medals, a ceremony, music — wave 24; a free skirmish against the AI, from the campaign map — wave 14 (moved forward
  so the new units can be played as they come).
- The story frame (owner, 2026-12-29, between waves 21 and 22): a conquest satire told by a cheerful propaganda
  newsreel — Camp Promise, the Frontier Reel, a ribbon ceremony after each world won (docs 220–222, branch
  `feat/ground-command-cinema`). Over the five worlds the mood grows darker, everything more run-down, the faith in
  being right shaken (*"über die 5 welten … sollte die Stimmung düsterer werden"*); the desert is the bright start, each
  later wave steps its world's base, reel and ribbon down a notch.

## Owner's wishes, 2026-12-30 (planned as waves 22c and 22d, and into wave 23)
Said after the second full test, *"für später"*. The state they were checked against:

**The camp (wave 22c)**
- Buildings and the MG nest have too little detail and only one look each. Today only sandbags (4), trench (3), bunker
  (4) and camo net (4) have variants (`render/rts/art-variant.ts`). Goal: richer models, several looks of every one.
- Transparent ground: every building sheet carries a rectangular slab of desert sand that `resoil.ts` only recolours
  per world. Goal: sheets with the building alone; the ground under it is the map's own, worn by marks drawn apart.
- Less right angles: trenches, walls and the slabs all follow the cell grid. Goal: softer runs, bends and diagonals,
  ragged edges, small offsets and turns, while the cells the rules use stay as they are.
- A camp that grows: where buildings stand together and units move, details appear over time: crates, drums, parcels,
  containers, footprints, wheel ruts, trodden paths. Looks only: no effect on paths, sight or the replay.
- Tracks last longer. Today only the light tank leaves any (`match-core.ts`), and they lose half their strength in
  about 45 seconds (`ground-marks.ts`: 6 % every 4 s). Goal: every vehicle and squad leaves its own, for minutes, and
  much-used ways stay.

**The land (wave 22d)**
- Cliffs, slopes and ramps: natural broken edges instead of the cell steps, rendered in large connected pieces.
- Plants and ground with more care: about 30 jungle trees (today 3 trees, 4 bushes, 2 stump groups, 1 mossy rock), and
  bushes, grass and ferns in the same spirit; ruins on the maps.
- Desert: now and then a dead tree, shrubs, dunes, drifts.
- Movement: swaying plants, flies, small animals. Looks only.
- Limits to hold: 60 fps on the iPad with 300 units.

**Two picture qualities (wave 22c, first, because the variants need the room)**
- The 20 MB for one match (`rts-art-sets.test.ts`) is our own cap, raised twice already (docs 191, 212). What limits an
  iPad is memory: unpacked, a match against the Swarm that shows every kind needs about 930 MB (army 445, hive 340,
  desert 67, the largest terrain 77; measured 2026-12-30), for about 16 MB of picture files.
- Owner: *"Voll (default), bei Problemen reduziert"*. **Full** is the default; **Reduced** draws the same sheets at half
  the size, a quarter of the memory. A setting per device, offered by the game itself after a match that broke off.
- The test then guards both numbers, the download and the unpacked size.

**Play (wave 23, the steppe, where nothing else is said)**
- Map sizes differ little today (2 maps of 48 × 48 cells, 11 of 64 × 64): a small and a clearly larger one, once path
  finding, fog and the terrain download are measured at that size.
- Two enemy families in one match, **allied against the player** (owner: *"die dürfen gerne zusammen gegen den Spieler
  antreten"*). The match knows two sides (`Side = 0 | 1`) and one `family`: both families stand on side 1, each with its
  own main and brain. No third side is needed.
- A rescue mission: reach a cut-off base and join up with it. Needs a base that is handed over on contact and the
  objectives `reach` and `keep`.

## Handover (2026-12-29, after wave 22)
Waves 1–22, 22b (the second full test, doc 229) and 22c (the camp, docs 235–239) are live. How the next world is built, checked and shipped — the five docs a world needs, the order that
worked, the tools (Blender, Couch, the balance probe `dev/rts/world-balance.probe.ts`), the checks, the merge and the
live check, wave 22's pitfalls and the owner's decisions still in force — is doc 228 (`228-rts-world-handbook`).
Waves 22d (the land) and 22e (the front line) are done; next is wave 23, the steppe, when the owner says so.
The desert's own camp picture waits for the owner's choice (branch `feat/desert-camp-picture`).

## Waves
| Wave | File | Demo-state | Status |
|------|------|------------|--------|
| Wave 1 | waves/ground-command-wave-1.md | On the iPad (dev server over Wi-Fi) a look-test scene shows a piece of desert rendered in Blender with a command HQ and a worn light tank in the angled view; pinch zooms, two fingers pan, tap the tank and tap the ground to drive it (hull turning through 16 directions, turret aiming); a button sends 300 tanks across the map and it stays smooth. Round 2: smaller tanks parking in formation, tread tracks, seven camo schemes, five wear levels. The owner approves the look. | complete |
| Wave 2 | waves/ground-command-wave-2.md | **A playable match** on one desert map, stand-in art where Blender art is missing: engineers mine minerals and build an HQ, generators, a barracks and a vehicle depot; riflemen and light tanks are trained; tap and box select, move, attack-move, stop; units fight with weapons, armour and deaths; an alien hive grows drones and warriors and attacks in waves; destroying the hive wins, losing the HQ loses. The rules are a pure 20 Hz simulation, and a headless bot match plays a whole game in a unit test. | complete |
| Wave 3 | waves/ground-command-wave-3.md | Hold the base: fences, walls and gates, sandbag emplacements, trenches, MG nests, bunkers to garrison, flak and cannon towers, repairs; power from generators (too little slows and switches off), a supply limit; alien attack waves grow; shells leave craters and scorch marks, units wear with battles. | complete |
| Wave 4 | waves/ground-command-wave-4.md | Research and the tech tree: the lab and armoury upgrades, a second resource (fuel), new units unlocked over time (rockets, artillery, gunships); the aliens get tiers of their own. | complete |
| Wave 5 | waves/ground-command-wave-5.md | The alien AI on Easy, Normal, Hard and Brutal (scouts, expands, times its attacks); fog of war and a minimap; control groups and hotkeys; gates through paths per side; balance by bot playtests (match length and win rate per difficulty). | complete |
| Wave 6 | waves/ground-command-wave-6.md | Art pass for world 1: Blender renders for every unit, building and alien that waves 2–5 drew as stand-ins, in the look of wave 1 — animated infantry and aliens in 16 directions, buildings with blueprint, damaged and burning states, joining wall pieces, turning guns, portraits; art loaded by set. | complete |
| Wave 7 | waves/ground-command-wave-7.md | Units and buildings sit in the ground: shadows rendered apart and drawn as one warm, tinted layer under everything, contact shadows under every unit, footprints and sand drift round every building, warm bounce light on the lower parts, a ground without seams; riflemen and rocket troopers fight as squads of five and three with one pool of health, figures fall at thresholds, reinforce and retreat with one tap, three veterancy ranks; a fight lab and counter matrix check every pairing on the real rules. | complete |
| Wave 8 | waves/ground-command-wave-8.md | The Warpacks (*Rotten*), the orc-like family, hold the desert: scavengers loot scrap from heaps and battle wrecks, brawler packs and lobbers, ringleaders, barrel runners, scrap gliders and scrap walkers; a war-cry meter that ends in a storm, packs that break when their ringleader falls; the pack brain on four difficulties, balanced like the Swarm; Blender art; the Swarm is kept as a family of its own. | complete |
| Wave 9 | waves/ground-command-wave-9.md | The Stewards (*Aufseher*), the high-tech family, on a map of their own (the salt pan): few tall violet-black beings with magenta glow and a floating ring, regenerating shields, a glowing ground spread by their beacon and spires that pays their light and that shells and rockets burn out, callers who open rifts for reinforcements, the renewal gate that brings the fallen back until it falls; the steward brain on four difficulties, balanced like the others; Blender art. | complete |
| Wave 10 | waves/ground-command-wave-10.md | New roles for the commander: mining crawler, pioneer team, medic team and ambulance, scout buggy with flare and sniper team, the Stomper walker; artillery needs sight; art and balance in the matrix. | complete |
| Wave 11 | waves/ground-command-wave-11.md | The COMMAND campaign from the home base, world 1 (desert): a door on every base look, the campaign map, the opening, difficulty per pilot, six missions (the Warpacks in 1–4, the Stewards in 5–6) with briefings, objectives, radio lines, unlocks and stars, the camo picker, continue after leaving, a radial order menu for touch; balanced by the bot. Goes live. | complete |
| Wave 12 | waves/ground-command-wave-12.md | Field works that look right: sandbag lines rebuilt from varied, worn, sagging bags with real ends and corners, in four variants so a long line never repeats; trenches dug deep with plank and corrugated revetments, duckboards, posts and a sandbag parapet, in variants; the bunker in four types, each with a camo net half draped over it; the camo net as a building that hides the commander's units standing still under it until an enemy comes close or they move or fire; their first shot from hiding opens an ambush. Goes live. | complete |
| Wave 13 | waves/ground-command-wave-13.md | Height: plateaus with ramps, canyons crossed on bridges the pioneers blow and rebuild, rivers with slow fords; the low ground cannot see up; all six maps rebuilt and a seventh, the mesas; terrain rendered per map in Blender. Goes live. | complete |
| Wave 14 | waves/ground-command-wave-14.md | New commander units I and the free skirmish: the flamethrower and mortar teams, the infantry carrier (carries a squad) and the flak tank, built at full detail on a shared gear-and-wear kit; a skirmish against any family on any of the seven maps, from the campaign map; the new units unlock over the desert missions. Goes live. | complete |
| Wave 15 | waves/ground-command-wave-15.md | New commander units II: the transport helicopter (carries squads over cliffs and canyons), the ground-attack plane from the airfield, the minelayer and its minefields, the commando team (hides, plants charges); the commander at 20 units. Goes live. | complete |
| Wave 16 | waves/ground-command-wave-16.md | The Warpacks at 18 units: pipe gunners, torchers, harpooners (the snare), skulkers, patchers, the drummer (the beat), dust racers, rattlers, scrap haulers, bomb blimps, scrap hurlers — the brain trains them by shares and world 1 brings them in by mission; full-detail Blender art; counters and bands hold. Goes live. | complete |
| Wave 17 | waves/ground-command-wave-17.md | The Stewards at 17 units: duelists, glints, piercers, binders (the snare on a beam), weavers (the weave mends shields under fire), shrouds (the veil hides), glimmers (detect the hidden), darts, ferries (carry six), sails, the luminary (a chain beam) — the brain trains them by shares and world 1 brings them in by mission; full-detail Blender art; counters and bands hold. Goes live. | complete |
| Wave 18 | waves/ground-command-wave-18.md | The Swarm at 17 units: bursters (burst on contact), quills (ground anti-air), delvers (hide in the sand), spinners (the snare), nurses (heal), borers (anti-armour), the maw (feeds on what it bites), feelers (detect the hidden), thorns, bearers (carry six), drifters (acid from the air) — the brain grows them by shares; full-detail Blender art, the creature kit's cones put right; counters and bands hold. Goes live. | complete |
| Wave 19 | waves/ground-command-wave-19.md | The full test: balance (bot matches on every difficulty, family and map, the counter matrix), fun and structure (pacing, decisions, choke points, match length 12–20 minutes on Normal) measured against what makes a good RTS; a report and the fixes. Goes live. | complete |
| Wave 20 | waves/ground-command-wave-20.md | The detail pass, the commander: the twelve older units rebuilt on the gear-and-wear kit. Goes live. | complete |
| Wave 21 | waves/ground-command-wave-21.md | The enemies' static defences, two per family (doc 218), the hive buildings re-rendered, and the detail pass on the nineteen older enemy units (doc 219). Goes live. | complete |
| Wave 22 | waves/ground-command-wave-22.md | World 2, the jungle: the green that hides, slows and burns (doc 223), the jungle set and terrain (doc 224), six jungle maps (doc 225), six missions against the Swarm and the Warpacks with the kit growing over them and Incendiary Shells (doc 226); Camp Patience, the jungle reel and ribbon one notch darker than the desert's (doc 227). Goes live. | complete |
| Wave 22b | waves/ground-command-wave-22b.md | The second full test, asked for before the steppe: every map, family and level played by two bots and by hand; units that turn on their attacker and help each other, building sites that can be cancelled, matchups on the panel, attacks beaten off, a debrief and skirmish records, battlefield sound with field and fight music, doctrines opened by stars, an enemy that bleeds dry, balance re-measured (docs 229–234). Goes live. | complete |
| Wave 22c | waves/ground-command-wave-22c.md | The camp: every building and the MG nest richer and in several looks, on transparent ground; softer lines for trenches and walls; crates, drums, containers, paths and ruts that appear as a camp grows; tracks from every unit that last for minutes. | complete |
| Wave 22d | waves/ground-command-wave-22d.md | The land: natural cliffs, slopes and ramps; about 30 jungle trees with bushes, ferns and grass to match; ruins; dead trees, shrubs, dunes and drifts in the desert; swaying plants, flies and small animals. | complete |
| Wave 22e | waves/ground-command-wave-22e.md | The front line, from the owner's notes while playing: the newsreel redone, faces that answer, picture menus, building sites, sister buildings, manned trenches, defences seen from behind, worlds 8 and 9 on the globe, maps that end in the land, rally points (docs 245–258). Goes live. | complete |
| Wave 23 | waves/ground-command-wave-23.md | World 3 (world 10 on the globe), the steppe: tall grass, wind, running fire, smoke and dust (doc 260), two families allied (doc 261), a cut-off base to reach and keep (doc 262), six maps up to 96 cells (doc 263), six missions (doc 264), Camp Confidence, two reels, a ribbon, faces in the steppe's camouflage (doc 265), the land (doc 266). Goes live. | complete |
| Wave 24 | waves/ground-command-wave-24.md | World 4 (world 11 on the globe), the winter: units that carry their warmth and slow down without it, heat plants, field kitchens and fire drums, blizzards, ground the Stewards keep mild (doc 267), frozen lakes that break (doc 268), frozen nests that wake (doc 269), seven maps (doc 270), six missions and a voluntary one (doc 271), Camp Comfort, two reels, a ribbon, faces in white (doc 272), the land (doc 273); no camouflage to choose any more (doc 175). Goes live. | in_progress |
| Wave 25 | — | World 5, the city: the same, and the campaign's finale. | planned |
| Wave 26 | — | Balance by bot playtests on every difficulty, play time measured, honours, music and polish. | planned |
