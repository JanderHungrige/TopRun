"""Takes the jungle out of a desert portrait strip (doc 245): the model likes to put green into any camouflage.

Usage: crew-desert.py <strip in> <strip out> [x0,y0,x1,y1 ...]
Green and lime tones (not the turquoise crystals) turn into the desert's washed-out browns, bright yellow into sand; the
middle of the face is left alone (green eyes stay green). Each box named (in the first picture's coordinates) is smoothed
away in all three pictures: a name tape with letters on it.
"""
import sys

import numpy as np
from PIL import Image, ImageFilter

W, H = 240, 288
FACE = (70, 62, 170, 172)
SAND = 34 / 360


def hsv(im):
    return np.asarray(im.convert('HSV')).astype(float) / 255


def desert(im):
    c = hsv(im)
    hue, sat = c[..., 0] * 360, c[..., 1]
    green = np.clip((hue - 46) / 8, 0, 1) * np.clip((150 - hue) / 6, 0, 1) * np.clip((sat - 0.08) / 0.1, 0, 1)
    yellow = np.clip((hue - 38) / 8, 0, 1) * np.clip((66 - hue) / 6, 0, 1) * np.clip((sat - 0.4) / 0.2, 0, 1)
    for i in range(im.width // W):
        x0, y0, x1, y1 = FACE
        green[y0:y1, i * W + x0:i * W + x1] = 0
        yellow[y0:y1, i * W + x0:i * W + x1] = 0
    out = c.copy()
    out[..., 0] = c[..., 0] * (1 - green) + SAND * green
    out[..., 1] = sat * (1 - green * 0.25 - yellow * 0.3)
    return Image.fromarray((np.clip(out, 0, 1) * 255).round().astype('uint8'), 'HSV').convert('RGB')


def wipe(im, box):
    x0, y0, x1, y1 = box
    for i in range(im.width // W):
        at = (i * W + x0, y0, i * W + x1, y1)
        part = im.crop(at).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(1.2))
        im.paste(part, at)


def main(src, dst, *boxes):
    im = desert(Image.open(src).convert('RGB'))
    for b in boxes:
        wipe(im, [int(v) for v in b.split(',')])
    im.save(dst)


if __name__ == '__main__':
    main(*sys.argv[1:])
