import { BUILDINGS, SUPPLY_MAX, UNITS, type Side } from '../../data/rts/match-kinds';
import type { Match } from './match';
import { powerOf } from './match-tech';
import { CAMP_SUPPLY, mineBuilding, mineUnit } from './allies';
import { podSupply } from './renewal';

// Supply and power (doc 128): units draw supply, which the main building and quarters (nests for the hive) give;
// finished buildings make or draw power. Short power slows training and switches the powered defences off.

/** Supply drawn (units alive and units in training) and given (finished buildings), per side. */
export function supply(m: Match, side: Side): { used: number; cap: number } {
  let used = 0;
  let cap = 0;
  for (const u of m.units) if (u.side === side && u.hp > 0 && !u.held && !u.wild && mineUnit(m, side, u.kind)) used += UNITS[u.kind].supply;
  used += podSupply(m, side); // the fallen waiting to be renewed (doc 163)
  for (const b of m.buildings) {
    if (b.side !== side || b.hp <= 0 || b.held || !mineBuilding(m, side, b.kind)) continue;
    if (b.done) cap += BUILDINGS[b.kind].supply;
    const k = b.queue[0];
    if (b.training && k) used += UNITS[k].supply;
  }
  return { used, cap: Math.min(side === 1 && m.camps.length > 0 ? CAMP_SUPPLY : SUPPLY_MAX, cap) };
}

/** Power made and drawn by a side's finished buildings. */
export function power(m: Match, side: Side): { made: number; drawn: number } {
  let made = 0;
  let drawn = 0;
  for (const b of m.buildings) {
    if (b.side !== side || !b.done || b.hp <= 0 || b.held) continue;
    const p = powerOf(m, side, b.kind);
    if (p > 0) made += p;
    else drawn -= p;
  }
  return { made, drawn };
}

/** The share of the power a side draws that it makes: 1 when it has enough. */
export function powerShare(m: Match, side: Side): number {
  const { made, drawn } = power(m, side);
  return drawn > made ? made / drawn : 1;
}

/** Notes each side's power share for this tick, and tells a side once when its power runs short (again only after it
 * was back to full). */
export function watchPower(m: Match): void {
  for (const side of [0, 1] as const) {
    m.share[side] = powerShare(m, side);
    const short = m.share[side] < 1;
    if (short && !m.lowPower[side]) m.events.push({ type: 'lowPower', side });
    m.lowPower[side] = short;
  }
}
