import type { MapId } from '../../data/rts/match-map';
import { RIM } from '../../data/rts/rims';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';

// The salt pan's pale crust (doc 166): soft-edged patches of white salt over the desert ground, mirrored through the
// map's middle like everything else on it, drawn once into a picture of the map and its rim (doc 254:
// a patch at the edge runs out over it) and laid stretched over both.

const PX = 8; // picture pixels a cell
const SALTY: ReadonlySet<MapId> = new Set<MapId>(['saltpan', 'flats']);
const COUNT = 26;

export interface SaltPatch {
  x: number;
  y: number;
  rx: number;
  ry: number;
  alpha: number;
}

/** The map's salt patches in cells: none on maps that are not salt flats; on one, every patch has its mirror. */
export function saltPatches(map: MapId, cells: number): SaltPatch[] {
  if (!SALTY.has(map)) return [];
  const out: SaltPatch[] = [];
  for (let i = 0; i < COUNT; i++) {
    const r = (k: number): number => {
      const h = Math.sin(i * 91.7 + k * 47.3) * 24634.6345;
      return h - Math.floor(h);
    };
    const p = { x: r(1) * cells, y: r(2) * cells, rx: 1.5 + r(3) * 4.5, ry: 1 + r(4) * 3, alpha: 0.18 + r(5) * 0.22 };
    out.push(p, { ...p, x: cells - p.x, y: cells - p.y });
  }
  return out;
}

export class SaltLayer {
  private readonly canvas: HTMLCanvasElement | null;

  private readonly size: number;

  constructor(map: MapId, cells: number) {
    this.size = cells + 2 * RIM;
    const patches = saltPatches(map, cells);
    this.canvas = patches.length > 0 ? document.createElement('canvas') : null;
    const g = this.canvas?.getContext('2d');
    if (!this.canvas || !g) return;
    this.canvas.width = this.canvas.height = this.size * PX;
    for (const p of patches) {
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, p.rx * PX);
      grad.addColorStop(0, `rgba(240,232,214,${p.alpha})`);
      grad.addColorStop(0.7, `rgba(232,222,200,${p.alpha * 0.7})`);
      grad.addColorStop(1, 'rgba(232,222,200,0)');
      g.setTransform(1, 0, 0, p.ry / p.rx, (p.x + RIM) * PX, (p.y + RIM) * PX);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(0, 0, p.rx * PX, 0, Math.PI * 2);
      g.fill();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  draw(ctx: CanvasRenderingContext2D, cam: Camera): void {
    if (!this.canvas) return;
    const s = CELL_PX * cam.zoom;
    const o = worldToScreen(cam, -RIM, -RIM);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.canvas, o.x, o.y, this.size * s, this.size * s * DEPTH);
    ctx.restore();
  }
}
