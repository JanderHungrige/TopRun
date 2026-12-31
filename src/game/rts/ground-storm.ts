// The weather that wipes the ground clean (doc 248), pure: when it blows, where it is on its way over the screen, and how
// much of the tracks still shows under it. It runs by the match's clock and touches nothing else of the match.

export const STORM_TIME = 5;
/** Seconds its front takes to cross the screen, and when its tail begins to: by then the ground is clean. */
export const FRONT = 1.5;
export const TAIL_AT = STORM_TIME - FRONT;
/** When the tracks begin to sink under it. */
const SINK_AT = 0.9;

export interface GroundStorm {
  /** The match time it began, null in calm weather. */
  since: number | null;
  /** The ground has been wiped in this one. */
  wiped: boolean;
}

export const newGroundStorm = (): GroundStorm => ({ since: null, wiped: false });

const share = (k: number): number => Math.max(0, Math.min(1, k));
const smooth = (k: number): number => k * k * (3 - 2 * k);

/** How long it has been blowing, null in calm weather. */
export function stormAge(s: GroundStorm, now: number): number | null {
  if (s.since === null) return null;
  const age = now - s.since;
  return age >= 0 && age < STORM_TIME ? age : null;
}

/** Starts one; false while another still blows. */
export function startStorm(s: GroundStorm, now: number): boolean {
  if (stormAge(s, now) !== null) return false;
  [s.since, s.wiped] = [now, false];
  return true;
}

/** Whether the ground is to be wiped now: once a storm, when its tail begins to pass. */
export function wipeDue(s: GroundStorm, now: number): boolean {
  if (s.since === null || s.wiped || now - s.since < TAIL_AT) return false;
  s.wiped = true;
  return true;
}

/** How far its front and its tail have come over the screen, 0 at the west edge to 1 at the east edge. */
export const frontAt = (age: number): number => share(age / FRONT);
export const tailAt = (age: number): number => share((age - TAIL_AT) / FRONT);

/** How thick it is, 0 to 1: for the light, and for all of it that has no place on the screen. */
export const thickness = (age: number): number => smooth(frontAt(age)) * (1 - smooth(tailAt(age)));

/** How much of the old marks still shows; the new ones after the wipe show in full. */
export function marksLeft(s: GroundStorm, now: number): number {
  const age = stormAge(s, now);
  return age === null || s.wiped ? 1 : 1 - smooth(share((age - SINK_AT) / (TAIL_AT - SINK_AT)));
}
