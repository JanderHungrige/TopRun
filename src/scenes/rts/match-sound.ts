import type { SfxName } from '../../core/audio';
import { worldOf } from '../../data/rts/art';
import { WORLD_SOUND, type WorldSound } from '../../data/rts/world-sound';
import { newHeat, stepHeat } from '../../game/rts/battle-heat';
import { heardAt } from '../../game/rts/earshot';
import type { MatchEvent } from '../../game/rts/match';
import type { GameContext } from '../../game/state';
import type { Session } from './match-session';

// The sound of a match (doc 233): each event's sound where it happened, a rumble for battles beyond the screen, the
// music that follows the fight and the air of the world (the voices: match-voices.ts). It only listens: nothing here
// touches the simulation.

/** How loud a sound plays when it is not 0.8: the guns lie under everything else, for there are many of them. */
const LOUD: Partial<Record<SfxName, number>> = {
  rifle: 0.62, mgBurst: 0.6, slugs: 0.62, claw: 0.6, spit: 0.6, flakGun: 0.7, tankGun: 0.66, rocket: 0.6, flame: 0.55, beam: 0.65,
  ready: 0.5, built: 0.65, baseAlarm: 0.7, promoted: 0.7, explosionSmall: 0.6,
};
/** Below this a shot is no longer told apart: the far rumble stands for it. */
const FAR = 0.45;

export class FieldSound {
  private heat = newHeat();
  private shots = 0;
  private readonly world: WorldSound;
  private readonly next: number[];
  private ended = false;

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
  }

  private end(won: boolean): void {
    if (this.ended) return;
    this.ended = true;
    this.game.music.play(won ? 'victory' : 'defeat');
  }

  private air(dt: number): void {
    this.world.air.forEach((a, i) => {
      const left = (this.next[i] ?? 0) - dt;
      this.next[i] = left > 0 ? left : a.every[0] + Math.random() * (a.every[1] - a.every[0]);
      if (left <= 0) this.game.audio.play(a.sfx, { volume: a.volume * (this.heat.fight ? 0.5 : 1), pan: Math.random() * 1.2 - 0.6, pitch: 0.9 + Math.random() * 0.2 });
    });
  }
}
