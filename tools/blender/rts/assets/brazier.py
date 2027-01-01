"""The fire drum (doc 273), 1 × 1: an oil drum on three bricks with holes knocked into it, wood sticking out over the rim and
embers behind the holes; what people sit on and burn stands about it. Four of them differ. Its flames are the game's."""
import math

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import materials as M
from kit import shapes as S
from kit import twin

SET = 'army'
R90 = math.radians(90)
PAINT = ('blue', 'rust', 'olive', 'crimson')


def _drum(o, m, rnd, mat, lean=0.0):
    c = C.holder(o, (0, 0, 0.05), rnd.uniform(0, 6))
    c.rotation_euler[0] = lean
    glow = M.light('brazier_glow', (1.0, 0.3, 0.03), 2.6)
    parts = [S.cyl('fire_drum', 0.115, 0.32, (0, 0, 0.16), m[mat], c, verts=24, bevel=0.004),
             S.cyl('burnt_rim', 0.118, 0.1, (0, 0, 0.275), m['rust'], c, verts=24, bevel=0.0),
             S.cyl('black_rim', 0.12, 0.03, (0, 0, 0.315), m['soot'], c, verts=24, bevel=0.0), S.cyl('coals', 0.1, 0.012, (0, 0, 0.326), glow, c, verts=20, bevel=0.0)]
    for z in (0.01, 0.11, 0.21):
        parts.append(S.cyl('fire_hoop', 0.122, 0.012, (0, 0, z), m[mat], c, verts=24, bevel=0.0))
    for row, z in enumerate((0.065, 0.16, 0.25)):
        for i in range(9):
            a = (i + row * 0.5) * 2 * math.pi / 9
            parts.append(S.cyl('hole', 0.016, 0.014, (math.cos(a) * 0.114, math.sin(a) * 0.114, z), glow, c, rot=(0, R90, a), verts=8, bevel=0.0))
    for i in range(6):
        a = i * 1.05 + rnd.uniform(-0.3, 0.3)
        tip = (math.cos(a) * 0.1, math.sin(a) * 0.1, rnd.uniform(0.4, 0.5))
        parts.append(S.pipe('stick', [(-math.cos(a) * 0.05, -math.sin(a) * 0.05, 0.28), tip], rnd.uniform(0.01, 0.017), m['soot' if i % 2 else 'wood'], c))
    return parts


def _bricks(o, m):
    return [S.box('brick', (0.09, 0.06, 0.05), (math.cos(a) * 0.09, math.sin(a) * 0.09, 0.025), m['rust'], o, bevel=0.006, rot=(0, 0, a)) for a in (0.3, 2.4, 4.5)]


def _grill(o, m):
    """A grate over the rim with a kettle on it."""
    parts = [S.cyl('grill', 0.005, 0.3, (x, 0, 0.39), m['steel'], o, rot=(R90, 0, 0), verts=6, bevel=0.0) for x in (-0.06, -0.02, 0.02, 0.06)]
    return parts + [S.cyl('kettle', 0.05, 0.07, (0.01, 0.0, 0.43), m['black'], o, verts=14, r2=0.036), S.pipe('kettle_grip', [(-0.03, 0, 0.47), (0.01, 0, 0.52), (0.05, 0, 0.47)], 0.005, m['steel'], o),
                    S.pipe('kettle_spout', [(0.05, 0, 0.42), (0.09, 0, 0.46)], 0.009, m['black'], o)]


def _about(r, m, v):
    if v == 0:
        return C.put(r, m, L.bench, -0.02, -0.3, 0.1, 0.75) + C.put(r, m, L.timber, 0.34, 0.1, 1.2, n=5, length=0.36)
    if v == 1:
        return C.put(r, m, C.crate, -0.32, -0.1, 0.5) + C.put(r, m, C.crate, 0.3, -0.2, -0.3, mat='sand') + C.put(r, m, C.planks, 0.26, 0.28, 0.5, 0.7, n=4)
    if v == 2:
        return C.put(r, m, C.tyres, -0.32, -0.08, n=1, s=0.8) + C.put(r, m, C.pallet, 0.3, 0.16, 0.5, 0.75) + C.put(r, m, C.jerrycans, 0.3, -0.26, 0.9, 0.8, n=2)
    return C.put(r, m, C.sacks, -0.3, -0.16, 0.4, 0.7, n=5) + C.put(r, m, L.timber, 0.3, -0.18, 0.5, n=6, length=0.36) + C.put(r, m, C.bucket, 0.24, 0.3)


def model(r, m, v):
    rnd = twin.rng(17 + v * 5)
    o = C.holder(r, (0.0, 0.06, 0.0))
    parts = _bricks(o, m) + _drum(o, m, rnd, PAINT[v], (0.0, 0.05, -0.04, 0.03)[v])
    return parts + (_grill(o, m) if v == 1 else []) + _about(r, m, v)


SHEETS = B.sheet('brazier', 1, model, height=0.6, looks=4, sisters=1)
