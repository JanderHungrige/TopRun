import { RIM } from '../../data/rts/rims';
import type { Match } from '../../game/rts/match';
import { inMap } from '../../game/rts/rim';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';

// The fog of war over the match (doc 139): one pixel a cell — clear where the commander sees now, dimmed where it has
// been, almost black where it has never looked — drawn stretched over the map, so its edges come out soft. The land
// beyond the map's edge (doc 254) is as dark as the nearest cell and grows darker toward the outside, fog or not.

const NEVER = 236;
const BEEN = 120;
/** The rim's own dark: from this many cells out, to this strength at its end. */
const DARK_FROM = 2.6;
const DARK = 0.9;

/** How dark the rim is by itself at a cell of the map's coordinates, 0 … DARK. */
export function rimDark(n: number, x: number, y: number): number {
  const [dx, dy] = [Math.max(-x - 0.5, x + 0.5 - n, 0), Math.max(-y - 0.5, y + 0.5 - n, 0)];
  const t = Math.min(1, Math.max(0, (Math.hypot(dx, dy) - DARK_FROM) / (RIM - 0.5 - DARK_FROM)));
  return DARK * t * t * (3 - 2 * t);
}

export class FogLayer {
  private readonly canvas: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D | null;
  private readonly image: ImageData | null;
  private readonly size: number;
  private tick = -1;

  constructor(private readonly cells: number) {
    this.canvas = document.createElement('canvas');
    this.size = cells + 2 * RIM;
    this.canvas.width = this.canvas.height = this.size;
    this.g = this.canvas.getContext('2d');
    this.image = this.g?.createImageData(this.size, this.size) ?? null;
  }

  private refresh(m: Match): void {
    if (!this.g || !this.image || this.tick === m.tick) return;
    this.tick = m.tick;
    const [seen, known, n, d] = [m.seen[0], m.explored[0], this.cells, this.image.data];
    const near = (v: number): number => Math.min(n - 1, Math.max(0, v));
    for (let j = 0; j < this.size * this.size; j++) {
      const [x, y] = [(j % this.size) - RIM, Math.floor(j / this.size) - RIM];
      const i = near(y) * n + near(x);
      const fog = !m.fog || seen[i] ? 0 : known[i] ? BEEN : NEVER;
      d[j * 4] = 8;
      d[j * 4 + 1] = 10;
      d[j * 4 + 2] = 14;
      d[j * 4 + 3] = inMap(n, x, y) ? fog : 255 - (255 - fog) * (1 - rimDark(n, x, y));
    }
    this.g.putImageData(this.image, 0, 0);
  }

  draw(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
    this.refresh(m);
    const s = CELL_PX * cam.zoom;
    const o = worldToScreen(cam, -RIM, -RIM);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    const [w, h] = [this.size * s, this.size * s * DEPTH];
    ctx.drawImage(this.canvas, o.x, o.y, w, h);
    ctx.fillStyle = `rgba(8,10,14,${DARK})`; // whatever lies behind the rim, should the view ever reach it
    ctx.beginPath();
    ctx.rect(-2000, -2000, 6000, 6000);
    ctx.rect(o.x, o.y, w, h);
    ctx.fill('evenodd');
    ctx.restore();
  }
}
