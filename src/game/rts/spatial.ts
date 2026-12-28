import type { Unit } from './match';

// Units in coarse buckets for neighbour and target searches (doc 123): rebuilt every tick, 4 × 4 cells a bucket.

const SIZE = 4;

export class Buckets {
  private readonly across: number;
  private readonly lists: Unit[][];

  constructor(cells: number) {
    this.across = Math.ceil(cells / SIZE);
    this.lists = Array.from({ length: this.across * this.across }, () => []);
  }

  fill(units: readonly Unit[]): void {
    for (const l of this.lists) l.length = 0;
    for (const u of units) {
      if (u.hp <= 0 || u.inside !== 0) continue; // in a bunker: out of reach (doc 129)
      this.lists[this.index(u.x, u.y)]?.push(u);
    }
  }

  private clampCell(v: number): number {
    return Math.max(0, Math.min(this.across - 1, Math.floor(v / SIZE)));
  }

  private index(x: number, y: number): number {
    return this.clampCell(y) * this.across + this.clampCell(x);
  }

  /** Calls fn for every unit whose bucket touches the square of half-width r around (x, y). */
  near(x: number, y: number, r: number, fn: (u: Unit) => void): void {
    const x0 = this.clampCell(x - r);
    const x1 = this.clampCell(x + r);
    const y0 = this.clampCell(y - r);
    const y1 = this.clampCell(y + r);
    for (let by = y0; by <= y1; by++) {
      for (let bx = x0; bx <= x1; bx++) for (const u of this.lists[by * this.across + bx] ?? []) fn(u);
    }
  }
}
