import { worldOf } from '../../data/rts/art';
import { schemeOf, type CamoScheme } from '../../data/rts/camo';
import type { Difficulty } from '../../data/rts/difficulty';
import type { Mission } from '../../data/rts/mission-types';
import { MISSIONS } from '../../data/rts/missions';
import { camoOpened, doctrinesOpened, missionOpen, recordResult, wornCamo, type PlayEntry } from '../../game/command-save';
import { randomLight } from '../../game/base-light';
import { halvorsenLine, majorLine, ortegaLine } from '../../game/dialogue-scripts';
import { tickMission } from '../../game/rts/mission';
import { dueCues, type Cue } from '../../game/rts/mission-cues';
import { afterDebrief, reelAfterMission } from '../../game/rts/newsreel';
import { missionStars, noteDifficulty } from '../../game/rts/objectives';
import {
  advanceReplay, finishReplay, matchCheck, playOf, record, startMission, startReplay, tidy, type MissionLive, type Replay,
} from '../../game/rts/replay';
import type { GameContext } from '../../game/state';
import { pilotContext, SpeechBox } from '../../ui/speech';
import { hit } from '../../ui/widgets';
import { MatchCore } from './match-core';
import { difficultyOf, drawOverlay, overlayButtons, picturesOf } from './match-menu';
import { debriefButtons, drawDebrief, drawReplay, type Debrief } from './mission-end';
import { drawObjectives, objectivesHead, RADIO_LAYOUT } from './mission-hud';
import type { Tap } from './touch-camera';

// A mission of the COMMAND campaign (doc 176): the mission's match on the pilot's difficulty and camo, its objectives
// and radio on screen, every order logged so the mission can be left and continued (doc 175), saved on leaving, on
// losing focus and every minute, and a debrief that records the stars.

/** Milliseconds of replay a frame while a saved mission is restored, and the ticks of a slice. */
const REPLAY_MS = 40;
const SLICE = 100;
/** Autosave every minute of match time. */
const SAVE_EVERY = 1200;
/** Seconds the last radio line plays over the field before the debrief (doc 176). */
const DEBRIEF_AFTER = 2.5;

/** Seconds between two words about an attack beaten off. */
const PRAISE_EVERY = 150;

const newSeed = (): number => 1 + Math.floor(Math.random() * 999_999);

/** Who speaks a cue. */
const LINE_OF = { major: majorLine, ortega: ortegaLine, halvorsen: halvorsenLine } as const;

export class RtsMissionScene extends MatchCore {
  private live: MissionLive;
  private seed: number;
  /** The difficulty the mission started on (the log holds the changes). */
  private start: Difficulty;
  private log: PlayEntry[] = [];
  private replay: Replay | null;
  private readonly radio: SpeechBox;
  private debrief: Debrief | null = null;
  /** When the mission was decided: the radio's last line plays over the field before the debrief comes up. */
  private endAt = 0;
  private savedAt = 0;
  /** When Ortega last praised a held attack. */
  private praisedAt = -Infinity;

  constructor(game: GameContext, private readonly mission: Mission) {
    const c = game.save.command;
    const play = c.play?.mission === mission.id ? c.play : null;
    const replay = play ? startReplay(play) : null;
    const seed = play?.seed ?? newSeed();
    const start = play?.difficulty ?? c.difficulty ?? 'normal';
    const live = replay?.live ?? startMission(mission, seed, start, c.doctrine);
    super(game, mission.map, mission.enemy.family, live.m, live.brains);
    [this.live, this.seed, this.start, this.replay] = [live, seed, start, replay];
    this.radio = new SpeechBox(game.audio, RADIO_LAYOUT, 'major', pilotContext(game));
    this.overlay = replay ? 'replay' : null;
    this.wire();
  }

  /** Orders are tidied, logged and played as logged (the camera starts on the HQ, `newSession`). */
  private wire(): void {
    const s = this.r.s;
    s.log = (c) => {
      const k = tidy(c);
      record(this.log, this.live.m, { c: k });
      return k;
    };
  }

  /** A new try: a new seed, an empty log, the saved play dropped. */
  private fresh(): void {
    this.seed = newSeed();
    this.start = this.game.save.command.difficulty ?? this.live.level.d;
    this.live = startMission(this.mission, this.seed, this.start, this.game.save.command.doctrine);
    this.r = this.round(this.live.m, this.live.brains);
    [this.log, this.replay, this.debrief, this.overlay, this.acc, this.savedAt, this.endAt] = [[], null, null, null, 0, 0, 0];
    this.wire();
    this.game.setSave({ ...this.game.save, command: { ...this.game.save.command, play: null } });
  }

  override update(dt: number): void {
    if (this.replay) this.advance();
    this.radio.update(dt);
    super.update(dt);
  }

  /** Plays the saved mission on, a slice a frame; a log that breaks starts the mission again. */
  private advance(): void {
    const r = this.replay;
    if (!r) return;
    const t0 = performance.now();
    try {
      let done = false;
      while (!done && performance.now() - t0 < REPLAY_MS) done = advanceReplay(r, SLICE);
      if (!done) return;
      finishReplay(r);
    } catch {
      this.fresh();
      return;
    }
    if (import.meta.env.DEV && matchCheck(r.live.m) !== r.play.check) console.warn('[rts] the replay came out differently');
    [this.log, this.replay, this.overlay, this.savedAt] = [[...r.play.log], null, null, r.live.m.tick];
    dueCues(r.live.m, this.mission, r.live.run); // what was due is past
    if (r.live.m.result) this.finish();
    else this.radio.say(majorLine('cmd.back'));
  }

  protected stepOnce(): void {
    const { m, brains, run } = this.live;
    tickMission(m, brains, this.mission, run);
    for (const c of dueCues(m, this.mission, run)) this.speak(c);
    if (m.result) this.finish();
    else if (m.tick - this.savedAt >= SAVE_EVERY) this.save();
  }

  private speak(c: Cue): void {
    this.radio.say(LINE_OF[c.speaker](c.key, c.params), c.id === 'won' || c.id === 'lost');
  }

  /** An attack thrown back: Ortega says so, unless she did a short while ago (doc 233). */
  protected override repelled(down: number): void {
    super.repelled(down);
    if (this.time - this.praisedAt < PRAISE_EVERY) return;
    this.praisedAt = this.time;
    this.radio.say(ortegaLine('cmd.repelled', { n: down }));
  }

  /** The mission is decided: the stars go into the save, the debrief opens. */
  private finish(): void {
    if (this.debrief) return;
    const { m, run } = this.live;
    const stars = missionStars(m, this.mission, run);
    const before = this.game.save.command;
    const after = recordResult(before, this.mission.id, stars);
    this.game.setSave({ ...this.game.save, command: after });
    this.endAt = this.time;
    const next = MISSIONS.find((x) => x.world === this.mission.world && x.number === this.mission.number + 1);
    this.game.setBaseLight(randomLight(Math.random())); // Camp Promise's light moves on (doc 220)
    this.debrief = {
      stars, best: before.stars[this.mission.id] ?? 0, camo: camoOpened(before, after), doctrines: doctrinesOpened(before, after),
      next: next && missionOpen(after, next.id) ? next.id : null, reel: reelAfterMission(before, after),
    };
  }

  /** The mission so far goes into the save (doc 175). */
  private save(): void {
    if (this.debrief || this.replay) return;
    this.savedAt = this.live.m.tick;
    const play = playOf(this.live, this.seed, this.start, this.log);
    this.game.setSave({ ...this.game.save, command: { ...this.game.save.command, play } });
  }

  /** The window lost focus or the tab was hidden: save, and pause behind the MENU. */
  onBlur(): void {
    this.save();
    if (!this.overlay && !this.live.m.result) this.overlay = 'menu';
  }

  /** A difficulty picked in the MENU: logged, counted for the par, kept as the pilot's. */
  private setLevel(d: Difficulty): void {
    const { m, level, run } = this.live;
    if (d === level.d) return;
    record(this.log, m, { d });
    level.d = d;
    noteDifficulty(run, d);
    this.game.setSave({ ...this.game.save, command: { ...this.game.save.command, difficulty: d } });
  }

  protected get level(): Difficulty {
    return this.live.level.d;
  }

  protected get scheme(): CamoScheme {
    return schemeOf(wornCamo(this.game.save.command, worldOf(this.mission.map)));
  }

  protected overlayTap(p: Tap): void {
    if (this.overlay !== 'menu') return;
    const b = overlayButtons('menu', this.level, true, this.game.settings.pictures).find((x) => hit(p, x));
    const pictures = b && picturesOf(b.id);
    if (pictures) this.setPictures(pictures);
    const d = b && difficultyOf(b.id);
    if (d) this.setLevel(d);
    if (b?.id === 'resume') this.overlay = null;
    if (b?.id === 'restart') this.fresh();
    if (b?.id === 'quit') {
      this.save();
      this.game.go({ to: 'command' });
    }
  }

  /** The debrief, once the radio's last line had its moment (or a tap skipped it). */
  private get shown(): Debrief | null {
    return this.debrief && this.time - this.endAt >= DEBRIEF_AFTER ? this.debrief : null;
  }

  protected endTap(p: Tap): void {
    if (this.debrief && !this.shown) return void (this.endAt = -Infinity);
    const d = this.shown;
    const b = d && debriefButtons(d, this.live.m.result === 'won').find((x) => hit(p, x));
    if (b?.id === 'retry') this.fresh();
    if (b?.id === 'map' && d) this.game.go(afterDebrief(d.reel, { to: 'command', select: this.mission.id }));
    if (b?.id === 'next' && d?.next) this.game.go(afterDebrief(d.reel, { to: 'command', select: d.next }));
  }

  protected override extraTap(p: Tap): boolean {
    const folded = this.game.settings.goalsHidden;
    if (!hit(p, objectivesHead(folded))) return false;
    this.game.setSettings({ ...this.game.settings, goalsHidden: !folded });
    return true;
  }

  protected override covered(): boolean {
    return this.replay !== null;
  }

  protected override radioTalks(): boolean {
    return this.radio.busy;
  }

  protected drawExtras(ctx: CanvasRenderingContext2D): void {
    drawObjectives(ctx, this.live.m, this.mission, this.live.run, this.game.settings.goalsHidden);
    if (!this.shown) this.radio.render(ctx);
  }

  protected drawTop(ctx: CanvasRenderingContext2D): void {
    const r = this.replay;
    if (r) return drawReplay(ctx, r.play.tick > 0 ? r.live.m.tick / r.play.tick : 1);
    const d = this.shown;
    if (d && this.live.m.result) drawDebrief(ctx, this.live.m, this.mission, this.live.run, d, this.time);
    drawOverlay(ctx, this.overlay, this.level, this.family, this.time, true, 'rts.c.saved', this.game.settings.pictures);
  }
}
