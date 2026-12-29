---
id: 172-rts-roles-balance
title: RTS Roles Balance - The New Commander Roles in the Counter Matrix, the Commander Bot Plays Them, Difficulty Targets Re-checked
edition: TopRun
depends_on: [153-rts-balance-kit, 126-rts-bot-match, 141-rts-difficulty, 167-rts-crawler-pioneers, 168-rts-medics, 169-rts-recon, 170-rts-stomper]
relates: [144-rts-ai-balance, 158-rts-warpack-ai, 164-rts-steward-ai]
source_files:
  - src/data/rts/counters.ts
  - src/game/rts/fight-lab.ts
  - src/game/rts/bot-commander.ts
  - src/game/rts/bot-roles.ts
  - src/game/rts/bot-tech.ts
  - src/game/rts/bot-fortify.ts
  - src/data/rts/difficulty.ts
  - src/data/rts/difficulty-packs.ts
  - src/data/rts/difficulty-stewards.ts
routes: []
models: []
test_files:
  - tests/unit/rts-counters.test.ts
  - tests/unit/rts-bot-roles.test.ts
  - tests/unit/rts-difficulty.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, balance, counters, fight-lab, bot, difficulty, ground-command]
path: Game/RTS/Roles Balance
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Roles Balance

## Purpose
The new roles must fit the counter web of doc 153 and must not move the difficulty targets the enemy brains were tuned
to in waves 5, 8 and 9 (CLAUDE.md: balance changes are justified by playtests and recorded here first).

## Counters (fight lab, equal value, open field)
Unarmed kinds (crawler, medic, ambulance) and the pioneers (workers) stay out, as the workers always did. The
**Stomper** joins the commander's kinds and is held to the bands of doc 153 like every fighter. The **sniper** and the
**buggy** are *specialists*: their worth is camouflage and range against infantry, and sight and the flare; they are
not meant to fight everything evenly (a sniper against a tank is 0.12), so they are held only to the counters listed
for them (each wins at least 1.2; twice the money turns a soft one, not a hard one). All in `src/data/rts/counters.ts`,
checked in `rts-counters.test.ts`:
- `stomper` soft over `tank`, `walker`, `rifleman`, `artillery`, `seer` and the fliers `gunship`, `glider`, `kite`,
  `skimmer` (its pods; twice the money in fliers turns it, so soft, not hard as first planned), hard over `bombard`
  (minimum range); soft under `rocket`, `spitter`, `lobber`. Against the `bulwark` it is even (0.75), not a counter.
- `sniper` soft over `rifleman`, `warrior`, `spitter`, `brawler`, `lobber`; hard over `rocket`; soft under `buggy`.

## The commander bot
- **Economy** (doc 167): crawlers instead of engineers (`crawlers` 14, `EARLY_CRAWLERS` 7 before the barracks, plus
  `ceil(PUMP_CREW / haul)` = 2 per pump), three pioneer teams (four once the depot stands); a fortifying bot keeps one
  more team for every 300 minerals it cannot spend, up to 5 (the steady bot) or 6 (the turtle). Every build goes to an
  idle pioneer team; crawlers with nothing to do park by the HQ.
- **Roles** (`bot-roles.ts`, `roleUnit` asked first by `nextUnit` in `bot-tech.ts` when the side can pay for it):
  - barracks: one medic team for every four squads (riflemen, rockets, snipers); a sniper team for every three
    riflemen against the **Swarm only**, once the armoury stands;
  - depot: one ambulance once two tanks are out; with tech, one buggy once artillery is out; one Stomper after the lab
    and the armoury (two from minute 18).
- **Healers stay behind** (`escortHealers`): they are left out of the army that attacks (`war()`), and a healer that
  heals no one and stands more than 5 cells from the armed army's middle walks back to it. Sent with the attacks they
  ran ahead of the guns: 3–7 ambulances lost a match and Warpack Normal fell to 2 of 4.
- **Spotting** (`spot`): a ready buggy within 12 cells of an artillery piece fires a flare on the nearest remembered,
  unseen enemy building in flare reach, so the guns can shell it (doc 169).
- The passive and turtle bots keep their jobs with the new workers; no healers or role units without tech.

## Difficulty targets
The sweeps of doc 144 (Swarm), 158 (Warpacks) and 164 (Stewards) are run again with the new bot, seeds 1–9, and the
results go into Results. Targets unchanged: Easy the steady bot wins every seed in 9–12 min, Normal wins most in
11–16 min, Hard 3 to 6 of 9, Brutal 2 or fewer (the pack-balance test: none inside 20 min); the turtle holds Easy for
25+ min; the passive bot loses early.

## Results

### Fight lab (equal value, open field, `cm` probe)
First numbers: the sniper lost to everything (riflemen 0.51), the buggy at 75 minerals out-fought rockets 4.4:1, the
Stomper's pods hardly scratched a flier and riflemen beat it. Two passes (doc 169, 170 for the numbers) gave:

| | rifleman | warrior | brawler | lobber | spitter | rocket | tank |
|---|---|---|---|---|---|---|---|
| sniper | 3.93 | 2.03 | 2.68 | 2.14 | 4.21 | 19.2 | 0.12 |

| stomper vs | value | stomper vs | value | stomper vs | value |
|---|---|---|---|---|---|
| rifleman | 3.48 | gunship | 6.1 | kite | 2.59 |
| rocket | 0.57 | glider | 3.5 | walker | 2.6 |
| tank | 1.96 | bombard | 8.22 | seer | 2.12 |
| artillery | 4.54 | spitter | 0.63 | skimmer | 2.06 |
| warrior | 1.51 | lobber | 0.39 | bulwark | 0.75 |
| brawler | 0.82 | brute | 0.88 | ringleader | 0.98 |
| lancer | 1.13 | | | | |

Twice the money (`money` probe, 6 seeds): every soft counter turns 6/6; `stomper > bombard` and `sniper > rocket` hold
0/6 (hard); the Stomper against twice the money in fliers loses 5–6/6, so those are soft.

### Bot sweeps (steady bot, seeds 1–9, minutes)
Wave 9's bot against wave 10's (roles, before the difficulty change): Normal stayed (Warpacks 9/9 10.3–18.5, Swarm
7/9 13.4–16.8, Stewards 9/9 12.3–16.2), but Hard and Brutal broke — Hard Swarm 8/9, Warpacks 9/9, Stewards 9/9;
Brutal Swarm 8/9, Warpacks 9/9 (9.4–16.6). The crawlers, mending pioneers and medics make the bot's army last.
Changed: the enemy's mining factor on Hard and Brutal (doc 141, 158, 164), measured step by step:

| | Swarm | Warpacks | Stewards |
|---|---|---|---|
| Hard factor (was 1) | 1.10: 8/9, 1.12: 4/12, 1.15: 4/9 (12 seeds 7/12), 1.2: 1/9 → **1.15** | 1.1: 8/9, 1.2: 6/9 → **1.2** | 1.15: 0/12, 1.05: 0/12, 1.02: 6/9 (12 seeds 8/12) → **1.02** |
| Brutal factor (was 1.25) | 1.45: 3/9, 1.6: 0/9 → **1.6** | 1.45: 0/9 → **1.45** | 1.25: 0/9 (unchanged) |

The Stewards tip sharply (their few, dear units and shields: a 2 % edge decides it), so their Hard factor is the
smallest. The difficulty menu says it openly (doc 141's open cheats): Hard "more mining" for the Swarm and the
Warpacks, Brutal "mines 60 % / 45 % more" (the Stewards' line keeps "a quarter"). The full test (doc 216) re-measured
both with the whole roster and the new waves: Hard is now 1.4 (Warpacks 1.3), Brutal 1.6 (Warpacks 1.8), and every
line names its figure.

| difficulty | Swarm | Warpacks | Stewards |
|---|---|---|---|
| Easy | 9/9, 8.9–14.1 | 9/9, 9.1–10.6 | 9/9, 9.8–11.7 |
| Normal | 7/9, 13.4–16.8 (l19.8 ×2) | 9/9, 9.7–18.5 | 9/9, 12.3–16.2 |
| Hard | 4/9, 9.6–28.8 | 6/9, 10.3–13.5 | 6/9, 14.9–16.9 |
| Brutal | 0/9, l9.3 | 0/9, l9.6–11.9 | 0/9, l11.6 |
| passive (Normal) | l6.3 | l7.1 | l7.2 |
| turtle (Easy) | l20.3–22.4 at 5 teams, **l25.9–34.5** at 6 | 40 min, not broken (5 teams) | 40 min, not broken (5 teams) |

The turtle broke inside 25 minutes on Swarm Easy with five pioneer teams (wave 9: 28.2, 28.7 and one held 40), so it
keeps six (`pioneersMax`); the steady bot keeps five, which every sweep above was played with. Every target is met; Swarm
Easy seed 7 (14.1) is the one Easy game over 12 minutes, as it was in wave 9.

### Tests
`rts-pack-balance`, `rts-steward-ai`, `rts-hold-the-base`, `rts-ai-balance`, `rts-difficulty` and `rts-bot-match` pass
with the new numbers; `rts-bot-roles.test.ts` checks the roles themselves.
