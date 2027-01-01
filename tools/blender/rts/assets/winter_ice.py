"""The lakes' ice (docs 268, 273), one of the winter's tiling grounds: blue-green ice that goes dark where the water under it is deep,
old cracks healed white that run and fork for many cells, bubbles frozen in, and over it snow the wind has combed into long tongues."""
import math

import numpy as np

from assets import jungle_floor as JF
from assets.ground_jungle import CELLS, Relief, _grid
from assets.ground_desert import _pnoise
from kit import materials as M
from kit import winter_mats as WM

SAMPLES = 24  # points a cell, as fine as the winter's other grounds (ground_winter.py sets the mesh to it)
N = CELLS * SAMPLES


def plates(seed, cells, warp):
    """A periodic net of cracks: the distance to the nearest border between plates about N / `cells` points wide, in cells, and a
    number for every plate."""
    rnd = np.random.default_rng(seed)
    k = CELLS / cells
    px, py = rnd.random((2, cells, cells))
    u, v = np.meshgrid(np.arange(N) / SAMPLES, np.arange(N) / SAMPLES)
    u, v = u + warp * JF.field(seed + 1, 9.0, N), v + warp * JF.field(seed + 2, 9.0, N)
    ci, cj = np.floor(u / k).astype(int), np.floor(v / k).astype(int)
    d1, d2, who = np.full((N, N), 1e9), np.full((N, N), 1e9), np.zeros((N, N))
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            i, j = ci + di, cj + dj
            x, y = (i + px[j % cells, i % cells]) * k, (j + py[j % cells, i % cells]) * k
            d = np.hypot(u - x, v - y)
            near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d))
            who = np.where(near, (px + py * 7.3)[j % cells, i % cells] % 1, who)
            d1 = np.where(near, d, d1)
    return (d2 - d1) * 0.5, who


class Ice(Relief):
    """Nearly flat: the snow on it stands a little higher."""

    def __init__(self):
        super().__init__()
        self.n = N
        big, tone = plates(5, 6, 0.5)
        small, _ = plates(9, 17, 0.25)
        some = np.clip(0.5 + 0.9 * JF.field(12, 4.0, N), 0, 1)
        self.crack = np.maximum(np.clip(1 - big / 0.06, 0, 1), np.clip(1 - small / 0.035, 0, 1) * some * 0.7)
        self.deep = np.clip(0.5 + 0.3 * JF.field(14, 3.0, N) + 0.35 * (tone - 0.5), 0, 1)
        g = np.arange(N) / N * 2 * math.pi
        gx, gy = np.meshgrid(g, g)
        lay = JF.field(21, 5.0, N) + 0.55 * np.sin(3 * gx + 5 * gy + 1.6 * JF.field(22, 3.0, N)) + 0.3 * JF.field(23, 26.0, N)
        lay += 0.2 * JF.field(24, 70.0, N) + 0.12 * JF.field(25, 160.0, N)  # the wind frays its edges
        self.snow = np.clip((lay - 0.8) / 0.9, 0, 1) ** 0.8
        self.z = 0.03 * self.snow + 0.004 * JF.field(2, 30.0, N) - 0.012 * np.clip(self.crack, 0, 1)

    def sample(self, field, gx, gy):
        keep, self.z = self.z, field
        out = self.at(gx, gy)
        self.z = keep
        return out


def _shade():
    t = M.Tree('winter_ice')

    def attr(name):
        n = t.node('ShaderNodeAttribute')
        n.attribute_name = name
        return n
    col = t.ramp(attr('deep'), 'Fac', [(0.1, (0.07, 0.145, 0.185, 1)), (0.45, (0.16, 0.285, 0.335, 1)), (0.8, (0.3, 0.44, 0.49, 1))])
    cloud = t.ramp(_pnoise(t, 1.6, 5.0, 0.65), 'Fac', [(0.35, (0.84, 0.86, 0.88, 1)), (0.65, (1.18, 1.16, 1.14, 1))])
    col = t.mix(col, 'Color', cloud, 'Color', blend='MULTIPLY')
    for name, white in (('crack', (0.62, 0.74, 0.8, 1)), ('snow', WM.SNOW_LIT)):
        mix = t.node('ShaderNodeMix', data_type='RGBA')
        t.link(attr(name), 'Fac', mix, 'Factor')
        t.link(col, 'Result', mix, 'A')
        mix.inputs['B'].default_value = white
        col = mix
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.5
    t.mat['nodust'] = True
    return t.mat


def icefield(r):
    relief = Ice()
    obj = _grid('terrain', relief, _shade(), r)
    g = np.arange(-3 * SAMPLES, (CELLS + 3) * SAMPLES + 1) / SAMPLES
    gx, gy = np.meshgrid(g, g)
    for name in ('crack', 'deep', 'snow'):
        values = relief.sample(getattr(relief, name), gx, gy).ravel().astype(np.float32)
        attr = obj.data.attributes.new(name, 'FLOAT', 'POINT')
        attr.data.foreach_set('value', values)
