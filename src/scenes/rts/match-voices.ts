import { CREW, type CrewId } from '../../data/rts/field-crew';
import { worldOf } from '../../data/rts/art';
import type { World } from '../../data/rts/match-map';
import { HOLD_AFTER_TYPING, syllableIndex, typewriter, typingTime } from '../../game/dialogue';
import { FIRST_ANSWERS, lineFor, mayWrite, topicOf, type Topic } from '../../game/rts/barks';
import type { GameContext } from '../../game/state';
import { BARKS } from '../../i18n/barks';
import { mt } from '../../i18n/minigame-text';
import { drawComm, wantCrew } from '../../render/rts/comm-look';
import type { Session } from './match-session';

// The people who answer the commander on the battlefield (doc 245): whoever is picked or sent babbles at once and, not
// too often, says a line with their face. The mission's radio goes first. It only listens: nothing here touches the
// simulation.

const SYLLABLE = 0.09;
const FADE = 0.18;

interface Speech { who: CrewId; text: string; t: number; syllable: number }

export class FieldVoices {
  /** Who was picked last and how many orders were given: a change of either asks for an answer. */
  private picked = '';
  private orders = 0;
  /** Syllables of plain babble still to come, and the time since the last. */
  private babble = 0;
  private since = 0;
  /** How often each person has answered, and all of them together. */
  private readonly count = new Map<CrewId, number>();
  private said = 0;
  private last: { who: CrewId; at: number } | null = null;
  private speech: Speech | null = null;
  private clock = 0;

  private readonly world: World;

  constructor(private readonly game: GameContext, private readonly s: Session) {
    this.world = worldOf(s.m.map);
    wantCrew(this.world);
  }

  /** Once a frame; `quiet`: a menu is open, the mission's radio talks or the match is decided. */
  update(dt: number, quiet: boolean): void {
    this.clock += dt;
    if (quiet) return this.hush();
    const { s } = this;
    const topic = topicOf(s.m, s.selected);
    const asked = this.asked();
    if (!topic) this.babble = 0;
    else if (asked) this.answer(topic);
    if (this.speech) this.speak(this.speech, dt);
    else if (topic) this.mumble(topic.who, dt);
  }

  /** Silence; a selection made meanwhile does not answer late. */
  private hush(): void {
    this.speech = null;
    this.babble = 0;
    this.asked();
  }

  /** Whether something new was picked, or an order given, since the last look. */
  private asked(): boolean {
    const { s } = this;
    const pick = String(s.selected[0] ?? '');
    const asked = pick !== '' && (pick !== this.picked || s.orders !== this.orders);
    [this.picked, this.orders] = [pick, s.orders];
    return asked;
  }

  private answer(topic: Topic): void {
    const now = this.clock;
    if (this.babble === 0) this.babble = 2 + Math.floor(Math.random() * 2);
    if (!mayWrite(this.last, topic.who, now)) return;
    const n = this.count.get(topic.who) ?? FIRST_ANSWERS[Math.floor(Math.random() * FIRST_ANSWERS.length)] ?? 0;
    const key = lineFor(topic, this.world, n, this.said++);
    if (!key) return;
    this.count.set(topic.who, n + 1);
    this.last = { who: topic.who, at: now };
    this.babble = 0;
    this.speech = { who: topic.who, text: mt(BARKS, key), t: 0, syllable: -1 };
  }

  /** The line is typed, a syllable of the voice for each of the text's; then it stays to be read. */
  private speak(c: Speech, dt: number): void {
    c.t += dt;
    if (c.t >= typingTime(c.text) + HOLD_AFTER_TYPING) return void (this.speech = null);
    const n = syllableIndex(c.t);
    if (c.t >= typingTime(c.text) || n === c.syllable) return;
    c.syllable = n;
    if (/[\p{L}\p{N}]$/u.test(typewriter(c.text, c.t))) this.blip(c.who);
  }

  /** Picked again too soon: a few syllables, no words. */
  private mumble(who: CrewId, dt: number): void {
    this.since += dt;
    if (this.babble === 0 || this.since < SYLLABLE) return;
    this.babble--;
    this.since = 0;
    this.blip(who);
  }

  private blip(who: CrewId): void {
    this.game.audio.play('radioVoice', { pitch: CREW[who].pitch * (0.93 + Math.random() * 0.14), volume: 0.32 });
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const c = this.speech;
    if (!c) return;
    const left = typingTime(c.text) + HOLD_AFTER_TYPING - c.t;
    drawComm(ctx, { who: c.who, world: this.world, text: c.text, t: c.t, clock: this.clock, fade: Math.min(1, c.t / FADE, left / FADE) });
  }
}
