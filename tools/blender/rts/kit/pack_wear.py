"""The Warpacks' detail pass (doc 219), like the commander's gear-and-wear kit (doc 217): what wave 4's brutes lacked
at 96 px a cell. `add(j, mat)` hangs it on the brute figure's joints (kit/brute_figure.build): rivets on the hump, the
bracers and the knee plates, stitched scars across the skin, a cord of bone charms and a hide pouch at the belt, rag
strips from the bracers, slug cartridges along the chest strap and straps round the feet. The helpers place the same
things on vehicles and rigs."""
import math

from kit import materials as M
from kit import shapes as S


def rivets(prefix, parent, start, step, n, mat, r=0.014):
    """A row of round rivet heads from `start`, `step` apart."""
    return [S.sphere(f'{prefix}{k}', r, tuple(s + d * k for s, d in zip(start, step)), mat['metal'], parent, seg=6)
            for k in range(n)]


def stitches(prefix, parent, loc, length, mat, rot=(0.0, 0.0, 0.0), n=4):
    """A healed cut: a dark seam with short cross-stitches."""
    x, y, z = loc
    parts = [S.box(f'{prefix}_seam', (length, 0.008, 0.01), loc, mat['dark'], parent, rot=rot, bevel=0.0)]
    for k in range(n):
        t = -length / 2 + (k + 0.5) * length / n
        c, s = math.cos(rot[2]), math.sin(rot[2])
        parts.append(S.box(f'{prefix}_x{k}', (0.008, 0.01, 0.04), (x + t * c, y + t * s, z), mat['bone'], parent,
                           rot=rot, bevel=0.0))
    return parts


def charms(prefix, parent, loc, mat, n=3):
    """A cord with bone teeth and a little rusted disc hanging from it."""
    x, y, z = loc
    parts = [S.pipe(f'{prefix}_cord', [(x - 0.06, y, z), (x, y + 0.01, z - 0.04), (x + 0.06, y, z)], 0.005,
                    mat['hide'], parent)]
    for k in range(n):
        t = (k - (n - 1) / 2) * 0.04
        parts.append(S.cyl(f'{prefix}_tooth{k}', 0.011, 0.06, (x + t, y + 0.01, z - 0.07 + abs(t) * 0.4), mat['bone'],
                           parent, verts=6, r2=0.002))
    parts.append(S.cyl(f'{prefix}_disc', 0.022, 0.008, (x, y + 0.02, z - 0.08), mat['rust'], parent,
                       rot=(math.radians(90), 0, 0), verts=10, bevel=0.0))
    return parts


def rag(prefix, parent, loc, mat, length=0.14, rot=(0.0, 0.0, 0.0)):
    """A torn strip of cloth hanging from a strap."""
    x, y, z = loc
    return S.box(prefix, (0.035, 0.008, length), (x, y, z - length / 2), mat['rag'], parent, rot=rot, bevel=0.0)


def pouch(prefix, parent, loc, mat, size=(0.1, 0.06, 0.09)):
    x, y, z = loc
    return [S.box(f'{prefix}', size, loc, mat['hide'], parent, bevel=0.015),
            S.box(f'{prefix}_flap', (size[0] * 1.05, size[1] * 0.6, size[2] * 0.35), (x, y + size[1] * 0.25,
                  z + size[2] * 0.38), mat['hide'], parent, bevel=0.01),
            S.sphere(f'{prefix}_knot', 0.012, (x, y + size[1] * 0.56, z + size[2] * 0.2), mat['bone'], parent, seg=6)]


def streak(prefix, parent, loc, size, mat, rot=(0.0, 0.0, 0.0)):
    """A run of rust down a plate, a hair proud of it."""
    return S.box(prefix, size, loc, mat['rust'], parent, rot=rot, bevel=0.0)


def soot(prefix, parent, loc, size, rot=(0.0, 0.0, 0.0)):
    return S.box(prefix, size, loc, M.plain('w_soot', (0.02, 0.018, 0.016), rough=1.0), parent, rot=rot, bevel=0.0)


def _body(j, mat):
    chest, pelvis = j['chest'], j['pelvis']
    rivets('hump_rivet', chest, (-0.15, -0.297, 0.32), (0.1, 0.0, 0.0), 4, mat)
    rivets('hump_rivet_top', chest, (-0.12, -0.27, 0.52), (0.08, 0.0, 0.0), 4, mat)
    streak('hump_rust', chest, (0.08, -0.302, 0.38), (0.04, 0.008, 0.16), mat)
    stitches('scar_chest', chest, (0.12, 0.248, 0.28), 0.14, mat, rot=(0.0, 0.0, 0.0))
    stitches('scar_belly', chest, (-0.08, 0.255, 0.12), 0.1, mat, rot=(0.0, 0.5, 0.0), n=3)
    for k in range(5):  # slug cartridges along the chest strap
        t = -0.14 + k * 0.07
        S.cyl(f'slug{k}', 0.016, 0.05, (0.05 + t * 0.68, 0.075, 0.38 + t * 0.73), mat['rust'], chest,
              rot=(0.0, 0.75, 0.0), verts=8)
    charms('charm', pelvis, (-0.12, 0.2, 0.1), mat)
    pouch('pouch', pelvis, (0.17, 0.17, 0.06), mat)
    rag('belt_rag', pelvis, (0.2, -0.14, 0.06), mat, length=0.16)


def _limbs(j, mat):
    for side in (-1, 1):
        el, knee, ankle = j[f'elbow{side}'], j[f'knee{side}'], j[f'ankle{side}']
        for k in range(3):  # the bracer spans z -0.275 .. -0.145 on the forearm
            a = k * 2 * math.pi / 3 + 0.5
            S.sphere(f'bracer_rivet{side}{k}', 0.012, (math.cos(a) * 0.107, math.sin(a) * 0.107, -0.21), mat['metal'],
                     el, seg=6)
        rag(f'bracer_rag{side}', el, (side * 0.09, -0.04, -0.27), mat, length=0.12, rot=(0.0, side * 0.2, 0.0))
        rivets(f'knee_rivet{side}', knee, (-0.05, 0.13, 0.03), (0.05, 0.0, 0.0), 3, mat, r=0.012)
        for k, z in enumerate((-0.01, 0.05)):
            S.box(f'foot_strap{side}{k}', (0.21, 0.02, 0.025), (0, 0.1 + k * 0.08, z), mat['iron'], ankle, bevel=0.0)


def add(j, mat):
    """The whole pass on a brute figure."""
    _body(j, mat)
    _limbs(j, mat)
