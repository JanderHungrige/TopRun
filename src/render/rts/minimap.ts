import { BUILDINGS } from '../../data/rts/match-kinds';
import type { MatchMap, World } from '../../data/rts/match-map';
import { explored, knownBuildings, sees, seesThing } from '../../game/rts/fog';
import type { Building, Match } from '../../game/rts/match';
import { MINIMAP, viewOf, worldToMinimap } from '../../game/rts/minimap';
import { GROUND_KINDS } from '../../game/rts/terrain-types';
import { under } from './bridge-look';
import type { Camera } from '../../game/rts/view';
import { puff } from './puffs';
import { dustNow } from './wind-look';

// The minimap (doc 142): ground with its plateaus, cliffs, canyons, rivers and bridges (doc 184) in its world's tones,
// the jungle's green, fires and burnt ground (doc 223), rocks, patches and vents as explored, the fog, buildings and
// units of both sides (the enemy's as seen or remembered), alerts and the camera's view, in the top right corner.

export interface Alert {
  x: number;
  y: number;
  time: number;
}

const ALERT_TIME = 3;
type Rgb = readonly number[];
/** The green, a fire and burnt ground (doc 223): tones 9–11. */
const BRUSH: readonly Rgb[] = [[46, 84, 40], [214, 112, 40], [58, 48, 38]];
/** Ground tones a world (docs 184, 224): low ground, plateau levels 1 and 2, cliff, ramp, canyon, river, ford, bridge;
 * then the green's and the winter's ice (doc 268); and the rocks' (the jungle's trees). */
const TONES: Readonly<Record<World, { ground: readonly Rgb[]; rock: Rgb }>> = {
  desert: {
    ground: [[168, 128, 84], [190, 150, 104], [210, 170, 124], [112, 84, 58], [180, 140, 94], [64, 48, 36], [58, 92, 86],
      [110, 130, 108], [146, 108, 68], ...BRUSH],
    rock: [92, 70, 48],
  },
  jungle: {
    ground: [[98, 92, 58], [118, 112, 70], [136, 128, 82], [70, 62, 44], [112, 104, 66], [46, 40, 30], [52, 84, 82],
      [92, 112, 92], [120, 96, 62], ...BRUSH],
    rock: [30, 52, 30],
  },
  steppe: {
    ground: [[126, 118, 84], [146, 136, 98], [164, 154, 114], [66, 54, 42], [108, 94, 66], [44, 38, 32], [74, 92, 106],
      [128, 134, 126], [112, 92, 66], [176, 156, 92], [214, 112, 40], [44, 38, 34]],
    rock: [84, 84, 80],
  },
  winter: {
    ground: [[186, 196, 208], [204, 212, 222], [222, 229, 236], [92, 102, 118], [168, 176, 186], [62, 72, 90], [50, 74, 92],
      [112, 138, 152], [140, 128, 112], [58, 84, 74], [214, 112, 40], [96, 92, 92], [140, 190, 208]],
    rock: [104, 114, 130],
  },
};

/** Each cell's index into TONES: its level on open ground, else what it is; a fallen bridge shows what lies under it. */
function groundTones(m: Match): Uint8Array {
  const g = m.ground;
  const out = new Uint8Array(m.cells * m.cells);
  const kinds: Readonly<Record<string, number>> = { cliff: 3, ramp: 4, canyon: 5, river: 6, ford: 7, bridge: 8, ice: 12 };
  for (let i = 0; i < out.length; i++) {
    const kind = GROUND_KINDS[g.kind[i] ?? 0] ?? 'open';
    const brush = g.brush[i] ?? 0;
    if (kind === 'ice' && m.grid.blocked[i]) out[i] = 6; // a hole in it
    else out[i] = kind !== 'open' ? (kinds[kind] ?? 0) : brush > 0 ? 8 + brush : Math.min(2, g.level[i] ?? 0);
  }
  for (const b of g.bridges) {
    if (b.up) continue;
    const [x0, y0, x1, y1] = b.rect;
    const tone = under(m, b) === 'canyon' ? 5 : 6;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out[y * m.cells + x] = tone;
  }
  return out;
}
const OWN = '#62e07c';
const FOE = '#ff5a4a';
/** The cut-off outpost's people (doc 262). */
const HELD = '#7fb08a';

export class Minimap {
  private readonly canvas: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D | null;
  private readonly image: ImageData | null;
  private readonly rock: Uint8Array;
  private tick = -1;

  constructor(private readonly map: MatchMap) {
    const n = map.cells;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = n;
    this.g = this.canvas.getContext('2d');
    this.image = this.g?.createImageData(n, n) ?? null;
    this.rock = new Uint8Array(n * n);
    for (const [x0, y0, x1, y1] of map.rocks) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.rock[y * n + x] = 1;
  }

  /** The ground picture: sand or rock, patches and vents, darkened by the fog. */
  private refresh(m: Match): void {
    if (!this.g || !this.image || this.tick === m.tick) return;
    this.tick = m.tick;
    const n = this.map.cells;
    const d = this.image.data;
    const put = (i: number, rgb: readonly number[], k: number): void => {
      [d[i * 4], d[i * 4 + 1], d[i * 4 + 2], d[i * 4 + 3]] = [(rgb[0] ?? 0) * k, (rgb[1] ?? 0) * k, (rgb[2] ?? 0) * k, 255];
    };
    const tones = groundTones(m);
    const look = TONES[this.map.world ?? 'desert'];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const k = !explored(m, 0, x, y) ? 0.12 : sees(m, 0, x, y) ? 1 : 0.55;
        put(y * n + x, this.rock[y * n + x] ? look.rock : (look.ground[tones[y * n + x] ?? 0] ?? look.rock), k);
      }
    }
    for (const p of m.patches) if (p.amount > 0 && explored(m, 0, p.x, p.y)) put(p.cy * n + p.cx, [90, 220, 255], 1);
    for (const v of m.vents) if (explored(m, 0, v.x, v.y)) put(v.cy * n + v.cx, [170, 220, 80], 1);
    this.g.putImageData(this.image, 0, 0);
  }

  private building(ctx: CanvasRenderingContext2D, b: Building, color: string): void {
    const a = worldToMinimap(b.cx, b.cy, this.map.cells);
    const z = worldToMinimap(b.cx + b.size, b.cy + b.size, this.map.cells);
    const [w, h] = [Math.max(2, z.x - a.x), Math.max(2, z.y - a.y)];
    if (b.held && b.size > 1) { // the cut-off outpost: hollow (doc 262)
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      return ctx.strokeRect(a.x + 0.5, a.y + 0.5, w - 1, h - 1);
    }
    ctx.fillStyle = color;
    ctx.fillRect(a.x, a.y, w, h);
  }

  private things(ctx: CanvasRenderingContext2D, m: Match): void {
    for (const b of m.buildings) if (b.side === 0 && BUILDINGS[b.kind].targetable) this.building(ctx, b, OWN);
    for (const b of knownBuildings(m, 0)) this.building(ctx, b, FOE);
    for (const u of m.units) {
      if (u.hp <= 0 || u.inside !== 0 || (u.side !== 0 && !seesThing(m, 0, u))) continue;
      const p = worldToMinimap(u.x, u.y, this.map.cells);
      ctx.fillStyle = u.side !== 0 ? FOE : u.held ? HELD : '#b8ffc4';
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
  }

  /** The dust of columns behind the fog (doc 260). */
  private dust(ctx: CanvasRenderingContext2D, m: Match): void {
    for (const d of dustNow(m)) {
      const p = worldToMinimap(d.x, d.y, this.map.cells);
      puff(ctx, '226,206,160', p.x, p.y - 2, 22, 18, 0.9 * d.alpha);
    }
  }

  private overlays(ctx: CanvasRenderingContext2D, cam: Camera, alerts: readonly Alert[], time: number): void {
    for (const a of alerts) {
      const k = (time - a.time) / ALERT_TIME;
      if (k < 0 || k > 1) continue;
      const p = worldToMinimap(a.x, a.y, this.map.cells);
      ctx.strokeStyle = `rgba(255,70,60,${1 - k})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 + ((time * 14) % 10), 0, Math.PI * 2);
      ctx.stroke();
    }
    const v = viewOf(cam);
    const a = worldToMinimap(Math.max(0, v.x0), Math.max(0, v.y0), this.map.cells);
    const z = worldToMinimap(Math.min(this.map.cells, v.x1), Math.min(this.map.cells, v.y1), this.map.cells);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(a.x, a.y, z.x - a.x, z.y - a.y);
  }

  draw(ctx: CanvasRenderingContext2D, m: Match, cam: Camera, alerts: readonly Alert[], time: number): void {
    this.refresh(m);
    ctx.save();
    ctx.fillStyle = 'rgba(6,10,18,0.85)';
    ctx.fillRect(MINIMAP.x - 4, MINIMAP.y - 4, MINIMAP.w + 8, MINIMAP.h + 8);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.canvas, MINIMAP.x, MINIMAP.y, MINIMAP.w, MINIMAP.h);
    ctx.beginPath();
    ctx.rect(MINIMAP.x, MINIMAP.y, MINIMAP.w, MINIMAP.h);
    ctx.clip();
    this.dust(ctx, m);
    this.things(ctx, m);
    this.overlays(ctx, cam, alerts, time);
    ctx.restore();
    ctx.strokeStyle = 'rgba(160,190,220,0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(MINIMAP.x - 0.5, MINIMAP.y - 0.5, MINIMAP.w + 1, MINIMAP.h + 1);
  }
}
