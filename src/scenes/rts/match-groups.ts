import { addToGroup, groupOf, middleOf, setGroup, slotTakes } from '../../game/rts/control-groups';
import { t } from '../../i18n/i18n';
import { COLORS, text } from '../../render/text';
import { drawPanel, hit } from '../../ui/widgets';
import { lookAt, say, type Session } from './match-session';
import type { Tap } from './touch-camera';

// Control groups on screen (doc 143): five slots under the top bar for touch — a tap selects the group, a second tap
// soon after moves the camera to it, a long press stores the selection — and the same for the digit keys. While units are
// selected an empty slot shows a + and a plain tap stores them there (doc 257).

const SLOTS = 5;
const AGAIN = 0.4; // seconds
const slot = (i: number): { x: number; y: number; w: number; h: number } => ({ x: 12 + i * 60, y: 62, w: 54, h: 40 });

/** Selects, stores or adds to group n; selecting it again soon after moves the camera there. */
export function groupKey(s: Session, n: number, op: 'select' | 'set' | 'add'): void {
  if (op !== 'select') {
    const ok = op === 'set' ? setGroup(s.m, s.groups, n, s.selected) : addToGroup(s.m, s.groups, n, s.selected);
    return say(s, ok ? t('rts.m.groupSet', { n, count: groupOf(s.m, s.groups, n).length }) : t('rts.m.groupNone'));
  }
  const ids = groupOf(s.m, s.groups, n);
  if (ids.length === 0) return say(s, t('rts.m.groupEmpty', { n }));
  const again = s.lastGroup.n === n && s.time - s.lastGroup.time < AGAIN;
  [s.selected, s.mode, s.lastGroup] = [ids, { type: 'normal' }, { n, time: s.time }];
  const mid = middleOf(s.m, ids);
  if (again && mid) lookAt(s, mid);
}

/** A tap on the strip; false when it missed. */
export function groupTap(s: Session, p: Tap): boolean {
  for (let i = 0; i < SLOTS; i++) {
    if (!hit(p, slot(i))) continue;
    groupKey(s, i + 1, p.long || slotTakes(s.m, s.groups, s.selected, i + 1) ? 'set' : 'select');
    return true;
  }
  return false;
}

export function drawGroups(ctx: CanvasRenderingContext2D, s: Session): void {
  for (let i = 0; i < SLOTS; i++) {
    const r = slot(i);
    const n = groupOf(s.m, s.groups, i + 1).length;
    const on = n > 0 && s.lastGroup.n === i + 1 && s.selected.length > 0;
    drawPanel(ctx, r, { fill: 'rgba(6,10,18,0.72)', edge: on ? COLORS.gold : n > 0 ? COLORS.panelEdge : 'rgba(120,140,160,0.35)', radius: 6 });
    text(ctx, String(i + 1), r.x + 6, r.y + 14, { size: 11, color: COLORS.dim });
    if (slotTakes(s.m, s.groups, s.selected, i + 1)) text(ctx, '+', r.x + r.w / 2 + 4, r.y + 31, { size: 24, display: true, align: 'center', color: COLORS.cyan });
    if (n > 0) text(ctx, String(n), r.x + r.w / 2 + 4, r.y + 30, { size: 18, display: true, align: 'center', color: COLORS.ink });
  }
}
