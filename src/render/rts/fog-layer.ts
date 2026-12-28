import type { Match } from '../../game/rts/match';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';

// The fog of war over the match (doc 139): one pixel a cell — clear where the commander sees now, dimmed where it has
// been, almost black where it has never looked — drawn stretched over the map, so its edges come out soft.

const NEVER = 236;
const BEEN = 120;

export class FogLayer {
  private readonly canvas: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D | null;
  private readonly image: ImageData | null;
  private tick = -1;

  constructor(private readonly cells: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = cells;
    this.g = this.canvas.getContext('2d');
    this.image = this.g?.createImageData(cells, cells) ?? null;
  }

  private refresh(m: Match): void {
    if (!this.g || !this.image || this.tick === m.tick) return;
    this.tick = m.tick;
    const [seen, known] = [m.seen[0], m.explored[0]];
    const d = this.image.data;
    for (let i = 0; i < this.cells * this.cells; i++) {
      d[i * 4] = 8;
      d[i * 4 + 1] = 10;
      d[i * 4 + 2] = 14;
      d[i * 4 + 3] = seen[i] ? 0 : known[i] ? BEEN : NEVER;
    }
    this.g.putImageData(this.image, 0, 0);
  }

  draw(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
    if (!m.fog) return;
    this.refresh(m);
    const s = CELL_PX * cam.zoom;
    const o = worldToScreen(cam, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.canvas, o.x, o.y, this.cells * s, this.cells * s * DEPTH);
    ctx.restore();
  }
}
