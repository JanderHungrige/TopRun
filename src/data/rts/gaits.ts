import type { UnitKind } from './match-kinds';

// What each unit leaves on the ground (doc 236): treads, wheels, boots, claws or heavy feet; null for what flies or
// floats. Looks only.

export type GaitKind = 'tread' | 'wheel' | 'boot' | 'claw' | 'stomp';

export interface Gait {
  kind: GaitKind;
  /** Cells travelled between two marks. */
  step: number;
  /** From the middle to each track, wheel or foot, in cells. */
  gauge: number;
  /** How hard it wears the ground, 1 for a pair of boots. */
  weight: number;
}

const tread = (gauge: number, weight = 4): Gait => ({ kind: 'tread', step: 0.14, gauge, weight });
const wheel = (gauge: number, weight = 2.5): Gait => ({ kind: 'wheel', step: 0.16, gauge, weight });
const claw = (gauge: number, weight = 1): Gait => ({ kind: 'claw', step: 0.3, gauge, weight });
const stomp = (gauge: number): Gait => ({ kind: 'stomp', step: 0.75, gauge, weight: 6 });
const BOOT: Gait = { kind: 'boot', step: 0.26, gauge: 0.05, weight: 1 };

export const GAITS: Readonly<Record<UnitKind, Gait | null>> = {
  // the commander's
  engineer: BOOT, rifleman: BOOT, rocket: BOOT, medic: BOOT, sniper: BOOT, flamer: BOOT, mortar: BOOT, commando: BOOT,
  crawler: tread(0.24), tank: tread(0.285), flakTank: tread(0.285), carrier: tread(0.28), minelayer: tread(0.27),
  artillery: wheel(0.27, 4), buggy: wheel(0.22), ambulance: wheel(0.23), kitchen: wheel(0.23), stomper: stomp(0.3),
  gunship: null, lifter: null, strafer: null,
  // the Swarm
  drone: claw(0.14), warrior: claw(0.13), spitter: claw(0.15), burster: claw(0.12), quill: claw(0.16), delver: claw(0.18, 2),
  spinner: claw(0.17), nurse: claw(0.16), borer: claw(0.2, 2), brute: stomp(0.24), bombard: stomp(0.26), maw: stomp(0.3),
  glider: null, feeler: null, thorn: null, bearer: null, drifter: null,
  // the Warpacks
  scav: BOOT, brawler: BOOT, lobber: BOOT, sapper: BOOT, ringleader: BOOT, gunner: BOOT, torch: BOOT, harpooner: BOOT,
  skulker: BOOT, patcher: BOOT, drummer: BOOT, walker: stomp(0.28), hurler: wheel(0.26, 4), racer: wheel(0.14),
  rattler: wheel(0.24), hauler: wheel(0.27, 4), kite: null, blimp: null,
  // the Ice Hewers: bare feet wound in pelts, runners, a beast's heavy tread
  cutter: BOOT, axer: BOOT, icethrower: BOOT, damper: BOOT, driftstalker: BOOT, stormcaller: stomp(0.18), shagback: stomp(0.34),
  sledge: tread(0.16, 2), glacier: tread(0.24, 4), stormbird: null,
  // the Stewards float
  gleaner: null, lancer: null, seer: null, caller: null, bulwark: null, duelist: null, glint: null, piercer: null,
  binder: null, weaver: null, shroud: null, luminary: null, skimmer: null, glimmer: null, dart: null, ferry: null, sail: null,
};
