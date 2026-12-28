---
id: 163-rts-rifts-renewal
title: RTS Rifts and Renewal - Callers' Rifts for Reinforcements and the Gate That Brings the Fallen Back
edition: TopRun
depends_on: [160-rts-stewards, 161-rts-shields]
relates: [164-rts-steward-ai, 166-rts-steward-art, 128-rts-supply-power]
source_files:
  - src/game/rts/rifts.ts
  - src/game/rts/renewal.ts
  - src/game/rts/match-orders.ts
  - src/game/rts/match-step.ts
  - src/game/rts/match-economy.ts
  - src/game/rts/match-power.ts
  - src/game/rts/match-types.ts
  - src/game/rts/match.ts
routes: []
models: []
test_files:
  - tests/unit/rts-rifts.test.ts
  - tests/unit/rts-renewal.test.ts
data_flow: writes-existing
last_synced: 2026-12-28
status: complete
phase: 1
mdd_version: 11
tags: [rts, stewards, rift, teleport, renewal, reinforcement, ground-command]
path: Game/RTS/Rifts and Renewal
integration_contracts: []
satisfies_contracts: []
security_read_sites: []
known_issues: []
---

# RTS Rifts and Renewal

## Purpose
Two of the report's Steward tricks, each with a **visible, destructible source** (*"Jede Stärke hat eine sichtbare,
zerstörbare Quelle"*):
- **Rifts** — a caller opens a rift where it stands, and reinforcements step through it to the front. Kill the caller
  or the rift and it closes. (The report: teleporting units must be weaker for it — the rift lasts 45 seconds and the
  caller needs a minute between rifts.)
- **The renewal gate** — fallen Stewards wait in its pods and come back after a while; destroy the gate and the ones
  waiting are lost for good (KING Art's answer to mass revival, report: *"fällt es, sind die wartenden Einheiten
  endgültig verloren"*).

## Rifts (`rifts.ts`)
- Order `{ type: 'rift', id }` for a caller (`'kind'` for any other unit): refused (`'locked'`) until its `charge` (a new unit field, seconds to the
  next rift) is 0, (`'fuel'`) without 50 light, (`'place'`) with no room. The rift — a 2 × 2 building of kind `rift`,
  not solid (units walk over it), targetable, armour 0, no shield — opens on the free cells nearest the caller
  (`findSite`; it needs no glow).
- **Opening:** it grows by itself for 3 seconds (a site, telegraphed by its look and an event `{ type: 'rift', side,
  x, y }` for the scene's chord); then it is **open for 45 seconds** (`Building.life`). The caller's `charge` is 60
  seconds from the order.
- **It closes** when its life runs out or its caller dies (`Building.link` = the caller's id): it is taken off the map
  at once, without a death blast (event `{ type: 'riftClosed', side, x, y }`). Destroyed by fire it dies like any
  building.
- **While open:**
  - every fighter a Steward production building finishes steps out of the side's newest open rift instead of the
    building, and does not walk to the building's rally point (workers still at home; `arrivalFor` in `spawn`);
  - every 2 seconds the rift takes one idle Steward fighter from home (standing within 12 cells of a beacon, no target,
    more than 15 cells from the rift) and sets it down beside the rift — at most 8 a rift (`Building.pulled`).
  - Event `{ type: 'stepped', side, x, y }` for each arrival (a flash and a soft sound, doc 166).
- The rift does not count as a main building, gives no supply and cannot be selected for orders.

## Renewal (`renewal.ts`)
- When a Steward fighter (not a gleaner) dies, the nearest finished renewal gate of its side with a free pod (four a
  gate) takes it: `Building.pods` gets `{ kind, left }` with `left` = 20 + 5 × its supply seconds (a lancer 30, a
  bulwark 50).
- Pods count down while the gate stands; at 0 the unit steps out beside the gate with full hit points and shield,
  rank lost (its damage dealt starts at 0), and an event `{ type: 'renewed', side, kind, x, y }`.
- Pods count as used supply (doc 128), so the gate never lets the side over its cap.
- **The gate destroyed:** its pods are lost (event `{ type: 'podsLost', side, x, y, n }`); a death on the map with no
  gate free is a normal death.
- The dead still count in the side's losses (the death happened); `trained` does not count a renewal.

## Test plan
- A caller with charge and 50 light opens a rift beside it; without light the order is refused; a second rift is
  refused for 60 seconds.
- The rift opens after 3 seconds, a chamber's new lancer steps out of it, and idle lancers at home are pulled through
  one every 2 seconds, at most 8.
- Killing the caller closes the rift; so does its life running out.
- A lancer dying with a renewal gate standing comes back after 30 seconds at full health; with the gate destroyed in
  between it does not, and the pods are reported lost.
- Pods count as supply.
