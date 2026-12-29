import type { SfxName } from '../../core/audio';
import { worldOf } from '../../data/rts/art';
import { WORLD_SOUND, type WorldSound } from '../../data/rts/world-sound';
import { barkOf, BARK_EVERY, pitchOf, type BarkKey } from '../../game/rts/barks';
import { newHeat, stepHeat } from '../../game/rts/battle-heat';
import { heardAt } from '../../game/rts/earshot';
import type { MatchEvent, Unit } from '../../game/rts/match';
import type { GameContext } from '../../game/state';
import { BARKS } from '../../i18n/barks';
import { mt } from '../../i18n/minigame-text';
import { drawBark } from '../../render/rts/bark-look';
import type { Session } from './match-session';

// The sound of a match (doc 233): each event's sound where it happened, a rumble for battles beyond the screen, the
// music that follows the fight, the air of the world, and the selected troops' answers. It only listens: nothing here
// touches the simulation.

/** How loud a sound plays when it is not 0.8: the guns lie under everything else, for there are many of them. */
const LOUD: Partial<Record<SfxName, number>> = {
  rifle: 0.62, mgBurst: 0.6, slugs: 0.62, claw: 0.6, spit: 0.6, flakGun: 0.7, tankGun: 0.66, rocket: 0.6, flame: 0.55, beam: 0.65,
  ready: 0.5, built: 0.65, baseAlarm: 0.7, promoted: 0.7, explosionSmall: 0.6,
};
/** Below this a shot is no longer told apart: the far rumble stands for it. */
const FAR = 0.45;
const SYLLABLE = 0.09;
/** Seconds a written answer stays. */
const BARK_SHOWN = 2.6;

/** What a unit says, shown over it until `until` (real seconds). */
interface Bark { id: number; key: BarkKey; until: number }

export class FieldSound {
  private heat = newHeat();
  private shots = 0;
  private readonly world: WorldSound;
  private readonly next: number[];
  private ended = false;
  /** The troops' answers: whom was picked last, how many orders were given, syllables still to come. */
  private picked = 0;
  private orders = 0;
  private syllables = 0;
  private spokeAt = -Infinity;
  private sinceSyllable = 0;
  private barks = 0;
  private bark: Bark | null = null;

  constructor(private readonly game: GameContext, private readonly s: Session) {
    this.world = WORLD_SOUND[worldOf(s.m.map)];
    this.next = this.world.air.map((a) => a.every[0] * Math.random());
  }

  /** Plays an event's sound where it happened; a far shot joins the rumble. */
  hear(e: MatchEvent, sfx: SfxName | null): void {
    const at = 'x0' in e ? { x: e.x0, y: e.y0 } : 'x' in e ? { x: e.x, y: e.y } : null;
    const heard = at && e.type !== 'attacked' && e.type !== 'ranked' ? heardAt(this.s.cam, at.x, at.y) : { volume: 1, pan: 0 };
    const volume = heard?.volume ?? 0;
    if (e.type === 'shot') this.shots += sfx ? volume : e.side === 0 ? 0.3 : 0;
    if (!sfx) return;
    if (e.type === 'shot' && volume < FAR) return this.game.audio.play('farGuns', { volume: 0.35, pan: heard?.pan ?? 0 });
    if (heard && volume > 0) this.game.audio.play(sfx, { volume: volume * (LOUD[sfx] ?? 0.8), pan: heard.pan });
  }

  /** Once a frame; `open`: a menu lies over the match. */
  update(dt: number, open: boolean): void {
    this.heat = stepHeat(this.heat, dt, this.shots);
    this.shots = 0;
    if (this.s.m.result) return this.end(this.s.m.result === 'won');
    this.game.music.play(this.heat.fight ? this.world.fight : this.world.field);
    if (open) return;
    this.air(dt);
    this.answer(dt);
  }

  private end(won: boolean): void {
    if (this.ended) return;
    this.ended = true;
    this.bark = null;
    this.game.music.play(won ? 'victory' : 'defeat');
  }

  private air(dt: number): void {
    this.world.air.forEach((a, i) => {
      const left = (this.next[i] ?? 0) - dt;
      this.next[i] = left > 0 ? left : a.every[0] + Math.random() * (a.every[1] - a.every[0]);
      if (left <= 0) this.game.audio.play(a.sfx, { volume: a.volume * (this.heat.fight ? 0.5 : 1), pan: Math.random() * 1.2 - 0.6, pitch: 0.9 + Math.random() * 0.2 });
    });
  }

  /** The first of the selection answers when it is picked, and when it is given an order. */
  private answer(dt: number): void {
    const { s } = this;
    if (this.bark && s.time > this.bark.until) this.bark = null;
    const u = s.m.units.find((x) => x.id === s.selected[0] && x.side === 0 && x.hp > 0);
    const id = u?.id ?? 0;
    const asked = (id !== this.picked && id !== 0) || (s.orders !== this.orders && id !== 0);
    [this.picked, this.orders] = [id, s.orders];
    if (!u) return void (this.syllables = 0);
    if (asked) this.speak(u);
    this.sinceSyllable += dt;
    if (this.syllables === 0 || this.sinceSyllable < SYLLABLE) return;
    this.syllables--;
    this.sinceSyllable = 0;
    this.game.audio.play('radioVoice', { pitch: pitchOf(u.kind) * (0.92 + Math.random() * 0.16), volume: 0.32 });
  }

  private speak(u: Unit): void {
    const { s } = this;
    if (this.syllables === 0) this.syllables = 2 + Math.floor(Math.random() * 2);
    if (s.time - this.spokeAt < BARK_EVERY) return;
    const key = barkOf(u.kind, worldOf(s.m.map), this.barks++);
    if (!key) return;
    this.spokeAt = s.time;
    this.bark = { id: u.id, key, until: s.time + BARK_SHOWN };
  }

  /** The answer on screen now, over the unit that gave it. */
  draw(ctx: CanvasRenderingContext2D): void {
    const u = this.bark && this.s.m.units.find((x) => x.id === this.bark?.id && x.hp > 0 && !x.inside);
    if (u && this.bark) drawBark(ctx, this.s.cam, u.x, u.y, mt(BARKS, this.bark.key), (this.bark.until - this.s.time) * 3);
  }
}
