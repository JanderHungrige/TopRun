import { formatMoney } from '../core/math';
import { isFieldWorld, WORLD_IDS, worldOpen, type WorldId } from '../game/field-worlds';
import type { GameContext } from '../game/state';
import { t } from '../i18n/i18n';
import type { UiKey } from '../i18n/ui-en';
import { drawAdminBadge } from '../render/admin-badge';
import { drawPilotAvatar, pilotFace } from '../render/avatars';
import { COLORS, measure, text } from '../render/text';
import { drawButton, hit } from '../ui/widgets';
import { chipRect, drawGlobe, drawGlobeLocked, drawMapPicker, GLOBE, lockedNote } from './map-globe';

// The top of every world's map (docs 03, 35, 48, 253): the world's name and progress, the globe with its picker, the pilot
// and MENU — the same bar over the seven flown worlds and the Ground Command's.

/** The MENU button top right; BASE moved down next to LAUNCH and HANGAR (owner, 2026-10-28: one place). */
export const MENU_BTN = { x: 1150, y: 14, w: 110, h: 44 };
/** Left edge of the callsign and money in the top bar; the avatar sits just left of it. */
const PILOT_X = 860;

export const WORLD_TITLE: Readonly<Record<WorldId, UiKey>> = {
  1: 'map.title', 2: 'map.title2', 3: 'map.title3', 4: 'map.title4', 5: 'map.title5', 6: 'map.title6', 7: 'map.title7', 8: 'map.title8', 9: 'map.title9', 10: 'map.title10', 11: 'map.title11',
};
const WON: Readonly<Record<WorldId, UiKey>> = {
  1: 'map.campaignComplete', 2: 'map.campaign2Complete', 3: 'map.campaign3Complete', 4: 'map.campaign4Complete', 5: 'map.campaign5Complete',
  6: 'map.campaign6Complete', 7: 'map.campaign7Complete', 8: 'map.campaign8Complete', 9: 'map.campaign9Complete', 10: 'map.campaign10Complete',
  11: 'map.campaign11Complete',
};

/** The globe: its picker while open, and the note when a closed world was picked. */
export class WorldPicker {
  private focus: WorldId | null = null;
  private locked = 0;
  private note = '';

  constructor(private readonly game: GameContext) {}

  get open(): boolean {
    return this.focus !== null;
  }

  /** The globe opens or closes the picker (doc 48). */
  toggle(on: WorldId): void {
    this.focus = this.focus === null ? on : null;
    this.game.audio.play(this.focus === null ? 'uiBack' : 'uiSelect');
  }

  /** The note fades; call every frame. */
  step(dt: number): void {
    this.locked = Math.max(0, this.locked - dt);
  }

  /** The open picker's input: ←/→ move, ENTER picks, ESC or G closes, a tap picks a chip or closes it. An open world
   * picked is returned; a closed one says when it opens. */
  input(on: WorldId): WorldId | null {
    const input = this.game.input;
    const focus = this.focus ?? on;
    const i = WORLD_IDS.indexOf(focus);
    if (input.pressed('left')) this.focus = WORLD_IDS[Math.max(0, i - 1)] ?? focus;
    if (input.pressed('right')) this.focus = WORLD_IDS[Math.min(WORLD_IDS.length - 1, i + 1)] ?? focus;
    const tap = input.taps[0];
    if (tap) {
      const chip = WORLD_IDS.find((c) => hit(tap, chipRect(c)));
      if (chip) return this.pick(chip);
      this.toggle(on);
    } else if (input.pressed('confirm')) return this.pick(this.focus ?? focus);
    else if (input.pressed('back') || input.pressed('globe')) this.toggle(on);
    return null;
  }

  private pick(w: WorldId): WorldId | null {
    this.focus = null;
    if (worldOpen(this.game.save, w)) {
      this.game.audio.play('uiSelect');
      return w;
    }
    this.locked = 2.2;
    this.note = lockedNote(w);
    this.game.audio.play('denied');
    return null;
  }

  drawGlobe(ctx: CanvasRenderingContext2D, on: WorldId, time: number): void {
    drawGlobe(ctx, on, WORLD_IDS.some((x) => x !== on && worldOpen(this.game.save, x)), time);
    if (this.locked > 0) drawGlobeLocked(ctx, this.locked, this.note);
  }

  /** The chips, over everything else. */
  drawChips(ctx: CanvasRenderingContext2D, on: WorldId): void {
    if (this.focus !== null) drawMapPicker(ctx, on, this.focus, (c) => worldOpen(this.game.save, c));
  }
}

export interface MapTop {
  world: WorldId;
  progress: string;
  won: boolean;
}

export function drawMapTop(ctx: CanvasRenderingContext2D, game: GameContext, top: MapTop, picker: WorldPicker, time: number): void {
  const s = game.save;
  text(ctx, t(WORLD_TITLE[top.world]), 24, 46, { size: 26, display: true, italic: true, color: COLORS.ink, maxWidth: 430 });
  text(ctx, top.progress, 470, 44, { size: 15, color: COLORS.dim, maxWidth: GLOBE.x - 480 });
  picker.drawGlobe(ctx, top.world, time);
  const pilot = game.profile;
  if (pilot) {
    drawPilotAvatar(ctx, pilotFace(pilot), { x: PILOT_X - 60, y: 8, w: 50, h: 60 }, { t: time, mood: 'happy' });
    text(ctx, pilot.callsign, PILOT_X, 32, { size: 17, display: true, color: COLORS.gold, maxWidth: MENU_BTN.x - PILOT_X - 12 });
    if (s.admin) drawAdminBadge(ctx, t('pilots.admin'), PILOT_X + measure(ctx, pilot.callsign, 17, true) + 10, 31);
  }
  if (!isFieldWorld(top.world)) text(ctx, formatMoney(s.money), PILOT_X, 60, { size: 20, display: true, color: COLORS.green, maxWidth: MENU_BTN.x - PILOT_X - 12 });
  drawButton(ctx, { id: 'title', label: t('map.menu'), ...MENU_BTN }, false, time);
  if (top.won) text(ctx, t(WON[top.world]), 470, 66, { size: 13, color: COLORS.gold, maxWidth: GLOBE.x - 480 });
}
