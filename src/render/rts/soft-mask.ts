// Soft pictures of the map's cells (docs 241, 242): a value a cell, a few picture pixels a cell, blurred, laid stretched
// over the map — so light and shade never stop at a cell's edge.

/** Picture pixels a cell, and how far a value is blurred in them. */
export const MASK_PX = 4;
const BLUR = 2;

/** One pass of a box blur over rows (`step` 1) or columns (`step` w) of a w x w picture. */
function box(src: Float32Array, w: number, step: number): Float32Array {
  const out = new Float32Array(src.length);
  const line = step === 1 ? w : 1;
  for (let l = 0; l < w; l++) {
    for (let k = 0; k < w; k++) {
      let sum = 0;
      for (let d = -BLUR; d <= BLUR; d++) sum += src[l * line + Math.min(w - 1, Math.max(0, k + d)) * step] ?? 0;
      out[l * line + k * step] = sum / (2 * BLUR + 1);
    }
  }
  return out;
}

/** `value` of every cell of an n x n map, softened. */
export function softMask(n: number, value: (i: number) => number): Float32Array {
  const w = n * MASK_PX;
  const raw = new Float32Array(w * w);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) raw[y * w + x] = value(Math.floor(y / MASK_PX) * n + Math.floor(x / MASK_PX));
  return box(box(box(box(raw, w, 1), w, w), w, 1), w, w);
}

/** A mask as a picture: one colour, as strong as the mask times `strength`; null where canvases are missing. */
export function maskPicture(n: number, mask: Float32Array, [r, g, b]: readonly [number, number, number], strength: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = n * MASK_PX;
  const ctx = c.getContext('2d');
  const img = ctx?.createImageData(c.width, c.height);
  if (!ctx || !img) return null;
  mask.forEach((v, i) => img.data.set([r, g, b, Math.round(255 * strength * v)], i * 4));
  ctx.putImageData(img, 0, 0);
  return c;
}
