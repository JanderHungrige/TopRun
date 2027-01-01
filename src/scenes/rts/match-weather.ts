import { worldOf } from '../../data/rts/art';
import type { World } from '../../data/rts/match-map';
import { fillCraters, stepBursts } from '../../game/rts/bursts';
import { startStorm, STORM_TIME, stormAge, wipeDue } from '../../game/rts/ground-storm';
import type { GameContext } from '../../game/state';
import { t } from '../../i18n/i18n';
import type { UiKey } from '../../i18n/ui-en';
import { drawGustSign } from '../../render/rts/gust-sign';
import { HUD_BUTTONS } from './match-hud';
import { say, type Session } from './match-session';

// The gust button (doc 248): it sends a sandstorm over the desert, a cloudburst over the jungle or a wall of dust and torn
// grass over the steppe (doc 266), a whiteout over the snow (doc 273), and the ground is clean.

const STORM_OF = {
  desert: { sound: 'sandstorm', line: 'rts.m.sandstorm' },
  jungle: { sound: 'cloudburst', line: 'rts.m.cloudburst' },
  steppe: { sound: 'sandstorm', line: 'rts.m.dustwall' },
  winter: { sound: 'sandstorm', line: 'rts.m.whiteout' },
} as const satisfies Readonly<Record<World, { sound: string; line: UiKey }>>;

/** The button was pressed: one storm at a time. */
export function sendStorm(game: GameContext, s: Session): void {
  if (!startStorm(s.storm, s.m.time)) return;
  const { sound, line } = STORM_OF[worldOf(s.m.map)];
  game.audio.play(sound, { volume: 0.8 });
  say(s, t(line));
}

/** The marks on the ground, a step further: fading over the minutes, wiped by a storm, which fills the craters too. */
export function stepMarks(s: Session, dt: number): void {
  s.marks.update(dt);
  stepBursts(s.bursts, s.m.time);
  if (!wipeDue(s.storm, s.m.time)) return;
  s.marks.clear();
  fillCraters(s.bursts, s.m.time);
}

export function drawGustButton(ctx: CanvasRenderingContext2D, s: Session): void {
  const age = stormAge(s.storm, s.m.time);
  drawGustSign(ctx, HUD_BUTTONS.gust, worldOf(s.m.map), age === null ? null : age / STORM_TIME);
}
