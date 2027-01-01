import { newBursts, type BurstField } from '../../game/rts/bursts';
import { CrawlerLoads } from '../../game/rts/crawler-load';
import { DugFigures } from '../../render/rts/trench-figures';
import { newGroundStorm, type GroundStorm } from '../../game/rts/ground-storm';
import { newCamp, type CampLife } from '../../game/rts/camp-life';
import { newWildlife, type Wildlife } from '../../game/rts/critters';
import { newLand, type LandLife } from '../../game/rts/land-life';
import { newWays, type Ways } from '../../game/rts/camp-ways';
import type { Match } from '../../game/rts/match';
import { newGroups, type Groups } from '../../game/rts/control-groups';
import type { Met } from '../../game/rts/matchups';
import type { Refusal } from '../../game/rts/match';
import { issue, type Command } from '../../game/rts/match-orders';
import { clampCamera, OVER_EDGE, screenToWorld, startCamera, type Camera, type Point } from '../../game/rts/view';
import type { UiKey } from '../../i18n/ui-en';
import { t } from '../../i18n/i18n';
import { GroundMarks } from '../../render/rts/ground-marks';
import { MatchFx } from '../../render/rts/match-fx';
import type { Alert } from '../../render/rts/minimap';
import type { Message } from './match-hud';
import type { Mode } from './match-place';

// What the player's side of one match holds (docs 127, 142, 143): the camera, the selection and mode, messages, marks
// and shots, control groups and alerts. The scene and its helpers share it.

const MESSAGE_TIME = 3;
const REFUSAL_KEY: Readonly<Record<Refusal, UiKey>> = {
  cost: 'rts.m.noMinerals', fuel: 'rts.m.noFuel', locked: 'rts.m.locked', place: 'rts.m.noPlace', queue: 'rts.m.queueFull',
  kind: 'rts.m.noPlace', wait: 'rts.m.notReady', land: 'rts.m.noLanding',
};

export interface Session {
  m: Match;
  cam: Camera;
  selected: number[];
  mode: Mode;
  messages: Message[];
  /** Real seconds since the scene opened (for taps and fades). */
  time: number;
  fx: MatchFx;
  marks: GroundMarks;
  /** Shells going off, and their craters (doc 277). */
  bursts: BurstField;
  /** The clutter and the trodden ways of the commander's camp (doc 239). */
  camp: CampLife;
  ways: Ways;
  /** What stands and grows on the land (docs 242, 243). */
  land: LandLife;
  /** Its small animals (doc 244). */
  wild: Wildlife;
  /** What the mining crawlers show in their hoppers (doc 247). */
  loads: CrawlerLoads;
  dug: DugFigures;
  /** The weather that wipes the ground (doc 248). */
  storm: GroundStorm;
  groups: Groups;
  alerts: Alert[];
  lastPick: { id: number; time: number };
  lastGroup: { n: number; time: number };
  /** The player was told the war cry is rising (doc 156), until it sinks again. */
  cryWarned: boolean;
  /** The player was told the enemy has bled dry (doc 229). */
  dryTold: boolean;
  /** Orders given so far: the troops answer each (doc 233). */
  orders: number;
  /** The enemy fighters met so far, for the panel's advice (doc 231). */
  met: Met;
  /** A campaign mission logs each order and plays it as logged (doc 176). */
  log?: (c: Command) => Command;
}

/** A new session, its camera on the commander's HQ (`startCamera`); `marks`: its ground-marks layer, in the world's tone. */
export const newSession = (m: Match, time: number, marks = new GroundMarks(m.cells)): Session => ({
  m, cam: startCamera(m), selected: [], mode: { type: 'normal' }, messages: [], time, fx: new MatchFx(),
  marks, bursts: newBursts(), camp: newCamp(), ways: newWays(), land: newLand(m), wild: newWildlife(m.cells + m.patches.length), loads: new CrawlerLoads(), dug: new DugFigures(), storm: newGroundStorm(), groups: newGroups(), alerts: [],
  lastPick: { id: 0, time: -1 }, lastGroup: { n: 0, time: -1 },
  cryWarned: false, dryTold: false, orders: 0, met: new Map(),
});

export function say(s: Session, text: string): void {
  s.messages = [...s.messages.filter((x) => x.until > s.time && x.text !== text), { text, until: s.time + MESSAGE_TIME }];
}

export const refusalText = (r: Refusal): string => t(REFUSAL_KEY[r]);

/** Issues a command for the player and says why when it is refused. */
export function order(s: Session, c: Command): void {
  const refused = issue(s.m, 0, s.log ? s.log(c) : c);
  if (refused) say(s, refusalText(refused));
  else s.orders += 1;
}

export function moveCam(s: Session, fn: (c: Camera) => Camera): void {
  s.cam = clampCamera(fn(s.cam), s.m.cells, OVER_EDGE);
}

/** Whether a world point is on the screen now, clear of the top bar and the panel. */
export function onScreen(s: Session, x: number, y: number): boolean {
  const a = screenToWorld(s.cam, 0, 56);
  const z = screenToWorld(s.cam, 1280, 620);
  return x >= a.x && x <= z.x && y >= a.y && y <= z.y;
}

/** Centres the camera on a world point. */
export const lookAt = (s: Session, p: Point): void => moveCam(s, (c) => ({ ...c, x: p.x, y: p.y }));
