import type { BuildingStats, UnitStats, Weapon } from './match-kinds';

// Builders for the unit and building tables (match-kinds.ts, warpack-kinds.ts): the defaults every row shares. Types
// only come from match-kinds, so the tables can import these without a cycle at load time.

export const melee = (damage: number, cooldown: number): Weapon => ({ damage, range: 0.3, cooldown, look: 'melee' });

/** No gun at all (doc 168): it hits nothing, so the unit never takes a target. */
export const UNARMED: Weapon = { damage: 0, range: 0, cooldown: 1, hits: 'none', look: 'melee' };

type UnitBase = Omit<UnitStats, 'fuel' | 'worker' | 'vehicle' | 'air' | 'large'> &
  Partial<Pick<UnitStats, 'fuel' | 'worker' | 'vehicle' | 'air' | 'large'>>;
export const unit = (u: UnitBase): UnitStats => ({ fuel: 0, worker: false, vehicle: false, air: false, large: false, ...u });

type Defaulted = 'side' | 'solid' | 'targetable' | 'trains' | 'dropOff' | 'supply' | 'power' | 'fuel' | 'sight';
export type Plain = Omit<BuildingStats, Defaulted> & Partial<Pick<BuildingStats, Exclude<Defaulted, 'side'>>>;

export const ours = (b: Plain): BuildingStats => ({
  side: 0, solid: true, targetable: true, trains: [], dropOff: false, supply: 0, power: 0, fuel: 0, sight: 6, ...b,
});
export const theirs = (b: Plain): BuildingStats => ({ ...ours(b), side: 1 });
export const lineOf = (cost: number, time: number, hp: number, armour: number): Plain => ({
  cost, time, hp, armour, size: 1, line: true, sight: 3,
});
