import type { Scene } from '../../core/scene';
import { worldLook } from '../../data/rts/art';
import type { CamoScheme } from '../../data/rts/camo';
import type { Difficulty } from '../../data/rts/difficulty';
import type { Family } from '../../data/rts/families';
import { MAPS } from '../../data/rts/maps';
import type { MapId } from '../../data/rts/match-map';
import { newAssault, watchAssault, type Assault } from '../../game/rts/assault';
import { stepCamp } from '../../game/rts/camp-life';
import { stepWildlife } from '../../game/rts/critters';
import { stepLand } from '../../game/rts/land-life';
import { campSteps } from '../../game/rts/camp-ways';
import type { KeyAction } from '../../game/rts/control-groups';
import { seesThing } from '../../game/rts/fog';
import { heatAt } from '../../game/rts/heat';
import { DT, type Brain, type Match } from '../../game/rts/match';
import { noteMet } from '../../game/rts/matchups';
import { inMinimap, minimapToWorld } from '../../game/rts/minimap';
import type { Pictures } from '../../game/rts/pictures';
import { RADIAL_SLOW } from '../../game/rts/radial';
import { duePrints, type LastPrint } from '../../game/rts/tracks';
import { panBy, screenToWorld, zoomAt, type Point } from '../../game/rts/view';
import type { GameContext } from '../../game/state';
import { FogLayer } from '../../render/rts/fog-layer';
import { GroundLayers } from '../../render/rts/ground-layers';
import { GroundMarks } from '../../render/rts/ground-marks';
import { panelArt, sheetsOnMap } from '../../render/rts/match-art';
import { Minimap } from '../../render/rts/minimap';
import { ShadowLayer } from '../../render/rts/shadow-layer';
import { SheetStore } from '../../render/rts/sheet-store';
import { FallenFigures, squadOffsets } from '../../render/rts/squad-figures';
import { drawCryMeter, drawStormBanner } from '../../render/rts/war-cry-look';
import { t } from '../../i18n/i18n';
import { hit } from '../../ui/widgets';
import { boxed, ground, panelShown, place, press, pressSlot, selectArmy, stepBack } from './match-commands';
import { onMatchEvent, stompDue, watchCry, watchDry } from './match-events';
import { drawGroups, groupKey, groupTap } from './match-groups';
import { drawMessages, drawTopBar, HUD_BUTTONS } from './match-hud';
import { drawGustButton, sendStorm, stepMarks } from './match-weather';
import { MatchKeys } from './match-keys';
import { difficultyName, type Overlay } from './match-menu';
import { drawMatchPanel, panelButtons, PANEL_TOP } from './match-panel';
import { ghostsOf, placing } from './match-place';
import { drawRadial, openRadial, radialTap, type Radial } from './match-radial';
import { lookAt, moveCam, newSession, say, type Session } from './match-session';
import { FieldSound } from './match-sound';
import { FieldVoices } from './match-voices';
import { MatchWatch } from './match-watch';
import { drawMatchWorld } from './match-view';
import { TouchCamera, type Tap } from './touch-camera';

// What every match scene shares (docs 127, 132, 138, 139, 141–143, 176): the player commands side 0; the match ticks at
// a fixed 20 Hz (not while an overlay is open); units are drawn between their last two positions, under the fog of
// war; the minimap, control groups and hotkeys move about. The skirmish and the campaign mission build on it.

const KEY_PAN = 520;
const MET_EVERY = 20; // ticks between two looks at what the enemy fields (doc 231)
const MAX_TICKS = 5; // per frame, so a stall never runs away

/** One match and what belongs to it alone. */
export interface Round {
  s: Session;
  brains: Brain[];
  prints: Map<number, LastPrint>;
  /** When the last Stomper footfall sounded (doc 171). */
  stomp: { last: number };
  /** An attack on the base under way (doc 232). */
  assault: Assault;
  sound: FieldSound;
  voices: FieldVoices;
  fog: FogLayer;
  floor: GroundLayers;
  minimap: Minimap;
}

export abstract class MatchCore implements Scene {
  protected readonly store: SheetStore;
  private readonly shadows = new ShadowLayer();
  private readonly fallen = new FallenFigures();
  protected overlay: Overlay = null;
  protected time = 0;
  protected acc = 0;
  /** The touch radial while it is open (doc 178): time runs slow. */
  private radial: Radial | null = null;
  private fps = 60;
  protected r: Round;
  private readonly touch: TouchCamera | null;
  private readonly keys = new MatchKeys();
  private readonly watch: MatchWatch;

  constructor(protected readonly game: GameContext, protected readonly map: MapId, protected readonly family: Family, m: Match, brains: Brain[]) {
    this.store = new SheetStore();
    this.store.setPictures(game.settings.pictures);
    this.watch = new MatchWatch(game);
    this.r = this.round(m, brains);
    const canvas = document.getElementById('game');
    const grab = (p: Point): boolean => this.grab(p);
    this.touch = canvas ? new TouchCamera(canvas, game.dom.viewport, (fn) => moveCam(this.r.s, fn), true, grab) : null;
  }

  /** One tick of the match: the skirmish's or the mission's. */
  protected abstract stepOnce(): void;
  /** The difficulty shown in the top bar. */
  protected abstract get level(): Difficulty;
  protected abstract get scheme(): CamoScheme;
  /** A tap while an overlay is open, and one on the end screen. */
  protected abstract overlayTap(p: Tap): void;
  protected abstract endTap(p: Tap): void;
  /** Drawn over the HUD and under the panel (objectives, radio). */
  protected abstract drawExtras(ctx: CanvasRenderingContext2D): void;
  /** Drawn over everything (the end screen, the overlay). */
  protected abstract drawTop(ctx: CanvasRenderingContext2D): void;
  /** The scene covers the battlefield (a saved mission being restored): only `drawTop` is drawn. */
  protected covered(): boolean {
    return false;
  }
  /** The mission's radio is on the air: nobody else talks (doc 245). */
  protected radioTalks(): boolean {
    return false;
  }
  /** A tap the scene takes before the battlefield does. */
  protected extraTap(_p: Tap): boolean {
    return false;
  }

  enter(): void {
    this.touch?.attach();
    this.keys.attach();
    this.watch.attach();
  }

  exit(): void {
    this.touch?.detach();
    this.keys.detach();
    this.watch.detach();
    this.shadows.free();
  }

  /** The MENU's picture quality: the device's from now on, and this match's at once (doc 235). */
  protected setPictures(pictures: Pictures): void {
    this.game.setSettings({ ...this.game.settings, pictures });
    this.store.setPictures(pictures);
  }

  /** The match itself, for dev playtests (`window.__toprun.scene()`). */
  get match(): Match {
    return this.r.s.m;
  }

  protected round(m: Match, brains: Brain[]): Round {
    this.store.want(sheetsOnMap(m));
    const layers = { fog: new FogLayer(m.cells), floor: new GroundLayers(this.map, m) };
    const minimap = new Minimap(MAPS[this.map]);
    const [px, look] = [this.game.settings.pictures === 'full' ? 64 : 32, worldLook(m.map)];
    const s = newSession(m, this.time, new GroundMarks(m.cells, look.way, px, look.snow ? (x, y) => !heatAt(m, x, y) : null));
    const [sound, voices] = [new FieldSound(this.game, s), new FieldVoices(this.game, s)];
    return { s, brains, prints: new Map(), stomp: { last: -Infinity }, assault: newAssault(), sound, voices, ...layers, minimap };
  }

  /** A press on the minimap moves the camera there while it lasts. */
  private grab(p: Point): boolean {
    if (!inMinimap(p) || this.overlay || this.r.s.m.result) return false;
    lookAt(this.r.s, minimapToWorld(p, this.r.s.m.cells));
    return true;
  }

  update(dt: number): void {
    this.time += dt;
    this.r.s.time = this.time;
    this.fps = this.fps * 0.95 + (dt > 0 ? 1 / dt : 60) * 0.05;
    const k = this.keys.pan;
    if (k.x || k.y) moveCam(this.r.s, (c) => panBy(c, -k.x * KEY_PAN * dt, -k.y * KEY_PAN * dt));
    for (const a of this.keys.take()) this.key(a);
    for (const tap of this.touch?.takeTaps() ?? []) this.tap(tap);
    for (const box of this.touch?.takeBoxes() ?? []) if (!this.overlay) boxed(this.r.s, box);
    if (this.overlay || this.r.s.m.result) this.radial = null;
    if (!this.r.s.m.result && !this.overlay) this.tick(dt);
    if (this.covered()) return;
    this.r.sound.update(dt, this.overlay !== null);
    this.r.voices.update(dt, this.overlay !== null || this.r.s.m.result !== null || this.radioTalks());
  }

  private tick(dt: number): void {
    const { s, prints, stomp } = this.r;
    this.acc = Math.min(this.acc + dt * (this.radial ? RADIAL_SLOW : 1), DT * MAX_TICKS);
    while (this.acc >= DT && !s.m.result) {
      this.acc -= DT;
      this.stepOnce();
      for (const e of s.m.events) this.r.sound.hear(e, onMatchEvent(s, e));
      const down = watchAssault(this.r.assault, s.m);
      if (down !== null) this.repelled(down);
      watchCry(s);
      watchDry(s);
      if (s.m.tick % MET_EVERY === 0) noteMet(s.met, s.m.units.filter((u) => u.side === 1 && seesThing(s.m, 0, u)).map((u) => u.kind));
      if (stompDue(s.m, stomp.last)) {
        stomp.last = s.m.time;
        this.game.audio.play('stomp', { volume: 0.5 });
      }
      s.marks.addPrints(duePrints(s.m.units.filter((u) => u.side === 0 || seesThing(s.m, 0, u)), prints, squadOffsets));
      s.marks.addPrints(campSteps(s.m, s.ways));
      stepCamp(s.m, s.camp, s.marks.wear);
      stepLand(s.m, s.land, s.marks.wear);
    }
    s.selected = s.selected.filter((id) => s.m.byId.has(id));
    s.fx.update(dt);
    stepMarks(s, dt);
    const [a, z] = [screenToWorld(s.cam, 0, 0), screenToWorld(s.cam, 1280, 720)];
    stepWildlife(s.m, s.wild, { x0: a.x, y0: a.y, x1: z.x, y1: z.y }, dt);
  }

  /** An attack on the base was thrown back (doc 232). */
  protected repelled(down: number): void {
    this.game.audio.play('repelled', { volume: 0.7 });
    say(this.r.s, t('rts.m.repelled', { n: down }));
  }

  private key(a: KeyAction): void {
    const s = this.r.s;
    if (a.type === 'menu') return this.toggleMenu();
    if (a.type === 'escape') return this.escape();
    if (this.overlay || s.m.result) return;
    switch (a.type) {
      case 'group':
        return groupKey(s, a.n, a.op);
      case 'army':
        return selectArmy(s);
      case 'slot':
        return pressSlot(s, a.i);
      case 'alert': {
        const last = s.alerts[s.alerts.length - 1];
        if (last) lookAt(s, last);
        return;
      }
      case 'zoom':
        return moveCam(s, (c) => zoomAt(c, a.dir > 0 ? 1.25 : 1 / 1.25, 640, 360));
      default:
        throw new Error(`unhandled: ${a satisfies never}`);
    }
  }

  /** The MENU opens over the match and closes again; not over another overlay or the end. */
  private toggleMenu(): void {
    if ((this.overlay === null || this.overlay === 'menu') && !this.r.s.m.result) this.overlay = this.overlay === 'menu' ? null : 'menu';
  }

  /** Escape closes the MENU, else steps back, else opens the MENU. */
  private escape(): void {
    if (this.radial) this.radial = null;
    else if (this.overlay === 'menu') this.overlay = null;
    else if (!this.overlay && !this.r.s.m.result && !stepBack(this.r.s)) this.overlay = 'menu';
  }

  private tap(p: Tap): void {
    const s = this.r.s;
    if (this.overlay) return this.overlayTap(p);
    if (s.m.result) return this.endTap(p);
    const r = this.radial;
    if (r) {
      this.radial = null;
      return radialTap(s, r, p);
    }
    if (hit(p, HUD_BUTTONS.menu)) return void (this.overlay = 'menu');
    if (hit(p, HUD_BUTTONS.army)) return selectArmy(s);
    if (hit(p, HUD_BUTTONS.gust)) return sendStorm(this.game, s);
    if (groupTap(s, p) || this.extraTap(p)) return;
    if (inMinimap(p)) return p.alt ? ground(s, minimapToWorld(p, s.m.cells), true) : undefined;
    const button = panelButtons(s.m, s.selected, s.mode).find((b) => hit(p, b));
    if (button) return press(s, button.id, button.enabled !== false, button.why);
    if (panelShown(s) && p.y >= PANEL_TOP) return;
    const w = screenToWorld(s.cam, p.x, p.y);
    if (placing(s.mode)) return place(s, w);
    this.radial = openRadial(s, p);
    if (!this.radial) ground(s, w, p.alt);
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (this.covered()) return this.drawTop(ctx);
    const { s, fog, floor, minimap } = this.r;
    const { m, cam, marks, fx } = s;
    drawMatchWorld(ctx, {
      m, store: this.store, cam, marks, bursts: s.bursts, camp: s.camp, land: s.land, wild: s.wild, loads: s.loads, dug: s.dug, fx, alpha: this.acc / DT, selected: new Set(s.selected), scheme: this.scheme,
      ghosts: ghostsOf(m, s.mode), box: this.touch?.box ?? null, fog, floor, shadows: this.shadows, look: worldLook(m.map),
      fallen: this.fallen, storm: s.storm,
    });
    drawTopBar(ctx, m, this.time, this.fps, difficultyName(this.level));
    drawGustButton(ctx, s);
    drawGroups(ctx, s);
    minimap.draw(ctx, m, cam, s.alerts, m.time);
    drawCryMeter(ctx, m, this.time);
    drawStormBanner(ctx, m);
    drawMessages(ctx, s.messages, this.time);
    this.drawExtras(ctx);
    this.r.voices.draw(ctx);
    drawMatchPanel(ctx, m, s.selected, s.mode, this.time, s.met, panelArt(ctx, this.store, m, s.selected, this.scheme));
    if (this.radial) drawRadial(ctx, this.radial, this.time);
    this.drawTop(ctx);
  }
}
