import { kindAt } from '../../game/rts/terrain';
import { addBursts, burstsOf } from '../../game/rts/bursts';
import { bledDry } from '../../game/rts/hive-expand';
import type { SfxName } from '../../core/audio';
import { cries } from '../../game/rts/cry-state';
import type { Family } from '../../data/rts/families';
import { UNITS, type UnitKind, type Weapon } from '../../data/rts/match-kinds';
import { sees, seesThing } from '../../game/rts/fog';
import { startStorm } from '../../game/rts/ground-storm';
import type { Match, MatchEvent } from '../../game/rts/match';
import { t } from '../../i18n/i18n';
import type { UiKey } from '../../i18n/ui-en';
import { nameKey } from './match-panel';
import { researchKey } from './match-panel-tech';
import { onScreen, refusalText, say, type Session } from './match-session';

// What the player hears of a tick (docs 127, 139, 142, 156, 163): shots and deaths where the commander sees them (with
// craters and scorch marks), its own side's messages, the Warpacks' storm and broken packs, the Stewards' rifts and lost
// pods, and alerts for the minimap and Space.

const ALERTS_KEPT = 5;
const RANK_NAME: readonly UiKey[] = ['rts.rank.1', 'rts.rank.2', 'rts.rank.3'];
/** Seconds between two of the Stompers' footfalls, all of them together (doc 171). */
export const STOMP_EVERY = 0.4;

/** Whether a footfall is due: a Stomper the commander sees is walking, and the last one was STOMP_EVERY ago. */
export const stompDue = (m: Match, last: number): boolean =>
  m.time - last >= STOMP_EVERY && m.units.some((u) => UNITS[u.kind].stride && u.moving && u.hp > 0 && seesThing(m, 0, u));

/** Whether the commander sees where an event happened. */
function shown(m: Match, e: MatchEvent): boolean {
  if (e.type === 'shot') return e.side === 0 || sees(m, 0, e.x0, e.y0) || sees(m, 0, e.x1, e.y1);
  if (e.type === 'attacked') return true;
  if ('x' in e) return e.side === 0 || sees(m, 0, e.x, e.y);
  return true;
}

/** An alert on the minimap; a fight the player watches needs no words (doc 231). */
function attacked(s: Session, e: Extract<MatchEvent, { type: 'attacked' }>): string | null {
  s.alerts = [...s.alerts.slice(1 - ALERTS_KEPT), { x: e.x, y: e.y, time: s.m.time }];
  if (e.base) return t('rts.m.underAttack');
  return onScreen(s, e.x, e.y) ? null : t('rts.m.contact');
}

const FELL: Readonly<Record<Family, UiKey>> = { warpack: 'rts.m.packsFell', steward: 'rts.m.stewardsFell', swarm: 'rts.m.swarmFell', hewer: 'rts.m.hewersFell' };

type WinterEvent = Extract<MatchEvent, { type: 'heat' | 'blizzard' | 'colder' | 'sunk' | 'woke' | 'cold' | 'crack' | 'iceBroke' | 'doused' | 'horn' }>;

/** The winter's own messages (docs 267–269). */
function winterMessage(e: WinterEvent): string | null {
  switch (e.type) {
    case 'heat':
      return t(e.on ? 'rts.m.heaterOn' : 'rts.m.heaterOut');
    case 'blizzard':
      return e.phase === 'over' ? null : t(e.phase === 'soon' ? 'rts.m.blizzardSoon' : 'rts.m.blizzard');
    case 'colder':
      return t('rts.m.colder', { degrees: e.by });
    case 'sunk':
      return t('rts.m.sunk', { name: t(nameKey(e.kind)) });
    case 'woke':
      return t('rts.m.woke');
    case 'doused':
      return t('rts.m.doused');
    case 'horn':
      return t('rts.m.horn');
    case 'cold': case 'crack': case 'iceBroke':
      return null;
    default:
      throw new Error(`unhandled: ${e satisfies never}`);
  }
}

function message(s: Session, e: MatchEvent): string | null {
  switch (e.type) {
    case 'refused':
      return refusalText(e.reason);
    case 'supply':
      return t('rts.m.noSupply');
    case 'lowPower':
      return t('rts.m.noPower');
    case 'attacked':
      return attacked(s, e);
    case 'built':
      return t('rts.m.built', { name: t(nameKey(e.kind)) });
    case 'researched':
      return t('rts.m.researched', { name: t(researchKey(e.kind)), level: e.level });
    case 'ranked':
      return t('rts.m.ranked', { name: t(nameKey(e.kind)), rank: t(RANK_NAME[e.rank - 1] ?? 'rts.rank.1') });
    case 'storm':
      return t('rts.cry.storm');
    case 'broke':
      return t('rts.cry.broke');
    case 'rift':
      return t('rts.m.rift');
    case 'podsLost':
      return t('rts.m.podsLost');
    case 'bridge':
      return t(e.up ? 'rts.m.bridgeUp' : 'rts.m.bridgeDown');
    case 'charge':
      return e.blast ? null : t('rts.m.chargeSet');
    case 'shot': case 'death': case 'trained': case 'shield': case 'riftClosed': case 'stepped': case 'renewed': case 'healed':
    case 'flare': case 'mine': case 'fire': case 'burnt': case 'smoke':
      return null;
    case 'relieved':
      return t('rts.m.relieved');
    case 'campFell':
      return t(FELL[e.family]);
    case 'wind':
      return e.force === 2 ? t('rts.m.windStrong') : null;
    case 'heat': case 'blizzard': case 'colder': case 'sunk': case 'woke': case 'cold': case 'crack': case 'iceBroke': case 'doused': case 'horn':
      return winterMessage(e);
    default:
      throw new Error(`unhandled: ${e satisfies never}`);
  }
}

/** Tells the player once when the Warpacks' war cry rises past 80, again after it has sunk below 50 (doc 156). */
export function watchCry(s: Session): void {
  const level = s.m.cry.level;
  if (!cries(s.m) || s.m.cry.storm > 0) return;
  if (level >= 80 && !s.cryWarned) {
    s.cryWarned = true;
    say(s, t('rts.cry.rising'));
  } else if (level < 50) s.cryWarned = false;
}

/** Tells the player once when the enemy has bled dry: what stands is all it will ever have (doc 229). */
export function watchDry(s: Session): void {
  if (s.dryTold || s.m.tick % 20 !== 0 || !bledDry(s.m)) return;
  s.dryTold = true;
  say(s, t('rts.m.dry'));
}

/** Every shot's sound (docs 191, 212, 233); a charge is heard when it goes off. */
const SHOT_SOUND: Readonly<Record<Weapon['look'], SfxName | null>> = {
  blast: 'barrel', beam: 'beam', flame: 'flame', mortar: 'mortar', salvo: 'rocket', bomb: 'barrel', hurl: 'mortar',
  lance: 'beam', sear: 'beam', chain: 'beam', burst: 'explosionSmall', rifle: 'rifle', mg: 'mgBurst', cannon: 'tankGun',
  flak: 'flakGun', slug: 'slugs', harpoon: 'slugs', rocket: 'rocket', melee: 'claw', blade: 'claw', bore: 'claw', acid: 'spit',
  spine: 'spit', drip: 'spit', web: 'spit', orb: 'beam', bind: 'beam', charge: null,
  iceblock: 'iceBurst', icicle: 'slugs', snow: 'sizzle',
};

/** What the commander's own side is told by a sound (doc 233): work done, a unit ready, the base alarm, a rank. */
function ownSound(e: MatchEvent): SfxName | null {
  if (e.side !== 0) return null;
  if (e.type === 'built' || e.type === 'researched') return 'built';
  if (e.type === 'trained') return 'ready';
  if (e.type === 'attacked') return e.base ? 'baseAlarm' : null;
  return e.type === 'ranked' ? 'promoted' : null;
}

/** The sound of an event (docs 159, 166, 191, 195, 196): the storm's roar wherever it is; where the commander sees them
 * a ringleader's fall, a barrel blast, the Stewards' beams, a flame jet, a mortar launch, a plane's rocket salvo, rifts, renewals, broken
 * shields, lost pods, a mine going off and a charge set and going off. */
export function soundOf(e: MatchEvent, seen: boolean): SfxName | null {
  if (e.type === 'storm') return 'roar';
  if (e.type === 'horn') return 'horn';
  if (!seen) return null;
  switch (e.type) {
    case 'broke':
      return 'shout';
    case 'shot':
      return SHOT_SOUND[e.look];
    case 'death':
      return e.building ? 'collapse' : UNITS[e.kind as UnitKind].vehicle ? 'explosionSmall' : null;
    case 'rift':
    case 'renewed':
    case 'podsLost':
    case 'flare':
    case 'healed':
      return e.type;
    case 'smoke':
      return 'mortar';
    case 'crack': case 'iceBroke': case 'woke':
      return e.type === 'crack' ? 'iceCrack' : 'iceBreak';
    case 'sunk':
      return 'splashHeavy';
    case 'heat':
      return e.on ? 'flame' : null;
    case 'shield':
      return e.broke ? (e.ice ? 'iceBurst' : 'shieldBreak') : null;
    case 'doused':
      return 'sizzle';
    case 'bridge':
      return e.up ? null : 'barrel';
    case 'mine':
      return 'explosionSmall';
    case 'fire':
      return e.side === 0 ? 'flame' : null; // the green catching (doc 223); its spread is quiet
    case 'charge':
      return e.blast ? 'explosionLarge' : 'radioClick';
    default:
      return ownSound(e);
  }
}

/** Shows, marks and tells an event; returns the sound to play, if any. */
export function onMatchEvent(s: Session, e: MatchEvent): SfxName | null {
  const seen = shown(s.m, e);
  if (seen) s.fx.add(e);
  if (seen) addBursts(s.bursts, burstsOf(e, s.m.time, (x, y) => kindAt(s.m.ground, s.m.cells, x, y))); // doc 277
  if (seen && e.type === 'death' && e.building) s.marks.addScorch(e.x, e.y, e.size);
  if (e.type === 'blizzard' && e.phase === 'on') startStorm(s.storm, s.m.time); // it leaves no track behind (docs 248, 267)
  if (e.type === 'horn' || e.type === 'doused') s.alerts = [...s.alerts.slice(1 - ALERTS_KEPT), { x: e.x, y: e.y, time: s.m.time }]; // doc 274
  if (e.type === 'burnt') s.marks.addScorch(e.x + 0.4 * Math.sin(e.x * 7 + e.y * 3), e.y + 0.4 * Math.sin(e.x * 5 - e.y * 11), 1.45); // seen or not (doc 224)
  const told = e.type === 'storm' || (seen && (e.type === 'broke' || e.type === 'rift' || e.type === 'podsLost')) || e.type === 'colder' || e.type === 'woke' || e.type === 'horn';
  if (e.side !== 0 && !told) return soundOf(e, seen); // the war cry, rifts and lost pods are told (docs 156, 163)
  const line = message(s, e);
  if (line) say(s, line);
  return soundOf(e, seen);
}
