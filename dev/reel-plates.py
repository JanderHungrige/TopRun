"""The Frontier Reel (doc 221): the generated key frames -> the reels' plates.

Usage: python3 -I dev/reel-plates.py <raw-dir> <out-dir> [reel ...]
       e.g. python3 -I dev/reel-plates.py <raw-dir> src/assets/rts/reels desert

Reads <raw-dir>/<reel>_<shot>-raw_00001_.png (shots a-d; the 1280 x 720 renders of the "Top Gun pixel scene 16:9"
workflow), box-downscales each to the 320 x 180 art grid and writes indexed PNGs <reel><shot>.png of 48 colours each,
no dither: a median cut of 40 and 8 accents for the pixels it maps far off (dev/finale-plates.py) - the small strong
colours a picture lives on, such as the one green lawn in the desert. The jungle's and the steppe's reels get 96, the winter's 200 of another cut (`vivid`). Without reels, every reel whose four renders
exist is converted.
"""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SPEC = importlib.util.spec_from_file_location('finale_plates', os.path.join(HERE, 'finale-plates.py'))
FINALE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(FINALE)

ACCENTS = 8
FAR = 34  # a pixel this far from its median-cut colour may take an accent
SHOTS = 'abcd'
# The jungle's dusk (doc 259), the steppe's grey light (doc 265) and the winter's blue (doc 272) live on small steps that 48 colours turn grey:
# colours, accents and the distance from which a pixel may take one, by reel.
RICH = {'jwelcome': (96, 48, 12), 'jungle': (96, 48, 12), 'steppew': (96, 48, 12), 'steppe': (96, 48, 12)}
REELS = ('welcome', 'desert', 'jwelcome', 'jungle', 'steppew', 'steppe', 'winterw', 'winter')


# Plates whose small lights would turn grey in the downscale: the eyes in the grass round the outpost (doc 265).
LIGHTS = ('steppewd',)
ROWS = 12
# Reels whose pictures live on few, vivid pixels: a palette of their own kind (200 colours, `vivid`).
VIVID = ('winterw', 'winter')


def shrink(raw, lights):
    """The raw render on the art grid, and the picture its palette is cut from. With `lights` a block that holds a small,
    strong colour takes that colour, and the palette sees rows of them, or it would drop them as too few."""
    art = raw.resize(FINALE.GRID, Image.BOX)
    if not lights:
        return art, art
    w, h = FINALE.GRID
    k = raw.width // w
    blocks = np.asarray(raw).astype(int).reshape(h, k, w, k, 3).transpose(0, 2, 1, 3, 4).reshape(h, w, k * k, 3)
    strong = (blocks.max(3) - blocks.min(3)) * (blocks.max(3) > 150)
    best = strong.argmax(2)
    colour = np.take_along_axis(blocks, best[..., None, None], 2)[:, :, 0]
    out = np.asarray(art).copy()
    keep = strong.max(2) > 130
    out[keep] = colour[keep]
    seen = out.copy()
    seen[-ROWS:] = np.resize(colour[keep], (ROWS, w, 3))
    return Image.fromarray(out.astype('uint8')), Image.fromarray(seen.astype('uint8'))


def vivid(art, n=200, rounds=8):
    """A palette that follows the eye, not the area: the cut's colours moved (k-means) to the middle of what they stand for, with a
    pixel counting the more the stronger its colour is. The cut alone averages a butterfly or a far meadow into brown."""
    a = np.asarray(art).reshape(-1, 3).astype(np.float32)
    weight = 1 + ((a.max(1) - a.min(1)) / 70) ** 2
    thick = np.repeat(a, np.clip(weight, 1, 12).astype(int), axis=0).astype('uint8')[None]
    cut = Image.fromarray(thick).quantize(n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    mid = np.array(cut.getpalette()[:3 * n], np.float32).reshape(-1, 3)
    for _ in range(rounds):
        near = ((a ** 2).sum(1)[:, None] - 2 * a @ mid.T + (mid ** 2).sum(1)[None]).argmin(1)
        total = np.bincount(near, weight, n)
        for c in range(3):
            mid[:, c] = np.where(total > 0, np.bincount(near, weight * a[:, c], n) / np.maximum(total, 1e-6), mid[:, c])
    pal = Image.new('P', (1, 1))
    pal.putpalette(np.resize(mid.round().astype('uint8'), (256, 3)).tobytes())
    return pal


def convert(raw_dir, out_dir, reel):
    paths = [os.path.join(raw_dir, f'{reel}_{s}-raw_00001_.png') for s in SHOTS]
    if not all(os.path.exists(p) for p in paths):
        print(f'{reel}: renders missing, skipped')
        return
    FINALE.COLOURS, accents, FINALE.ACCENT = RICH.get(reel, (48, ACCENTS, FAR))
    for s, raw in zip(SHOTS, paths):
        art, seen = shrink(Image.open(raw).convert('RGB'), f'{reel}{s}' in LIGHTS)
        palette = vivid(art) if reel in VIVID else FINALE.shared_palette(seen, accents)
        path = os.path.join(out_dir, f'{reel}{s}.png')
        art.quantize(palette=palette, dither=Image.Dither.NONE).save(path, optimize=True)
        print(path, os.path.getsize(path), 'bytes')


def main():
    raw_dir, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    for reel in sys.argv[3:] or REELS:
        convert(raw_dir, out_dir, reel)


if __name__ == '__main__':
    main()
