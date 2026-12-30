"""Redraws a picture on a coarser grid of square pixels, as somebody with a paint program of 1992 would (doc 245).

A plain average of each cell turns lines to mud, so every cell is split into its two main tones and takes the bigger one's;
dark contours win a tie. The result is slightly sharpened and blown up to its old size, so files keep their format.
"""
import numpy as np
from PIL import Image, ImageFilter

CELL = 2
LUMA = np.array([0.3, 0.59, 0.11])


def cells(a, n):
    h, w = a.shape[0] // n, a.shape[1] // n
    return a.reshape(h, n, w, n, -1).transpose(0, 2, 1, 3, 4).reshape(h, w, n * n, -1)


def main_tone(a, n):
    """Two-means of every cell's colours; the bigger group's mean."""
    c = cells(a.astype(float), n)
    light = c @ LUMA
    lo = np.take_along_axis(c, light.argmin(2)[..., None, None], 2)
    hi = np.take_along_axis(c, light.argmax(2)[..., None, None], 2)
    for _ in range(4):
        near_hi = (((c - hi) ** 2).sum(-1) < ((c - lo) ** 2).sum(-1))[..., None]
        up, down = near_hi.sum(2, keepdims=True), (~near_hi).sum(2, keepdims=True)
        hi = np.where(up > 0, (c * near_hi).sum(2, keepdims=True) / np.maximum(up, 1), hi)
        lo = np.where(down > 0, (c * ~near_hi).sum(2, keepdims=True) / np.maximum(down, 1), lo)
    return np.where(up[:, :, 0] > down[:, :, 0], hi[:, :, 0], lo[:, :, 0])


def redraw(picture, n=CELL):
    """An image, or an H x W x 3 array, on the grid; the same type and size come back."""
    a = np.asarray(picture)
    small = Image.fromarray(main_tone(a, n).round().astype('uint8')).filter(ImageFilter.UnsharpMask(0.7, 45, 3))
    big = small.resize((a.shape[1], a.shape[0]), Image.Resampling.NEAREST)
    return big if isinstance(picture, Image.Image) else np.asarray(big).astype(int)


def whole_cells(mask, n=CELL):
    """A mask grown to every cell it touches."""
    small = cells(mask, n).any(axis=(2, 3))
    return small.repeat(n, 0).repeat(n, 1)
