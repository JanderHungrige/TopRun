import { DIFFICULTIES, type Difficulty } from '../../data/rts/difficulty';
import type { Family } from '../../data/rts/families';
import type { UiKey } from '../../i18n/ui-en';
import { t } from '../../i18n/i18n';
import { COLORS, text } from '../../render/text';
import { drawButton, drawPanel, type Button } from '../../ui/widgets';

// The match's MENU and the difficulty chooser (doc 143): before a match the player picks Easy, Normal, Hard or Brutal;
// the MENU pauses and offers the four (a change applies at once), RESUME and RESTART (back to the choice). In a campaign
// mission (doc 176) the MENU adds LEAVE (the mission is saved), and `replay` is the bar while a saved one is restored; a
// free skirmish (doc 190) has LEAVE too, unsaved.

export type Overlay = 'choose' | 'menu' | 'replay' | null;

const NAME: Readonly<Record<Difficulty, UiKey>> = { easy: 'rts.d.easy', normal: 'rts.d.normal', hard: 'rts.d.hard', brutal: 'rts.d.brutal' };
/** What each difficulty means, told for the family the player faces (docs 141, 158). */
const LINE: Readonly<Record<Family, Readonly<Record<Difficulty, UiKey>>>> = {
  swarm: { easy: 'rts.d.easyLine', normal: 'rts.d.normalLine', hard: 'rts.d.hardLine', brutal: 'rts.d.brutalLine' },
  warpack: { easy: 'rts.d.easyPack', normal: 'rts.d.normalPack', hard: 'rts.d.hardPack', brutal: 'rts.d.brutalPack' },
  steward: { easy: 'rts.d.easyGlow', normal: 'rts.d.normalGlow', hard: 'rts.d.hardGlow', brutal: 'rts.d.brutalGlow' },
};

export const difficultyName = (d: Difficulty): string => t(NAME[d]);

/** What a difficulty means against a family. */
export const levelLine = (family: Family, d: Difficulty): string => t(LINE[family][d]);

/** The difficulty a button stands for, if it is one. */
export const difficultyOf = (id: string): Difficulty | undefined => DIFFICULTIES.find((d) => id === `d:${d}`);

const CHOOSE = { x: 260, y: 140, w: 760, h: 400 };
const MENU = { x: 330, y: 200, w: 620, h: 320 };

/** The overlay's buttons: `d:<difficulty>`, `resume` and `restart`, and `quit` in a mission. */
export function overlayButtons(o: Overlay, current: Difficulty, quit = false): Button[] {
  if (o === 'choose') {
    return DIFFICULTIES.map((d, i) => ({ id: `d:${d}`, label: difficultyName(d), x: 290, y: 220 + i * 74, w: 200, h: 56, primary: d === current }));
  }
  if (o !== 'menu') return [];
  const levels = DIFFICULTIES.map((d, i) => ({ id: `d:${d}`, label: difficultyName(d), x: 352 + i * 146, y: 300, w: 136, h: 50, primary: d === current }));
  if (quit) {
    return [
      ...levels,
      { id: 'resume', label: t('rts.m.resume'), x: 352, y: 420, w: 184, h: 54, primary: true },
      { id: 'restart', label: t('rts.m.restart'), x: 548, y: 420, w: 184, h: 54 },
      { id: 'quit', label: t('rts.c.quit'), x: 744, y: 420, w: 184, h: 54 },
    ];
  }
  return [
    ...levels,
    { id: 'resume', label: t('rts.m.resume'), x: 420, y: 430, w: 210, h: 54, primary: true },
    { id: 'restart', label: t('rts.m.restart'), x: 650, y: 430, w: 210, h: 54 },
  ];
}

/** `quit`: the MENU has LEAVE, with `note` under it (a mission is saved, a skirmish is not, doc 190). */
export function drawOverlay(ctx: CanvasRenderingContext2D, o: Overlay, current: Difficulty, family: Family, time: number,
  quit = false, note: UiKey = 'rts.c.saved'): void {
  if (!o || o === 'replay') return;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  const box = o === 'choose' ? CHOOSE : MENU;
  drawPanel(ctx, box, { fill: COLORS.panel, edge: COLORS.panelEdge });
  const title = o === 'choose' ? t('rts.m.choose') : t('rts.m.paused');
  text(ctx, title, 640, box.y + 50, { size: 30, display: true, align: 'center', color: COLORS.gold, shadow: true });
  const buttons = overlayButtons(o, current, quit);
  for (const b of buttons) drawButton(ctx, b, b.primary === true, time);
  if (o === 'choose') {
    DIFFICULTIES.forEach((d, i) => text(ctx, t(LINE[family][d]), 512, 254 + i * 74, { size: 16, color: COLORS.ink, maxWidth: 484 }));
    return;
  }
  text(ctx, t('rts.m.difficulty'), 640, 288, { size: 14, align: 'center', color: COLORS.dim });
  text(ctx, t(LINE[family][current]), 640, 385, { size: 15, align: 'center', color: COLORS.ink, maxWidth: 560 });
  if (quit) text(ctx, t(note), 640, 498, { size: 13, align: 'center', color: COLORS.dim, maxWidth: 580 });
}
