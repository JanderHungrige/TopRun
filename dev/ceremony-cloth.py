"""Dresses a ceremony stage's crew row in their world's cloth (docs 222, 265).

usage: python3 -I dev/ceremony-cloth.py <edits dir> <assets/ceremony dir> <ceremony-sets.ts> <cloth.png> <stage ...>
Run it after dev/ceremony-sets.py, which finds the salute overlay's shape and place. The renders put the crew in plain
light-grey uniforms; inside the stage's box below everything grey and not dark is uniform. Picture and overlay are taken
from the full-colour renders again, get the same print at the same place, so nothing swims when the arms go up, and leave
with one shared palette, larger than the other stages': a dark picture spends 48 colours on its greys and none on faces.
"""
import importlib.machinery
import os
import re
import sys

import numpy as np
from PIL import Image

LUMA = np.array([0.3, 0.59, 0.11])
SCALE, COLOURS = 4, 112
CROP = (160, 60)  # the salute edit's crop on the 320 x 180 grid (dev/ceremony-sets.py)
# Per stage: the crew's box on the 320 x 180 grid (x0, y0, x1, y1), how bright the cloth is there, the light's tint.
CREW = {
    'confidence': ((43, 88, 139, 126), 0.78, (1.0, 0.98, 0.94)),
    'comfort': ((52, 82, 130, 131), 0.8, (0.84, 0.93, 1.1)),
}
# Per stage: how dark and how light its undyed uniforms are, and how much bluer than red (moonlight on grey; a tent's canvas is not).
TONES = {'confidence': ((52, 126), None), 'comfort': ((60, 182), (16, 72))}


def uniform(rgb, stage):
    """Grey (by moonlight: blue) and neither black gear nor lit skin: the undyed uniform."""
    lum = rgb @ LUMA
    (lo, hi), cool = TONES[stage]
    blue = rgb[..., 2] - rgb[..., 0]
    plain = (blue > cool[0]) & (blue < cool[1]) if cool else rgb.max(axis=2) - rgb.min(axis=2) < 26
    return plain & (lum > lo) & (lum < hi)


def dress(rgb, mask, at, cloth, bright, tint):
    """The print on the masked pixels, keeping their light and shade; `at` is where the picture sits on the grid."""
    n = cloth.shape[0]
    y, x = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]]
    lum = rgb @ LUMA
    shade = np.clip(0.3 + 0.7 * lum / 98.0, 0.45, 1.35)[..., None]
    worn = cloth[((y + at[1]) * SCALE) % n, ((x + at[0]) * SCALE) % n] * shade * bright * np.array(tint)
    out = rgb.copy()
    out[mask] = worn[mask]
    return np.clip(out, 0, 255)


def overlay_at(ts, stage):
    m = re.search(rf"'file': '{stage}-crew-salute',\s*'x': (\d+),\s*'y': (\d+)", open(ts).read())
    return (int(m[1]), int(m[2])) if m else None


def grid(path, size=(320, 180)):
    return np.asarray(Image.open(path).convert('RGB').resize(size, Image.BOX)).astype(float)


def salute(edits, stage, at, alpha, worn_for):
    """The overlay's colours from the salute edit, dressed; `alpha` and `at` as dev/ceremony-sets.py found them."""
    crop = importlib.machinery.SourceFileLoader('sets', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ceremony-sets.py')).load_module().STAGES[stage]['crop']
    x, y = at[0] - round(crop[0] / 2.4), at[1] - round(crop[1] / 2.4)
    part = np.s_[y:y + alpha.shape[0], x:x + alpha.shape[1]]
    src, rgb = (grid(os.path.join(edits, f'{stage}-{k}.png'), CROP)[part] for k in ('crew-src', 'crew'))
    new = np.abs(rgb - src).sum(axis=2) > 40  # the sky and the barn beside an arm are no sleeve
    return worn_for(rgb, uniform(rgb, stage) & (alpha > 0) & (new | (np.arange(rgb.shape[0])[:, None] + at[1] >= CREW[stage][0][1])), at)


def main(edits, root, ts, cloth_path, *stages):
    cloth = np.asarray(Image.open(cloth_path).convert('RGB')).astype(float)
    for stage in stages:
        (x0, y0, x1, y1), bright, tint = CREW[stage]

        def worn_for(rgb, mask, at):
            return Image.fromarray(dress(rgb, mask, at, cloth, bright, tint).round().astype('uint8'))

        plate = grid(os.path.join(edits, f'{stage}.png'))
        mask = np.zeros(plate.shape[:2], bool)
        mask[y0:y1, x0:x1] = uniform(plate, stage)[y0:y1, x0:x1]
        mask &= np.roll(mask, 1, 0) | np.roll(mask, -1, 0)  # a line one pixel high is a shadow on the ground
        pal = worn_for(plate, mask, (0, 0)).quantize(COLOURS, method=Image.Quantize.MEDIANCUT, kmeans=6, dither=Image.Dither.NONE)
        pal.save(os.path.join(root, f'{stage}.png'), optimize=True)
        at, over = overlay_at(ts, stage), os.path.join(root, f'{stage}-crew-salute.png')
        if at and os.path.exists(over):
            alpha = np.asarray(Image.open(over).convert('RGBA'))[..., 3]
            done = salute(edits, stage, at, alpha, worn_for).quantize(palette=pal, dither=Image.Dither.NONE).convert('RGB')
            Image.fromarray(np.dstack([np.asarray(done), alpha]), 'RGBA').save(over, optimize=True)
        print(stage, 'dressed', 'with its salute' if at else 'without a salute yet')


if __name__ == '__main__':
    main(*sys.argv[1:])
