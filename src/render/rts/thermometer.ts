import type { Match } from '../../game/rts/match';
import { blizzardIn, blowing } from '../../game/rts/blizzard';
import { COLORS, text } from '../text';

// The thermometer in the top bar (doc 267), where the steppe has its windsock: a glass with its column and the degrees, a falling mark
// for a while after they dropped, and round it the blizzard's warning.

const AT = { x: 22, top: 7, bulb: 43 } as const;
export const THERMO_ROOM = 64;
/** The glass shows from this cold to this mild. */
const SCALE = { low: -60, high: 0 } as const;
/** How long the falling mark stays after the degrees dropped, and the drop that is worth one. */
const MARK = 60;
const DROP = 0.9;

/** The share of the glass that is full at so many degrees. */
export const filled = (degrees: number): number => Math.max(0.06, Math.min(1, (degrees - SCALE.low) / (SCALE.high - SCALE.low)));

interface Watch { from: number; at: number; time: number }
const watches = new WeakMap<Match, Watch>();

/** Whether the degrees dropped within the last minute. */
export function falling(m: Match): boolean {
  const c = m.cold;
  if (!c) return false;
  const w = watches.get(m) ?? { from: c.degrees, at: -Infinity, time: m.time };
  watches.set(m, w);
  if (w.from - c.degrees >= DROP) [w.from, w.at] = [c.degrees, m.time];
  return m.time - w.at < MARK;
}

function glass(ctx: CanvasRenderingContext2D, share: number, color: string): void {
  const long = AT.bulb - 5 - AT.top;
  ctx.beginPath();
  ctx.roundRect(AT.x - 4.5, AT.top, 9, long + 4, 4.5);
  ctx.arc(AT.x, AT.bulb, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(190,214,236,0.24)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,214,236,0.75)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i < 5; i++) {
    const y = AT.top + (long * i) / 5;
    ctx.moveTo(AT.x + 6, y);
    ctx.lineTo(AT.x + 10, y);
  }
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(AT.x, AT.bulb, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(AT.x - 2, AT.top + 3 + (long - 3) * (1 - share), 4, (long - 3) * share + 3);
}

/** Draws it at the top left; nothing where it is never cold. */
export function drawThermometer(ctx: CanvasRenderingContext2D, m: Match, time: number): void {
  const c = m.cold;
  if (!c) return;
  const [soon, now] = [blizzardIn(m) !== null, blowing(m)];
  const blink = now || (soon && Math.sin(time * 6) > 0);
  if (blink) {
    ctx.fillStyle = 'rgba(206,230,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(6, 3, THERMO_ROOM + 4, 50, 8);
    ctx.fill();
  }
  glass(ctx, filled(c.degrees), c.degrees < -25 ? '#6fb4ff' : '#9fd0f4');
  const cold = blink ? '#ffffff' : '#bfe0fa';
  text(ctx, `${Math.round(c.degrees)}°`.replace('-', '−'), AT.x + 14, 35, { size: 17, display: true, shadow: true, color: cold });
  if (!falling(m)) return;
  const [x, y] = [AT.x + 30, 46 + Math.sin(time * 4) * 1.5];
  ctx.fillStyle = COLORS.red;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 4);
  ctx.lineTo(x + 6, y - 4);
  ctx.lineTo(x, y + 4);
  ctx.fill();
}
