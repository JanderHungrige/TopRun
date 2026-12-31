import { UNITS } from '../../data/rts/match-kinds';
import { isUnit, type Match, type Unit } from './match';

// Control groups and hotkeys (doc 143): nine groups of the commander's units, the keys that select, store and add to
// them, and the panel's hotkeys by place (Q W E R T, A S D F G).

export const GROUPS = 9;
export type Groups = number[][];

export const newGroups = (): Groups => Array.from({ length: GROUPS }, () => []);

/** The live own units among ids. */
const ownUnits = (m: Match, ids: readonly number[]): Unit[] =>
  ids.map((id) => m.byId.get(id)).filter((u): u is Unit => isUnit(u) && u.side === 0 && u.hp > 0 && !u.held);

/** Group n (1–9): its live own units' ids. */
export const groupOf = (m: Match, g: Groups, n: number): number[] => ownUnits(m, g[n - 1] ?? []).map((u) => u.id);

/** Stores the own units of a selection in group n (a building selection leaves it as it was). */
export function setGroup(m: Match, g: Groups, n: number, ids: readonly number[]): boolean {
  const units = ownUnits(m, ids);
  if (units.length === 0 || n < 1 || n > GROUPS) return false;
  g[n - 1] = units.map((u) => u.id);
  return true;
}

/** Whether a plain tap on slot n stores the selection: the slot is empty and own units are selected (doc 257). */
export const slotTakes = (m: Match, g: Groups, ids: readonly number[], n: number): boolean =>
  groupOf(m, g, n).length === 0 && ownUnits(m, ids).length > 0;

/** Adds the own units of a selection to group n. */
export function addToGroup(m: Match, g: Groups, n: number, ids: readonly number[]): boolean {
  const have = groupOf(m, g, n);
  return setGroup(m, g, n, [...have, ...ids.filter((id) => !have.includes(id))]);
}

/** The middle of some units (for the camera), or null for none. */
export function middleOf(m: Match, ids: readonly number[]): { x: number; y: number } | null {
  const units = ownUnits(m, ids);
  if (units.length === 0) return null;
  return { x: units.reduce((s, u) => s + u.x, 0) / units.length, y: units.reduce((s, u) => s + u.y, 0) / units.length };
}

/** Every own fighter (ARMY, key 0). */
export const armyIds = (m: Match): number[] => m.units.filter((u) => u.side === 0 && !u.held && !UNITS[u.kind].worker).map((u) => u.id);

/** The panel's hotkeys by button place. */
export const HOTKEYS: readonly string[] = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG'];

/** The letter shown on the panel button at place i, or null. */
export const hotkeyLabel = (i: number): string | null => HOTKEYS[i]?.slice(3) ?? null;

export interface KeyPress {
  code: string;
  ctrl: boolean;
  shift: boolean;
}

export type KeyAction =
  | { type: 'group'; n: number; op: 'select' | 'set' | 'add' }
  | { type: 'army' }
  | { type: 'slot'; i: number }
  | { type: 'alert' }
  | { type: 'escape' }
  | { type: 'menu' }
  | { type: 'zoom'; dir: 1 | -1 };

/** What a key press means in the match (arrow keys pan while held and are not presses). */
export function keyAction(k: KeyPress): KeyAction | null {
  const digit = /^Digit(\d)$/.exec(k.code)?.[1];
  if (digit === '0') return { type: 'army' };
  if (digit) return { type: 'group', n: Number(digit), op: k.ctrl ? 'set' : k.shift ? 'add' : 'select' };
  const slot = HOTKEYS.indexOf(k.code);
  if (slot >= 0) return { type: 'slot', i: slot };
  if (k.code === 'Space') return { type: 'alert' };
  if (k.code === 'Escape') return { type: 'escape' };
  if (k.code === 'KeyP') return { type: 'menu' };
  if (k.code === 'Minus' || k.code === 'NumpadSubtract') return { type: 'zoom', dir: -1 };
  if (k.code === 'Equal' || k.code === 'NumpadAdd') return { type: 'zoom', dir: 1 };
  return null;
}
