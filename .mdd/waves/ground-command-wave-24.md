---
id: ground-command-wave-24
title: "Wave 24: World 4, the winter — cold and heat, ice, frozen nests, blizzards, ground the Stewards keep mild, the Ice Hewers as a fourth people, seven maps, Camp Comfort, and a voluntary mission"
initiative: ground-command
initiative_version: 26
status: in_progress
depends_on: ground-command-wave-23
demo_state: "On the live site world 11 stands on the globe behind the steppe: six winter missions where units slow down without a fire near them, heat plants burn the fuel tanks need, field kitchens carry warmth with the army, tanks break the ice, frozen nests wake beside a fire, and the ground freezes wherever a light of the Stewards goes out; a seventh, voluntary mission keeps one last stove burning; Camp Comfort, two reels, a ribbon and the crew in white frame it."
created: 2027-01-01
hash: 0f48c805
---

# Wave 24: World 4, the winter

## Demo-State
- A winter mission: a squad marches off and slows after about forty seconds, its breath and the rime on it show why; beside a heat plant, a parked kitchen or a fire drum it is itself again, and the snow is gone there.
- A heat plant goes out when the fuel does. The barracks in the cold trains slowly.
- A lake: infantry crosses, four tanks in a line break through, the hole freezes over.
- A drum beside a frozen nest wakes it.
- The Ice Hewers: cold makes them strong, a flame team melts their coats; their snuffers put out a heat plant, their horn brings the blizzard.
- A spire falls and the meadow round it turns white; the thermometer sinks for the whole map.
- *The Last Stove*: no supplies; buildings go into the fire until the morning comes.
- Camp Comfort in three lights, both reels, the ribbon ceremony, the crew's faces. Shown to the owner before live.
- No camouflage to choose any more: each world has its own (doc 175).
- All tests pass; the bots' balance is in doc 271. Live on the site.

*(This wave is not complete until this can be manually demonstrated.)*

## Features
| Feature | Doc | Depends on | Status |
|---------|-----|------------|--------|
| One camouflage a world, the choice removed | 175-rts-command-save | 121, 176 | complete |
| Cold and heat, heat plant, field kitchen, fire drum, blizzards, mild ground | 267-rts-cold | 133, 128, 223, 162 | in_progress |
| Frozen lakes that break | 268-rts-ice | 184, 140 | in_progress |
| Frozen nests that wake | 269-rts-sleepers | 125, 267 | in_progress |
| Seven winter maps | 270-rts-winter-maps | 263, 267–269 | in_progress |
| The Ice Hewers: a fourth people of winter | 274-rts-hewers | 155, 267 | in_progress |
| Their brain: storms, snuffers, vigils | 275-rts-hewer-brain | 274, 158 | in_progress |
| Their look: pelts, rime and blue ice | 276-rts-hewer-art | 274, 121 | in_progress |
| The winter campaign, world 11, and the voluntary mission | 271-rts-winter-campaign | 264, 270, 262, 274 | in_progress |
| Camp Comfort, reels, ribbon, faces, sound | 272-rts-winter-cinema | 265, 271 | in_progress |
| The winter's art: snow that thaws round every fire | 273-rts-winter-art | 266, 121 | in_progress |

## Order
Docs → the rules with tests (cold and heat, ice, nests) beside the Blender land set (in the background) → maps, terrain export and renders → missions, balance → the look in the game (thaw, ice, rime, snowfall) → faces, camp and reels (Couch,
in the background; **shown to the owner before live**) → in-game check → live.

## Decisions
- Cold makes slow, never dead (owner's wish: *"ansonsten langsamer"*).
- One new unit (field kitchen) and two new buildings (heat plant, fire drum), made only in the winter.
- The warm circle is the thawed ground itself; no line, no display but a thermometer.
- Nobody in the game says that the Stewards keep the land alive.
- The voluntary mission opens nothing and blocks nothing.
- The Warpacks do not hold the winter: a fourth people does, the Ice Hewers (owner, 2027-01-01: *"Let's have a new winterrace. Ice orcs"*). In free battles they come only on winter maps.
- The camp's fire is an army heating machine, never a furnace with a chimney: together with a watchtower and huts it would recall what it must not.
