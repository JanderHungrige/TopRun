"""The winter's four grounds (doc 273), 32 x 32 cells each, all tiling like ground_steppe (doc 266): `ground_winter`, wind-packed
snow with long soft ridges, a few stalks and stones showing through; `ground_thaw`, what lies under it round a fire:
wet brown earth, dead grass pressed flat, puddles; `ground_mild`, the Stewards' lit ground: short green grass with small
flowers; `ground_ice`, the lakes' (winter_ice.py). The game lays the others over the first through masks
(src/render/rts/ground-mask.ts), so all are lit alike and nothing in them stands tall."""
import math

import numpy as np

from assets import ground_jungle as JG
from assets import jungle_floor as JF
from assets import steppe_floor as SF
from assets.ground_desert import _pnoise
from assets.ground_jungle import Relief, _grid
from assets.winter_floor import mild_cover, snow_bits, thaw_cover
from assets.winter_ice import icefield
from kit import materials as M
from kit import scene as SC
from kit import shapes as S
from kit import winter_mats as WM

GROUND = True
SET = 'winter'
CELLS = 32


JG.SAMPLES = 24  # the snow's small ridges need a finer mesh than the jungle's floor
FINE = CELLS * JG.SAMPLES


def combed(seed, along, across, turn=0.4, n=FINE):
    """A periodic noise drawn out in rows lying `turn` off the north, so the low western sun rakes them: std 1."""
    f = np.fft.fft2(np.random.default_rng(seed).standard_normal((n, n)))
    k = np.fft.fftfreq(n) * n
    kx, ky = np.meshgrid(k, k)
    u, v = kx * math.cos(turn) + ky * math.sin(turn), -kx * math.sin(turn) + ky * math.cos(turn)
    out = np.real(np.fft.ifft2(f * np.exp(-(u / across) ** 2 - (v / along) ** 2)))
    return out / out.std()


class Snow(Relief):
    """Long swells and, on them, what the wind has cut: broken rows of low ridges with a steep lee, fine ripples in some
    fields, smooth hollows between."""

    def __init__(self):
        super().__init__()
        ridge = np.clip(combed(3, 14.0, 46.0) - 0.1, 0, 1.6) ** 0.8
        lee = 0.5 * ridge + 0.3 * np.roll(ridge, 2, axis=1) + 0.2 * np.roll(ridge, 5, axis=1)
        wild = np.clip(0.55 + 0.55 * JF.field(4, 6.0, FINE), 0, 1.3)
        ripples = np.clip(0.4 - 0.7 * JF.field(6, 8.0, FINE), 0, 1)
        self.z = 0.055 * JF.field(1, 5.0, FINE) + 0.095 * lee * wild + 0.012 * ripples * combed(5, 60.0, 190.0, 0.3)
        self.n = FINE


class Mud(Relief):
    def __init__(self):
        super().__init__()
        self.z = 0.022 * JF.field(1, 5.0, FINE) + 0.01 * JF.field(2, 22.0, FINE) + 0.006 * np.clip(JF.field(3, 90.0, FINE), -1.5, 2.2)
        self.n = FINE


def _shade(name, stops, scales=(0.16, 1.1, 7.0), strength=0.35, rough=0.95, grain=22.0):
    """A ground's shader on the torus: three sizes of tone over one another, a fine bump."""
    t = M.Tree(name)
    col = t.ramp(_pnoise(t, scales[0], 4.0, 0.6), 'Fac', stops)
    for k, (scale, lo, hi) in enumerate(((scales[1], 0.84, 1.15), (scales[2], 0.86, 1.13))):
        tone = t.ramp(_pnoise(t, scale, 4.0, 0.6), 'Fac', [(0.3, (lo, lo, lo * 1.01, 1)), (0.5, (1, 1, 1, 1)), (0.7, (hi, hi, hi * 0.995, 1))])
        col = t.mix(col, 'Color' if k == 0 else 'Result', tone, 'Color', blend='MULTIPLY')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = rough
    bump = t.node('ShaderNodeBump', Strength=strength, Distance=0.02)
    t.link(_pnoise(t, grain, 4.0, 0.6), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return t.mat


def snow_shade():
    return _shade('winter_snow', [(0.3, WM.SNOW_SHADE), (0.5, (*WM.SNOW, 1)), (0.68, WM.SNOW_LIT)], strength=0.25, rough=0.75)


def mud_shade():
    return _shade('winter_mud', [(0.28, WM.WET_DARK), (0.5, (*WM.WET, 1)), (0.74, WM.WET_PALE)], scales=(0.5, 2.4, 11.0), strength=0.5, rough=0.62)


def moss_shade():
    return _shade('winter_moss', [(0.28, (0.05, 0.085, 0.026, 1)), (0.5, (0.085, 0.135, 0.04, 1)), (0.74, (0.13, 0.17, 0.06, 1))], scales=(0.4, 2.0, 9.0))


def _snowfield(r):
    relief = Snow()
    _grid('terrain', relief, snow_shade(), r)
    snow_bits(r, relief)


def _thawed(r):
    relief = Mud()
    _grid('terrain', relief, mud_shade(), r)
    thaw_cover(r, relief, SF.thin())


def _meadow(r):
    relief = Mud()
    _grid('terrain', relief, moss_shade(), r)
    mild_cover(r, relief, SF.thin())


def _setup(name, make):
    def setup():
        r = S.root(name)
        M.set_reference(r)
        make(r)
        return r
    return setup


def build():
    """One sheet a run of render.py (`--sheet`): the ground it names, or the snow."""
    import sys
    want = sys.argv[sys.argv.index('--sheet') + 1] if '--sheet' in sys.argv else 'ground_winter'
    r = _setup('ground', {'ground_winter': _snowfield, 'ground_thaw': _thawed, 'ground_mild': _meadow, 'ground_ice': icefield}[want])()
    return {'root': r, 'hull': []}


def _sheet(name, px, q):
    return {'name': name, 'dirs': 1, 'ortho': CELLS, 'px': px, 'catcher': False, 'q': q, 'aspect': math.sin(math.radians(SC.PITCH)),
            'target': (CELLS / 2, CELLS / 2, 0.0), 'meta': {'cells': CELLS, 'anchorCell': [0, CELLS]}}


# the two that show only round fires at 72 px a cell: soft-edged, half of them under boots
SHEETS = [_sheet('ground_winter', 96, 58), _sheet('ground_thaw', 72, 26), _sheet('ground_mild', 72, 26), _sheet('ground_ice', 72, 40)]
