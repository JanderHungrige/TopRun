"""The Frontier Reel (doc 221): the generated key frames -> the reels' plates.

Usage: python3 -I dev/reel-plates.py <raw-dir> <out-dir> [reel ...]
       e.g. python3 -I dev/reel-plates.py <ComfyUI output>/rts-reel src/assets/rts/reels

Reads <raw-dir>/<reel>_<shot>-raw_00001_.png (shots a-d; the 1280 x 720 renders of the "Top Gun pixel scene 16:9"
workflow), box-downscales each to the 320 x 180 art grid, builds one shared 48-colour palette per reel (median cut over
its four shots, no dither) and writes indexed PNGs <reel><shot>.png. Without reels, every reel whose four renders exist
is converted.
"""
import os
import sys

from PIL import Image

GRID = (320, 180)
COLOURS = 48
SHOTS = 'abcd'
REELS = ('welcome', 'desert', 'jungle')


def plates(raw_dir, reel):
    paths = [os.path.join(raw_dir, f'{reel}_{s}-raw_00001_.png') for s in SHOTS]
    if not all(os.path.exists(p) for p in paths):
        return None
    return [Image.open(p).convert('RGB').resize(GRID, Image.BOX) for p in paths]


def convert(raw_dir, out_dir, reel):
    imgs = plates(raw_dir, reel)
    if imgs is None:
        print(f'{reel}: renders missing, skipped')
        return
    strip = Image.new('RGB', (GRID[0], GRID[1] * len(imgs)))
    for i, im in enumerate(imgs):
        strip.paste(im, (0, GRID[1] * i))
    pal = strip.quantize(colors=COLOURS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    for s, im in zip(SHOTS, imgs):
        path = os.path.join(out_dir, f'{reel}{s}.png')
        im.quantize(palette=pal, dither=Image.Dither.NONE).save(path, optimize=True)
        print(path, os.path.getsize(path), 'bytes')


def main():
    raw_dir, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    for reel in sys.argv[3:] or REELS:
        convert(raw_dir, out_dir, reel)


if __name__ == '__main__':
    main()
