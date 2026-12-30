import type { Scene } from '../../core/scene';
import { campOf, COMMAND_RIBBONS, fieldAction, fieldAreaAt, greetingKey, ribbonLine, stepArea } from '../../game/rts/field-base';
import { crewLook } from '../../game/crew-looks';
import { majorLine } from '../../game/dialogue-scripts';
import { earnedMedals } from '../../game/medals';
import { shelfReels } from '../../game/rts/newsreel';
import type { FieldAreaId, FieldCamp } from '../../data/rts/field-base';
import type { WorldNo } from '../../data/rts/mission-types';
import type { GameContext } from '../../game/state';
import { t } from '../../i18n/i18n';
import { BACK_BTN, backButton, EYE_BTN, hintLine } from '../../render/rooms-chrome';
import { CLOSE_BTN, drawAreas, drawField, drawReelShelf, drawRibbonBoard, preloadField, reelSlot } from '../../render/rts/field-base';
import { preloadReel } from '../../render/rts/reel-plates';
import { PictureView } from '../../ui/picture-view';
import { pilotContext, SpeechBox } from '../../ui/speech';
import { hit } from '../../ui/widgets';

// The field base (docs 220, 227) — Camp Promise in the desert, Camp Patience in the jungle — in the base's light. ←/→ or a tap picks the map table, the
// billboard or the ribbon board; ENTER opens it — the campaign map, the reel shelf (a reel plays again) or the board.
// Major Brennan greets; V or the eye shows the bare picture; ESC goes back to the world's map (doc 253).

/** The camps Brennan has greeted in this session. */
const greeted = new Set<WorldNo>();

type Panel = 'reels' | 'ribbons' | null;

export class FieldBaseScene implements Scene {
  private time = 0;
  private focus: FieldAreaId = 'map';
  /** The frame shows only once the keys pick an area; a tap opens at once. */
  private keyed = false;
  private panel: Panel = null;
  private reelFocus = 0;
  private readonly camp: FieldCamp;
  private readonly major: SpeechBox;
  private readonly picture: PictureView;

  constructor(private readonly game: GameContext, private readonly world: WorldNo) {
    this.camp = campOf(world);
    this.picture = new PictureView(game.audio, EYE_BTN, 'pixel');
    this.major = new SpeechBox(game.audio, {
      portrait: { x: 20, y: 76, w: 100, h: 120 },
      bubble: { x: 132, y: 82, w: 640, h: 104 },
      fontSize: 16, style: 'comic', persistent: false, // Brennan is only there while he speaks (owner, 2026-12-30)
    }, 'major', pilotContext(game));
    this.major.look = crewLook(7);
    preloadField(this.camp, game.baseLight);
    for (const r of shelfReels(game.save.command)) preloadReel(r);
  }

  enter(): void {
    this.game.music.play('menu');
    if (greeted.has(this.world)) return;
    greeted.add(this.world);
    this.major.say(majorLine(greetingKey(this.game.save.command, this.world)));
  }

  update(dt: number): void {
    this.time += dt;
    const input = this.game.input;
    this.major.update(dt);
    if (this.panel) return this.panelInput();
    if (this.picture.update(dt, input)) return;
    if (input.pressed('back') || input.taps.some((p) => hit(p, BACK_BTN))) return this.game.go({ to: 'command', world: this.world });
    if (input.pressed('left') || input.pressed('right')) this.pick(stepArea(this.camp, this.focus, input.pressed('left') ? -1 : 1));
    if (input.pressed('confirm')) return this.open(this.focus);
    for (const p of input.taps) {
      const id = fieldAreaAt(this.camp, p);
      if (id) return this.open(id);
    }
  }

  private pick(id: FieldAreaId): void {
    if (id !== this.focus || !this.keyed) this.game.audio.play('uiMove');
    this.focus = id;
    this.keyed = true;
  }

  private open(id: FieldAreaId): void {
    this.focus = id;
    this.game.audio.play('uiSelect');
    const a = fieldAction(id, this.world);
    if (a.kind === 'go') return this.game.go(a.route);
    this.panel = a.panel;
    this.reelFocus = 0;
    if (a.panel === 'reels') this.major.say(majorLine('cmd.base.reels'), true);
    else this.major.say(majorLine(ribbonLine(earnedMedals(this.game.save, 0))), true);
  }

  private panelInput(): void {
    const input = this.game.input;
    const reels = this.panel === 'reels' ? shelfReels(this.game.save.command) : [];
    if (input.pressed('back') || input.taps.some((p) => hit(p, CLOSE_BTN))) {
      this.game.audio.play('uiBack');
      return void (this.panel = null);
    }
    if (input.pressed('left') || input.pressed('right')) {
      this.reelFocus = Math.max(0, Math.min(reels.length - 1, this.reelFocus + (input.pressed('left') ? -1 : 1)));
    }
    const tapped = reels.findIndex((_r, i) => input.taps.some((p) => hit(p, reelSlot(i))));
    const reel = reels[tapped >= 0 ? tapped : this.reelFocus];
    if (reel && (tapped >= 0 || input.pressed('confirm'))) this.game.go({ to: 'newsreel', reel, then: { to: 'commandBase', world: this.world } });
  }

  render(ctx: CanvasRenderingContext2D): void {
    drawField(ctx, this.camp, this.game.baseLight, this.time);
    const touch = this.game.input.device === 'touch';
    if (this.picture.on) return this.picture.draw(ctx, touch);
    drawAreas(ctx, this.camp, this.keyed ? this.focus : null, this.time);
    const pointer = this.game.input.pointer;
    if (this.panel === 'reels') drawReelShelf(ctx, shelfReels(this.game.save.command), this.reelFocus, hit(pointer, CLOSE_BTN));
    if (this.panel === 'ribbons') drawRibbonBoard(ctx, COMMAND_RIBBONS, earnedMedals(this.game.save, 0), hit(pointer, CLOSE_BTN), this.time);
    this.major.render(ctx);
    hintLine(ctx, t('base.c.keys'), 24, 1000);
    if (!this.panel) backButton(ctx, !touch && hit(pointer, BACK_BTN));
    this.picture.draw(ctx, touch);
  }
}
