import { createRng } from '../../core/rng';
import type { Scene } from '../../core/scene';
import { CAMO_SCHEMES, WEAR_LEVELS, type CamoScheme } from '../../data/rts/camo';
import { LOOK_TEST_SHEETS, loadLookTestArt } from '../../data/rts/look-test-art';
import { LOOK_TEST_TANKS, lookTestGrid, MAP_CELLS } from '../../data/rts/look-test-map';
import { addTank, makeWorld, orderMove, spawnTanks, stepTanks, type LookWorld, type Tank } from '../../game/rts/look-sim';
import { duePrints, type LastPrint } from '../../game/rts/tracks';
import { clampCamera, panBy, screenToWorld, zoomAt, type Camera, type Point } from '../../game/rts/view';
import type { GameContext } from '../../game/state';
import { GroundMarks } from '../../render/rts/ground-marks';
import { hit } from '../../ui/widgets';
import { BUTTONS, drawHud, drawWorld, type Art, type Meter } from './look-test-view';
import { TouchCamera } from './touch-camera';

// The Ground Command look test (doc 122), dev only (`?lab=rts`): the Blender set of doc 121 on the screen, a camera
// for fingers and mouse, tanks that drive where you tap and leave tracks, camo and wear to flip through, and a 300-tank
// stress test with a frame-rate meter.

const STRESS = 300;
const KEY_PAN = 520; // logical px a second
const TANK_PICK = 0.75; // cells: how close a tap must land to a tank

export class LookTestScene implements Scene {
  private readonly art: Art = loadLookTestArt();
  private readonly world: LookWorld = makeWorld(lookTestGrid());
  private cam: Camera = { x: 13, y: 16, zoom: 1 };
  private readonly selected = new Set<number>();
  private readonly marks = new GroundMarks(MAP_CELLS);
  private readonly lastPrint = new Map<number, LastPrint>();
  private camo = 0;
  private readonly touch: TouchCamera | null;
  private stress: number[] = [];
  private stressEast = true;
  private stressClock = 0;
  private time = 0;
  private readonly meter: Meter = { fps: 0, upd: 0, draw: 0 };
  private frames = 0;
  private since = performance.now();

  constructor(private readonly game: GameContext) {
    for (const [x, y, wear] of LOOK_TEST_TANKS) addTank(this.world, x, y, Math.PI, wear);
    const canvas = document.getElementById('game');
    this.touch = canvas ? new TouchCamera(canvas, game.dom.viewport, (fn) => this.moveCam(fn)) : null;
  }

  enter(): void {
    this.touch?.attach();
  }

  exit(): void {
    this.touch?.detach();
  }

  private moveCam(fn: (c: Camera) => Camera): void {
    this.cam = clampCamera(fn(this.cam), MAP_CELLS);
  }

  private get ready(): boolean {
    return Object.values(this.art).every((s) => s.ready);
  }

  update(dt: number): void {
    this.time += dt;
    this.keys(dt);
    for (const tap of this.touch?.takeTaps() ?? []) this.tap(tap);
    const started = performance.now();
    stepTanks(this.world, dt);
    this.marks.addPrints(duePrints(this.world.tanks.map((k) => ({ ...k, kind: 'tank' as const })), this.lastPrint));
    this.marks.update(dt);
    this.stressShuttle(dt);
    this.meter.upd = this.meter.upd * 0.9 + (performance.now() - started) * 0.1;
  }

  private keys(dt: number): void {
    const inp = this.game.input;
    const dx = (inp.held('left') ? 1 : 0) - (inp.held('right') ? 1 : 0);
    const dy = (inp.held('up') ? 1 : 0) - (inp.held('down') ? 1 : 0);
    if (dx || dy) this.moveCam((c) => panBy(c, dx * KEY_PAN * dt, dy * KEY_PAN * dt));
    if (inp.pressed('pick1')) this.moveCam((c) => zoomAt(c, 1 / 1.25, 640, 360));
    if (inp.pressed('pick2')) this.moveCam((c) => zoomAt(c, 1.25, 640, 360));
  }

  private tap(p: Point): void {
    if (hit(p, BUTTONS.all)) return this.selectAll();
    if (hit(p, BUTTONS.stress)) return this.toggleStress();
    if (hit(p, BUTTONS.camo)) return this.nextCamo();
    if (hit(p, BUTTONS.wear)) return this.nextWear();
    const w = screenToWorld(this.cam, p.x, p.y);
    const tank = this.tankAt(w);
    if (tank) {
      if (this.selected.has(tank.id)) this.selected.delete(tank.id);
      else this.selected.add(tank.id);
      return;
    }
    if (this.selected.size > 0) orderMove(this.world, [...this.selected], w.x, w.y);
  }

  /** The tank nearest the tapped point, if close enough; its sprite stands up from its ground point. */
  private tankAt(w: Point): Tank | null {
    let best: Tank | null = null;
    let bestD = TANK_PICK;
    for (const t of this.world.tanks) {
      const d = Math.hypot(t.x - w.x, (t.y - w.y) * 0.8 + 0.25);
      if (d < bestD) [best, bestD] = [t, d];
    }
    return best;
  }

  private selectAll(): void {
    const all = this.world.tanks.filter((t) => !this.stress.includes(t.id));
    if (all.every((t) => this.selected.has(t.id))) this.selected.clear();
    else for (const t of all) this.selected.add(t.id);
  }

  private get scheme(): CamoScheme {
    return CAMO_SCHEMES[this.camo % CAMO_SCHEMES.length] ?? CAMO_SCHEMES[0] ?? { id: 'none', label: 'rts.camo.desert', pattern: 'solid', colors: [[255, 255, 255], [255, 255, 255], [255, 255, 255]] };
  }

  /** The next scheme for every tank; the old tinted copies are let go. */
  private nextCamo(): void {
    for (const id of LOOK_TEST_SHEETS) this.art[id].dropTints();
    this.camo = (this.camo + 1) % CAMO_SCHEMES.length;
  }

  /** The selected tanks' wear level, or −1 when none is selected. */
  private selectedWear(): number {
    const first = this.world.tanks.find((tk) => this.selected.has(tk.id));
    return first ? first.wear : -1;
  }

  /** Moves the selected tanks to the next wear level (after run-down: new). */
  private nextWear(): void {
    const next = (this.selectedWear() + 1) % WEAR_LEVELS;
    for (const tk of this.world.tanks) if (this.selected.has(tk.id)) tk.wear = next;
  }

  private toggleStress(): void {
    if (this.stress.length > 0) {
      const gone = new Set(this.stress);
      this.world.tanks = this.world.tanks.filter((t) => !gone.has(t.id));
      this.stress = [];
      return;
    }
    this.stress = spawnTanks(this.world, STRESS, createRng(27), 0.6, 5);
    const ids = new Set(this.stress);
    let i = 0;
    for (const tk of this.world.tanks) if (ids.has(tk.id)) tk.wear = i++ % WEAR_LEVELS;
    this.stressEast = true;
    this.sendStress();
  }

  private sendStress(): void {
    this.stressClock = 0;
    orderMove(this.world, this.stress, this.stressEast ? 27 : 5, 16);
  }

  /** Sends the 300 back the other way once most have arrived (or after 30 s), so they keep moving. */
  private stressShuttle(dt: number): void {
    if (this.stress.length === 0) return;
    this.stressClock += dt;
    const ids = new Set(this.stress);
    const moving = this.world.tanks.filter((t) => ids.has(t.id) && t.moving).length;
    if (moving < this.stress.length * 0.15 || this.stressClock > 30) {
      this.stressEast = !this.stressEast;
      this.sendStress();
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const started = performance.now();
    const { art, cam, marks, selected, scheme } = this;
    drawWorld(ctx, { art, cam, tanks: this.world.tanks, selected, marks, scheme });
    this.meter.draw = this.meter.draw * 0.9 + (performance.now() - started) * 0.1;
    this.countFrame();
    drawHud(ctx, {
      meter: this.meter, tanks: this.world.tanks.length, stressOn: this.stress.length > 0, time: this.time,
      ready: this.ready, scheme, wear: this.selectedWear(),
    });
  }

  private countFrame(): void {
    this.frames++;
    const now = performance.now();
    if (now - this.since >= 500) {
      this.meter.fps = (this.frames * 1000) / (now - this.since);
      this.frames = 0;
      this.since = now;
    }
  }
}
