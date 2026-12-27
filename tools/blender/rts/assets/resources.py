"""The desert's map resources (doc 148): a mineral patch in three states (minerals_full, _half, _low) — teal-green
crystal shards growing from dark basalt — and the fuel vent, a cracked crater crusted with sulphur round a dark mouth.
The vent's steam stays code-drawn."""
import math
import random

from assets.props import _rock
from kit import materials as M
from kit import shapes as S

SET = 'desert'
SHARDS = [(-0.22, 0.05, 0.62, 0.11, -0.25), (0.05, -0.02, 0.85, 0.13, 0.05), (0.27, 0.08, 0.55, 0.1, 0.3),
          (-0.05, 0.22, 0.48, 0.09, -0.1), (0.15, -0.2, 0.4, 0.08, 0.35), (-0.3, -0.18, 0.36, 0.08, -0.4),
          (0.32, -0.15, 0.3, 0.07, 0.5), (-0.12, -0.28, 0.28, 0.06, -0.2)]


def _crystal():
    t = M.Tree('crystal')
    n = t.noise(3.0, 4.0, 0.5)
    c = t.ramp(n, 'Fac', [(0.3, (0.05, 0.45, 0.4, 1)), (0.7, (0.2, 0.85, 0.7, 1))])
    t.link(c, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.12
    t.bsdf.inputs['Transmission Weight'].default_value = 0.35
    t.bsdf.inputs['Coat Weight'].default_value = 0.8
    t.bsdf.inputs['Emission Color'].default_value = (0.1, 0.9, 0.7, 1)
    t.bsdf.inputs['Emission Strength'].default_value = 0.35
    return t.mat


def _minerals(count):
    def run():
        r = S.root(f'minerals{count}')
        M.set_reference(r)
        basalt = M.rock('basalt', (0.12, 0.11, 0.11))
        crystal = _crystal()
        for i, (size, off) in enumerate((((0.42, 0.36, 0.22), (0.0, 0.0)), ((0.24, 0.2, 0.14), (0.3, -0.2)),
                                         ((0.2, 0.18, 0.12), (-0.32, 0.15)))):
            o = _rock(f'basalt{i}', size, 40 + i, basalt, r)
            o.location = (off[0], off[1], size[2] * 0.25)
        for i, (x, y, h, w, lean) in enumerate(SHARDS[:count]):
            S.cyl(f'shard{i}', w, h, (x, y, h * 0.42), crystal, r, verts=6, r2=w * 0.25,
                  rot=(lean * 0.4, lean, i * 0.7))
        return (0.0, 0.0, 0.25), 1.4
    return run


def _vent():
    r = S.root('vent')
    M.set_reference(r)
    rnd = random.Random(7)
    crust = M.rock('sulphur', (0.62, 0.55, 0.3))
    mouth = M.plain('vent_mouth', (0.02, 0.015, 0.01), rough=0.9)
    dirt = M.rock('vent_dirt', (0.36, 0.27, 0.16))
    crack = M.plain('vent_crack', (0.12, 0.08, 0.05), rough=0.95)
    S.cyl('mouth', 0.42, 0.02, (0, 0, 0.005), mouth, r, verts=24, bevel=0.0)
    for i in range(14):
        a = i * 2 * math.pi / 14 + rnd.uniform(-0.1, 0.1)
        d = rnd.uniform(0.5, 0.75)
        o = _rock(f'lip{i}', (rnd.uniform(0.14, 0.24), rnd.uniform(0.1, 0.16), rnd.uniform(0.07, 0.12)), 60 + i,
                  crust if i % 3 else dirt, r)
        o.location = (math.cos(a) * d, math.sin(a) * d * 0.95, 0.03)
    for i in range(7):
        a = rnd.uniform(0, 2 * math.pi)
        S.box(f'crack{i}', (rnd.uniform(0.15, 0.28), 0.014, 0.006), (math.cos(a) * 0.82, math.sin(a) * 0.78, 0.003),
              crack, r, rot=(0, 0, a), bevel=0.0)
    return (0.0, 0.0, 0.05), 2.2


SHEETS = [{'name': 'resources', 'items': [('minerals_full', _minerals(8)), ('minerals_half', _minerals(5)),
                                          ('minerals_low', _minerals(2)), ('vent', _vent)]}]
