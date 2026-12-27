---
id: ground-command-wave-7
title: "Wave 7: Grounding, squads and the balance kit"
initiative: ground-command
initiative_version: 7
status: complete
depends_on: ground-command-wave-6
demo_state: "In the dev match (?lab=rts-match) units and buildings sit in the ground instead of on it: every shadow is drawn from its own pass into one warm, tinted layer under all sprites (overlapping shadows no longer stack into black), each unit and figure has a soft contact shadow, every building stands on a footprint of trodden ground with sand drifted over its pad, lower parts catch the sand's warm bounce light and dust, and the desert ground repeats without a seam; riflemen and rocket troopers are trained as squads of five and three that move and fight as one, share one pool of health, lose figures at fixed thresholds, reinforce near the barracks, HQ or a bunker with one tap, retreat with one tap and earn three veterancy ranks; a fight lab runs every pairing of units on the real rules and a counter matrix shows each matchup's cost exchange, with soft counters under 2:1 (twice the money turns them)."
created: 2026-12-27
hash: af98c40c
---

# Wave 7: Grounding, squads and the balance kit

## Demo-State
In the dev match (`?lab=rts-match`):
- **Grounding:** units and buildings sit in the ground instead of on it.
  - Every shadow comes from its own render pass and is drawn into one warm, tinted layer under all sprites, so
    overlapping shadows no longer stack into black.
  - Each unit and each figure of a squad has a soft contact shadow where it touches the ground.
  - Every building stands on a footprint of trodden ground with sand drifted over the edges of its pad.
  - Lower parts catch the sand's warm bounce light and dust.
  - The desert ground repeats without a seam.
- **Squads:** riflemen and rocket troopers are trained as squads of five and three.
  - A squad moves and fights as one and shares one pool of health; figures fall at fixed thresholds.
  - With one tap it reinforces near the barracks, the HQ or a bunker, or retreats.
  - It earns three veterancy ranks.
- **Balance kit:** a fight lab runs every pairing of units on the real rules, and a counter matrix shows each
  matchup's cost exchange. Soft counters stay under 2:1 cost efficiency: their loser turns the fight with twice the
  money.

*(This wave is not complete until this can be manually demonstrated.)*

Owner (2026-12-27, after wave 6): *"Die Objekte verschmelzen nicht mit dem Untergrund. Das muss sich besser einfügen.
Kreiere nicht einzelne Soldaten sondern Trupps."* After the research report *Echtzeitstrategie Design und Balance*
the owner chose squads of *"3–5 Figuren, gemeinsame LP"* and the order *"wie vorgeschlagen"*: grounding and squads
first, then the balance kit, then the enemy families (initiative, version 7).

## Features
| # | Feature | Doc | Status | Depends on |
|---|---------|-----|--------|------------|
| 1 | rts-grounding (beauty and shadow passes apart; one tinted shadow layer; contact shadows; footprints and sand drift; warm bounce and dust low down; a seamless desert ground) | 151-rts-grounding | complete | — |
| 2 | rts-squads (squads of 5 riflemen and 3 rocket troopers with one health pool, figures falling at thresholds, splash hitting several figures, reinforce, retreat, three veterancy ranks; figures in formation with a leader, a fall pose; panel and orders) | 152-rts-squads | complete | — |
| 3 | rts-balance-kit (a fight lab on the real rules, a counter matrix of cost exchange, the Lanchester check; design bands as tests) | 153-rts-balance-kit | complete | rts-squads |

## Open Research
- How dark and how warm the one shadow layer is on the desert: start values from the report (40–60 % opacity, a
  brown-violet taken from the ground's own shade), settled by eye in the match.
- Whether the sand-coloured bounce plane warms the lower parts enough, or the dust gradient carries it.
- Engineers stay single workers in this wave; they become a two-man pioneer team when the mining crawler takes over
  mining (wave 10).
- The Swarm (hive set) keeps its baked shadows: the orc-like family replaces it in wave 8.
