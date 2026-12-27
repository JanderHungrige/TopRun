import type { Scene } from '../../core/scene';
import { CAMO_SCHEMES, type CamoScheme } from '../../data/rts/camo';
import { loadLookTestArt } from '../../data/rts/look-test-art';
import { UNITS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import type { ResearchKind } from '../../data/rts/research';
import { SKIRMISH_MAP } from '../../data/rts/match-map';
import { putIdleToWork } from '../../game/rts/brain-kit';
import { hiveBrain } from '../../game/rts/hive-ai';
import { DT, isUnit, makeMatch, type Match, type MatchEvent, type Refusal } from '../../game/rts/match';
import { boxSelect, intentAt, sameKind } from '../../game/rts/match-intent';
import { issue, type Command } from '../../game/rts/match-orders';
import { tickMatch } from '../../game/rts/match-step';
import { duePrints } from '../../game/rts/tracks';
import { clampCamera, panBy, screenToWorld, zoomAt, type Camera, type Point } from '../../game/rts/view';
import type { GameContext } from '../../game/state';
import type { UiKey } from '../../i18n/ui-en';
import { t } from '../../i18n/i18n';
import { GroundMarks } from '../../render/rts/ground-marks';
import { MatchFx } from '../../render/rts/match-fx';
import { hit } from '../../ui/widgets';
import { drawEnd, drawMessages, drawTopBar, HUD_BUTTONS, type Message } from './match-hud';
import { drawMatchPanel, nameKey, panelButtons, PANEL_TOP } from './match-panel';
import { researchKey } from './match-panel-tech';
import { ghostsOf, placeTap, placing, startPlacing, type Mode } from './match-place';
import { drawMatchWorld } from './match-view';
import { TouchCamera, type Box, type Tap } from './touch-camera';

// The playable skirmish (docs 127, 132, 138): the player commands side 0 against the hive's brain on the skirmish map. The
// match ticks at a fixed 20 Hz; units are drawn between their last two positions. Cannon hits leave craters, fallen
// buildings scorch marks.

const KEY_PAN = 520;
const MAX_TICKS = 5; // per frame, so a stall never runs away
const MESSAGE_TIME = 3;
const DOUBLE_TAP = 0.4; // seconds
const REFUSAL_KEY: Readonly<Record<Refusal, UiKey>> = {
  cost: 'rts.m.noMinerals', fuel: 'rts.m.noFuel', locked: 'rts.m.locked', place: 'rts.m.noPlace', queue: 'rts.m.queueFull',
  kind: 'rts.m.noPlace',
};

/** A new skirmish; the player's engineers start mining, so the first minute is not spent on chores. */
function startMatch(seed: number): Match {
  const m = makeMatch(SKIRMISH_MAP, seed);
  putIdleToWork(m, 0);
  return m;
}

export class MatchScene implements Scene {
  private readonly art = loadLookTestArt();
  private m: Match = startMatch(1);
  private readonly brains = [hiveBrain()];
  private cam: Camera = { x: 11, y: 50, zoom: 1 };
  private selected: number[] = [];
  private mode: Mode = { type: 'normal' };
  private marks = new GroundMarks(SKIRMISH_MAP.cells);
  private lastPrint = new Map<number, { x: number; y: number }>();
  private fx = new MatchFx();
  private messages: Message[] = [];
  private readonly touch: TouchCamera | null;
  private acc = 0;
  private time = 0;
  private fps = 60;
  private seed = 1;
  private lastPick = { id: 0, time: -1 };

  constructor(private readonly game: GameContext) {
    const canvas = document.getElementById('game');
    this.touch = canvas ? new TouchCamera(canvas, game.dom.viewport, (fn) => this.moveCam(fn), true) : null;
  }

  enter(): void {
    this.touch?.attach();
  }

  exit(): void {
    this.touch?.detach();
  }

  /** The match itself, for dev playtests (`window.__toprun.scene()`). */
  get match(): Match {
    return this.m;
  }

  private moveCam(fn: (c: Camera) => Camera): void {
    this.cam = clampCamera(fn(this.cam), this.m.cells);
  }

  private restart(): void {
    this.seed++;
    this.m = startMatch(this.seed);
    [this.selected, this.mode, this.messages, this.acc] = [[], { type: 'normal' }, [], 0];
    this.marks = new GroundMarks(SKIRMISH_MAP.cells);
    this.lastPrint = new Map();
    this.fx = new MatchFx();
    this.cam = { x: 11, y: 50, zoom: 1 };
  }

  update(dt: number): void {
    this.time += dt;
    this.fps = this.fps * 0.95 + (dt > 0 ? 1 / dt : 60) * 0.05;
    this.keys(dt);
    for (const tap of this.touch?.takeTaps() ?? []) this.tap(tap);
    for (const box of this.touch?.takeBoxes() ?? []) this.boxed(box);
    if (!this.m.result) this.tick(dt);
    this.fx.update(dt);
    this.marks.update(dt);
  }

  private tick(dt: number): void {
    this.acc = Math.min(this.acc + dt, DT * MAX_TICKS);
    while (this.acc >= DT) {
      this.acc -= DT;
      tickMatch(this.m, this.brains);
      for (const e of this.m.events) this.onEvent(e);
      this.marks.addPrints(duePrints(this.m.units.filter((u) => u.kind === 'tank'), this.lastPrint));
    }
    this.selected = this.selected.filter((id) => this.m.byId.has(id));
  }

  private onEvent(e: MatchEvent): void {
    this.fx.add(e);
    if (e.type === 'shot' && e.look === 'cannon') this.marks.addCrater(e.x1, e.y1);
    if (e.type === 'death' && e.building) this.marks.addScorch(e.x, e.y, e.size);
    if (e.side !== 0) return;
    if (e.type === 'refused') this.say(t(REFUSAL_KEY[e.reason]));
    if (e.type === 'supply') this.say(t('rts.m.noSupply'));
    if (e.type === 'lowPower') this.say(t('rts.m.noPower'));
    if (e.type === 'attacked') this.say(t('rts.m.underAttack'));
    if (e.type === 'built') this.say(t('rts.m.built', { name: t(nameKey(e.kind)) }));
    if (e.type === 'researched') this.say(t('rts.m.researched', { name: t(researchKey(e.kind)), level: e.level }));
  }

  private say(text: string): void {
    this.messages = [...this.messages.filter((x) => x.until > this.time && x.text !== text), { text, until: this.time + MESSAGE_TIME }];
  }

  private keys(dt: number): void {
    const inp = this.game.input;
    const dx = (inp.held('left') ? 1 : 0) - (inp.held('right') ? 1 : 0);
    const dy = (inp.held('up') ? 1 : 0) - (inp.held('down') ? 1 : 0);
    if (dx || dy) this.moveCam((c) => panBy(c, dx * KEY_PAN * dt, dy * KEY_PAN * dt));
    if (inp.pressed('pick1')) this.moveCam((c) => zoomAt(c, 1 / 1.25, 640, 360));
    if (inp.pressed('pick2')) this.moveCam((c) => zoomAt(c, 1.25, 640, 360));
    if (inp.pressed('back')) [this.mode, this.selected] = this.mode.type === 'normal' ? [this.mode, []] : [{ type: 'normal' }, this.selected];
  }

  private tap(p: Tap): void {
    if (this.m.result) {
      if (hit(p, HUD_BUTTONS.again)) this.restart();
      return;
    }
    if (hit(p, HUD_BUTTONS.restart)) return this.restart();
    if (hit(p, HUD_BUTTONS.army)) return this.selectArmy();
    const button = panelButtons(this.m, this.selected, this.mode).find((b) => hit(p, b));
    if (button) return this.press(button.id, button.enabled !== false, button.why);
    if (this.panelShown() && p.y >= PANEL_TOP) return;
    const w = screenToWorld(this.cam, p.x, p.y);
    if (placing(this.mode)) return this.place(w);
    this.ground(w, p.alt);
  }

  /** Every own fighter, so an iPad player can send the whole army with one tap. */
  private selectArmy(): void {
    this.selected = this.m.units.filter((u) => u.side === 0 && !UNITS[u.kind].worker).map((u) => u.id);
    this.mode = { type: 'normal' };
  }

  private panelShown(): boolean {
    return this.selected.length > 0 || this.mode.type !== 'normal';
  }

  private ground(w: Point, alt: boolean): void {
    const attack = this.mode.type === 'attack';
    const intent = intentAt(this.m, 0, this.selected, w.x, w.y, { attack, command: alt });
    if (attack) this.mode = { type: 'normal' };
    switch (intent.type) {
      case 'select':
        this.select(intent.ids);
        return;
      case 'order':
        this.order(intent.command);
        this.fx.ping(w.x, w.y, intent.command.type === 'attack' || intent.command.type === 'attackMove');
        return;
      case 'none':
        if (!alt) this.selected = [];
        return;
      default:
        throw new Error(`unhandled: ${intent satisfies never}`);
    }
  }

  /** A second tap on the same unit selects every own unit of its kind on screen. */
  private select(ids: number[]): void {
    const one = ids.length === 1 ? this.m.byId.get(ids[0] ?? 0) : undefined;
    const again = isUnit(one) && one.side === 0 && this.lastPick.id === one.id && this.time - this.lastPick.time < DOUBLE_TAP;
    this.lastPick = { id: one?.id ?? 0, time: this.time };
    if (!again || !isUnit(one)) {
      this.selected = ids;
      return;
    }
    const a = screenToWorld(this.cam, 0, 56);
    const z = screenToWorld(this.cam, 1280, PANEL_TOP);
    this.selected = sameKind(this.m, 0, one.kind, a.x, a.y, z.x, z.y);
  }

  private order(c: Command): void {
    const refused = issue(this.m, 0, c);
    if (refused) this.say(t(REFUSAL_KEY[refused]));
  }

  private boxed(b: Box): void {
    const a = screenToWorld(this.cam, b.x0, b.y0);
    const z = screenToWorld(this.cam, b.x1, b.y1);
    this.selected = boxSelect(this.m, 0, a.x, a.y, z.x, z.y);
    this.mode = { type: 'normal' };
  }

  private press(id: string, enabled: boolean, why: string | undefined): void {
    const [kind, arg] = id.split(':');
    if (!enabled) return void (why && this.say(why));
    if (kind === 'b') return void (this.mode = startPlacing(this.m, this.selected, arg as BuildingKind) ?? this.mode);
    if (kind === 't') return this.train(arg as UnitKind);
    const b = this.selected[0] ?? 0;
    if (kind === 'r') return this.order({ type: 'research', id: b, kind: arg as ResearchKind });
    if (id === 'stopResearch') return this.order({ type: 'cancelResearch', id: b });
    if (id === 'attack') this.mode = this.mode.type === 'attack' ? { type: 'normal' } : { type: 'attack' };
    if (id === 'stop') this.order({ type: 'stop', ids: this.selected });
    if (id === 'build' || id === 'defend') this.mode = { type: 'menu', menu: id };
    if (id === 'back') this.mode = { type: 'normal' };
    if (id === 'cancel') this.cancel();
    if (id === 'leave' && this.selected[0] !== undefined) this.order({ type: 'unload', id: this.selected[0] });
  }

  private train(kind: UnitKind): void {
    const b = this.selected[0];
    if (b !== undefined) this.order({ type: 'train', id: b, kind });
  }

  private cancel(): void {
    if (placing(this.mode)) {
      this.mode = { type: 'normal' };
      return;
    }
    const b = this.selected[0];
    if (b !== undefined) this.order({ type: 'cancel', id: b });
  }

  private place(w: Point): void {
    const { mode, command } = placeTap(this.m, this.mode, w);
    this.mode = mode;
    if (command) this.order(command);
  }

  private get scheme(): CamoScheme {
    const s = CAMO_SCHEMES.find((c) => c.id === 'desert') ?? CAMO_SCHEMES[0];
    if (!s) throw new Error('no camo schemes');
    return s;
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { m, art, cam, marks, fx } = this;
    drawMatchWorld(ctx, {
      m, art, cam, marks, fx, alpha: this.acc / DT, selected: new Set(this.selected), scheme: this.scheme,
      ghosts: ghostsOf(m, this.mode), box: this.touch?.box ?? null,
    });
    drawTopBar(ctx, m, this.time, this.fps);
    drawMessages(ctx, this.messages, this.time);
    drawMatchPanel(ctx, m, this.selected, this.mode, this.time);
    drawEnd(ctx, m, this.time);
  }
}
