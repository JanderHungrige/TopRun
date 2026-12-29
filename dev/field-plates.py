"""Camp Promise (doc 220): the field base's renders -> its day, evening and night pictures.

Usage: python3 -I dev/field-plates.py <day> <evening> <night> src/assets/rts/field

Each input is a 1280 x 720 render of the "Top Gun pixel scene 16:9" workflow's pixel branch (day: seed 7; evening and
night: its frozen edits, "Top Gun frozen edit 16:9"). Each is sampled at its art-pixel centres onto the 320 x 180 grid,
quantized to 48 colours of its own (median cut, no dither) and saved as <light>.png.
"""
import os
import sys

from PIL import Image

GRID = (320, 180)
COLOURS = 48
LIGHTS = ('day', 'evening', 'night')


def art(path):
    im = Image.open(path).convert('RGB')
    return im.resize(GRID, Image.NEAREST, box=(0, 0, GRID[0] * 4, GRID[1] * 4))


def main():
    *inputs, out_dir = sys.argv[1:]
    if len(inputs) != len(LIGHTS):
        raise SystemExit(__doc__)
    os.makedirs(out_dir, exist_ok=True)
    for light, path in zip(LIGHTS, inputs):
        im = art(path).quantize(colors=COLOURS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        out = os.path.join(out_dir, f'{light}.png')
        im.save(out, optimize=True)
        print(out, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
