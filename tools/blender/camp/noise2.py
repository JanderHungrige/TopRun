"""Value noise on whole numpy arrays (doc 220): the camp's ground has too many points for Blender's per-point noise."""
import numpy as np


def _lattice(ix, iy, seed):
    h = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + int(seed) * 974711) & 0x7FFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0x7FFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFF) / 65535.0


def value(x, y, seed=0):
    """Smooth noise, 0 … 1."""
    ix, iy = np.floor(x), np.floor(y)
    u, v = x - ix, y - iy
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    a, b = _lattice(ix, iy, seed), _lattice(ix + 1, iy, seed)
    c, d = _lattice(ix, iy + 1, seed), _lattice(ix + 1, iy + 1, seed)
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v


def fbm(x, y, octaves=4, seed=0):
    """Several layers of noise, about -1 … 1."""
    out, amp, total = 0.0, 1.0, 0.0
    for k in range(octaves):
        out = out + amp * (value(x * 2 ** k, y * 2 ** k, seed + k * 17) * 2 - 1)
        total += amp
        amp *= 0.5
    return out / total


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)
