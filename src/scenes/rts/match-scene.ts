import type { Scene } from '../../core/scene';
import { WORLD_LOOK } from '../../data/rts/art';
import { CAMO_SCHEMES, type CamoScheme } from '../../data/rts/camo';
import type { Difficulty } from '../../data/rts/difficulty';
import { FAMILIES, type Family } from '../../data/rts/families';
import { mapFrom, MAPS } from '../../data/rts/maps';
import type { MapId } from '../../data/rts/match-map';
import { putIdleToWork } from '../../game/rts/brain-kit';
import type { KeyAction } from '../../game/rts/control-groups';
import { enemyBrain } from '../../game/rts/enemy-brain';
import { DT, makeMatch, type Brain, type Match } from '../../game/rts/match';
import { tickMatch } from '../../game/rts/match-step';
import { inMinimap, minimapToWorld } from '../../game/rts/minimap';
import { duePrints } from '../../game/rts/tracks';
import { panBy, screenToWorld, zoomAt, type Point } from '../../game/rts/view';
import type { GameContext } from '../../game/state';
import { FogLayer } from '../../render/rts/fog-layer';
import { GlowLayer } from '../../render/rts/glow-layer';
import { SaltLayer } from '../../render/rts/salt-layer';
import { ShadowLayer } from '../../render/rts/shadow-layer';
import { FallenFigures } from '../../render/rts/squad-figures';
import { drawPortrait, sheetsOnMap } from '../../render/rts/match-art';
import { SheetStore } from '../../render/rts/sheet-store';
import { Minimap } from '../../render/rts/minimap';
import { hit } from '../../ui/widgets';
import { boxed, ground, panelShown, place, press, pressSlot, selectArmy, stepBack } from './match-commands';
import { onMatchEvent, stompDue, watchCry } from './match-events';
import { drawGroups, groupKey, groupTap } from './match-groups';
import { drawEnd, drawMessages, drawTopBar, HUD_BUTTONS } from './match-hud';
import { drawCryMeter, drawStormBanner } from '../../render/rts/war-cry-look';
import { MatchKeys } from './match-keys';
import { difficultyName, difficultyOf, drawOverlay, overlayButtons, type Overlay } from './match-menu';
import { drawMatchPanel, panelButtons, PANEL_TOP } from './match-panel';
import { ghostsOf, placing } from './match-place';
import { lookAt, moveCam, newSession, type Session } from './match-session';
import { drawMatchWorld } from './match-view';
import { TouchCamera, type Tap } from './touch-camera';

// The playable skirmish (docs 127, 132, 138, 139, 141–143): the player commands side 0 against the hive on the
// difficulty picked before the match. The match ticks at a fixed 20 Hz (not while the MENU is open); units are drawn
// between their last two positions, under the fog of war; the minimap, control groups and hotkeys move about.

const KEY_PAN = 520;
const MAX_TICKS = 5; // per frame, so a stall never runs away

/** The difficulty last picked, kept while the game runs. */
let lastChoice: Difficulty = 'normal';

/** One match and what belongs to it alone. */
interface Round {
  s: Session;
  brains: Brain[];
  prints: Map<number, Point>;
  /** When the last Stomper footfall sounded (doc 171). */
  stomp: { last: number };
  fog: FogLayer;
  glow: GlowLayer;
  salt: SaltLayer;
  minimap: Minimap;
}

/** A new skirmish; the player's engineers start mining, so the first minute is not spent on chores. */
function startMatch(seed: number, family: Family, map: MapId): Match {
  const m = makeMatch(MAPS[map], seed, { family });
  putIdleToWork(m, 0);
  return m;
}

export class MatchScene implements Scene {
  private readonly store = new SheetStore();
  private readonly shadows = new ShadowLayer();
  private readonly fallen = new FallenFigures();
  private difficulty: Difficulty = lastChoice;
  private overlay: Overlay = 'choose';
  private seed = 1;
  private time = 0;
  private r: Round;
  private readonly touch: TouchCamera | null;
  private readonly keys = new MatchKeys();
  private acc = 0;
  private fps = 60;

  /** `map`: the map of this skirmish (doc 165); `family`: its enemy family (doc 154), the map's own when not given. */
  private readonly family: Family;

  constructor(private readonly game: GameContext, family: Family | null = null, private readonly map: MapId = 'dunes') {
    this.family = family ?? MAPS[map].family ?? 'warpack';
    this.r = this.newRound(this.seed); // here, not as a field: a field's initializer runs before `family` is set
    const canvas = document.getElementById('game');
    const grab = (p: Point): boolean => this.grab(p);
    this.touch = canvas ? new TouchCamera(canvas, game.dom.viewport, (fn) => moveCam(this.r.s, fn), true, grab) : null;
  }

  enter(): void {
    this.touch?.attach();
    this.keys.attach();
  }

  exit(): void {
    this.touch?.detach();
    this.keys.detach();
    this.shadows.free();
  }

  /** The match itself, for dev playtests (`window.__toprun.scene()`). */
  get match(): Match {
    return this.r.s.m;
  }

  private newRound(seed: number): Round {
    const m = startMatch(seed, this.family, this.map);
    this.store.want(sheetsOnMap(m));
    const brains = [enemyBrain(this.family, () => this.difficulty)];
    const layers = { fog: new FogLayer(m.cells), glow: new GlowLayer(m.cells), salt: new SaltLayer(this.map, m.cells) };
    const minimap = new Minimap(MAPS[this.map]);
    return { s: newSession(m, this.time), brains, prints: new Map(), stomp: { last: -Infinity }, ...layers, minimap };
  }

  /** A new match, after the difficulty is picked again. */
  private restart(): void {
    this.seed++;
    this.r = this.newRound(this.seed);
    [this.overlay, this.acc] = ['choose', 0];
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
    if (!this.r.s.m.result && !this.overlay) this.tick(dt);
  }

  private tick(dt: number): void {
    const { s, brains, prints, stomp } = this.r;
    this.acc = Math.min(this.acc + dt, DT * MAX_TICKS);
    while (this.acc >= DT) {
      this.acc -= DT;
      tickMatch(s.m, brains);
      for (const e of s.m.events) {
        const sound = onMatchEvent(s, e);
        if (sound) this.game.audio.play(sound, { volume: 0.8 });
      }
      watchCry(s);
      if (stompDue(s.m, stomp.last)) {
        stomp.last = s.m.time;
        this.game.audio.play('stomp', { volume: 0.5 });
      }
      s.marks.addPrints(duePrints(s.m.units.filter((u) => u.kind === 'tank'), prints));
    }
    s.selected = s.selected.filter((id) => s.m.byId.has(id));
    s.fx.update(dt);
    s.marks.update(dt);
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

  private toggleMenu(): void {
    if (this.overlay !== 'choose' && !this.r.s.m.result) this.overlay = this.overlay === 'menu' ? null : 'menu';
  }

  /** Escape closes the MENU, else steps back, else opens the MENU. */
  private escape(): void {
    if (this.overlay === 'menu') this.overlay = null;
    else if (!this.overlay && !this.r.s.m.result && !stepBack(this.r.s)) this.overlay = 'menu';
  }

  private overlayTap(p: Tap): void {
    const b = overlayButtons(this.overlay, this.difficulty).find((x) => hit(p, x));
    const d = b && difficultyOf(b.id);
    if (d) {
      [this.difficulty, lastChoice] = [d, d];
      if (this.overlay === 'choose') this.overlay = null;
    }
    if (b?.id === 'resume') this.overlay = null;
    if (b?.id === 'restart') this.restart();
  }

  private tap(p: Tap): void {
    const s = this.r.s;
    if (this.overlay) return this.overlayTap(p);
    if (s.m.result) return void (hit(p, HUD_BUTTONS.again) && this.restart());
    if (hit(p, HUD_BUTTONS.menu)) return void (this.overlay = 'menu');
    if (hit(p, HUD_BUTTONS.army)) return selectArmy(s);
    if (groupTap(s, p)) return;
    if (inMinimap(p)) return p.alt ? ground(s, minimapToWorld(p, s.m.cells), true) : undefined;
    const button = panelButtons(s.m, s.selected, s.mode).find((b) => hit(p, b));
    if (button) return press(s, button.id, button.enabled !== false, button.why);
    if (panelShown(s) && p.y >= PANEL_TOP) return;
    const w = screenToWorld(s.cam, p.x, p.y);
    if (placing(s.mode)) return place(s, w);
    ground(s, w, p.alt);
  }

  private get scheme(): CamoScheme {
    const c = CAMO_SCHEMES.find((x) => x.id === 'desert') ?? CAMO_SCHEMES[0];
    if (!c) throw new Error('no camo schemes');
    return c;
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { s, fog, glow, salt, minimap } = this.r;
    const { m, cam, marks, fx } = s;
    drawMatchWorld(ctx, {
      m, store: this.store, cam, marks, fx, alpha: this.acc / DT, selected: new Set(s.selected), scheme: this.scheme,
      ghosts: ghostsOf(m, s.mode), box: this.touch?.box ?? null, fog, glow, salt, shadows: this.shadows, look: WORLD_LOOK.desert,
      fallen: this.fallen,
    });
    drawTopBar(ctx, m, this.time, this.fps, difficultyName(this.difficulty));
    drawGroups(ctx, s);
    minimap.draw(ctx, m, cam, s.alerts, m.time);
    drawCryMeter(ctx, m, this.time);
    drawStormBanner(ctx, m);
    drawMessages(ctx, s.messages, this.time);
    drawMatchPanel(ctx, m, s.selected, s.mode, this.time, (x, y, n) => drawPortrait(ctx, this.store, m, s.selected, this.scheme, x, y, n));
    drawEnd(ctx, m, this.time);
    drawOverlay(ctx, this.overlay, this.difficulty, this.family, this.time);
  }
}

/** The dev skirmish a URL asks for (doc 165): `map=saltpan|dunes`, `family=swarm|warpack|steward`. */
export function matchFromQuery(game: GameContext, search: string): MatchScene {
  const q = new URLSearchParams(search);
  return new MatchScene(game, FAMILIES.find((f) => f === q.get('family')) ?? null, mapFrom(q.get('map')));
}
