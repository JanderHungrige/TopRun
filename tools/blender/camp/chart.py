"""The map on the camp's table (doc 220): sun-faded paper with contour lines, a dry river and the pencil marks of the
plan, drawn here so that it is nobody's real country."""
import bpy
import numpy as np

import noise2 as N


def _line(img, a, b, col, wide, dash=0.0):
    h, w, _ = img.shape
    y, x = np.mgrid[0:h, 0:w]
    a, b = np.array(a, dtype=float), np.array(b, dtype=float)
    d = b - a
    t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d @ d), 0, 1)
    near = np.hypot(x - a[0] - t * d[0], y - a[1] - t * d[1]) < wide
    if dash:
        near &= np.sin(t * np.hypot(*d) / dash) > -0.2
    img[near] = col


def image(w=512, h=264, shift=0.0, second=False):
    """The map as a Blender image; `shift` is another stretch of land, `second` a second enemy's pencil line."""
    y, x = np.mgrid[0:h, 0:w] / 60.0
    land = N.fbm(x + 3 + shift, y + 9, 4, 3)
    img = np.zeros((h, w, 3)) + (0.93, 0.89, 0.74)
    img *= (1 + 0.06 * N.fbm(x * 3, y * 3, 3, 8))[..., None]
    img[land > 0.16] *= (0.86, 0.84, 0.62)
    img[land > 0.36] *= (0.82, 0.7, 0.56)
    step = land * 11
    img[np.abs(step - np.round(step)) < 0.09] = (0.5, 0.31, 0.16)
    river = np.abs(y - 2.2 - 0.9 * np.sin(x * 0.8 + shift) - 0.3 * N.fbm(x * 2, y, 2, 5))
    img[river < 0.13] = (0.2, 0.42, 0.56)
    for k in range(1, 8):
        img[:, int(k * w / 8)] *= 0.72
    for k in range(1, 4):
        img[int(k * h / 4), :] *= 0.72
    for fold in (w // 3, 2 * w // 3):
        img[:, fold - 2:fold + 2] *= 0.8
    _line(img, (70, 60), (230, 120), (0.08, 0.2, 0.52), 7)
    _line(img, (230, 120), (330, 190), (0.08, 0.2, 0.52), 7)
    _line(img, (300, 60), (430, 210), (0.72, 0.08, 0.05), 7, 9.0)
    if second:
        _line(img, (90, 215), (300, 175), (0.42, 0.08, 0.42), 7, 9.0)
    img[:5], img[-5:], img[:, :5], img[:, -5:] = (0.86,) * 3, (0.86,) * 3, (0.86,) * 3, (0.86,) * 3
    out = bpy.data.images.new('chart', w, h)
    out.pixels.foreach_set(np.concatenate([np.clip(img, 0, 1), np.ones((h, w, 1))], -1).astype(np.float32).ravel())
    out.pack()
    return out
