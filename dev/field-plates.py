"""The field bases (docs 220, 227): a camp's renders -> its day, evening and night pictures.

Usage: python3 -I dev/field-plates.py [--world jungle] <day> <evening> <night> src/assets/rts/field

Camp Promise's are <light>.png; with --world jungle, Camp Patience's are jungle-<light>.png (its day render is Camp
Promise's first day plate, of 2026-12-29, through the frozen edit at denoise 0.9, its evening and night the frozen
edits of that).

Each input is a 1280 x 720 render of the "Top Gun pixel scene 16:9" workflow's pixel branch (day: seed 7; evening and
night: its frozen edits, "Top Gun frozen edit 16:9" or "relight from output 16:9"). Each is sampled at its art-pixel centres onto the 320 x 180 grid,
quantized to 48 colours of its own (median cut, no dither) and saved as <light>.png. The frozen edit leaves a small pale
patch in the top left corner; it is painted over with its neighbours to the right.
"""
import os
import sys

from PIL import Image

GRID = (320, 180)
COLOURS = 48
LIGHTS = ('day', 'evening', 'night')


CORNER = 4  # art pixels


def art(path):
    im = Image.open(path).convert('RGB')
    return clean_corner(im.resize(GRID, Image.NEAREST, box=(0, 0, GRID[0] * 4, GRID[1] * 4)))


def clean_corner(im):
    beside = im.crop((CORNER, 0, CORNER * 2, CORNER))
    im.paste(beside.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (0, 0))
    return im


def main():
    args = sys.argv[1:]
    prefix = ''
    if args[:1] == ['--world']:
        prefix = {'desert': '', 'jungle': 'jungle-'}[args[1]]
        args = args[2:]
    *inputs, out_dir = args
    if len(inputs) != len(LIGHTS):
        raise SystemExit(__doc__)
    os.makedirs(out_dir, exist_ok=True)
    for light, path in zip(LIGHTS, inputs):
        im = art(path).quantize(colors=COLOURS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        out = os.path.join(out_dir, f'{prefix}{light}.png')
        im.save(out, optimize=True)
        print(out, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
