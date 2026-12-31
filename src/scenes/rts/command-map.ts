import type { Scene } from '../../core/scene';
import type { Difficulty } from '../../data/rts/difficulty';
import type { MissionId, WorldNo } from '../../data/rts/mission-types';
import { missionOf } from '../../data/rts/missions';
import { briefingActions, firstSelected, nodeState, worldMissions, worldOfMission, worldSelected } from '../../game/command-map';
import { pickCamo, pickDoctrine, unpickCamo, type CommandSave } from '../../game/command-save';
import { fieldNo, isFieldWorld, landOf, worldIdOf, type FieldWorld, type WorldId } from '../../game/field-worlds';
import { nextMissionOn } from '../../game/progress';
import { offersReduced } from '../../game/rts/pictures';
import type { LineRef } from '../../game/dialogue-scripts';
import type { GameContext } from '../../game/state';
import { pilotContext, SpeechBox, type SpeechLayout } from '../../ui/speech';
import { hit } from '../../ui/widgets';
import { briefingButtons, camoButtons, drawBriefing, drawCamoPicker, WORLD_SWATCH } from './command-map-panels';
import { MENU_BTN, WorldPicker } from '../map-top';
import { GLOBE } from '../map-globe';
import { drawMap, drawTopBar, nodeAt, TOP_BUTTONS } from './command-map-view';
import { DOCTRINE_BUTTON, doctrineButtons, doctrineOf, drawDoctrineButton, drawDoctrinePicker } from './doctrine-panel';
import { difficultyOf, drawOverlay, overlayButtons } from './match-menu';
import { cycle, defaultChoice, onMap, skirmishRoute, type SkirmishChoice } from '../../game/rts/skirmish';
import { MAP_IDS } from '../../data/rts/maps';
import { drawPictureOffer, offerButtons } from './picture-offer';
import { drawSkirmishPanel, pickFrom, skirmishButtons } from './skirmish-panel';

// The map of a Ground Command world (docs 177, 226, 253): the campaign's worlds 8 and 9, with the globe, the pilot and MENU
// like every world's map; its six missions (left and right walk the open ones), the selected one's briefing with LAUNCH /
// CONTINUE and BASE (the world's field camp), and the choices for all of them: SKIRMISH (doc 190), DOCTRINE (doc 234), the
// difficulty and the camo. On the first visit the admiral and Major Brennan open the campaign and the difficulty is
// picked. After a match that broke off the map first offers reduced pictures (doc 235).

type Overlay = 'opening' | 'difficulty' | 'camo' | 'doctrine' | 'skirmish' | 'pictures' | null;

/** The skirmish last picked, kept while the game runs (not saved). */
let lastSkirmish: SkirmishChoice | null = null;

const OPENING: SpeechLayout = {
  portrait: { x: 60, y: 300, w: 200, h: 240 },
  bubble: { x: 280, y: 330, w: 920, h: 190 },
  fontSize: 22, style: 'comic', persistent: false,
};

const OPENING_LINES: readonly LineRef[] = [
  { speaker: 'admiral', key: 'cmd.open.adm', mood: 'stern', gesture: 'salute' },
  { speaker: 'major', key: 'cmd.open.major', mood: 'happy', gesture: 'point' },
];

export class CommandMapScene implements Scene {
  private selected: MissionId;
  private overlay: Overlay;
  private time = 0;
  private readonly speech: SpeechBox;
  private readonly picker: WorldPicker;

  constructor(private readonly game: GameContext, select: MissionId | null, world: WorldNo | null = null) {
    const c = game.save.command;
    this.picker = new WorldPicker(game);
    this.selected = (world !== null && !select ? worldSelected(c, world) : null) ?? firstSelected(c, select);
    this.speech = new SpeechBox(game.audio, OPENING, 'admiral', pilotContext(game));
    this.overlay = c.opened ? null : 'opening';
  }

  private get command(): CommandSave {
    return this.game.save.command;
  }

  private get world(): FieldWorld {
    return worldIdOf(worldOfMission(this.selected));
  }

  /** The globe's pick: another field world here, a flown one on its own map (doc 253). */
  private showWorld(w: WorldId): void {
    if (!isFieldWorld(w)) return this.game.go({ to: 'map', select: nextMissionOn(this.game.save, w).id });
    if (w !== this.world) this.selected = worldSelected(this.command, fieldNo(w)) ?? this.selected;
  }

  private setCommand(c: CommandSave): void {
    this.game.setSave({ ...this.game.save, command: c });
  }

  private get level(): Difficulty {
    return this.command.difficulty ?? 'normal';
  }

  enter(): void {
    this.game.music.play('menu');
    if (this.overlay === 'opening') this.speech.say(OPENING_LINES);
    const settings = this.game.settings;
    if (this.overlay === null && offersReduced(settings)) this.overlay = 'pictures';
    else if (settings.matchOpen) this.game.setSettings({ ...settings, matchOpen: false });
  }

  /** The offer after a match that broke off: either answer settles it. */
  private offerTap(p: { x: number; y: number }): void {
    const b = offerButtons().find((x) => hit(p, x));
    if (!b) return;
    this.game.setSettings({ ...this.game.settings, matchOpen: false, pictures: b.id === 'reduced' ? 'reduced' : 'full' });
    this.overlay = null;
  }

  update(dt: number): void {
    this.time += dt;
    this.picker.step(dt);
    const input = this.game.input;
    if (this.overlay === 'opening') {
      this.speech.update(dt, input);
      if (!this.speech.busy) this.overlay = 'difficulty';
      return;
    }
    if (this.overlay === 'difficulty') return void input.taps.forEach((p) => this.chooseTap(p));
    if (this.overlay === 'camo') return void input.taps.forEach((p) => this.camoTap(p));
    if (this.overlay === 'pictures') return void input.taps.forEach((p) => this.offerTap(p));
    if (this.overlay === 'doctrine') return this.doctrineInput();
    if (this.overlay === 'skirmish') return this.skirmishInput();
    if (this.picker.open) {
      const w = this.picker.input(this.world);
      return w === null ? undefined : this.showWorld(w);
    }
    if (input.pressed('back')) return this.leave();
    if (input.pressed('base')) return this.act('base');
    if (input.pressed('globe')) return this.picker.toggle(this.world);
    if (input.pressed('left') || input.pressed('right')) this.step(input.pressed('left') ? -1 : 1);
    if (input.pressed('confirm')) this.act(briefingActions(this.command, this.selected)[0] ?? null);
    for (const p of input.taps) this.tap(p);
  }

  private leave(): void {
    this.game.audio.play('uiBack');
    this.game.go({ to: 'title' });
  }

  /** The next open mission of this world left or right of the selected one. */
  private step(dir: -1 | 1): void {
    const open = worldMissions(worldOfMission(this.selected)).filter((id) => nodeState(this.command, id) !== 'locked');
    const i = open.indexOf(this.selected);
    this.selected = open[Math.max(0, Math.min(open.length - 1, i + dir))] ?? this.selected;
  }

  private tap(p: { x: number; y: number }): void {
    if (hit(p, MENU_BTN)) return this.leave();
    if (hit(p, GLOBE)) return this.picker.toggle(this.world);
    if (hit(p, TOP_BUTTONS.level)) return void (this.overlay = 'difficulty');
    if (hit(p, TOP_BUTTONS.camo)) return void (this.overlay = 'camo');
    if (hit(p, TOP_BUTTONS.skirmish)) return void (this.overlay = 'skirmish');
    if (hit(p, DOCTRINE_BUTTON)) return void (this.overlay = 'doctrine');
    const node = nodeAt(p, worldOfMission(this.selected));
    if (node) return void (this.selected = node);
    const b = briefingButtons(this.command, missionOf(this.selected)).find((x) => hit(p, x));
    if (b) this.act(b.id);
  }

  /** LAUNCH and CONTINUE open the mission (it finds its saved play); NEW START drops the play first. */
  private act(id: string | null): void {
    if (id === 'base') return this.game.go({ to: 'commandBase', world: worldOfMission(this.selected) });
    if (id === 'restart') this.setCommand({ ...this.command, play: null });
    if (id === 'launch' || id === 'continue' || id === 'restart') this.game.go({ to: 'commandMission', mission: this.selected });
  }

  private chooseTap(p: { x: number; y: number }): void {
    const b = overlayButtons('choose', this.level).find((x) => hit(p, x));
    const d = b && difficultyOf(b.id);
    if (!d) return;
    this.setCommand({ ...this.command, difficulty: d, opened: true });
    this.overlay = null;
  }

  private get skirmish(): SkirmishChoice {
    return lastSkirmish ?? defaultChoice(this.level);
  }

  /** The skirmish panel: a tap picks or starts, BACK (or Escape) closes it, left and right change the map. */
  private skirmishInput(): void {
    const input = this.game.input;
    if (input.pressed('back')) return void (this.overlay = null);
    if (input.pressed('left') || input.pressed('right')) {
      lastSkirmish = onMap(this.skirmish, cycle(MAP_IDS, this.skirmish.map, input.pressed('left') ? -1 : 1));
    }
    if (input.pressed('confirm')) return this.game.go(skirmishRoute(this.skirmish));
    for (const p of input.taps) {
      const b = skirmishButtons(this.skirmish).find((x) => hit(p, x));
      if (b?.id === 'back') return void (this.overlay = null);
      if (b?.id === 'start') return this.game.go(skirmishRoute(this.skirmish));
      if (b) lastSkirmish = pickFrom(this.skirmish, b.id);
    }
  }

  private camoTap(p: { x: number; y: number }): void {
    const b = camoButtons().find((x) => hit(p, x));
    if (b?.id === 'done') this.overlay = null;
    else if (b) this.setCommand(b.id === WORLD_SWATCH ? unpickCamo(this.command) : pickCamo(this.command, b.id.slice('camo:'.length)));
  }

  /** The doctrine picker: a tap picks an open one or NONE; DONE and Escape close it. */
  private doctrineInput(): void {
    const input = this.game.input;
    for (const p of input.taps) {
      const b = doctrineButtons().find((x) => hit(p, x));
      const id = b && doctrineOf(b.id);
      if (id !== undefined) this.setCommand(pickDoctrine(this.command, id));
      if (b?.id === 'done') this.overlay = null;
    }
    if (input.pressed('back')) this.overlay = null;
  }

  render(ctx: CanvasRenderingContext2D): void {
    const c = this.command;
    drawMap(ctx, c, this.selected, this.time);
    drawTopBar(ctx, this.game, this.picker, this.level, worldOfMission(this.selected), this.time);
    drawDoctrineButton(ctx, c, this.time);
    drawBriefing(ctx, c, missionOf(this.selected), this.level, this.time);
    this.picker.drawChips(ctx, this.world);
    if (this.overlay === 'skirmish') return drawSkirmishPanel(ctx, this.skirmish, this.game.save.command.records, this.time);
    if (this.overlay) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, 1280, 720);
    }
    if (this.overlay === 'opening') this.speech.render(ctx);
    if (this.overlay === 'difficulty') drawOverlay(ctx, 'choose', this.level, 'warpack', this.time);
    if (this.overlay === 'camo') drawCamoPicker(ctx, c, landOf(worldOfMission(this.selected)), this.time);
    if (this.overlay === 'doctrine') drawDoctrinePicker(ctx, c, this.time);
    if (this.overlay === 'pictures') drawPictureOffer(ctx, this.time);
  }
}
