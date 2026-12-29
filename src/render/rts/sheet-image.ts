// One picture of a sprite sheet (doc 235): kept as it came, or as a smaller copy made once it has arrived, when the
// large one is let go. Whoever draws from it works out its scale from its width.

export type Drawable = HTMLImageElement | HTMLCanvasElement | ImageBitmap;

function onCanvas(img: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  const g = c.getContext('2d');
  if (g) {
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
  }
  return c;
}

async function smaller(img: HTMLImageElement, k: number): Promise<Drawable> {
  const [w, h] = [Math.max(1, Math.round(img.naturalWidth * k)), Math.max(1, Math.round(img.naturalHeight * k))];
  try {
    return await createImageBitmap(img, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
  } catch {
    return onCanvas(img, w, h); // a browser without the resize options
  }
}

export class SheetImage {
  /** What to draw from, once it is there. */
  src: Drawable | null = null;

  /** `k`: the share of its width and height the picture keeps (1: all of it). */
  constructor(url: string, k = 1) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (k === 1) this.src = img;
      else {
        void smaller(img, k).then((s) => {
          this.src = s;
          img.removeAttribute('src'); // lets the large one go
        });
      }
    };
    img.src = url;
  }
}
