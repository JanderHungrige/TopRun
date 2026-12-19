import type { Scene } from '../core/scene';
import type { ModuleId } from '../data/ship-modules';
import { buyLaser, buyModule, buyShipMark, canBuyLaser, canBuyModule, canBuyShipMark } from '../game/ship-shop';
import type { GameContext } from '../game/state';
import { t } from '../i18n/i18n';
import { PictureView } from '../ui/picture-view';
import { hit } from '../ui/widgets';
import { markName } from './hangar-items';
import { ShipBuilder } from './shipyard-drag';
import { PAINT_BTN, ShipPaint } from './shipyard-paint';
import { BTN, drawShipyard, drawYardBackdrop, familyOf, ROWS, rowRect, type YardView } from './shipyard-view';

// The shipyard (doc 55): the space map's hangar. Buy parts into the tray and laser power; drag parts from the tray onto
// the ship, around on it, or off it back into the tray (shipyard-drag.ts). List focus: ↑/↓ pick, ENTER buys, U buys the
// module's next mark (doc 57), E (or →) goes to the ship. Ship focus: arrows move the cursor, ENTER puts the picked part
// on, lifts a part or sets it down, X / Delete takes one off, E / ESC back to the list. Tap a row, BUY or UPGRADE. V or
// the eye shows the picture alone (doc 76); P or PAINT opens the ship's paint jobs (doc 100).

export class ShipyardScene implements Scene {
  private time = 0;
  private row = 1;
  private mode: 'list' | 'grid' = 'list';
  private note = '';
  private noteT = 0;
  private readonly picture: PictureView;
  /** The ship's paint jobs (doc 100). */
  private readonly paint: ShipPaint;
  private readonly builder: ShipBuilder;

  constructor(private readonly game: GameContext) {
    this.picture = new PictureView(game.audio, BTN.eye, 'panel');
    this.paint = new ShipPaint(game);
    this.builder = new ShipBuilder(game, (note, good) => this.say(note, good), (id) => this.pickModule(id));
  }

  enter(): void {
    this.game.music.play('menu');
  }

  private get picked(): ModuleId | null {
    const r = ROWS[this.row];
    return r && r !== 'power' ? r : null;
  }

  update(dt: number): void {
    this.time += dt;
    this.noteT = Math.max(0, this.noteT - dt);
    const input = this.game.input;
    if (this.picture.update(dt, input) || this.paint.update(input)) return;
    if (this.builder.dragging) return this.builder.update(input);
    for (const tap of input.taps) this.tap(tap);
    if (this.builder.dragging) return this.builder.update(input);
    if (input.pressed('base')) return this.leave('base');
    if (this.mode === 'grid') {
      if (!this.builder.keys(input, this.picked)) this.mode = 'list';
      return;
    }
    if (input.pressed('back')) return this.leave('map');
    if (input.pressed('up')) this.pick(this.row - 1);
    if (input.pressed('down')) this.pick(this.row + 1);
    if (input.pressed('confirm')) this.buy();
    if (input.pressed('upgrade')) this.upgrade();
    if ((input.pressed('special') || input.pressed('right')) && this.picked) this.mode = 'grid';
  }

  private tap(p: { x: number; y: number }): void {
    if (hit(p, BTN.map)) return this.leave('map');
    if (hit(p, PAINT_BTN)) return this.paint.toggle();
    if (hit(p, BTN.base)) return this.leave('base');
    if (hit(p, BTN.buy)) return this.buy();
    if (hit(p, BTN.mark)) return this.upgrade();
    const i = ROWS.findIndex((_, k) => hit(p, rowRect(k)));
    if (i >= 0) return this.pick(i);
    if (this.builder.press(p, this.mode === 'grid')) this.mode = 'list';
  }

  private pick(i: number): void {
    const next = Math.max(0, Math.min(ROWS.length - 1, i));
    if (next !== this.row) this.game.audio.play('uiMove');
    this.row = next;
  }

  /** A part tapped in the tray or on the ship: its row in the list, so its details show. */
  private pickModule(id: ModuleId): void {
    const i = ROWS.indexOf(id);
    if (i >= 0) this.pick(i);
  }

  private buy(): void {
    const save = this.game.save;
    const id = this.picked;
    const check = id ? canBuyModule(save, id) : canBuyLaser(save);
    if (!check.ok) return this.say(t(check.reason === 'insufficient-funds' ? 'hangar.cannotBuy' : check.reason === 'max' ? 'hangar.maxed' : 'hangar.locked'), false);
    const next = id ? buyModule(save, id) : buyLaser(save);
    this.game.setSave(next);
    this.say(id ? t('shipyard.bought') : t('shipyard.laserBought', { level: next.ship.laserLevel }), true);
  }

  /** The picked module family's next mark (doc 57). */
  private upgrade(): void {
    const id = this.picked;
    const f = id ? familyOf(id) : null;
    if (!id || !f) return;
    const save = this.game.save;
    const check = canBuyShipMark(save, f);
    if (!check.ok) return this.say(t(check.reason === 'insufficient-funds' ? 'hangar.cannotBuy' : check.reason === 'max' ? 'hangar.maxed' : 'hangar.locked'), false);
    const next = buyShipMark(save, f);
    this.game.setSave(next);
    this.say(t('arsenal.markBought', { item: t(`module.${id}`), mark: markName(next.ship.marks[f]) }), true);
  }

  private say(note: string, good: boolean): void {
    this.note = note;
    this.noteT = 2.2;
    this.game.audio.play(good ? 'buy' : 'denied');
  }

  private leave(to: 'map' | 'base'): void {
    this.game.audio.play('uiBack');
    this.game.go({ to });
  }

  render(ctx: CanvasRenderingContext2D): void {
    const touch = this.game.input.device === 'touch';
    if (this.picture.on) {
      drawYardBackdrop(ctx, false);
      return this.picture.draw(ctx, touch);
    }
    const view: YardView = {
      save: this.game.save, row: ROWS[this.row] ?? 'power', rowIndex: this.row, mode: this.mode,
      note: this.noteT > 0 ? this.note : '', time: this.time,
    };
    drawShipyard(ctx, view);
    this.builder.render(ctx, this.mode === 'grid', this.time);
    this.paint.render(ctx, this.time);
    this.picture.draw(ctx, touch);
  }
}
