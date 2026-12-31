import type { Scene } from '../../core/scene';
import { REELS, reelLineKey, type ReelId } from '../../data/rts/reels';
import { reelLine } from '../../game/dialogue-scripts';
import { LEADER, markReelSeen, reelBeat, reelCamera, reelNext, REEL_LENGTH, type ReelBeat } from '../../game/rts/newsreel';
import type { GameContext, Route } from '../../game/state';
import { t } from '../../i18n/i18n';
import { drawBroadcast, drawReelShot, drawSignalTest } from '../../render/rts/newsreel';
import { preloadReel } from '../../render/rts/reel-plates';
import { COLORS, measure, text } from '../../render/text';
import { drawPanel } from '../../ui/widgets';
import { pilotContext, SpeechBox } from '../../ui/speech';

// A Frontier Reel (doc 221): the signal test, four key frames panned slowly under the look of a far-off broadcast with
// the announcer cheering in the speech box, then the card with the issue and the slogan; then `then`. ENTER / tap goes to the
// next shot, ESC ends it. When it ends the reel counts as seen.

export class NewsreelScene implements Scene {
  private time = 0;
  private said = -1;
  private leaving = false;
  private readonly speech: SpeechBox;

  constructor(private readonly game: GameContext, private readonly reel: ReelId, private readonly then: Route) {
    preloadReel(reel);
    this.speech = new SpeechBox(game.audio, {
      portrait: { x: 44, y: 486, w: 160, h: 192 },
      bubble: { x: 232, y: 572, w: 1004, h: 106 },
      fontSize: 20, style: 'comic', persistent: false, holdLast: true,
    }, 'reel', pilotContext(game));
  }

  enter(): void {
    this.game.music.play('menu');
  }

  update(dt: number): void {
    if (this.leaving) return;
    const input = this.game.input;
    this.time += dt;
    this.speech.update(dt);
    if (input.pressed('back')) this.time = REEL_LENGTH;
    else if (input.pressed('confirm') || input.taps.length > 0) this.time = reelNext(this.time);
    const beat = reelBeat(this.time);
    if (beat.line && this.said !== beat.shot) {
      this.said = beat.shot;
      this.speech.say([reelLine(reelLineKey(this.reel, beat.shot))], true);
    }
    if (beat.card > 0 && this.said >= 0) {
      this.said = -1;
      this.speech.say([], true);
    }
    if (beat.end) this.leave();
  }

  private leave(): void {
    this.leaving = true;
    const save = this.game.save;
    this.game.setSave({ ...save, command: markReelSeen(save.command, this.reel) });
    this.game.go(this.then);
  }

  private drawShots(ctx: CanvasRenderingContext2D, b: ReelBeat): void {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 1280, 720);
    if (b.from !== null) drawReelShot(ctx, { reel: this.reel, shot: b.from, cam: reelCamera(this.reel, b.from, 1) }, 1, this.time);
    drawReelShot(ctx, { reel: this.reel, shot: b.shot, cam: reelCamera(this.reel, b.shot, b.pan) }, b.fade, this.time);
  }

  private drawCard(ctx: CanvasRenderingContext2D, alpha: number): void {
    const def = REELS[this.reel];
    ctx.save();
    ctx.globalAlpha = alpha;
    drawPanel(ctx, { x: 260, y: 206, w: 760, h: 270 }, { fill: 'rgba(8,18,38,0.9)', edge: '#6fd3ff' });
    text(ctx, t('reel.title'), 640, 270, { size: 46, display: true, align: 'center', color: '#eaf7ff', letterSpacing: 6, maxWidth: 700 });
    text(ctx, t(def.issue), 640, 324, { size: 20, display: true, align: 'center', color: '#8fdcff', letterSpacing: 4, maxWidth: 700 });
    text(ctx, t(def.slogan), 640, 404, { size: 30, display: true, align: 'center', color: COLORS.gold, maxWidth: 700 });
    ctx.restore();
  }

  render(ctx: CanvasRenderingContext2D): void {
    const b = reelBeat(this.time);
    if (b.count > 0) drawSignalTest(ctx, b.count, this.time / LEADER);
    else this.drawShots(ctx, b);
    if (b.card > 0) this.drawCard(ctx, b.card);
    drawBroadcast(ctx, this.reel, this.time);
    this.speech.render(ctx);
    ctx.fillStyle = 'rgba(6,10,18,0.55)';
    ctx.fillRect(1256 - measure(ctx, t('intro.keys'), 13) - 12, 12, measure(ctx, t('intro.keys'), 13) + 24, 26);
    text(ctx, t('intro.keys'), 1256, 30, { size: 13, align: 'right', color: '#d8e2ee' });
    if (b.black > 0) {
      ctx.fillStyle = `rgba(0,0,0,${b.black.toFixed(3)})`;
      ctx.fillRect(0, 0, 1280, 720);
    }
  }
}
