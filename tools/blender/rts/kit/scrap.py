"""Shared parts of the Warpacks' buildings (doc 159): their materials, scrap
plates, banner poles with the family's sigil, and the items sheet ('done' and 'damaged') like the army's buildings
(kit/build.py), broken and sooted the same way. Modelled facing +Y in cells and turned to face the camera."""
import math
import random

from kit import brute_figure as BF
from kit import build as B
from kit import materials as M
from kit import shapes as S
from kit import twin


def materials():
    mat = BF.materials()
    mat.update({'earth': M.plain('w_earth', (0.26, 0.17, 0.1), rough=0.95, noise=0.35), 'rock': M.rock('w_rock'),
                'fire': M.light('w_fire', (1.0, 0.36, 0.06), 5.0), 'weld': M.light('w_weld', (0.6, 0.8, 1.0), 12.0)})
    mat.update({'conc': mat['earth'], 'paint': mat['rust'], 'canvas': mat['hide']})  # what build.damage's rubble uses
    return mat


SUNK = 0.05  # the models stand on a pad this thick; without it they are let down by as much (doc 237)


def plate(r, name, loc, size, mat, rnd, tilt=0.12):
    """A scrap plate stood on end, leaning a little."""
    m = mat['iron'] if rnd.random() < 0.65 else mat['rust']
    return S.box(name, size, (loc[0], loc[1], loc[2] + size[2] / 2), m, r,
                 rot=(rnd.uniform(-tilt, tilt), rnd.uniform(-tilt, tilt), loc[3] if len(loc) > 3 else 0.0), bevel=0.01)


def palisade(r, mat, half, gap, seed=5, squash=1.0):
    """Plates on a rounded, wandering line round the middle (`half` away from it), a gap of `gap` in the front."""
    rnd = random.Random(seed)
    parts, a = [], 0.0
    wander = [rnd.uniform(0, 6.28) for _ in range(3)]
    while a < 2 * math.pi:
        c, s = math.cos(a), math.sin(a)
        k = half / (abs(c) ** 4 + abs(s) ** 4) ** 0.25 * (0.94 + 0.03 * math.sin(3 * a + wander[0]) + 0.025 * math.sin(7 * a + wander[1]))
        x, y = c * k, s * k * squash
        a += 0.25 / k
        if y > 0 and abs(x) < gap / 2:
            continue
        parts.append(plate(r, f'wall{len(parts)}', (x, y, 0.04, math.atan2(s ** 3, c ** 3) + math.pi / 2), (0.27, 0.06, rnd.uniform(0.4, 0.82)), mat, rnd))
        if rnd.random() < 0.2:
            parts.append(S.cyl('wall_spike', 0.024, 0.34, (x * 1.05, y * 1.05, 0.62), mat['bone'], r, verts=8, r2=0.003, bevel=0.0, rot=(-s * 0.7, c * 0.7, 0)))
    return parts


def banner(r, name, loc, mat, height=1.5):
    """A banner pole with a ragged bone-white cloth bearing three slash marks."""
    x, y = loc
    parts = [S.cyl(f'{name}_staff', 0.03, height, (x, y, height / 2), mat['iron'], r, verts=8),
             S.box(f'{name}_cloth', (0.36, 0.015, 0.44), (x + 0.2, y, height - 0.3), mat['bone'], r, bevel=0.0)]
    for k in range(3):
        for face, dy in (('f', 0.012), ('b', -0.012)):
            parts.append(S.box(f'{name}_mark{face}{k}', (0.035, 0.008, 0.2), (x + 0.12 + k * 0.07, y + dy, height - 0.28),
                               mat['dark'], r, rot=(0, 0.4, 0), bevel=0.0))
    parts.append(S.sphere(f'{name}_trophy', 0.08, (x, y, height + 0.04), mat['rust'], r, scale=(1, 1, 0.7), seg=10))
    return parts


def fire(r, name, loc, mat, radius=0.16):
    x, y = loc
    parts = [S.sphere(f'{name}_glow', radius * 0.7, (x, y, 0.08), mat['fire'], r, scale=(1, 1, 0.6), seg=10)]
    for k in range(7):
        a = k * 2 * math.pi / 7
        parts.append(S.sphere(f'{name}_stone{k}', radius * 0.35, (x + math.cos(a) * radius, y + math.sin(a) * radius,
                                                                   0.06), mat['rock'], r, seg=8))
    return parts


def junk(r, name, centre, spread, n, mat, seed=1):
    """A heap of plates, pipes and boxes."""
    rnd = random.Random(seed)
    parts = []
    for k in range(n):
        a, d = rnd.uniform(0, 2 * math.pi), rnd.uniform(0, spread)
        s = rnd.uniform(0.08, 0.2)
        m = (mat['iron'], mat['rust'], mat['metal'])[k % 3]
        parts.append(S.box(f'{name}{k}', (s * 1.5, s, s * 0.6), (centre[0] + math.cos(a) * d, centre[1] + math.sin(a) * d,
                     0.05 + s * 0.3 + (spread - d) * 0.25), m, r, rot=(rnd.uniform(0, 1), rnd.uniform(0, 1), a), bevel=0.01))
    return parts


def extras(r, mat, size, seed, parts):
    """What lies about a sister (doc 250): one camps and cooks here, the other hoards. Piece, the radius it needs, its size."""
    if not twin.DETAIL:
        return []
    from kit import around
    from kit import scrap_camp as T
    C, rnd = T.C, twin.rng(seed)
    camps = ((T.big_drum, 0.24, 0.75), (T.pot, 0.27, 0.6), (T.rack, 0.26, 0.8), (T.fire_barrel, 0.12, 1.0), (C.tyres, 0.19, 0.8), (T.bones, 0.18, 1.0))
    hoards = ((T.cage, 0.23, 0.8), (C.drums, 0.24, 0.8), (C.crates, 0.24, 0.75), (T.totem, 0.13, 0.55), (C.jerrycans, 0.15, 0.9), (T.bones, 0.18, 1.1))
    ground, out = around.Ground(r, parts, size), []
    for fn, rad, s in camps if twin.DETAIL % 2 else hoards:
        at = ground.spot(rnd, rad, [])
        if at is None:
            continue
        ground.take(at[0] - rad * 0.8, at[0] + rad * 0.8, at[1] - rad * 0.8, at[1] + rad * 0.8)
        o = C.holder(r, (at[0], at[1], SUNK), rnd.uniform(-0.6, 0.6), s * rnd.uniform(0.94, 1.06))
        out += fn(o, mat, rnd) if fn.__module__ == T.__name__ else T.loot(o, mat, rnd, piece=fn)
    return out


def sheet(name, size, model, height=1.2, sisters=3):
    """The building's items sheet: 'done' and 'damaged' of it and its sisters, or a main building's looks (doc 250).
    `model(r, mat, look)`."""
    def setup(damaged, v, detail):
        def run():
            twin.begin(detail)
            r = S.root(name)
            r.rotation_euler.z = math.pi + (0.05 if v % 2 else -0.04) + twin.stance()
            r.location.z = -SUNK
            M.set_reference(r)
            mat = materials()
            parts = model(r, mat, v)
            parts += extras(r, mat, size, len(name) * 13, parts)
            twin.shades(1.2)
            if damaged:
                B.damage(r, parts, size, mat, seed=len(name) * 7 + v, height=height)
            return (0.0, 0.0, height * 0.4), size + height * 0.9 + 0.4
        return run
    return [{**twin.items(name, setup, 2, sisters), 'samples': 56}]


def turret(name, size, base_model, gun_model, pivot_z, height, gun_ortho=2.4, gun_catcher=True, stand=0.0):
    """A Warpack gun (doc 218): like the army's turrets (kit/build.py B.turret) in scrap materials. The gun turns over a
    still base, which catches its shadow, or over a plain round floor of radius `stand`, so that nothing of one look's
    clutter gets into the gun's frames; the gun sheet comes first because the base's items sheet clears the scene."""
    def build():
        twin.begin(0)
        base = S.root(name + '_base')
        base.rotation_euler.z = math.pi
        M.set_reference(base)
        hull = [S.cyl('stand', stand, 0.04, (0, 0, pivot_z - 0.04), materials()['dark'], base, verts=40, bevel=0.0)] if stand else base_model(base, materials(), 0)
        gun = S.root(name + '_gun')
        M.set_reference(gun)
        return {'root': gun, 'hull': hull, 'turret': gun_model(gun, materials())}
    gun_sheet = {'name': name + '_gun', 'part': 'turret', 'dirs': 16, 'ortho': gun_ortho, 'catcher': gun_catcher,
                 'target': (0.25, 0.1, pivot_z), 'pivot': (0.0, 0.0, pivot_z), 'preview_angle': 35.0}
    return build, [gun_sheet] + sheet(name, size, base_model, height, sisters=1)
