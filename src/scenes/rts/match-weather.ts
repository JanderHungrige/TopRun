import { worldOf } from '../../data/rts/art';
import { startStorm, STORM_TIME, stormAge, wipeDue } from '../../game/rts/ground-storm';
import type { GameContext } from '../../game/state';
import { t } from '../../i18n/i18n';
import { drawGustSign } from '../../render/rts/gust-sign';
import { HUD_BUTTONS } from './match-hud';
import { say, type Session } from './match-session';

// The gust button (doc 248): it sends a sandstorm over the desert or a cloudburst over the jungle, and the ground is clean.

/** The button was pressed: one storm at a time. */
export function sendStorm(game: GameContext, s: Session): void {
  if (!startStorm(s.storm, s.m.time)) return;
  const desert = worldOf(s.m.map) === 'desert';
  game.audio.play(desert ? 'sandstorm' : 'cloudburst', { volume: 0.8 });
  say(s, t(desert ? 'rts.m.sandstorm' : 'rts.m.cloudburst'));
}

/** The marks on the ground, a step further: fading over the minutes, wiped by a storm. */
export function stepMarks(s: Session, dt: number): void {
  s.marks.update(dt);
  if (wipeDue(s.storm, s.m.time)) s.marks.clear();
}

export function drawGustButton(ctx: CanvasRenderingContext2D, s: Session): void {
  const age = stormAge(s.storm, s.m.time);
  drawGustSign(ctx, HUD_BUTTONS.gust, worldOf(s.m.map), age === null ? null : age / STORM_TIME);
}
