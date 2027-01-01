"""Mends a raw face strip before its jacket is dressed (docs 245, 272): what the picture model leaves behind when it paints a
violet jacket next to a face.

usage: python3 -I dev/crew-mend.py <in.png> <out.png> <step> [<step> ...]     (then dev/crew-cloth.py, dev/crew-faces.py)
  skin                         skin that took the violet jacket's light gets its own colour back
  cloth=fx,fy,rx,ry[,x0,y0,x1,y1]  magenta cloth (a hood's trim) outside the face ellipse and the neck box turns violet, so it is dressed
  grey=x0,y0,x1,y1             violet inside the box (a visor, a microphone) goes grey, so it is not dressed
  wash=x0,y0,x1,y1             dark specks inside the box take the skin round them; keep the box small
  dim=x0,y0,x1,y1              a yellow glow inside the box (the prompt's warm light caught in a collar) goes out
  dye=x0,y0,x1,y1              grey or navy cloth inside the box turns violet, so it is dressed like the rest
  plain=x0,y0,x1,y1            a number plate or a sign inside the box goes blank
  sky=x0,y0,x1,y1              what sticks out of a head or a helmet inside the box gives way to the sky beside it
  twin=x0,y0,x1,y1,dx          a gun barrel inside the box gets a second one dx px beside it, behind the head
Coordinates are those of one 240 px wide frame; every step works on all frames of the strip alike.
"""
import sys

import numpy as np
from PIL import Image

FRAME = 240
LUMA = np.array([0.3, 0.59, 0.11])


def skin(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = (r > b * 1.02) & (b > g * 0.86) & (r > 70) & (r - g > 14)
    k = np.clip((b / np.maximum(g, 1) - 0.86) / 0.12, 0, 1)
    green, blue = g + (r - g) * 0.16 * k, b * (1 - k) + np.minimum(b, g * 0.84) * k
    a[..., 1][m], a[..., 2][m] = green[m], blue[m]


def cloth(a, fx, fy, rx, ry, *neck):
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    x = x % FRAME
    keep = ((x - fx) / rx) ** 2 + ((y - fy) / ry) ** 2 < 1
    if neck:
        keep |= (x >= neck[0]) & (x < neck[2]) & (y >= neck[1]) & (y < neck[3])
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = ~keep & (r > g * 1.35) & (b > g * 1.12) & (r > 45) & (b < r * 1.05)
    a[m] = ((a @ LUMA)[..., None] * np.array((1.25, 0.62, 1.95)))[m]


def boxes(a, x0, y0, x1, y1):
    for f in range(a.shape[1] // FRAME):
        yield a[y0:y1, f * FRAME + x0:f * FRAME + x1]


def grey(a, *box):
    for part in boxes(a, *box):
        m = part[..., 2] > part[..., 1] + 14
        part[m] = ((part @ LUMA)[..., None] * np.array((0.95, 1.0, 1.04)))[m]


def wash(a, *box):
    for part in boxes(a, *box):
        lum = part @ LUMA
        base = np.median(part[lum >= np.percentile(lum, 45)], axis=0)
        bad = lum < base @ LUMA * 0.74
        for _ in range(2):
            bad = bad | np.roll(bad, 1, 0) | np.roll(bad, -1, 0) | np.roll(bad, 1, 1) | np.roll(bad, -1, 1)
        good = np.argwhere(~bad)
        for y, x in np.argwhere(bad):
            near = np.argsort(np.abs(good - (y, x)).sum(axis=1))[:12]
            part[y, x] = part[tuple(good[near].T)].mean(axis=0) if len(near) else base


def dim(a, *box):
    for part in boxes(a, *box):
        m = (part[..., 1] > part[..., 0] * 0.6) & (part[..., 2] < part[..., 1] * 0.9) & (part[..., 0] > 190)
        rest = part[~m & (part[..., 0] > part[..., 2] * 1.3) & (part @ LUMA > 70)]
        if m.any() and len(rest):
            part[m] = np.median(rest, axis=0) * 0.9


def dye(a, *box):
    for part in boxes(a, *box):
        lum = part @ LUMA
        m = (part[..., 0] < part[..., 2] * 1.3) & (lum > 26) & (lum < 130)
        part[m] = (lum[..., None] * np.array((1.35, 0.7, 2.1)))[m]


def plain(a, *box):
    for part in boxes(a, *box):
        part[:] = np.median(part.reshape(-1, 3), axis=0) * np.linspace(1.04, 0.94, part.shape[0])[:, None, None]


def sky(a, x0, y0, x1, y1):
    for part in boxes(a, x0, y0, x1, y1):
        left, right = part[:, :2].mean(axis=1), part[:, -2:].mean(axis=1)
        left = np.where(bluish(left)[:, None], left, right)  # no sky on that side
        k = np.linspace(0, 1, part.shape[1])[None, :, None]
        part[:] = left[:, None] * (1 - k) + right[:, None] * k


def bluish(p):
    return p[..., 2] > p[..., 0] + 6


def twin(a, x0, y0, x1, y1, dx):
    for one, two in zip(boxes(a, x0, y0, x1, y1), boxes(a, x0 + dx, y0, x1 + dx, y1)):
        was = one.copy()
        m = ~bluish(was) & bluish(two)
        two[m] = was[m]


STEPS = {'skin': skin, 'cloth': cloth, 'grey': grey, 'wash': wash, 'dim': dim, 'dye': dye, 'plain': plain, 'sky': sky, 'twin': twin}


def main(src, out, *steps):
    a = np.asarray(Image.open(src).convert('RGB')).astype(float)
    for step in steps:
        name, _, args = step.partition('=')
        STEPS[name](a, *(int(v) for v in args.split(',') if v))
    Image.fromarray(a.clip(0, 255).round().astype('uint8')).save(out)


if __name__ == '__main__':
    main(*sys.argv[1:])
