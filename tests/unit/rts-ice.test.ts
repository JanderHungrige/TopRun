import { describe, expect, it } from 'vitest';
import { ICE } from '../../src/data/rts/cold';
import { UNITS, type Weapon } from '../../src/data/rts/match-kinds';
import type { Match, Unit } from '../../src/game/rts/match';
import { heavy, inHole, onLake, strikeIce, weighs } from '../../src/game/rts/ice';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { KIND, kindAt } from '../../src/game/rts/terrain';
import { put, run, snow, winter } from './rts-winter-kit';

// Frozen lakes (doc 268): the short way for whoever walks, a grave for tanks.

/** A lake from top to bottom through the middle but for a way round at the south edge. */
const LAKE = snow({ lakes: [[26, 0, 36, 52]] });
const MIDDLE = 30.5;
const strength = (m: Match, x: number, y: number): number => m.cold!.ice[Math.floor(y) * m.cells + Math.floor(x)] ?? -1;
const shell: Weapon = { ...UNITS.artillery.weapon, splash: 1.5, damage: 40 };

/** Sends a unit somewhere and tells the cells of ice it stood on. */
function walk(m: Match, u: Unit, x: number, y: number, seconds: number): number {
  issue(m, u.side, { type: 'move', ids: [u.id], x, y });
  let wet = 0;
  for (let i = 0; i < seconds * 20 && u.hp > 0; i++) {
    stepMatch(m);
    if (onLake(m, u.x, u.y)) wet++;
  }
  return wet;
}

describe('Ice (doc 268)', () => {
  it('lies where the map says, open to walk, at full strength', () => {
    const m = winter(LAKE);
    expect(kindAt(m.ground, m.cells, 30, 30)).toBe('ice');
    expect(m.cold!.lake.length).toBeGreaterThan(300);
    expect(m.cold!.lake.every((i) => m.ground.kind[i] === KIND.ice && m.cold!.ice[i] === ICE.full && m.grid.blocked[i] === 0)).toBe(true);
    expect(winter().cold!.lake).toHaveLength(0);
  });

  it('knows who is heavy', () => {
    expect([heavy('tank'), heavy('artillery'), heavy('stomper'), heavy('brute')]).toEqual([true, true, true, true]);
    expect([weighs('rifleman'), weighs('warrior'), weighs('bulwark'), weighs('gunship')]).toEqual([0, 0, 0, 0]);
    expect([weighs('buggy'), weighs('kitchen'), weighs('stomper')]).toEqual([ICE.light, ICE.light, ICE.stomper]);
  });

  it('bears a hundred squads and heals when a wagon has passed', () => {
    const m = winter(LAKE);
    for (let i = 0; i < 20; i++) put(m, 0, 'rifleman', MIDDLE + (i % 5) * 0.2, 30 + Math.floor(i / 5) * 0.2);
    run(m, 20);
    expect(m.cold!.holes).toHaveLength(0);
    const at = Math.floor(40) * m.cells + 30;
    m.cold!.ice[at] = 60;
    run(m, 5);
    expect(m.cold!.ice[at]).toBeGreaterThan(75);
  });

  it('breaks under a tank that stops on it; the tank sinks without a wreck, and the hole blocks until it freezes over', () => {
    const m = winter(LAKE);
    const t = put(m, 0, 'tank', MIDDLE, 30.5);
    let sunk = false;
    for (let i = 0; i < 20 * 4; i++) {
      stepMatch(m);
      sunk ||= m.events.some((e) => e.type === 'sunk');
    }
    expect([sunk, t.hp <= 0, m.wrecks.length, m.cold!.embers.length]).toEqual([true, true, 0, 0]);
    expect([inHole(m, MIDDLE, 30.5), m.cold!.holes.length]).toEqual([true, 1]);
    run(m, ICE.hole);
    expect([inHole(m, MIDDLE, 30.5), m.cold!.holes.length]).toEqual([false, 0]);
    expect(strength(m, MIDDLE, 30.5)).toBeGreaterThanOrEqual(ICE.refrozen);
  });

  it('breaks under shells: a squad climbs out hurt, soaked and on firm ground', () => {
    const m = winter(LAKE);
    const u = put(m, 0, 'rifleman', MIDDLE, 30.5);
    const full = u.hp;
    for (let i = 0; i < 4; i++) strikeIce(m, shell, MIDDLE, 30.5);
    run(m, 1);
    expect(m.cold!.holes.length).toBeGreaterThan(3);
    expect([u.hp > 0, u.hp < full * 0.7, u.warm < 2]).toEqual([true, true, true]);
    expect(inHole(m, u.x, u.y)).toBe(false);
  });

  it('melts beside a fire', () => {
    const m = winter(LAKE);
    const k = put(m, 0, 'kitchen', 25.5, 30.5);
    k.order = { type: 'stop' };
    run(m, 30);
    expect(m.cold!.holes.length).toBeGreaterThan(0);
  });

  it('is the short way for a squad; a tank goes round it by itself, and so does the enemy\'s', () => {
    for (const side of [0, 1] as const) {
      const [a, b] = [winter(LAKE), winter(LAKE)];
      const squad = put(a, side, side === 0 ? 'rifleman' : 'warrior', 20, 40);
      const tank = put(b, side, side === 0 ? 'tank' : 'brute', 20, 40);
      expect(walk(a, squad, 44, 40, 25), `${side} squad`).toBeGreaterThan(20);
      expect(walk(b, tank, 44, 40, 50), `${side} heavy`).toBe(0);
      expect([tank.hp > 0, tank.x > 37], `${side} heavy is over`).toEqual([true, true]);
    }
  });

  it('carries a tank only when it is sent onto it', () => {
    const m = winter(LAKE);
    const t = put(m, 0, 'tank', 22, 40);
    expect(walk(m, t, MIDDLE, 40.5, 12)).toBeGreaterThan(0);
  });

  it('keeps a group with a tank in it together, round the lake', () => {
    const m = winter(LAKE);
    const [t, u] = [put(m, 0, 'tank', 20, 40), put(m, 0, 'rifleman', 20, 42)];
    issue(m, 0, { type: 'move', ids: [t.id, u.id], x: 44, y: 40 });
    let wet = 0;
    for (let i = 0; i < 20 * 40; i++) {
      stepMatch(m);
      if (onLake(m, u.x, u.y) || onLake(m, t.x, t.y)) wet++;
    }
    expect([wet, t.x > 37, u.x > 37]).toEqual([0, true, true]);
  });
});
