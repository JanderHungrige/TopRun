import { toLogical, type Viewport } from '../../core/canvas';
import { panBy, zoomAt, type Camera, type Point } from '../../game/rts/view';

// The strategy camera's hands (docs 122, 127): one finger or the mouse drags the ground, two fingers pinch and pan, the
// wheel zooms at the cursor; a press that never moved more than 10 px is a tap, queued for the scene. With boxes on, a
// long press (or shift) and then a drag draws a selection box instead of panning; a right click is a command tap. A
// press in the grab area (the minimap, doc 142) is the scene's while it lasts and never pans.

const TAP_SLOP = 10;
const LONG_PRESS = 0.35; // seconds

/** A tap; `alt` for a right click (a command that never selects), `long` for a long press. */
export interface Tap extends Point {
  alt: boolean;
  long: boolean;
}

/** A selection box in logical px. */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface Track {
  x: number;
  y: number;
  sx: number;
  sy: number;
  t0: number;
  alt: boolean;
  shift: boolean;
  grab: boolean;
}

export class TouchCamera {
  private readonly tracks = new Map<number, Track>();
  private dragging = false;
  private boxing: Box | null = null;
  private readonly taps: Tap[] = [];
  private readonly boxes: Box[] = [];
  private readonly off: (() => void)[] = [];

  constructor(
    private readonly el: HTMLElement,
    private readonly viewport: () => Viewport,
    private readonly change: (fn: (c: Camera) => Camera) => void,
    private readonly boxesOn = false,
    /** Takes a press at p (and the drag that follows) when it returns true. */
    private readonly grab: ((p: Point) => boolean) | null = null,
  ) {}

  attach(): void {
    const on = <K extends keyof HTMLElementEventMap>(k: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions): void => {
      this.el.addEventListener(k, fn, opts);
      this.off.push(() => this.el.removeEventListener(k, fn, opts));
    };
    on('pointerdown', (e) => this.down(e));
    on('pointermove', (e) => this.move(e));
    on('pointerup', (e) => this.up(e, true));
    on('pointercancel', (e) => this.up(e, false));
    on('wheel', (e) => this.wheel(e), { passive: false });
    on('contextmenu', (e) => e.preventDefault());
    const block = (e: Event): void => e.preventDefault(); // Safari's own page pinch
    document.addEventListener('gesturestart', block);
    this.off.push(() => document.removeEventListener('gesturestart', block));
  }

  detach(): void {
    for (const f of this.off.splice(0)) f();
    this.tracks.clear();
  }

  /** Taps since the last call. */
  takeTaps(): Tap[] {
    return this.taps.splice(0);
  }

  /** Finished selection boxes since the last call. */
  takeBoxes(): Box[] {
    return this.boxes.splice(0);
  }

  /** The box being drawn now, if any. */
  get box(): Box | null {
    return this.boxing;
  }

  private at(e: PointerEvent | WheelEvent): Point {
    return toLogical(this.viewport(), e.clientX, e.clientY);
  }

  private down(e: PointerEvent): void {
    const p = this.at(e);
    const t0 = performance.now() / 1000;
    const alt = e.button === 2;
    const grab = !alt && this.tracks.size === 0 && (this.grab?.(p) ?? false);
    this.tracks.set(e.pointerId, { x: p.x, y: p.y, sx: p.x, sy: p.y, t0, alt, shift: e.shiftKey, grab });
    if (this.tracks.size > 1) [this.dragging, this.boxing] = [true, null];
  }

  private move(e: PointerEvent): void {
    const t = this.tracks.get(e.pointerId);
    if (!t) return;
    const p = this.at(e);
    if (this.tracks.size >= 2) return this.pinch(e.pointerId, p);
    if (t.grab) return void this.grab?.(p);
    if (this.boxing) {
      [this.boxing.x1, this.boxing.y1, t.x, t.y] = [p.x, p.y, p.x, p.y];
      return;
    }
    if (!this.dragging && Math.hypot(p.x - t.sx, p.y - t.sy) > TAP_SLOP) {
      const long = performance.now() / 1000 - t.t0 >= LONG_PRESS;
      if (this.boxesOn && (long || t.shift) && !t.alt) {
        this.boxing = { x0: t.sx, y0: t.sy, x1: p.x, y1: p.y };
        return;
      }
      this.dragging = true;
    }
    if (this.dragging) this.change((c) => panBy(c, p.x - t.x, p.y - t.y));
    [t.x, t.y] = [p.x, p.y];
  }

  /** Two fingers: zoom by how their spread changed, about their midpoint, and pan with the midpoint. */
  private pinch(id: number, p: Point): void {
    const [a, b] = [...this.tracks.entries()];
    if (!a || !b) return;
    const before = { ax: a[1].x, ay: a[1].y, bx: b[1].x, by: b[1].y };
    const t = this.tracks.get(id);
    if (!t) return;
    [t.x, t.y] = [p.x, p.y];
    const after = { ax: a[1].x, ay: a[1].y, bx: b[1].x, by: b[1].y };
    const spread = (s: typeof before): number => Math.max(1, Math.hypot(s.ax - s.bx, s.ay - s.by));
    const mid = (s: typeof before): Point => ({ x: (s.ax + s.bx) / 2, y: (s.ay + s.by) / 2 });
    const m0 = mid(before);
    const m1 = mid(after);
    this.change((c) => panBy(zoomAt(c, spread(after) / spread(before), m0.x, m0.y), m1.x - m0.x, m1.y - m0.y));
  }

  private up(e: PointerEvent, counts: boolean): void {
    const t = this.tracks.get(e.pointerId);
    this.tracks.delete(e.pointerId);
    if (this.boxing && counts) this.boxes.push(this.boxing);
    else if (t && counts && !this.dragging && !t.grab) {
      this.taps.push({ x: t.x, y: t.y, alt: t.alt, long: performance.now() / 1000 - t.t0 >= LONG_PRESS });
    }
    if (this.tracks.size === 0) [this.dragging, this.boxing] = [false, null];
  }

  private wheel(e: WheelEvent): void {
    e.preventDefault();
    const p = this.at(e);
    const k = e.ctrlKey ? 0.01 : 0.0015; // a trackpad pinch arrives as a ctrl-wheel with small steps
    this.change((c) => zoomAt(c, Math.exp(-e.deltaY * k), p.x, p.y));
  }
}
