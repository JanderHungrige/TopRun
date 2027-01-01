import { describe, expect, it } from 'vitest';
import type { UnitKind } from '../../src/data/rts/match-kinds';
import type { Order } from '../../src/game/rts/match';
import { RECOIL, unitPose, working, type PoseUnit } from '../../src/render/rts/art-pose';
import { bodyFacing } from '../../src/render/rts/draw-unit';

// Which pose a unit's sprite shows (doc 145): walking, aiming, the recoil after a shot, working, standing; fliers never
// stand.

const unit = (kind: UnitKind, more: Partial<PoseUnit> = {}): PoseUnit =>
  ({ id: 7, kind, moving: false, target: 0, cooldown: 0, order: { type: 'idle' }, heals: 0, ...more });
const mining: Order = { type: 'gather', patch: 3, phase: 'mine', t: 0 };

describe('RTS unit poses (doc 145)', () => {
  it('stands when idle', () => {
    expect(unitPose(unit('rifleman'), 3.2)).toBe('stand');
  });

  it('walks while moving, the frame advancing with time', () => {
    const u = unit('rifleman', { moving: true });
    const frames = new Set([0, 0.1, 0.2, 0.3, 0.4, 0.5].map((t) => unitPose(u, t)));
    for (const f of frames) expect(f).toMatch(/^walk[0-3]$/);
    expect(frames.size).toBeGreaterThan(1);
  });

  it('starts each unit at its own point of the walk cycle', () => {
    const a = [0, 0.11, 0.23].map((t) => unitPose(unit('rifleman', { id: 1, moving: true }), t));
    const b = [0, 0.11, 0.23].map((t) => unitPose(unit('rifleman', { id: 2, moving: true }), t));
    expect(a).not.toEqual(b);
  });

  it('aims at a target, and recoils just after a shot', () => {
    expect(unitPose(unit('tank', { target: 9, cooldown: 0 }), 1)).toBe('act0');
    expect(unitPose(unit('tank', { target: 9, cooldown: 1.8 - RECOIL / 2 }), 1)).toBe('act1');
    expect(unitPose(unit('tank', { target: 9, cooldown: 1.0 }), 1)).toBe('act0');
  });

  it('walks rather than aims while it moves toward a target', () => {
    expect(unitPose(unit('warrior', { target: 9, moving: true }), 0.5)).toMatch(/^walk/);
  });

  it('works a patch, a site or a repair, swapping two frames', () => {
    const u = unit('engineer', { order: mining });
    expect(working(u)).toBe(true);
    const poses = new Set([0, 0.25, 0.5, 0.75].map((t) => unitPose(u, t)));
    expect([...poses].sort()).toEqual(['act0', 'act1']);
    expect(working(unit('engineer', { order: { type: 'gather', patch: 3, phase: 'back', t: 0 } }))).toBe(false);
    expect(working(unit('engineer', { order: { type: 'build', kind: 'hq', cx: 1, cy: 1, site: 5, paid: true } }))).toBe(true);
    expect(working(unit('engineer', { order: { type: 'build', kind: 'hq', cx: 1, cy: 1, site: 0, paid: false } }))).toBe(false);
    expect(working(unit('engineer', { order: { type: 'repair', target: 4 } }))).toBe(true);
    expect(working(unit('engineer', { order: mining, moving: true }))).toBe(false);
  });

  it('turns a gunship’s whole body to its aim, other units by their hull', () => {
    expect(bodyFacing({ kind: 'gunship', hull: 1, turret: 2 })).toBe(2);
    expect(bodyFacing({ kind: 'tank', hull: 1, turret: 2 })).toBe(1);
    expect(bodyFacing({ kind: 'rifleman', hull: 1, turret: 2 })).toBe(1);
  });

  it('never stands a flier', () => {
    for (const kind of ['gunship', 'glider'] as const) {
      for (const t of [0, 0.3, 1.7]) expect(unitPose(unit(kind), t), kind).toMatch(/^walk/);
    }
  });

  it('shows the horn at the mouth of the one who is blowing it, and of nobody else (doc 274)', () => {
    const caller = unit('stormcaller', { id: 7 });
    expect(unitPose(caller, 1, 7)).toBe('blow');
    expect(unitPose(caller, 1, 8)).not.toBe('blow');
    expect(unitPose(caller, 1)).not.toBe('blow');
  });
});
