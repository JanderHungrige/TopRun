import type { Input } from '../core/input';
import type { Vec } from '../core/math';
import type { SfxName } from '../core/sfx-recipes';
import { GRID, type ModuleId } from '../data/ship-modules';
import { allModules, at, inGrid, type Placed } from '../game/ship';
import { addPart, movePart, powerShort, snapCell, takeOff, type BuildResult, type Cell } from '../game/ship-build';
import type { GameContext } from '../game/state';
import { t } from '../i18n/i18n';
import { liveryLook } from '../render/livery-art';
import { drawModuleIcon } from '../render/ship';
import { hit } from '../ui/widgets';
import { CANVAS, drawCanvas, drawPowerBar, drawTray, fitView, roundCell, toCell, traySlot, trayParts, type CanvasView } from './shipyard-canvas';

// The shipyard's building (doc 55): drag a part from the tray onto the ship, drag a part on the ship to move it or off
// the canvas to put it back into the tray; with the keys a cursor puts on, lifts, sets down and takes off. The rules
// are ship-build.ts's; this keeps the drag and the cursor and shows them.

interface Drag { kind: 'tray' | 'ship'; id: ModuleId; from: Cell | null; start: Vec; at: Vec; moved: boolean }

/** How a scene tells the pilot what happened: the note, and whether it was good (its sound). */
export type Say = (note: string, good: boolean) => void;

const same = (a: Cell, b: Cell): boolean => a.col === b.col && a.row === b.row;

export class ShipBuilder {
  private drag: Drag | null = null;
  /** The canvas view, held still while something is dragged. */
  private frozen: CanvasView | null = null;
  cursor: Cell = { col: GRID.core.col, row: GRID.core.row - 1 };
  /** The keyboard's carried part: where it came from. */
  private lifted: (Cell & { id: ModuleId }) | null = null;

  constructor(private readonly game: GameContext, private readonly say: Say, private readonly pick: (id: ModuleId) => void) {}

  get dragging(): boolean {
    return this.drag !== null;
  }

  private get ship() {
    return this.game.save.ship;
  }

  view(grid: boolean): CanvasView {
    return this.frozen ?? fitView([...allModules(this.ship), ...(grid ? [this.cursor] : [])]);
  }

  /** A press: starts a drag on a tray slot or on a part of the ship. True when the press was the builder's. */
  press(p: Vec, grid: boolean): boolean {
    const slot = trayParts(this.ship).findIndex((_, i) => hit(p, traySlot(i)));
    const v = this.view(grid);
    const onShip = hit(p, CANVAS) ? (() => { const c = roundCell(toCell(v, p)); return at(this.ship.modules, c.col, c.row); })() : undefined;
    const id = slot >= 0 ? trayParts(this.ship)[slot] : onShip?.id;
    if (!id) return hit(p, CANVAS);
    this.drag = { kind: onShip ? 'ship' : 'tray', id, from: onShip ? { col: onShip.col, row: onShip.row } : null, start: { ...p }, at: { ...p }, moved: false };
    this.frozen = v;
    this.lifted = null;
    return true;
  }

  /** Follows the pointer; when it lets go, the part goes on, moves or comes off. */
  update(input: Input): void {
    const d = this.drag;
    if (!d) return;
    d.at = { x: input.pointer.x, y: input.pointer.y };
    if (Math.hypot(d.at.x - d.start.x, d.at.y - d.start.y) > 8) d.moved = true;
    if (input.pointer.down) return;
    const view = this.view(false);
    this.drag = null;
    this.frozen = null;
    if (!d.moved) return this.pick(d.id);
    const over = hit(d.at, CANVAS);
    if (d.kind === 'tray') {
      if (over) this.apply(addPart(this.ship, d.id, toCell(view, d.at)), 'uiSelect', true);
      return;
    }
    if (d.from) this.apply(over ? movePart(this.ship, d.from, toCell(view, d.at)) : takeOff(this.ship, d.from), over ? 'uiSelect' : 'uiBack', false);
  }

  /** The keys on the ship. False when they leave it for the list. */
  keys(input: Input, picked: ModuleId | null): boolean {
    const move = (dc: number, dr: number): void => {
      const next = { col: this.cursor.col + dc, row: this.cursor.row + dr };
      if (inGrid(next.col, next.row)) this.cursor = next;
    };
    if (input.pressed('left')) move(-1, 0);
    if (input.pressed('right')) move(1, 0);
    if (input.pressed('up')) move(0, -1);
    if (input.pressed('down')) move(0, 1);
    if (input.pressed('confirm')) this.confirm(picked);
    if (input.pressed('weaponSwitch') || input.pressed('delete')) {
      this.lifted = null;
      this.apply(takeOff(this.ship, this.cursor), 'uiBack', false);
    }
    if (!input.pressed('special') && !input.pressed('back')) return true;
    if (!this.lifted) return false;
    this.lifted = null;
    return true;
  }

  /** ENTER: set a lifted part down, lift the part under the cursor, or put the picked part from the tray there. */
  private confirm(picked: ModuleId | null): void {
    const c = this.cursor;
    if (this.lifted) {
      const from = this.lifted;
      this.lifted = null;
      return this.apply(movePart(this.ship, from, c), 'uiSelect', false);
    }
    const m = at(this.ship.modules, c.col, c.row);
    if (m) {
      this.lifted = { col: m.col, row: m.row, id: m.id };
      this.pick(m.id);
      return this.game.audio.play('uiMove');
    }
    if (picked) this.apply(addPart(this.ship, picked, c), 'uiSelect', true);
  }

  /** A change's outcome: saved with its sound, or the note why not (`adding`: a part from the tray). */
  private apply(r: BuildResult, sound: SfxName, adding: boolean): void {
    if (!r.ok) {
      const power = adding ? 'shipyard.noPower' : 'shipyard.keepReactor';
      const key = r.reason === 'power' ? power : r.reason === 'no-stock' ? 'shipyard.noStock' : 'shipyard.cantGo';
      return this.say(t(key), false);
    }
    if (r.ship !== this.ship) this.game.setSave({ ...this.game.save, ship: r.ship });
    this.game.audio.play(sound);
    if (r.fell > 0) this.say(t('shipyard.fell', { n: r.fell }), true);
  }

  render(ctx: CanvasRenderingContext2D, grid: boolean, time: number): void {
    const ship = this.ship;
    const look = liveryLook('starship', this.game.save.livery.starship);
    const v = this.view(grid);
    const d = this.drag;
    const carried: Cell | null = d?.from ?? (grid ? this.lifted : null);
    const shown: Placed[] = carried ? ship.modules.filter((m) => !same(m, carried)) : ship.modules;
    let ghost: Placed | null = null;
    if (d?.moved && hit(d.at, CANVAS) && !(d.kind === 'tray' && powerShort(ship, d.id))) {
      const c = snapCell(ship, toCell(v, d.at), d.from ?? undefined);
      ghost = c ? { id: d.id, ...c } : null;
    } else if (grid && this.lifted) {
      const c = snapCell(ship, this.cursor, this.lifted);
      ghost = c ? { id: this.lifted.id, ...c } : null;
    }
    drawCanvas(ctx, v, shown, look, time, { ghost, cursor: grid ? this.cursor : null });
    drawTray(ctx, ship, look, time, d?.kind === 'tray' ? d.id : null);
    drawPowerBar(ctx, ship);
    if (d?.moved) drawModuleIcon(ctx, d.id, d.at.x, d.at.y, Math.max(44, v.cell), look, time);
  }
}
