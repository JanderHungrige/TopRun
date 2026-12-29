import type { Match } from '../../game/rts/match';
import { GROUND_KINDS, type BridgeState } from '../../game/rts/terrain-types';
import { CELL_PX, worldToScreen, type Camera } from '../../game/rts/view';
import type { SheetStore } from './sheet-store';

// The bridges (doc 185): a steel truss span over a plank deck on concrete abutments, across a canyon or a river; a
// blown one leaves its two end spans hanging, torn, over the gap. Drawn from the desert's bridge sheet once it has
// arrived (frames "<along><length>" and "<along><length>_down", rendered in Blender, doc 186), else in code, over the
// shadow the deck throws on the gap. No piers: the terrain is rendered sheared, so the floor lies in the bridge's own
// rows (doc 186).

export const BRIDGE_SHEET = 'desert/bridges';
/** How dark the deck's shadow on the gap is: deep in a canyon, on the water of a river. */
const SHADE = { canyon: 0.42, river: 0.25 } as const;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What the bridge crosses: the kind of the cells beside it. */
export function under(m: Match, b: BridgeState): keyof typeof SHADE {
  const [x0, y0, x1, y1] = b.rect;
  const n = m.cells;
  const [x, y] = b.along === 'ew' ? [Math.round((x0 + x1) / 2), y0 - 1] : [x0 - 1, Math.round((y0 + y1) / 2)];
  const k = x >= 0 && y >= 0 ? GROUND_KINDS[m.ground.kind[y * n + x] ?? 0] : undefined;
  return k === 'canyon' ? 'canyon' : 'river';
}

function deckBox(cam: Camera, b: BridgeState): Box {
  const [x0, y0, x1, y1] = b.rect;
  const inset = 0.12;
  const [ax, ay, bx, by] = b.along === 'ew' ? [x0 - 0.3, y0 + inset, x1 + 1.3, y1 + 1 - inset] : [x0 + inset, y0 - 0.3, x1 + 1 - inset, y1 + 1.3];
  const a = worldToScreen(cam, ax, ay);
  const c = worldToScreen(cam, bx, by);
  return { x: a.x, y: a.y, w: c.x - a.x, h: c.y - a.y };
}

/** The deck's shadow on the gap: the sun stands in the south-west, so it falls a little east and north. */
function shadow(ctx: CanvasRenderingContext2D, b: BridgeState, d: Box, shade: number, s: number): void {
  const [dx, dy] = [s * 0.35, -s * 0.1];
  ctx.fillStyle = `rgba(20,14,10,${shade})`;
  if (b.up) return ctx.fillRect(d.x + dx, d.y + dy, d.w, d.h);
  const part = 0.3;
  if (b.along === 'ew') {
    ctx.fillRect(d.x + dx, d.y + dy, d.w * part, d.h);
    ctx.fillRect(d.x + d.w * (1 - part) + dx, d.y + dy, d.w * part, d.h);
  } else {
    ctx.fillRect(d.x + dx, d.y + dy, d.w, d.h * part);
    ctx.fillRect(d.x + dx, d.y + d.h * (1 - part) + dy, d.w, d.h * part);
  }
}

/** The deck: steel side beams, planks across, rails along both sides. */
function deck(ctx: CanvasRenderingContext2D, b: BridgeState, d: Box, s: number): void {
  const ew = b.along === 'ew';
  ctx.fillStyle = '#4a3f35';
  ctx.fillRect(d.x, d.y + d.h, d.w, s * 0.16);
  ctx.fillStyle = '#9c8058';
  ctx.fillRect(d.x, d.y, d.w, d.h);
  ctx.strokeStyle = 'rgba(60,44,28,0.55)';
  ctx.lineWidth = 1;
  const step = s * 0.22;
  const span = ew ? d.w : d.h;
  for (let t = step; t < span; t += step) {
    ctx.beginPath();
    if (ew) {
      ctx.moveTo(d.x + t, d.y);
      ctx.lineTo(d.x + t, d.y + d.h);
    } else {
      ctx.moveTo(d.x, d.y + t);
      ctx.lineTo(d.x + d.w, d.y + t);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#5d6168';
  const r = Math.max(2, s * 0.07);
  if (ew) {
    ctx.fillRect(d.x, d.y - r * 0.6, d.w, r);
    ctx.fillRect(d.x, d.y + d.h - r, d.w, r);
  } else {
    ctx.fillRect(d.x - r * 0.4, d.y, r, d.h);
    ctx.fillRect(d.x + d.w - r * 0.6, d.y, r, d.h);
  }
}

/** A blown bridge: only the deck's two ends stand, each a quarter of the span, torn at the gap. */
function stubs(ctx: CanvasRenderingContext2D, b: BridgeState, d: Box, s: number): void {
  const ew = b.along === 'ew';
  const part = (ew ? d.w : d.h) * 0.22;
  const ends: Box[] = ew
    ? [{ ...d, w: part }, { ...d, x: d.x + d.w - part, w: part }]
    : [{ ...d, h: part }, { ...d, y: d.y + d.h - part, h: part }];
  for (const e of ends) deck(ctx, b, e, s);
  ctx.fillStyle = 'rgba(30,24,20,0.85)';
  for (const e of ends) {
    const tx = ew ? (e.x === d.x ? e.x + e.w : e.x) : e.x;
    const ty = ew ? e.y : e.y === d.y ? e.y + e.h : e.y;
    for (let i = 0; i < 4; i++) {
      const jag = s * (0.06 + 0.05 * ((i * 7) % 3));
      if (ew) ctx.fillRect(tx - jag / 2, ty + (e.h * i) / 4, jag, e.h / 4);
      else ctx.fillRect(tx + (e.w * i) / 4, ty - jag / 2, e.w / 4, jag);
    }
  }
}

const frameName = (b: BridgeState): string => {
  const [x0, y0, x1, y1] = b.rect;
  const len = b.along === 'ew' ? x1 - x0 + 1 : y1 - y0 + 1;
  return `${b.along}${len}${b.up ? '' : '_down'}`;
};

/** Every bridge on the screen, from the sheet or drawn in code. */
export function drawBridges(ctx: CanvasRenderingContext2D, store: SheetStore, m: Match, cam: Camera): void {
  const s = CELL_PX * cam.zoom;
  const sheet = m.ground.bridges.length ? store.ready(BRIDGE_SHEET) : null;
  for (const b of m.ground.bridges) {
    const d = deckBox(cam, b);
    if (d.x > 1280 || d.x + d.w < 0 || d.y > 720 || d.y + d.h + 3 * s < 0) continue;
    shadow(ctx, b, d, SHADE[under(m, b)], s);
    const i = sheet ? sheet.manifest.frames.findIndex((f) => f.name === frameName(b)) : -1;
    if (sheet && i >= 0) {
      const p = worldToScreen(cam, b.rect[0], b.rect[1]);
      sheet.draw(ctx, i, p.x, p.y, cam.zoom);
      continue;
    }
    if (b.up) deck(ctx, b, d, s);
    else stubs(ctx, b, d, s);
  }
}
