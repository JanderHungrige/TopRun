---
id: 203-rts-warpack-balance-2
title: RTS Warpacks II Balance - Counters in the Fight Lab and the Bands by Bot Playtests
edition: TopRun
depends_on: [199-rts-warpack-pit-2, 200-rts-warpack-yard-2, 201-rts-pack-brain-2, 153-rts-balance-kit, 158-rts-warpack-ai]
relates: [179-rts-campaign-balance, 198-rts-units-2-balance]
source_files:
  - src/data/rts/counters.ts
  - src/data/rts/warpack-kinds.ts
  - src/data/rts/difficulty-packs.ts
routes: []
models: []
test_files:
  - tests/unit/rts-counters.test.ts
  - tests/unit/rts-pack-balance.test.ts
  - tests/unit/rts-campaign-balance.test.ts
data_flow: writes-existing
last_synced: 2026-12-29
status: complete
phase: 1
mdd_version: 11
tags: [rts, balance, counters, fight-lab, warpacks, bot-playtest, ground-command]
path: Game/RTS/Balance/WarpacksTwo
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Warpacks II — Balance

## Counters (fight lab, doc 153)
The fighters among the eleven join the Warpack kinds of the counter test (`PACKS`) and are held to the bands against
the commander's six fighters (rifles, rockets, tank, artillery, gunship, Stomper): an unlisted pair between 0.5 and 2,
a designed counter at least 1.2 for its winner, a soft counter turned by twice the money and a hard one not.
- Fighters: gunner, harpooner, blimp, hurler.
- Specialists (held only to their listed counters, like the sniper and the buggy, doc 172): the skulker (its worth is
  the ambush, which the open-field lab does not show), the racer (a raider), the rattler (it can only hit fliers: its
  pairs with ground units are hard by rule), and — moved here by the lab, see Measured — the torch (fire beats every
  squad, as the commander's flame team, a specialist too) and the hauler (a carrier, like the commander's).
- Not in the lab: the patcher and the drummer (unarmed; their worth is in the army's).

Designed counters (start; what the lab measured and changed goes below):
- `tank > gunner` soft — a shell into a slow squad, and it outranges the pipes.
- `gunner > gunship` soft — four pipes against one big flier.
- `tank > torch` soft — armour against flames, and it outranges them.
- `torch > rifleman` soft — fire burns several figures, cover does not help.
- `harpooner > tank` soft — barbs made for large bodies, and the snare holds it in their range.
- `harpooner > stomper` soft — the same.
- `rifleman > harpooner` soft — five rifles against three slow harpoons.
- `rifleman > racer` soft, `tank > racer` soft, `racer > artillery` soft — a fast raider inside the minimum range.
- `skulker > rocket` soft, `sniper > skulker` soft, `flamer > skulker` soft.
- `rattler > gunship` hard, `rattler > strafer` hard.
- `rocket > hauler` soft — rockets into a large body; `hauler > rifleman` soft — armour 3 against rifles.
- `rocket > blimp` hard, `flakTank > blimp` hard, `rifleman > blimp` soft, `stomper > blimp` soft.
- `tank > hurler` hard, `stomper > hurler` hard — a siege gun cannot fire inside its minimum range (the lab made
  the tank's soft, see Measured).

## The bands by bot playtest
The brain's new mix must keep doc 158's ends and doc 179's campaign:
- the steady bot wins the skirmish map on Easy inside 15 minutes and does not win on Brutal inside 20;
- an undefended base holds 8 minutes on Easy and falls inside 6 on Brutal;
- the steady bot wins missions 1–4 on Easy and Normal inside par.

## Measured
Fight lab, 2026-12-29 (`matrix` + `pairExchange`, value = cost + 2 × scrap). First pass with doc 199/200's values,
the exchange the commander's unit got against each new one (above 1 = the commander's side wins):

| new kind | rifles | rockets | tank | artillery | gunship | Stomper |
|---|---|---|---|---|---|---|
| gunner | 0.60 | 0.30 | 1.96 | 0.80 | 0.14 | 1.04 |
| torch | 0.40 | 0.31 | 2.08 | 0.76 | — | 1.79 |
| harpooner | 3.10 | 1.37 | 0.91 | 0.88 | — | 0.50 |
| hauler | 0.64 | 3.77 | 1.93 | 0.43 | — | 10.13 |
| blimp | 1.66 | 25.78 | — | — | 1.00 | 3.66 |
| hurler | 0.69 | 1.11 | 1.90 | 0.89 | — | 4.29 |

("—": that side cannot hit the other; the lab skips the pair.) What broke and what changed:
- **Gunner** beat rifles 1.7 : 1 and held the Stomper even (1.04), where the Stomper should win: down to 170 hp and
  5 damage every 1 s (from 200 hp, 6 every 1.1 s). After: rifles 0.91, rockets 0.36, tank 3.36, artillery 1.25,
  gunship 0.19, Stomper 3.13 — even with rifles, the designed counters all hold.
- **Harpooner** did not beat the tank (1.10 < 1.2): 190 hp (from 165) and +32 vs large (from +27). After: rifles 2.89,
  rockets 0.86, tank 0.71 (1.41 its way), artillery 0.81, Stomper 0.39 (2.55 its way).
- **Torch** beat rockets 3.2 : 1 and rifles 2.5 : 1: fire beats every squad, as the commander's flame team — a
  specialist, not a band fighter. Its listed counters hold (`torch > rifleman` 2.51, `tank > torch` 2.08).
- **Hauler**: the Stomper crushed it 10 : 1 and it lost to artillery 2.3 : 1 — a carrier, not a fighter (the
  commander's carrier is a specialist too). Its counters hold (`rocket > hauler` 3.77, `hauler > rifleman` 1.56).
- **Money test** (`turnedByMoney`, 6 runs at twice the loser's money): `gunner > gunship` was never turned (0/6) —
  listed hard, not soft; `rocket > blimp` was turned 4/6 and `stomper > blimp` and `tank > hurler` 6/6 — listed
  soft, not hard. `flakTank > blimp`, `stomper > hurler` and both rattler counters were never turned: hard.
- The 25 new counters as listed in `counters.ts` (with `gunner > rocket`, which the lab found) all pass (exchange ≥ 1.2, money as their kind); every unlisted fighter
  pair is in its band (`rts-counters.test.ts`).

Bot playtests (`rts-pack-balance`, `rts-campaign-balance`, `rts-pack-ai`, `rts-missions`), with the new mix and the
mission rollout of doc 201: the steady bot still wins Easy inside 15 minutes and does not win Brutal inside 20; the
undefended base holds 8 minutes on Easy and falls inside 6 on Brutal; missions 1–4 are won on Easy and Normal inside par,
c1m6 Brutal is not won. All bands held at the first run, before and after the gunner and harpooner changes — no
difficulty value needed to move.
