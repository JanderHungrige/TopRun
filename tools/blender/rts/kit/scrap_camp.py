"""The Warpacks' clutter (doc 237): what a pack leaves about where it camps — hide tents, totems of scrap faces, burning
barrels, a pot over a fire, war drums, a cage, a weapon rack, a throne of tyres, and goods with the army's paint still on
them. Same rules as kit/camp.py: fn(o, m, rnd) builds on z = 0 round the holder `o`, with the Warpacks' materials."""
import math

from kit import camp as C
from kit import camp_life as L
from kit import shapes as S

R90 = math.radians(90)
put = C.put


def loot(o, m, rnd, piece=None, **kw):
    """Something carried off from the army."""
    return (piece or C.crates)(o, C.materials(), rnd, **kw)


def yurt(o, m, rnd, w=0.5, h=0.72, mat='hide'):
    """A cone of hides over crossing poles, patched, its flap open on a glow."""
    parts = [S.cyl('yurt', w, h, (0, 0, h / 2), m[mat], o, verts=11, r2=0.09, bevel=0.0)]
    for i in range(7):
        a = i * 2 * math.pi / 7 + 0.2
        parts.append(S.pipe('yurt_staff', [(math.cos(a) * w * 1.02, math.sin(a) * w * 1.02, 0), (0, 0, h * 0.97), (-math.cos(a) * 0.12, -math.sin(a) * 0.12, h * 1.18 + rnd.uniform(0, 0.1))], 0.013, m['iron' if i % 3 == 0 else 'rag'], o))
    slope = math.atan2(w - 0.09, h)
    for i in range(6):
        a, z = rnd.uniform(0, 2 * math.pi), rnd.uniform(0.15, 0.7) * h
        k = w - (w - 0.09) * z / h + 0.004
        parts.append(S.box('yurt_patch', (rnd.uniform(0.12, 0.22), 0.012, rnd.uniform(0.1, 0.18)), (math.cos(a) * k, math.sin(a) * k, z), m[rnd.choice(('rag', 'bone', 'rust'))], o, bevel=0.0, rot=(slope, rnd.uniform(-0.2, 0.2), a - R90)))
    parts += [S.prism('yurt_door', [(-0.13, 0), (0.13, 0), (0, 0.36)], 0.02, (0, w * 0.86, 0), m['dark'], o, bevel=0.0, axis='Y'), S.sphere('yurt_glow', 0.05, (0, w * 0.86, 0.09), m['fire'], o, scale=(1, 0.4, 1), seg=8)]
    return parts


def totem(o, m, rnd, faces=3):
    """Faces cut from scrap, one above the other, spikes of bone, a wheel for a crown."""
    parts = [S.cyl('totem_staff', 0.045, 0.3 * faces + 0.25, (0, 0, 0.15 * faces + 0.12), m['iron'], o, verts=8, bevel=0.0)]
    for i in range(faces):
        z = 0.2 + i * 0.29
        parts.append(S.box('face', (0.26, 0.12, 0.24), (0, 0.02, z), m['rust' if i % 2 else 'iron'], o, bevel=0.02, rot=(0, rnd.uniform(-0.08, 0.08), rnd.uniform(-0.15, 0.15))))
        for sx in (-1, 1):
            parts.append(S.box('face_eye', (0.06, 0.02, 0.03), (sx * 0.06, 0.085, z + 0.04), m['eye'], o, bevel=0.0, rot=(0, sx * 0.4, 0)))
            parts.append(S.cyl('horn', 0.022, 0.18, (sx * 0.18, 0.0, z + 0.09), m['bone'], o, verts=8, r2=0.003, bevel=0.0, rot=(0, sx * 0.9, 0)))
        parts.append(S.box('face_mouth', (0.15, 0.02, 0.035), (0, 0.085, z - 0.06), m['dark'], o, bevel=0.0))
        for k in range(4):
            parts.append(S.box('tooth', (0.018, 0.02, 0.03), (-0.05 + k * 0.034, 0.09, z - 0.058), m['bone'], o, bevel=0.0))
    return parts + [S.cyl('crown', 0.14, 0.05, (0, 0, 0.29 * faces + 0.18), m['metal'], o, rot=(R90, 0, 0), verts=16), S.cyl('crown_hub', 0.05, 0.06, (0, 0, 0.29 * faces + 0.18), m['rust'], o, rot=(R90, 0, 0), verts=10)]


def fire_barrel(o, m, rnd):
    """An oil drum shot full of holes, burning."""
    parts = [S.cyl('fbarrel', 0.095, 0.27, (0, 0, 0.135), m['rust'], o, verts=18), S.sphere('fbarrel_fire', 0.085, (0, 0, 0.27), m['fire'], o, scale=(1, 1, 0.7), seg=10)]
    for i in range(7):
        a = i * 0.9
        parts.append(S.cyl('fbarrel_hole', 0.017, 0.01, (math.cos(a) * 0.094, math.sin(a) * 0.094, 0.07 + (i % 3) * 0.06), m['fire'], o, rot=(0, R90, a), verts=7, bevel=0.0))
    return parts


def pot(o, m, rnd):
    """A cauldron made of half a boiler on a proper fire."""
    parts = [S.sphere('cauldron', 0.17, (0, 0, 0.2), m['iron'], o, scale=(1, 1, 0.8), seg=18), S.cyl('stew', 0.145, 0.01, (0, 0, 0.29), m['rust'], o, verts=18, bevel=0.0), S.cyl('rim', 0.165, 0.03, (0, 0, 0.29), m['metal'], o, verts=18, bevel=0.0), S.sphere('pot_fire', 0.12, (0, 0, 0.03), m['fire'], o, scale=(1.2, 1.2, 0.5), seg=10)]
    for i in range(7):
        a = i * 0.9
        parts.append(S.sphere('pot_stone', rnd.uniform(0.04, 0.06), (math.cos(a) * 0.21, math.sin(a) * 0.21, 0.03), m['rock'], o, seg=8))
    parts += [S.pipe('ladle', [(0.05, 0, 0.28), (0.16, 0.05, 0.46)], 0.012, m['metal'], o)]
    for a in (0.6, 2.9, 4.6):
        parts.append(S.box('stool', (0.16, 0.13, 0.1), (math.cos(a) * 0.4, math.sin(a) * 0.4, 0.05), m['rust'], o, bevel=0.015, rot=(0, 0, a)))
    return parts


def big_drum(o, m, rnd):
    """A drum of hide stretched on a tank wheel, tilted at whoever is to be woken."""
    c = C.holder(o, (0, 0, 0.24))
    c.rotation_euler = (-0.9, 0, 0)
    parts = [S.cyl('bdrum', 0.23, 0.22, (0, 0, 0), m['rust'], c, verts=22), S.cyl('bdrum_skin', 0.22, 0.02, (0, 0, 0.115), m['bone'], c, verts=22, bevel=0.0), S.cyl('bdrum_hoop', 0.24, 0.03, (0, 0, 0.1), m['iron'], c, verts=22, bevel=0.0)]
    for k in range(3):
        parts.append(S.box('bdrum_mark', (0.03, 0.2, 0.006), (-0.07 + k * 0.07, 0, 0.128), m['dark'], c, bevel=0.0, rot=(0, 0, 0.35)))
    return parts + [S.pipe('bdrum_leg', [(s * 0.23, -0.02, 0.24), (s * 0.27, 0.12, 0)], 0.018, m['iron'], o) for s in (-1, 1)] + [S.pipe('bdrum_leg', [(0, -0.2, 0.2), (0, -0.3, 0)], 0.018, m['iron'], o)]


def cage(o, m, rnd):
    """An iron cage with nobody in it at present."""
    parts = [S.box('cage_floor', (0.44, 0.36, 0.04), (0, 0, 0.03), m['rust'], o, bevel=0.004), S.box('cage_top', (0.46, 0.38, 0.03), (0, 0, 0.42), m['iron'], o, bevel=0.004)]
    for i in range(6):
        for sy in (-1, 1):
            parts.append(S.cyl('cage_bar', 0.01, 0.38, (-0.2 + i * 0.08, sy * 0.17, 0.23), m['metal'], o, verts=6, bevel=0.0))
    for i in range(3):
        for sx in (-1, 1):
            parts.append(S.cyl('cage_bar', 0.01, 0.38, (sx * 0.21, -0.08 + i * 0.08, 0.23), m['metal'], o, verts=6, bevel=0.0))
    return parts


def rack(o, m, rnd):
    """A rack of cleavers and pipe guns."""
    parts = [S.pipe('rack_frame', [(-0.3, 0, 0), (-0.27, 0, 0.36), (0.27, 0, 0.36), (0.3, 0, 0)], 0.018, m['iron'], o)]
    for i in range(5):
        x, lean = -0.2 + i * 0.1, rnd.uniform(-0.12, 0.12)
        if i % 2:
            parts += [S.box('cleaver', (0.09, 0.012, 0.2), (x, 0.05, 0.28), m['metal'], o, bevel=0.003, rot=(-0.2, lean, 0)), S.cyl('cleaver_grip', 0.012, 0.16, (x, 0.09, 0.1), m['hide'], o, verts=7, bevel=0.0, rot=(-0.2, lean, 0))]
        else:
            parts += [S.cyl('pipegun', 0.02, 0.42, (x, 0.07, 0.2), m['iron'], o, verts=8, bevel=0.0, rot=(-0.2, lean, 0)), S.box('pipegun_box', (0.05, 0.05, 0.1), (x, 0.1, 0.13), m['rust'], o, bevel=0.006, rot=(-0.2, lean, 0))]
    return parts


def throne(o, m, rnd):
    """Where the ringleader sits: tyres, plates and as many bones as would fit."""
    parts = [S.cyl('tyre', 0.21, 0.1, (0, 0, 0.05 + i * 0.1), m['dark'], o, verts=20, bevel=0.02) for i in range(2)] + [S.box('throne_seat', (0.3, 0.26, 0.05), (0, 0.02, 0.23), m['hide'], o, bevel=0.015)]
    for i in range(5):
        a = (i - 2) * 0.28
        parts.append(S.box('throne_back', (0.1, 0.03, 0.52 - abs(i - 2) * 0.07), (math.sin(a) * 0.22, -0.14, 0.46 - abs(i - 2) * 0.03), m['iron' if i % 2 else 'rust'], o, bevel=0.006, rot=(0.12, a * 0.8, 0)))
        parts.append(S.cyl('throne_horn', 0.02, 0.16, (math.sin(a) * 0.34, -0.17, 0.78 - abs(i - 2) * 0.08), m['bone'], o, verts=8, r2=0.003, bevel=0.0, rot=(0.12, a, 0)))
    return parts


def bones(o, m, rnd):
    """Old bones of large animals, a skull among them."""
    parts = [S.sphere('skull', 0.075, (0, 0, 0.06), m['bone'], o, scale=(0.9, 1.25, 0.8), seg=12)] + [S.sphere('skull_eye', 0.022, (s * 0.035, 0.07, 0.075), m['dark'], o, seg=8) for s in (-1, 1)]
    for i in range(7):
        parts.append(S.cyl('bone', 0.013, rnd.uniform(0.12, 0.22), (rnd.uniform(-0.18, 0.18), rnd.uniform(-0.14, 0.12), 0.015), m['bone'], o, verts=7, bevel=0.003, rot=(R90, 0, rnd.uniform(0, 3))))
    return parts


def ragline(r, m, a, b, rnd, sag=0.1):
    """A rope hung with rags and plates between two points."""
    parts = []
    pts = [tuple(a[k] + (b[k] - a[k]) * t / 8 - (sag * 4 * (t / 8) * (1 - t / 8) if k == 2 else 0) for k in range(3)) for t in range(9)]
    parts.append(S.pipe('rag_rope', pts, 0.006, m['hide'], r))
    turn = math.atan2(b[1] - a[1], b[0] - a[0])
    for p in pts[1:-1]:
        parts.append(S.prism('rag', [(-0.045, 0), (0.045, 0), (0.01, -rnd.uniform(0.1, 0.17))], 0.006, (0, 0, 0), m[rnd.choice(('rag', 'bone', 'rust', 'hide'))], r, bevel=0.0, axis='Y'))
        parts[-1].location, parts[-1].rotation_euler = p, (0, 0, turn)
    return parts
