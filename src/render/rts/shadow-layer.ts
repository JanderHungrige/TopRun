import type { WorldLook } from '../../data/rts/art';
import { UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { isSquad } from '../../game/rts/squads';

// The match's one shadow layer (doc 151). Every shadow — a sheet's shadow pass, a line's code shadow, a flier's shadow,
// the contact shadow at a unit's feet — is drawn into one screen-sized canvas at full strength; the layer is then
// filled with the world's shadow colour over what it holds and laid onto the frame once, at the world's opacity, over
// the ground and under every sprite. Overlapping shadows merge instead of stacking into black.

/** Contact shadow sizes (cells): across a unit, its radius times this; a squad's figure, this across. */
export const CONTACT_SPREAD = 1.15;
export const FIGURE_CONTACT = 0.3;

/** The contact shadow's radius in cells across the ground (foreshortened by the view's depth when drawn): one per
 * squad figure, none for a flier, whose shadow sheet lies under it. */
export function contactRadius(kind: UnitKind): number {
  if (UNITS[kind].air) return 0;
  return isSquad(kind) ? FIGURE_CONTACT / 2 : UNITS[kind].radius * CONTACT_SPREAD;
}
/** The contact shadow's darkness at its middle (the layer's opacity comes on top). */
const CONTACT_CORE = 0.85;
const BLOB = 64;

let blob: HTMLCanvasElement | null = null;

/** A soft round shadow, dark in the middle and gone at the edge, drawn scaled into ellipses. */
function contactBlob(): HTMLCanvasElement | null {
  if (blob || typeof document === 'undefined') return blob;
  const c = document.createElement('canvas');
  c.width = c.height = BLOB;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createRadialGradient(BLOB / 2, BLOB / 2, 0, BLOB / 2, BLOB / 2, BLOB / 2);
  grad.addColorStop(0, `rgba(0,0,0,${CONTACT_CORE})`);
  grad.addColorStop(0.55, `rgba(0,0,0,${CONTACT_CORE * 0.55})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, BLOB, BLOB);
  blob = c;
  return c;
}

/** A contact shadow: an ellipse `rx` × `ry` logical px round (x, y). */
export function contact(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
  const b = contactBlob();
  if (b) ctx.drawImage(b, x - rx, y - ry, rx * 2, ry * 2);
}

export const rgb = (c: readonly [number, number, number], a = 1): string => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export class ShadowLayer {
  private canvas: HTMLCanvasElement | null = null;
  private g: CanvasRenderingContext2D | null = null;

  /** A cleared layer the size of the frame, with the frame's transform; null where canvases are missing. */
  begin(main: CanvasRenderingContext2D): CanvasRenderingContext2D | null {
    if (typeof document === 'undefined') return null;
    const { width, height } = main.canvas;
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.g = this.canvas.getContext('2d');
    }
    const g = this.g;
    if (!g || !this.canvas) return null;
    if (this.canvas.width !== width || this.canvas.height !== height) [this.canvas.width, this.canvas.height] = [width, height];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, width, height);
    g.setTransform(main.getTransform());
    return g;
  }

  /** Tints what the layer holds with the world's shadow colour and lays it onto the frame at its opacity. */
  finish(main: CanvasRenderingContext2D, look: WorldLook): void {
    const g = this.g;
    const c = this.canvas;
    if (!g || !c) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = rgb(look.shadow);
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-over';
    main.save();
    main.setTransform(1, 0, 0, 1, 0, 0);
    main.globalAlpha = look.shadowAlpha;
    main.drawImage(c, 0, 0);
    main.restore();
  }

  /** Lets the layer's memory go (the scene closed). */
  free(): void {
    if (this.canvas) this.canvas.width = 0;
    this.canvas = null;
    this.g = null;
  }
}
