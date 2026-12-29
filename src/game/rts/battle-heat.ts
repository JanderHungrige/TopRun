// How hot the fight is (doc 233), from 0 to 1: shots the player hears push it up, quiet lets it sink. It picks the music —
// the fight's song above HOT, the field's again once it has stayed below COOL for a while. Pure; outside the simulation.

export const HOT = 0.5;
export const COOL = 0.15;
/** Seconds it must stay cool before the field's song returns. */
export const CALM_AFTER = 10;
/** What one shot adds, and the seconds in which the heat falls to about a third. */
export const SHOT_HEAT = 0.05;
export const FADE = 4;

export interface Heat {
  level: number;
  /** The fight's song plays. */
  fight: boolean;
  /** Seconds below COOL. */
  cool: number;
}

export const newHeat = (): Heat => ({ level: 0, fight: false, cool: 0 });

/** Moves the heat on by `dt` seconds with the shots heard since the last call. */
export function stepHeat(h: Heat, dt: number, shots: number): Heat {
  const level = Math.min(1, h.level * Math.exp(-dt / FADE) + shots * SHOT_HEAT);
  const cool = level < COOL ? h.cool + dt : 0;
  return { level, cool, fight: h.fight ? cool < CALM_AFTER : level >= HOT };
}
