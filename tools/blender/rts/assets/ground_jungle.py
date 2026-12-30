"""The jungle ground (doc 224): 32 x 32 cells of jungle floor — dark loam under leaf litter in rust and ochre, moss
patches, roots crossing, damp ground in ragged patches, scattered stones, twigs and small ferns and grass that cast real
shadows. Rendered opaque at 128 px a cell under the one sun and camera (kit/scene.py), like the desert's.

It tiles without a seam like ground_desert (doc 151): every shader texture is sampled on a torus (x and y each on a
circle of 32 cells), the ground's relief is a periodic field (white noise filtered in Fourier space on a 32-cell grid),
and everything scattered near an edge — leaves, stones, roots, plants — is repeated across it (jungle_floor.py).

No puddles here: the tile comes round every 32 cells and the same dark ovals with it; they are loose pieces
(land_jungle.py, doc 243).

Blender (x, y) maps to the game's (col = x, row = 32 - y): the image's top-left is cell (0, 0)."""
import math

import bpy
import numpy as np

from assets import jungle_floor as JF
from assets.ground_desert import _pnoise, _torus
from kit import flora_mats as FM
from kit import materials as M
from kit import scene as SC
from kit import shapes as S

GROUND = True
SET = 'jungle'
CELLS = 32
SAMPLES = 8  # mesh points a cell


class Relief:
    """The ground's height: gentle swells and a fine roughness."""

    def __init__(self):
        self.z = 0.03 * JF.field(1, 5.0) + 0.008 * JF.field(2, 16.0)
        self.n = self.z.shape[0]

    def at(self, x, y):
        """Height at (x, y) in cells, bilinear and periodic (numpy arrays or floats)."""
        fx, fy = np.asarray(x) * SAMPLES, np.asarray(y) * SAMPLES
        x0, y0 = np.floor(fx).astype(int), np.floor(fy).astype(int)
        tx, ty = fx - x0, fy - y0
        z, n = self.z, self.n
        a, b = z[y0 % n, x0 % n], z[y0 % n, (x0 + 1) % n]
        c, d = z[(y0 + 1) % n, x0 % n], z[(y0 + 1) % n, (x0 + 1) % n]
        return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty


def _grid(name, relief, mat, r, lo=-3, hi=CELLS + 3):
    """The ground mesh from `lo` to `hi` cells both ways, SAMPLES points a cell."""
    g = np.arange(lo * SAMPLES, hi * SAMPLES + 1) / SAMPLES
    gx, gy = np.meshgrid(g, g)
    w = len(g)
    verts = np.stack([gx, gy, relief.at(gx, gy)], axis=-1).reshape(-1, 3).astype(np.float32)
    j, i = np.mgrid[0:w - 1, 0:w - 1]
    a = (j * w + i).ravel()
    quads = np.stack([a, a + 1, a + w + 1, a + w], axis=-1).astype(np.int32)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(verts))
    me.vertices.foreach_set('co', verts.ravel())
    me.loops.add(len(quads) * 4)
    me.loops.foreach_set('vertex_index', quads.ravel())
    me.polygons.add(len(quads))
    me.polygons.foreach_set('loop_start', np.arange(0, len(quads) * 4, 4, dtype=np.int32))
    me.polygons.foreach_set('loop_total', np.full(len(quads), 4, dtype=np.int32))
    me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(len(quads), dtype=bool))
    me.materials.append(mat)
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = r
    return obj


def _damp(t):
    """How damp the ground is: ragged patches that run out softly (as a colour, for mixing)."""
    slow = t.ramp(_pnoise(t, 0.3, 5.0, 0.68), 'Fac', [(0.52, (0, 0, 0, 1)), (0.72, (0.75, 0.75, 0.75, 1))])
    torn = t.ramp(_pnoise(t, 3.0, 5.0, 0.7), 'Fac', [(0.36, (0.25, 0.25, 0.25, 1)), (0.6, (1, 1, 1, 1))])
    return t.mix(slow, 'Color', torn, 'Color', blend='MULTIPLY')


def _litter_tex(t):
    """Litter too small to model: rotting leaves in rust, ochre and brown, mottled at two scales."""
    fine = _pnoise(t, 26.0, 3.0, 0.6)
    mid = _pnoise(t, 7.0, 4.0, 0.6)
    mix = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(fine, 'Fac', mix, 0)
    mix.inputs[1].default_value = 0.25  # the fine mottle kept faint: grain costs the download more than it shows
    t.link(mid, 'Fac', mix, 2)
    k = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(mix, 'Value', k, 0)
    k.inputs[1].default_value = 1.4
    k.inputs[2].default_value = -0.62
    return t.ramp(k, 'Value', FM.LITTER)


def loam(damp=True):
    """The floor (the terrain sheets take it without the `damp` patches): loam tones, litter where a periodic noise says, moss patches, darker and a little glossy where it is damp."""
    t = M.Tree('jungle_loam')
    col = t.ramp(_pnoise(t, 0.12, 4.0, 0.55), 'Fac', [(0.3, (0.036, 0.028, 0.019, 1)), (0.55, (0.062, 0.047, 0.031, 1)),
                                                     (0.8, (0.088, 0.065, 0.041, 1))])
    dense = t.ramp(_pnoise(t, 0.35, 4.0, 0.6), 'Fac', [(0.4, (0.05, 0.05, 0.05, 1)), (0.66, (0.8, 0.8, 0.8, 1))])
    col = t.mix(col, 'Color', _litter_tex(t), 'Color', dense, 'Color')
    moss = M._mask(t, _pnoise(t, 0.45, 5.0, 0.65), 'Fac', 0.57, 0.62)
    patchy = M._mask(t, _pnoise(t, 6.0, 6.0, 0.7), 'Fac', 0.42, 0.56)
    moss = t.mix(moss, 'Color', patchy, 'Color', blend='MULTIPLY')
    mcol = t.ramp(_pnoise(t, 12.0, 3.0, 0.5), 'Fac', [(0.25, (0.025, 0.045, 0.012, 1)), (0.55, (0.05, 0.085, 0.018, 1)),
                                                      (0.85, (0.1, 0.13, 0.03, 1))])
    col = t.mix(col, 'Result', mcol, 'Color', moss, 'Result')
    wet = _damp(t) if damp else None
    if wet:
        col = t.mix(col, 'Result', t.rgb((0.03, 0.022, 0.014)), 'Color', wet, 'Result')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.86
    if wet:
        t.link(t.ramp(wet, 'Result', [(0.0, (0.86, 0.86, 0.86, 1)), (1.0, (0.5, 0.5, 0.5, 1))]), 'Color', t.bsdf, 'Roughness')
    t.bsdf.inputs['Sheen Weight'].default_value = 0.0
    bump = t.node('ShaderNodeBump', Strength=0.3, Distance=0.02)
    t.link(_pnoise(t, 22.0, 3.0, 0.5), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return t.mat


def build():
    r = S.root('ground')
    M.set_reference(r)
    relief = Relief()
    _grid('terrain', relief, loam(), r)
    JF.scatter(r, relief)
    assert abs(relief.at(0.0, 7.3) - relief.at(CELLS, 7.3)) < 1e-9
    return {'root': r, 'hull': []}


# q: the litter's thousands of small edges cost bytes the sand's never did; 66 keeps the sheet near 500 KB (doc 224)
SHEETS = [{'name': 'ground_jungle', 'dirs': 1, 'ortho': CELLS, 'px': 128, 'catcher': False, 'q': 66,
           'aspect': math.sin(math.radians(SC.PITCH)), 'target': (CELLS / 2, CELLS / 2, 0.0),
           'meta': {'cells': CELLS, 'anchorCell': [0, CELLS]}}]
