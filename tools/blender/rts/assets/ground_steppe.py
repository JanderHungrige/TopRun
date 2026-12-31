"""The steppe ground (doc 266): 32 x 32 cells of short dry turf in many dull tones — straw, olive, dun, grey — over black
earth that shows through in crumbs and ragged patches, with trodden stalks, short tufts and fine stones that cast real
shadows. Rendered opaque at 96 px a cell under the one sun and camera (kit/scene.py).

It tiles without a seam like ground_jungle (doc 224): textures on a torus, a periodic relief, and everything scattered
near an edge repeated across it (steppe_floor.py). Nothing here catches the eye, for it comes round every 32 cells: what
does is a loose piece of the land sheet (land_steppe.py).

Blender (x, y) maps to the game's (col = x, row = 32 - y): the image's top-left is cell (0, 0)."""
import math

import numpy as np

from assets import jungle_floor as JF
from assets import steppe_floor as SF
from assets.ground_desert import _pnoise
from assets.ground_jungle import Relief, _grid
from kit import materials as M
from kit import scene as SC
from kit import shapes as S
from kit import steppe_mats as SM

GROUND = True
SET = 'steppe'
CELLS = 32


class Turf(Relief):
    """The ground's height: long low swells, and the lumps short turf grows in."""

    def __init__(self):
        super().__init__()
        lump = np.clip(JF.field(3, 70.0), -1.5, 2.5)
        self.z = 0.022 * JF.field(1, 5.0) + 0.006 * JF.field(2, 18.0) + 0.0045 * lump


def _tones(t):
    """The turf's dry tones at three sizes: fields, patches, single tussocks."""
    col = t.ramp(_pnoise(t, 0.16, 4.0, 0.6), 'Fac', [(0.28, SM.DUN), (0.46, SM.STRAW), (0.6, SM.OLIVE), (0.78, SM.GREY)])
    patch = t.ramp(_pnoise(t, 1.1, 5.0, 0.62), 'Fac', [(0.3, (0.8, 0.82, 0.78, 1)), (0.52, (1.0, 1.0, 1.0, 1)), (0.72, (1.2, 1.16, 1.08, 1))])
    col = t.mix(col, 'Color', patch, 'Color', blend='MULTIPLY')
    tuss = t.ramp(_pnoise(t, 7.0, 4.0, 0.6), 'Fac', [(0.32, (0.74, 0.74, 0.7, 1)), (0.5, (0.98, 0.98, 0.98, 1)), (0.7, (1.2, 1.18, 1.12, 1))])
    return t.mix(col, 'Result', tuss, 'Color', blend='MULTIPLY')


def _bare(t):
    """Where the earth shows, by noise alone (for what carries no blades: the terrain sheets)."""
    thin = t.ramp(_pnoise(t, 0.42, 4.0, 0.6), 'Fac', [(0.4, (0.0, 0.0, 0.0, 1)), (0.68, (0.15, 0.15, 0.15, 1))])
    crumbs = t.node('ShaderNodeMath', operation='ADD')
    t.link(_pnoise(t, 3.0, 7.0, 0.74), 'Fac', crumbs, 0)
    t.link(thin, 'Color', crumbs, 1)
    return t.ramp(crumbs, 'Value', [(0.42, (0.16, 0.16, 0.16, 1)), (0.68, (0.82, 0.82, 0.82, 1))])


def _thin(t):
    """Where the earth shows on the tile: where its blades stand thin (steppe_floor.mark()), the edge crumbled."""
    crumbs = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(_pnoise(t, 6.0, 7.0, 0.74), 'Fac', crumbs, 0)
    crumbs.inputs[1].default_value = 0.7
    t.link(t.node('ShaderNodeAttribute', attribute_name='thin', attribute_type='GEOMETRY'), 'Fac', crumbs, 2)
    return t.ramp(crumbs, 'Value', [(0.74, (0.41, 0.41, 0.41, 1)), (1.06, (0.9, 0.9, 0.9, 1))])


def turf(bare=_bare):
    """The floor (the terrain sheets take it too): dry turf over black earth, which shows where `bare` says."""
    t = M.Tree('steppe_turf')
    col = _tones(t)
    if bare:
        soil = t.ramp(_pnoise(t, 11.0, 4.0, 0.6), 'Fac', [(0.3, SM.SOIL_DARK), (0.7, SM.SOIL_PALE)])
        col = t.mix(col, 'Result', soil, 'Color', bare(t), 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    bump = t.node('ShaderNodeBump', Strength=0.35, Distance=0.02)
    t.link(_pnoise(t, 20.0, 4.0, 0.6), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return t.mat


def build():
    r = S.root('ground')
    M.set_reference(r)
    relief = Turf()
    bare = SF.thin()
    SF.mark(_grid('terrain', relief, turf(_thin), r), bare)
    SF.scatter(r, relief, bare)
    assert abs(relief.at(0.0, 7.3) - relief.at(CELLS, 7.3)) < 1e-9
    return {'root': r, 'hull': []}


# 96 px a cell, like every sheet but the older grounds, and q 26: a million blades cost bytes the sand's grain never did
SHEETS = [{'name': 'ground_steppe', 'dirs': 1, 'ortho': CELLS, 'px': 96, 'catcher': False, 'q': 26,
           'aspect': math.sin(math.radians(SC.PITCH)), 'target': (CELLS / 2, CELLS / 2, 0.0),
           'meta': {'cells': CELLS, 'anchorCell': [0, CELLS]}}]
