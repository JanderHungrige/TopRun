"""Shared parts of the Warpacks' buildings (doc 159): their materials, a trodden earth pad with drifted sand, scrap
plates, banner poles with the family's sigil, and the items sheet ('done' and 'damaged') like the army's buildings
(kit/build.py), broken and sooted the same way. Modelled facing +Y in cells and turned to face the camera."""
import math
import random

from kit import brute_figure as BF
from kit import build as B
from kit import materials as M
from kit import shapes as S


def materials():
    mat = BF.materials()
    mat.update({'earth': M.plain('w_earth', (0.26, 0.17, 0.1), rough=0.95, noise=0.35), 'rock': M.rock('w_rock'),
                'fire': M.light('w_fire', (1.0, 0.45, 0.08), 14.0), 'weld': M.light('w_weld', (0.75, 0.85, 1.0), 30.0)})
    mat.update({'conc': mat['earth'], 'paint': mat['rust'], 'canvas': mat['hide']})  # what build.damage's rubble uses
    return mat


def pad(r, size, mat):
    s = size - 2 * B.MARGIN
    B.drift(s * r.scale.x)
    return [S.box('pad', (s, s, 0.05), (0.0, 0.0, 0.025), mat['earth'], r, bevel=0.03)]


def plate(r, name, loc, size, mat, rnd, tilt=0.12):
    """A scrap plate stood on end, leaning a little."""
    m = mat['iron'] if rnd.random() < 0.65 else mat['rust']
    return S.box(name, size, (loc[0], loc[1], loc[2] + size[2] / 2), m, r,
                 rot=(rnd.uniform(-tilt, tilt), rnd.uniform(-tilt, tilt), loc[3] if len(loc) > 3 else 0.0), bevel=0.01)


def palisade(r, mat, half, gap, seed=5):
    """Plates along the square's edge (`half` from the middle), a gap of `gap` in the front."""
    rnd = random.Random(seed)
    parts, n = [], int(2 * half / 0.26)
    for side, (dx, dy, rz) in enumerate(((1, 0, 0.0), (0, 1, math.pi / 2), (1, 0, 0.0), (0, 1, math.pi / 2))):
        for i in range(n + 1):
            t = -half + i * 2 * half / n
            x, y = (t, half if side == 0 else -half) if dx else (half if side == 1 else -half, t)
            if side == 0 and abs(x) < gap / 2:
                continue
            h = rnd.uniform(0.45, 0.8)
            parts.append(plate(r, f'wall{side}_{i}', (x, y, 0.04, rz), (0.27, 0.06, h), mat, rnd))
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


def sheet(name, size, model, height=1.2):
    """The building's items sheet: 'done' and 'damaged'."""
    def setup(damaged):
        def run():
            r = S.root(name)
            r.rotation_euler.z = math.pi
            M.set_reference(r)
            mat = materials()
            parts = model(r, mat)
            if damaged:
                B.damage(r, parts, size, mat, seed=len(name) * 7, height=height)
            return (0.0, 0.0, height * 0.4), size + height * 0.9 + 0.4
        return run
    return [{'name': name, 'items': [('done', setup(False)), ('damaged', setup(True))]}]


def turret(name, size, base_model, gun_model, pivot_z, height, gun_ortho=2.4, gun_catcher=True):
    """A Warpack gun (doc 218): like the army's turrets (kit/build.py B.turret) in scrap materials. The gun turns over a
    still base, which catches its shadow; the gun sheet comes first because the base's items sheet clears the scene."""
    def build():
        base = S.root(name + '_base')
        base.rotation_euler.z = math.pi
        M.set_reference(base)
        hull = base_model(base, materials())
        gun = S.root(name + '_gun')
        M.set_reference(gun)
        return {'root': gun, 'hull': hull, 'turret': gun_model(gun, materials())}
    gun_sheet = {'name': name + '_gun', 'part': 'turret', 'dirs': 16, 'ortho': gun_ortho, 'catcher': gun_catcher,
                 'target': (0.25, 0.1, pivot_z), 'pivot': (0.0, 0.0, pivot_z), 'preview_angle': 35.0}
    return build, [gun_sheet] + sheet(name, size, base_model, height)
