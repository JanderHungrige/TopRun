import type { AvatarId } from './profiles';

// NEW PILOT's card grid (doc 08): rows of five in the owner's order (2026-10-27), CREATE YOUR OWN as the very last
// card. Pure.

export const NEW_PILOT_COLS = 5;

export type PilotCard = AvatarId | 'own';

/** Every preset once plus CREATE YOUR OWN, row by row as the owner placed them; CREATE YOUR OWN stays last. */
export const CARD_ORDER: readonly PilotCard[] = Object.freeze([
  'pilot1', 'pilot2', 'pilot3', 'pilot4', 'pilot10',
  'pilot5', 'pilot6', 'pilot7', 'pilot8', 'pilot9',
  'pilot12', 'pilot13', 'pilot15', 'pilot19', 'pilot14',
  'pilot11', 'pilot16', 'pilot17', 'pilot18', 'pilot20',
  'pilot21', 'pilot22', 'pilot23', 'own',
] as const);

export const cardCell = (i: number, cols = NEW_PILOT_COLS): { row: number; col: number } =>
  ({ row: Math.floor(i / cols), col: i % cols });

/** The grid's smallest margin above and below, and the gap between cards (logical px). */
export const GRID_MARGIN = 18;
export const GRID_GAP = 6;
/** The largest card: four rows fit at this size, and a bigger one would reach the left column. */
const MAX_CARD_H = 162;

/** Card size for `count` cards: the rows share the screen height; 5:6 on a 6 px step, never above 135 × 162. */
export function gridCard(count: number, cols = NEW_PILOT_COLS): { w: number; h: number; rows: number } {
  const rows = Math.max(1, Math.ceil(count / cols));
  const fit = (720 - 2 * GRID_MARGIN - (rows - 1) * GRID_GAP) / rows;
  const h = Math.min(MAX_CARD_H, Math.floor(fit / 6) * 6);
  return { w: (h / 6) * 5, h, rows };
}

/** ←/→ walk every card, wrapping; ↑/↓ change row in the same column, clamped to the last card. */
export function moveCard(i: number, dx: number, dy: number, count: number, cols = NEW_PILOT_COLS): number {
  if (count <= 0) return 0;
  if (dy === 0) return (((i + dx) % count) + count) % count;
  const j = i + dy * cols;
  if (j < 0) return i;
  if (j < count) return j;
  return cardCell(i, cols).row < cardCell(count - 1, cols).row ? count - 1 : i;
}
