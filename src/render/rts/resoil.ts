import type { Soil } from '../../data/rts/art';

// Buildings on another world's ground (doc 229): the commander's and the Warpacks' buildings were rendered on a skirt of
// desert sand. In a world with a soil of its own that sand is found by its colour and pulled towards it, once when the
// sheet arrives, so no world needs building sheets of its own.

/** The building sheets with a sand skirt; the rest stand on concrete, bags, flesh or light. */
const SANDY: ReadonlySet<string> = new Set([
  ...['hq', 'barracks', 'depot', 'quarters', 'pump', 'generator', 'lab', 'armoury', 'airfield'].map((n) => `army/${n}`),
  ...['camp', 'pit', 'redoubt', 'skyhook', 'yard'].map((n) => `warpack/${n}`),
]);

export const hasSkirt = (id: string): boolean => SANDY.has(id);

/** 0 below `a`, 1 above `b`, smooth between. */
function step(x: number, a: number, b: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** How much a colour is desert sand, 0 to 1: a pale orange, neither rust (stronger), canvas (yellower) nor a lamp
 * (brighter). */
export function sandiness(r: number, g: number, b: number): number {
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (max !== r || max === min) return 0;
  const hue = (60 * (g - b)) / (max - min);
  const sat = (max - min) / max;
  return step(hue, 20, 25) * (1 - step(hue, 33, 36)) * step(sat, 0.22, 0.3) * (1 - step(sat, 0.55, 0.68)) * (1 - step(max, 205, 235));
}

/** Pulls the sand in RGBA pixels towards a soil (its share of each sand channel), in place. */
export function resoilPixels(px: Uint8ClampedArray, soil: Soil): void {
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const [r, g, b] = [px[i] ?? 0, px[i + 1] ?? 0, px[i + 2] ?? 0];
    const w = sandiness(r, g, b);
    if (w === 0) continue;
    px[i] = r * (1 + (soil[0] - 1) * w);
    px[i + 1] = g * (1 + (soil[1] - 1) * w);
    px[i + 2] = b * (1 + (soil[2] - 1) * w);
  }
}
