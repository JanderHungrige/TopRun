"""The jungle's map resources (doc 224): the desert's mineral patch (doc 148, the same frames, shards and layout, so
the game swaps the sheet) — the same crystals, grown from wet dark stone sunk in a moss cushion with ferns and grass
round it instead of sand — and the fuel vent, its dark mouth in a ring of wet mud, cracked mud plates and reeds. The
vent's steam stays code-drawn."""
import math
import random

from assets.props import _rock
from assets.resources import SHARDS, _crystal
from kit import flora as F
from kit import flora_mats as FM
from kit import materials as M
from kit import shapes as S

SET = 'jungle'


def _greenery(p, rnd, n_ferns, n_grass, inner, outer, fern=0, grass=1, stalk=2):
    """Small ferns and grass tufts in a ring round a patch or vent."""
    for i in range(n_ferns):
        a = i * 2 * math.pi / n_ferns + rnd.uniform(-0.3, 0.3)
        d = rnd.uniform(inner, outer)
        for _ in range(rnd.randint(4, 6)):
            F.frond(p, (math.cos(a) * d, math.sin(a) * d, 0.0), a + rnd.uniform(-1.0, 1.0), rnd.uniform(0.14, 0.22),
                    rnd.uniform(0.7, 1.1), (fern, stalk), rnd.uniform(0.25, 0.8), leaflets=8, leaflet=0.05, width=0.012,
                    gravity=1.1, rachis=0.003, sides=3)
    for _ in range(n_grass):
        a, d = rnd.uniform(0, 6.3), rnd.uniform(inner, outer)
        for _ in range(rnd.randint(6, 10)):
            b = rnd.uniform(0, 6.3)
            F.leaf(p, (math.cos(a) * d, math.sin(a) * d, 0.0), (math.cos(b) * 0.35, math.sin(b) * 0.35, 1.0),
                   (math.cos(b), math.sin(b), 0.0), rnd.uniform(0.08, 0.16), 0.007, grass, rnd.random(), droop=0.5,
                   fold=0.2, segs=3, shape=F.lance)


def _minerals(count):
    def run():
        r = S.root(f'minerals{count}')
        M.set_reference(r)
        FM.jungle_floor()
        stone = FM.wet_rock('j_basalt', base=(0.05, 0.05, 0.05), moss=0.9, low=0.08)
        crystal = _crystal()
        crystal['mud'] = True  # wet mud low on the shards, not the desert's sand (FM.mud_low)
        for i, (size, off) in enumerate((((0.42, 0.36, 0.22), (0.0, 0.0)), ((0.24, 0.2, 0.14), (0.3, -0.2)),
                                         ((0.2, 0.18, 0.12), (-0.32, 0.15)))):
            o = _rock(f'basalt{i}', size, 40 + i, stone, r)
            o.location = (off[0], off[1], size[2] * 0.25)
        for i, (x, y, h, w, lean) in enumerate(SHARDS[:count]):
            S.cyl(f'shard{i}', w, h, (x, y, h * 0.42), crystal, r, verts=6, r2=w * 0.25,
                  rot=(lean * 0.4, lean, i * 0.7))
        rnd = random.Random(127)
        p = F.Plant(127)
        for k in range(11):
            a, d = k * 2.4, 0.42 * math.sqrt((k + 0.5) / 11)
            s = rnd.uniform(0.14, 0.24)
            F.blob(p, (math.cos(a) * d, math.sin(a) * d * 0.9, -0.055), (s, s * 0.85, 0.08), 3, 0.5, subdiv=3,
                   rough=0.03)
        _greenery(p, rnd, 6, 9, 0.42, 0.62)
        p.obj('patch_green', [FM.leaf('j_fern', FM.FERN, rough=0.5), FM.leaf('j_grass', FM.REED, rough=0.5),
                              FM.leaf('j_stalk', FM.FERN, trans=0.1), FM.moss('j_moss')], r, clip=0.0)
        FM.mud_low(r, height=0.12)
        return (0.0, 0.0, 0.25), 1.4
    return run


def _vent():
    r = S.root('vent')
    M.set_reference(r)
    FM.jungle_floor()
    rnd = random.Random(7)
    mud = FM.mud('j_vent_mud', base=(0.06, 0.042, 0.026), rough=0.42)
    dry = FM.mud('j_vent_dry', base=(0.11, 0.085, 0.055), rough=0.8)
    mouth = M.Tree('j_vent_mouth')
    mouth.bsdf.inputs['Base Color'].default_value = (0.008, 0.007, 0.005, 1)
    mouth.bsdf.inputs['Roughness'].default_value = 0.5
    mouth.mat['nodust'] = True
    stone = FM.wet_rock('j_vent_stone', moss=0.5, low=0.0)
    S.cyl('mouth', 0.42, 0.02, (0, 0, 0.005), mouth.mat, r, verts=32, bevel=0.0)
    p = F.Plant(77)
    ring = [(math.cos(a) * 0.54, math.sin(a) * 0.52, -0.06) for a in (k * 2 * math.pi / 48 for k in range(49))]
    F.tube(p, ring, [0.15 + 0.03 * math.sin(k * 1.7) for k in range(49)], 0, 0.5, sides=12, cap=False)
    for i in range(26):
        a = i * 2 * math.pi / 26 + rnd.uniform(-0.08, 0.08)
        d = rnd.uniform(0.47, 0.62)
        s = rnd.uniform(0.08, 0.14)
        F.blob(p, (math.cos(a) * d, math.sin(a) * d * 0.95, 0.03), (s, s * 0.75, rnd.uniform(0.035, 0.06)), 0, 0.5,
               subdiv=3, rough=0.06)
    for i in range(16):
        a, d = rnd.uniform(0, 6.3), rnd.uniform(0.66, 0.9)
        s = rnd.uniform(0.07, 0.13)
        F.blob(p, (math.cos(a) * d, math.sin(a) * d, -0.005), (s, s * 0.85, 0.018), 1, 0.5, subdiv=1, rough=0.15)
    _greenery(p, rnd, 5, 10, 0.78, 1.0, fern=2, grass=3, stalk=2)
    p.obj('vent_ring', [mud, dry, FM.leaf('j_fern', FM.FERN, rough=0.5), FM.leaf('j_reed', FM.REED, rough=0.5)], r,
          clip=0.0)
    for i in range(6):
        a = rnd.uniform(0, 6.3)
        o = _rock(f'vstone{i}', (rnd.uniform(0.07, 0.12), rnd.uniform(0.06, 0.1), rnd.uniform(0.05, 0.08)), 60 + i,
                  stone, r)
        o.location = (math.cos(a) * 0.6, math.sin(a) * 0.58, 0.04)
    return (0.0, 0.0, 0.05), 2.2


SHEETS = [{'name': 'resources', 'items': [('minerals_full', _minerals(8)), ('minerals_half', _minerals(5)),
                                          ('minerals_low', _minerals(2)), ('vent', _vent)]}]
