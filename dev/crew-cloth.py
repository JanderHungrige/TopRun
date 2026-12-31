"""Dresses a portrait strip in a world's camouflage cloth (doc 245).

usage: python3 -I dev/crew-cloth.py <strip in 720x288> <strip out> <cloth.png>
The model invents its own pattern for every jacket, so it paints the jacket plain violet instead, a colour nothing else in
the picture has. Here the violet becomes the cloth: one pixel of it per 2 x 2 cell of the portraits' grid, laid anew on
every panel between the dark seams, with the folds' light and shade kept. Whoever stands behind wears it at half the size.
The three pictures (portrait, open mouth, closed eyes) get the same jacket, so nothing but the face moves.
"""
import sys

import numpy as np
from PIL import Image, ImageFilter

W, H, CELL = 240, 288, 2
VIOLET = (232, 322)  # degrees; the swatch stands at 269
LUMA = np.array([0.3, 0.59, 0.11])
SEAM = 0.6  # darker than this share of the jacket's middle tone: a seam or an outline
PANEL = 60  # smaller panels take the offset of the whole
SPECK = 40  # violet spots smaller than this are no cloth: a shadow in an eye, a reflection
MIST = 0.68  # how bright the cloth is on people in the background


def violet(rgb):
    c = np.asarray(Image.fromarray(rgb.astype('uint8')).convert('HSV')).astype(float)
    hue = c[..., 0] * 360 / 255
    return (hue > VIOLET[0]) & (hue < VIOLET[1]) & (c[..., 1] > 40)


def closed(mask, n):
    im = Image.fromarray((mask * 255).astype('uint8'))
    return np.asarray(im.filter(ImageFilter.MaxFilter(n)).filter(ImageFilter.MinFilter(n))) > 0


def panels(mask):
    """Labels of the 4-connected parts of the mask; 0 is outside."""
    label, n = np.zeros(mask.shape, int), 0
    for y, x in zip(*np.nonzero(mask)):
        if label[y, x]:
            continue
        n += 1
        label[y, x], todo = n, [(y, x)]
        while todo:
            cy, cx = todo.pop()
            for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                if 0 <= ny < mask.shape[0] and 0 <= nx < mask.shape[1] and mask[ny, nx] and not label[ny, nx]:
                    label[ny, nx] = n
                    todo.append((ny, nx))
    return label


def behind(mask):
    """The parts of the cloth that do not reach the picture's lower edge: people in the background."""
    label = panels(closed(mask, 3))
    return ~np.isin(label, np.unique(label[-1]))


def cloth_on(cloth, label, far):
    """The cloth's colour at every pixel, every bigger panel cut from another place of it."""
    n, r = cloth.shape[0], np.random.default_rng(9)
    size = np.bincount(label.ravel())
    shift = r.integers(0, n, (size.size, 2))
    shift[size < PANEL] = shift[0]
    y, x = np.mgrid[0:H, 0:W] // CELL * np.where(far, 2, 1)
    return cloth[(y + shift[label, 0]) % n, (x + shift[label, 1]) % n]


def dress(base, cloth):
    """The portrait with the cloth on, and where."""
    lum = base @ LUMA
    label = panels(violet(base))
    core = (label > 0) & (np.bincount(label.ravel())[label] >= SPECK)
    # Dark outlines inside the jacket have no hue of their own; they belong to it when the violet lies around them.
    mask = core | (closed(core, 5) & (lum < np.median(lum[core])))
    shade = lum / np.median(lum[core])
    label = panels(mask & (shade > SEAM))
    far = behind(mask)
    light = (np.clip(0.25 + 0.75 * shade, 0.3, 1.3) * np.where(far, MIST, 1))[..., None]
    out = np.where(mask[..., None], cloth_on(cloth, label, far) * light, base)
    # What little violet the light threw on its neighbours turns grey.
    hint = ~mask & closed(mask, 9) & violet(base)
    out[hint] = lum[hint][:, None]
    return np.clip(out, 0, 255), mask


def main(src, dst, cloth_path):
    strip = np.asarray(Image.open(src).convert('RGB')).astype(float).copy()
    cloth = np.asarray(Image.open(cloth_path).convert('RGB')).astype(float)
    dressed, mask = dress(strip[:, :W], cloth)
    for i in range(strip.shape[1] // W):
        part = strip[:, i * W:(i + 1) * W]
        part[mask] = dressed[mask]
        rest = violet(part) & ~mask
        part[rest] = (part[rest] @ LUMA)[:, None]
    Image.fromarray(strip.round().astype('uint8')).save(dst)
    print(f'{dst}: {mask.mean():.0%} of the picture is cloth')


if __name__ == '__main__':
    main(*sys.argv[1:4])
