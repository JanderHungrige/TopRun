// How worn the ground is (doc 236), pure: passes counted on a grid of half cells. A worn spot takes new prints ever more
// faintly, so that all of them together never add up to a black line on a busy way, and shows trodden earth instead, a
// dab for every WEAR_STEP passes.

export const WEAR_PER_CELL = 2;
/** Passes until the next dab of trodden earth. */
export const WEAR_STEP = 40;
/** A spot is worn through: no more dabs, prints at their faintest. */
export const WEAR_MAX = 400;
const FAINTEST = 0.01;
/** Wear at which a print shows at a quarter. */
const SOFT = 34;

export interface Pressed {
  /** How strong the print shows, 1 on fresh ground. */
  strength: number;
  /** The spot has just worn down one step: a dab of trodden earth is due. */
  dab: boolean;
}

export class GroundWear {
  private readonly across: number;
  private readonly passes: Float32Array;

  constructor(cells: number) {
    this.across = cells * WEAR_PER_CELL;
    this.passes = new Float32Array(this.across * this.across);
  }

  private index(x: number, y: number): number {
    const [cx, cy] = [Math.floor(x * WEAR_PER_CELL), Math.floor(y * WEAR_PER_CELL)];
    return cx < 0 || cy < 0 || cx >= this.across || cy >= this.across ? -1 : cy * this.across + cx;
  }

  /** How worn a spot is, 0 to 1. */
  at(x: number, y: number): number {
    const i = this.index(x, y);
    return i < 0 ? 0 : (this.passes[i] ?? 0) / WEAR_MAX;
  }

  press(x: number, y: number, weight: number): Pressed {
    const i = this.index(x, y);
    if (i < 0) return { strength: 0, dab: false };
    const old = this.passes[i] ?? 0;
    const now = Math.min(WEAR_MAX, old + weight);
    this.passes[i] = now;
    return { strength: FAINTEST + (1 - FAINTEST) / (1 + old / SOFT) ** 2, dab: Math.floor(now / WEAR_STEP) > Math.floor(old / WEAR_STEP) };
  }

  /** Fresh ground everywhere (a storm went over it, doc 248). */
  clear(): void {
    this.passes.fill(0);
  }

  /** Every spot recovers a share of its wear. */
  recover(share: number): void {
    for (let i = 0; i < this.passes.length; i++) this.passes[i] = (this.passes[i] ?? 0) * (1 - share);
  }
}
