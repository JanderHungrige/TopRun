import { sees } from '../../game/rts/fog';
import type { Match, MatchEvent } from '../../game/rts/match';
import { t } from '../../i18n/i18n';
import { nameKey } from './match-panel';
import { researchKey } from './match-panel-tech';
import { refusalText, say, type Session } from './match-session';

// What the player hears of a tick (docs 127, 139, 142): shots and deaths where the commander sees them (with craters
// and scorch marks), its own side's messages, and alerts for the minimap and Space.

const ALERTS_KEPT = 5;

/** Whether the commander sees where an event happened. */
function shown(m: Match, e: MatchEvent): boolean {
  if (e.type === 'shot') return e.side === 0 || sees(m, 0, e.x0, e.y0) || sees(m, 0, e.x1, e.y1);
  if (e.type === 'death') return e.side === 0 || sees(m, 0, e.x, e.y);
  return true;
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
      s.alerts = [...s.alerts.slice(1 - ALERTS_KEPT), { x: e.x, y: e.y, time: s.m.time }];
      return t('rts.m.underAttack');
    case 'built':
      return t('rts.m.built', { name: t(nameKey(e.kind)) });
    case 'researched':
      return t('rts.m.researched', { name: t(researchKey(e.kind)), level: e.level });
    case 'shot':
    case 'death':
    case 'trained':
      return null;
    default:
      throw new Error(`unhandled: ${e satisfies never}`);
  }
}

export function onMatchEvent(s: Session, e: MatchEvent): void {
  const seen = shown(s.m, e);
  if (seen) s.fx.add(e);
  if (seen && e.type === 'shot' && e.look === 'cannon') s.marks.addCrater(e.x1, e.y1);
  if (seen && e.type === 'death' && e.building) s.marks.addScorch(e.x, e.y, e.size);
  if (e.side !== 0) return;
  const line = message(s, e);
  if (line) say(s, line);
}
