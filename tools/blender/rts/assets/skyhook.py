"""The skyhook (doc 218): a splayed scaffold of girders and braces with a plate platform, a ladder, a junk crane jib
with a hook on a chain and a counterweight of sacks (base, 2 × 2), and a ganged flak mount of four short barrels with
an ammo drum and a bent-pipe ring sight that turns in 16 directions (skyhook_gun)."""
import math

from kit import scrap as W
from kit import scrap_camp as T
from kit import shapes as S
from kit import twin

SET = 'warpack'
TOP = 1.0
PIVOT_Z = TOP + 0.04
R90 = math.radians(90)
FOOT, HEAD = 0.62, 0.4


def _scaffold(r, mat):
    parts = []
    corners = [(x, y) for x in (-1, 1) for y in (-1, 1)]
    for k, (x, y) in enumerate(corners):
        parts.append(S.pipe(f'leg{k}', [(x * FOOT, y * FOOT, 0.04), (x * HEAD, y * HEAD, TOP)], 0.035, mat['iron'], r))
        parts.append(S.box(f'foot{k}', (0.16, 0.16, 0.06), (x * FOOT, y * FOOT, 0.06), mat['rust'], r, bevel=0.01))
    for level, z in enumerate((0.32, 0.66)):
        t = z / TOP
        s = FOOT + (HEAD - FOOT) * t
        ring = [(-s, -s), (s, -s), (s, s), (-s, s)]
        for i in range(4):
            (x0, y0), (x1, y1) = ring[i], ring[(i + 1) % 4]
            parts.append(S.pipe(f'brace{level}{i}', [(x0, y0, z), (x1, y1, z)], 0.016, mat['metal'], r))
            parts.append(S.pipe(f'cross{level}{i}', [(x0, y0, z - 0.3), (x1, y1, z)], 0.012, mat['rust'], r))
    parts.append(S.box('deck', (0.95, 0.95, 0.05), (0, 0, TOP - 0.02), mat['iron'], r, bevel=0.01))
    for k in range(4):
        a = k * math.pi / 2 + 0.2
        parts.append(S.box(f'lip{k}', (0.5, 0.04, 0.12), (math.cos(a) * 0.46, math.sin(a) * 0.46, TOP + 0.06),
                           mat['rust'], r, rot=(0.1, 0, a + R90), bevel=0.01))
    return parts


def _crane(r, mat):
    parts = [S.pipe('jib', [(-0.36, -0.3, TOP - 0.05), (-0.86, -0.55, TOP + 0.35)], 0.022, mat['iron'], r),
             S.pipe('chain', [(-0.86, -0.55, TOP + 0.33), (-0.86, -0.55, 0.5)], 0.007, mat['metal'], r),
             S.cyl('hook', 0.06, 0.02, (-0.86, -0.55, 0.46), mat['rust'], r, rot=(R90, 0, 0), verts=12, bevel=0.0)]
    for k in range(3):
        parts.append(S.sandbag(f'weight{k}', (0.3, 0.32 + k * 0.03, TOP + 0.08 + k * 0.07), mat['hide'], r,
                               size=0.08))
    for k in range(6):
        parts.append(S.box(f'rung{k}', (0.16, 0.02, 0.015), (0.0, -FOOT + 0.05 + k * 0.035, 0.15 + k * 0.15),
                           mat['metal'], r, bevel=0.0))
    return parts


def base(r, mat, v):
    rnd, at = twin.rng(371 + v), W.SUNK
    parts = _scaffold(r, mat) + _crane(r, mat) + W.banner(r, 'sigil', (0.72, -0.62), mat, 1.05) + W.junk(r, 'junk', (0.62, 0.62), 0.2, 8, mat, seed=7 + v)
    for i in range(7):  # hides and plates hung over the braces
        a = (i % 4) * R90
        z = rnd.uniform(0.3, 0.75)
        k = FOOT + (HEAD - FOOT) * z / TOP + 0.03
        t = rnd.uniform(-0.25, 0.25)
        parts.append(S.box('hung', (rnd.uniform(0.2, 0.34), 0.02, rnd.uniform(0.2, 0.32)), (math.cos(a) * k - math.sin(a) * t, math.sin(a) * k + math.cos(a) * t, z), mat[rnd.choice(('hide', 'rag', 'rust', 'iron'))], r, bevel=0.004, rot=(0.15, rnd.uniform(-0.15, 0.15), a - R90)))
    if v:
        return parts + T.put(r, mat, T.yurt, 0.0, 0.0, 0.3, 0.72, z=at) + T.put(r, mat, T.fire_barrel, -0.72, 0.8, z=at) + T.put(r, mat, T.totem, 0.86, 0.15, -0.3, 0.7, z=at, faces=2) + T.put(r, mat, T.loot, 0.1, 0.92, 0.1, 0.7, z=at, piece=T.C.drums)
    return parts + T.put(r, mat, T.fire_barrel, -0.72, 0.72, z=at) + T.put(r, mat, T.loot, -0.05, 0.86, 0.3, 0.7, z=at) + T.put(r, mat, T.bones, 0.35, 0.95, z=at) + T.put(r, mat, T.rack, -0.88, 0.1, R90, 0.7, z=at)


def gun(r, mat):
    z = PIVOT_Z
    elev = math.radians(38)
    parts = [S.cyl('ring', 0.26, 0.05, (0, 0, z + 0.025), mat['iron'], r, verts=20),
             S.box('cradle', (0.28, 0.3, 0.18), (0, 0.02, z + 0.2), mat['rust'], r, rot=(elev, 0, 0), bevel=0.02)]
    for i, (dx, dz) in enumerate(((-0.06, -0.04), (0.06, -0.04), (-0.06, 0.06), (0.06, 0.06))):
        parts.append(S.cyl(f'barrel{i}', 0.022, 0.5, (dx, 0.3, z + 0.34 + dz), mat['metal'], r, rot=(R90 + elev, 0, 0),
                           verts=10))
    parts.append(S.cyl('collar', 0.12, 0.06, (0, 0.44, z + 0.43), mat['iron'], r, rot=(R90 + elev, 0, 0), verts=14))
    parts.append(S.cyl('drum', 0.1, 0.1, (0.2, -0.04, z + 0.2), mat['rust'], r, rot=(0, R90, 0), verts=16))
    parts.append(S.box('seat', (0.13, 0.12, 0.05), (-0.18, -0.2, z + 0.18), mat['hide'], r, bevel=0.01))
    parts.append(S.pipe('sight', [(-0.08, 0.1, z + 0.34), (-0.08, 0.16, z + 0.5), (0.08, 0.16, z + 0.5),
                                  (0.08, 0.1, z + 0.34)], 0.007, mat['metal'], r))
    parts.append(S.box('mark', (0.02, 0.01, 0.12), (0.0, 0.18, z + 0.2), mat['bone'], r, rot=(elev, 0.4, 0),
                       bevel=0.0))
    return parts


build, SHEETS = W.turret('skyhook', 2, base, gun, PIVOT_Z, 1.6, gun_ortho=3.2, gun_catcher=False)
