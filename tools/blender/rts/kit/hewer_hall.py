"""Shared parts of the Ice Hewers' buildings (doc 276): courses of hewn ice, vaults of pelts over a beast's ribs, drifts banked
against the walls, poles with madder-red cords; what lies about a hall; and their items sheets and turrets ('done' and
'damaged', sisters by details, doc 250) as in kit/scrap.py. Modelled facing +Y in cells and turned to face the camera."""
import math
import random

import bmesh
from mathutils import Vector

from kit import around
from kit import build as B
from kit import dress as D
from kit import hewer_mats as H
from kit import hewer_ride as R
from kit import materials as M
from kit import shapes as S
from kit import twin

R90 = math.radians(90)


def materials():
    mat = H.materials()
    mat['glow'] = H.clear('h_glow', 1.5)
    mat.update({'conc': mat['ice'], 'metal': mat['bone'], 'paint': mat['snow'], 'canvas': mat['hide']})  # what build.damage's rubble uses
    return mat


def course(r, mat, points, z, size, seed=1, name='course', gaps=()):
    """Blocks of ice along a line of points, one course high; `gaps` are block numbers left out."""
    rnd = random.Random(seed)
    parts = []
    for k, (a, b) in enumerate(zip(points, points[1:])):
        if k in gaps:
            continue
        mid, long = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), math.hypot(b[0] - a[0], b[1] - a[1])
        turn = math.atan2(b[1] - a[1], b[0] - a[0]) + rnd.uniform(-0.05, 0.05)
        box = (long * rnd.uniform(0.98, 1.06), size[0] * rnd.uniform(0.9, 1.15), size[1] * rnd.uniform(0.92, 1.08))
        parts.append(H.block(f'{name}{k}', box, (mid[0], mid[1], z + size[1] / 2), mat['ice'], r, seed=seed * 50 + k, rough=0.07, rot=(0, 0, turn), bevel=0.014))
    return parts


def wall(r, mat, points, courses, size=(0.16, 0.17), seed=1, lean=0.0, gaps=()):
    """Courses on top of each other, each shifted half a block; `lean` draws them in as they rise. `gaps`: numbers open below."""
    parts = []
    for c in range(courses):
        pts = [(x * (1 - lean * c), y * (1 - lean * c)) for x, y in points]
        if c % 2:
            pts = [pts[0]] + [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(pts, pts[1:])] + [pts[-1]]
        parts += course(r, mat, pts, c * size[1] * 0.97, size, seed + c, f'wall{c}_', gaps)
    return parts


def arc(rx, ry, n, start=0.0, sweep=2 * math.pi, centre=(0.0, 0.0), power=1.0):
    """n blocks along an oval, a little squared by `power` below 1."""
    sgn = lambda v: math.copysign(abs(v) ** power, v)
    return [(centre[0] + sgn(math.cos(start + sweep * k / n)) * rx, centre[1] + sgn(math.sin(start + sweep * k / n)) * ry) for k in range(n + 1)]


def thatch(r, mat, name, radius, y0, y1, seed=1, rise=1.0, tone='pelt', rows=7, each=9, length=0.3, z=0.0, inner='hide'):
    """Half a barrel along y roofed with pelts: rows of locks that lie down the slope, the ridge last."""
    rnd = random.Random(seed)
    core = D._arch(f'{name}_core', radius * 0.96, y1 - y0, (0, (y0 + y1) / 2, z), mat[inner], r)
    core.scale.z = rise
    bm = bmesh.new()
    for side in (-1, 1):
        for k in range(rows):
            a = R90 * (0.1 + 0.95 * k / (rows - 1))
            for i in range(each):
                y = y0 + (y1 - y0) * (i + rnd.random()) / each
                at = Vector((side * math.cos(a) * radius, y, math.sin(a) * radius * rise))
                way = Vector((side * (math.sin(a) + 0.24 * math.cos(a)), rnd.uniform(-0.25, 0.25), -math.cos(a) * rise + 0.2 * math.sin(a)))
                H._tuft(bm, at, way, length * rnd.uniform(0.75, 1.25), 0.055 * rnd.uniform(0.8, 1.2), rnd)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    hair = S._mesh_object(f'{name}_pelts', bm, mat[tone], r)
    hair.location.z = z
    return [core, hair]


def rib(r, mat, name, radius, y, rise=1.0, z=0.0, r0=0.045, horn=0.22, lean=0.0):
    """One pair of ribs over the roof, their ends crossing above the ridge."""
    parts = []
    for side in (-1, 1):
        pts = [(side * radius * math.cos(a), y + lean * math.sin(a), z + radius * rise * math.sin(a)) for a in (0.0, 0.35, 0.7, 1.05, 1.35)]
        pts.append((-side * horn * 0.45, y + lean * 1.1, z + radius * rise + horn))
        parts.append(R.rib(f'{name}{side}', pts, r0, mat['bone'], r))
    return parts + R.wrap(f'{name}_cord', (0, y + lean, z + radius * rise + horn * 0.34), (1, 0, 0.1), r0 * 1.5, mat['cord'], r, long=0.1)


def drift(r, mat, x, y, rx, ry, h, seed=1, turn=0.0):
    """Snow banked up: a low, lumpy heap."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=10, radius=1.0)
    for v in bm.verts:
        k = 1 + 0.16 * math.sin(v.co.x * 3 + seed) * math.cos(v.co.y * 4 + seed * 2) + rnd.uniform(-0.03, 0.03)
        v.co = Vector((v.co.x * rx * k, v.co.y * ry * k, max(-0.02, v.co.z) * h * k))
    obj = S._mesh_object(f'drift{seed}', bm, mat['snow'], r)
    obj.location, obj.rotation_euler = (x, y, 0), (0, 0, turn)
    return [S._smooth(obj) or obj]


def pole(r, mat, x, y, height, seed=1, lean=(0.0, 0.0)):
    """A bone pole with a crosspiece and long red cords."""
    top = (x + lean[0], y + lean[1], height)
    parts = [R.beam(f'pole{seed}', (x, y, 0), top, 0.032, mat['bone'], r, r2=0.02), R.beam(f'pole_arm{seed}', (top[0] - 0.16, top[1], height - 0.12), (top[0] + 0.16, top[1], height - 0.08), 0.018, mat['bone'], r)]
    for k, dx in enumerate((-0.14, -0.05, 0.05, 0.14)):
        long = 0.34 + 0.08 * ((k * 7 + seed) % 3)
        parts.append(S.pipe(f'pole_cord{seed}{k}', [(top[0] + dx, top[1], height - 0.1), (top[0] + dx * 1.2, top[1] + 0.03, height - 0.1 - long * 0.5), (top[0] + dx * 1.1, top[1] + 0.01, height - 0.1 - long)], 0.013, mat['cord'], r))
    parts.append(H.shard(f'pole_ice{seed}', 0.2, 0.035, (top[0], top[1], height - 0.03), (0, 0, 1), mat['ice'], r, seed=seed))
    return parts


# What lies about: fn(o, mat, rnd) in an empty's own space, radius about 0.25.
def p_blocks(o, mat, rnd):
    return [H.block(f'pile{k}', (0.19, 0.18, 0.15), (((k % 3) - 1) * 0.17 if k < 3 else ((k - 3) - 0.5) * 0.18 if k < 5 else 0, rnd.uniform(-0.03, 0.03), 0.075 + (0 if k < 3 else 0.15 if k < 5 else 0.3)), mat['ice'], o, seed=rnd.randrange(999), rot=(0, 0, rnd.uniform(-0.2, 0.2))) for k in range(6)]


def p_frame(o, mat, rnd):
    """A pelt stretched to dry on a frame of bones."""
    parts = [R.beam(f'fr{s}', (s * 0.2, 0.0, 0), (s * 0.17, -0.06, 0.5), 0.02, mat['bone'], o) for s in (-1, 1)] + [R.beam('fr_top', (-0.22, -0.06, 0.46), (0.22, -0.06, 0.48), 0.018, mat['bone'], o)]
    return parts + [S.box('fr_hide', (0.28, 0.02, 0.32), (0, -0.035, 0.28), mat['grey'], o, rot=(0.12, 0, 0), bevel=0.0), H.fringe('fr_hem', [(-0.14, -0.02, 0.15), (0.14, -0.02, 0.15)], mat['grey'], o, length=0.12, r=0.022, each=9, seed=rnd.randrange(99))]


def p_sled(o, mat, rnd):
    """A small cargo sled with a load under a pelt."""
    o.scale = [s * 0.42 for s in o.scale]
    R.runners(o, mat, 0.3, -0.55, 0.45)
    R.deck(o, mat, 0.3, -0.5, 0.4, 0.16, n=5)
    R.lashed_blocks(o, mat, (0, -0.1, 0.3), 2, 0.3, seed=rnd.randrange(99))
    H.fur('cargo', (0.32, 0.26, 0.1), (0, -0.14, 0.42), mat['grey'], o, n=60, length=0.16, r=0.05, seed=3, droop=1.5)
    return list(o.children)


def p_bones(o, mat, rnd):
    """What is left of a big beast, half under the snow: its spine and the ribs of one side."""
    parts = [S.sphere(f'spine{k}', 0.032, (-0.22 + k * 0.075, -0.06 + 0.012 * k, 0.05), mat['bone'], o, scale=(0.9, 1.2, 1.0), seg=8) for k in range(7)]
    parts += [R.rib(f'long_rib{k}', [(-0.18 + k * 0.085, -0.05, 0.06), (-0.19 + k * 0.085, 0.05, 0.19 - 0.02 * abs(k - 2)), (-0.17 + k * 0.085, 0.16, 0.13), (-0.15 + k * 0.085, 0.2, 0.0)], 0.017, mat['bone'], o) for k in range(5)]
    return parts + drift(o, mat, 0.02, -0.1, 0.27, 0.1, 0.07, seed=rnd.randrange(1, 99))


def p_spears(o, mat, rnd):
    """Spears of ice leaned together."""
    parts = []
    for k in range(5):
        a = k * 1.257 + rnd.uniform(-0.2, 0.2)
        foot = (math.cos(a) * 0.16, math.sin(a) * 0.16, 0)
        parts += [R.beam(f'sp{k}', foot, (-foot[0] * 0.15, -foot[1] * 0.15, 0.56), 0.014, mat['wood'], o), H.shard(f'sp_ice{k}', 0.2, 0.026, (-foot[0] * 0.15, -foot[1] * 0.15, 0.55), (-foot[0], -foot[1], 0.6), mat['ice'], o, seed=k)]
    return parts + [S.cyl('sp_cord', 0.06, 0.05, (0, 0, 0.42), mat['cord'], o, verts=10)]


def p_chips(o, mat, rnd):
    """The waste of sawing: splinters on a heap of snow."""
    parts = drift(o, mat, 0, 0, 0.22, 0.18, 0.1, seed=rnd.randrange(1, 99))
    return parts + [H.shard(f'chip{k}', rnd.uniform(0.1, 0.2), 0.03, (rnd.uniform(-0.15, 0.15), rnd.uniform(-0.12, 0.12), 0.05), (rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0.7), mat['ice'], o, seed=k) for k in range(7)]


def p_barrow(o, mat, rnd):
    """A saw leaned on a block that is half cut through."""
    parts = [H.block('sawn', (0.3, 0.22, 0.24), (0, 0, 0.12), mat['ice'], o, seed=5), S.box('saw_blade', (0.5, 0.012, 0.08), (0.06, 0.0, 0.25), mat['iron'], o, rot=(0, -0.3, 0), bevel=0.0)]
    return parts + [S.cyl('saw_grip', 0.018, 0.14, (0.3, 0.0, 0.34), mat['wood'], o, verts=8)]


PIECES = {'blocks': (p_blocks, 0.25), 'frame': (p_frame, 0.22), 'sled': (p_sled, 0.25), 'bones': (p_bones, 0.2), 'spears': (p_spears, 0.19), 'chips': (p_chips, 0.2), 'sawn': (p_barrow, 0.24)}
DECKS = (('bones', 'frame', 'chips', 'spears'), ('blocks', 'sled', 'sawn', 'chips', 'blocks'), ('spears', 'bones', 'sled', 'frame', 'sawn'))


def put(r, mat, piece, x, y, rot=0.0, s=1.0, seed=1):
    from kit import camp as C
    return PIECES[piece][0](C.holder(r, (x, y, 0), rot, s), mat, random.Random(seed))


def about(r, mat, size, seed, parts):
    """What lies round a building, dealt from the sister's own deck to where there is room."""
    rnd, ground, out = random.Random(seed * 11 + twin.DETAIL), around.Ground(r, parts, size), []
    for piece in DECKS[twin.DETAIL % 3]:
        rad = PIECES[piece][1]
        at = ground.spot(rnd, rad, [])
        if at is None:
            continue
        ground.take(at[0] - rad * 0.8, at[0] + rad * 0.8, at[1] - rad * 0.8, at[1] + rad * 0.8)
        out += put(r, mat, piece, at[0], at[1], rnd.uniform(-0.7, 0.7), rnd.uniform(0.9, 1.08), rnd.randrange(999))
    return out


def sheet(name, size, model, height=1.2, looks=1, sisters=3, clutter=True):
    """The building's items sheet: 'done' and 'damaged' of it and its sisters, or of each look. `model(r, mat, look)`."""
    def setup(damaged, v, detail):
        def run():
            twin.begin(detail)
            r = S.root(name)
            r.rotation_euler.z = math.pi + (0.05 if v % 2 else -0.04) + twin.stance()
            M.set_reference(r)
            mat = materials()
            parts = model(r, mat, v)
            if clutter:
                parts += about(r, mat, size, len(name) * 13 + v, parts)
            twin.shades(0.7)
            if damaged:
                B.damage(r, parts, size, mat, seed=len(name) * 7 + v, height=height)
            return (0.0, 0.0, height * 0.4), size + height * 0.9 + 0.4
        return run
    return [{**twin.items(name, setup, looks, sisters), 'samples': 56}]


def turret(name, size, base_model, gun_model, pivot_z, height, gun_ortho=2.4, looks=2, stand=0.5):
    """A weapon that turns over a plain round floor (so that nothing of one look's clutter gets into its frames); the gun's
    sheet comes first because the items sheet clears the scene."""
    def build():
        twin.begin(0)
        base = S.root(name + '_base')
        base.rotation_euler.z = math.pi
        M.set_reference(base)
        hull = [S.cyl('stand', stand, 0.04, (0, 0, pivot_z - 0.04), materials()['dark'], base, verts=40, bevel=0.0)]
        gun = S.root(name + '_gun')
        M.set_reference(gun)
        return {'root': gun, 'hull': hull, 'turret': gun_model(gun, materials())}
    gun_sheet = {'name': name + '_gun', 'part': 'turret', 'dirs': 16, 'ortho': gun_ortho, 'catcher': True, 'target': (0.25, 0.1, pivot_z), 'pivot': (0.0, 0.0, pivot_z), 'preview_angle': 35.0}
    return build, [gun_sheet] + sheet(name, size, base_model, height, looks=looks, sisters=1)
