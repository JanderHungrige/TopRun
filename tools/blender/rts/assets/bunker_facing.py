"""The bunker (docs 149, 182) in four types, each 2 × 2 with its firing slit facing south and sacks at its foot, each
under a camo net that hangs half over it (kit/nets.py):
  v0 dome      the squat concrete dome; the net over its back half, hanging off the east side to the ground;
  v1 casemate  angular cast concrete, a wide slit under a heavy brow, a steel door; the net a canopy on two poles;
  v2 dugout    log walls, a log roof under a mound of earth; the net over the east half, the west half folded back;
  v3 pillbox   six-sided concrete, a steel shutter, an aerial; the net half pulled off, bunched on the roof and
               hanging down the north side.
Frames done / damaged, then done_v1 / damaged_v1 … (the game picks the type by the cell, doc 180).

Kept for later (doc 255): the side that faces the camera, as our enemies' would if the army ever fights another army of
people. The game does not load it; its pictures lie in ../later/facing/. The game's own is assets/bunker.py, from behind."""
import math
import random

from kit import build as B
from kit import materials as M
from kit import nets as N
from kit import sacks as K
from kit import shapes as S

SET = 'army'
SIZE, HEIGHT = 2, 0.8


def _bags(prefix, r, mat, rnd, spots, courses=2):
    """Sacks in courses at (x, y, turn) spots, each course a half sack along."""
    for c in range(courses):
        for k, (x, y, turn) in enumerate(spots):
            if c and k == len(spots) - 1:
                continue
            dx, dy = (math.cos(turn) * K.PITCH / 2, math.sin(turn) * K.PITCH / 2) if c % 2 else (0.0, 0.0)
            K.sack(f'{prefix}{c}_{k}', (x + dx, y + dy, K.course_z(c)), turn, mat['burlap'], r, rnd,
                   squash=0.04 * (1 - c))


def _row(x0, x1, y):
    n = max(1, int(round((x1 - x0) / K.PITCH)))
    return [(x0 + (k + 0.5) * (x1 - x0) / n, y, 0.0) for k in range(n)]


def dome(r, mat, rnd):
    parts = [S.frustum('body', (1.6, 1.36), (1.38, 1.1), 0.0, 0.42, (0, 0.05, 0), mat['conc'], r, bevel=0.03),
             S.sphere('roof', 0.72, (0, 0.05, 0.42), mat['conc'], r, scale=(1.0, 0.8, 0.28), seg=24)]
    y, tilt = S.on_slope(-0.63, -0.5, 0.0, 0.42, 0.3)
    parts.append(S.box('slit', (0.8, 0.04, 0.07), (0, y - 0.01, 0.3), mat['dark'], r, rot=(tilt, 0, 0), bevel=0.0))
    parts.append(S.box('slit_hood', (0.9, 0.1, 0.03), (0, y - 0.04, 0.36), mat['conc'], r, bevel=0.01))
    parts.append(S.cyl('periscope', 0.025, 0.22, (-0.35, 0.2, 0.68), mat['metal'], r, verts=8))
    parts.append(S.box('periscope_head', (0.05, 0.07, 0.05), (-0.35, 0.17, 0.8), mat['metal'], r, bevel=0.005))
    parts.append(S.box('entry', (0.36, 0.3, 0.06), (-0.4, 0.78, 0.0), mat['dark'], r, bevel=0.0))
    parts.append(S.box('plate', (0.18, 0.01, 0.08), (0.55, y - 0.02, 0.15), mat['stencil'], r, bevel=0.0))
    _bags('front', r, mat, rnd, _row(-0.8, 0.8, -0.86))
    return parts


def dome_net(r, mat, rnd, damaged):
    N.net('net', r, (-0.5, -0.3, 1.02, 1.0), rnd, iters=24, tufts=3200, holes=_burnt(rnd, damaged))


def casemate(r, mat, rnd):
    body = [(-0.62, 0.0), (0.62, 0.0), (0.62, 0.46), (-0.32, 0.46), (-0.62, 0.32)]
    parts = [S.prism('body', body, 1.5, (0, 0.05, 0), mat['conc'], r, bevel=0.025)]
    parts.append(S.box('brow', (1.62, 0.26, 0.09), (0, -0.62, 0.36), mat['conc'], r, bevel=0.02))
    parts.append(S.box('slit', (1.05, 0.04, 0.07), (0, -0.585, 0.24), mat['dark'], r, bevel=0.0))
    parts.append(S.box('door', (0.025, 0.3, 0.34), (0.76, 0.18, 0.17), mat['paint'], r, bevel=0.006))
    parts.append(S.box('door_bar', (0.03, 0.2, 0.025), (0.775, 0.18, 0.2), mat['metal'], r, bevel=0.0))
    for k, (x, z) in enumerate([(-0.45, 0.12), (0.38, 0.08), (0.12, 0.3), (-0.2, 0.06)]):
        parts.append(S.sphere(f'scar{k}', rnd.uniform(0.03, 0.05), (x, -0.585, z), mat['scar'], r,
                              scale=(1.0, 0.25, 0.8), seg=10))
    parts.append(S.cyl('vent', 0.04, 0.12, (0.35, 0.3, 0.52), mat['metal'], r, verts=10))
    _bags('front_w', r, mat, rnd, _row(-0.8, -0.2, -0.86))
    _bags('front_e', r, mat, rnd, _row(0.2, 0.8, -0.86))
    return parts


def casemate_net(r, mat, rnd, damaged):
    wood = mat['wood']
    poles = [(-0.66, -0.97, 0.56), (0.66, -0.97, 0.56)]
    pins = []
    for k, (x, y, h) in enumerate(poles):
        N.pole(f'pole{k}', x, y, h, r, wood)
        pins += N.spreader(x, y, h + 0.01, radius=0.06)
    pins += N.rope_line(poles[0], poles[1], sag=0.05)
    N.net('net', r, (-0.86, -1.06, 0.86, -0.12), rnd, pins=pins, iters=260, sag=0.0012, tufts=1800,
          holes=_burnt(rnd, damaged))


def _log(name, length, loc, r, mat, along_y=False):
    rot = (math.radians(90), 0.0, 0.0) if along_y else (0.0, math.radians(90), 0.0)
    return S.cyl(name, 0.048, length, loc, mat['log'], r, rot=rot, verts=10, bevel=0.0)


def dugout(r, mat, rnd):
    parts = []
    for c, z in enumerate((0.05, 0.14, 0.23)):
        parts.append(_log(f'front{c}', 1.42, (0, -0.56, z + (0.02 if c == 2 else 0.0)), r, mat))
        parts.append(_log(f'back{c}', 1.42, (0, 0.6, z), r, mat))
        for side in (-1, 1):
            parts.append(_log(f'side{side}{c}', 1.2, (side * 0.7, 0.02, z), r, mat, along_y=True))
    parts.append(S.box('slit', (0.7, 0.06, 0.05), (0, -0.55, 0.2), mat['dark'], r, bevel=0.0))
    for k in range(15):
        parts.append(_log(f'roof{k}', 1.3, (-0.7 + k * 0.1, 0.02, 0.32), r, mat, along_y=True))
    mound = S.sphere('mound', 0.78, (0.0, 0.05, 0.3), mat['earth'], r, scale=(1.0, 0.86, 0.32), seg=24)
    lumps = mound.modifiers.new('lumps', 'DISPLACE')
    import bpy
    tex = bpy.data.textures.new('mound_tex', 'CLOUDS')
    tex.noise_scale = 0.2
    lumps.texture, lumps.strength = tex, 0.05
    parts.append(mound)
    for k, (x, y) in enumerate([(-0.45, -0.25), (-0.5, 0.2), (-0.3, 0.42)]):
        K.sack(f'mound_bag{k}', (x, y, 0.5 - abs(x) * 0.25), rnd.uniform(0, 3), mat['burlap'], r, rnd)
    for k in range(5):
        parts.append(S.sphere(f'stone{k}', rnd.uniform(0.025, 0.045), (rnd.uniform(-0.6, -0.2), rnd.uniform(-0.4, 0.4),
                              0.5), mat['rock'], r, scale=(1.2, 1.0, 0.6), seg=8))
    parts.append(S.cyl('stove', 0.024, 0.34, (0.32, 0.3, 0.58), mat['metal'], r, verts=10))
    parts.append(S.cyl('stove_cap', 0.045, 0.02, (0.32, 0.3, 0.76), mat['metal'], r, verts=10))
    _bags('front_w', r, mat, rnd, _row(-0.82, -0.3, -0.78), courses=3)
    _bags('front_e', r, mat, rnd, _row(0.3, 0.82, -0.78), courses=3)
    return parts


def dugout_net(r, mat, rnd, damaged):
    for k in range(7):
        S.sphere(f'fold{k}', 0.085, (-0.2 + rnd.uniform(-0.02, 0.02), -0.66 + k * 0.22, 0.5 - abs(k - 3) * 0.045),
                 mat['fold'], r, scale=(0.9, 1.5, 0.75), seg=12)
    N.net('net', r, (-0.3, -0.92, 0.98, 0.92), rnd, iters=24, tufts=2800, holes=_burnt(rnd, damaged))


def pillbox(r, mat, rnd):
    parts = [S.cyl('body', 0.7, 0.42, (0, 0.05, 0.21), mat['conc'], r, verts=6, bevel=0.02, r2=0.64),
             S.cyl('roof', 0.68, 0.07, (0, 0.05, 0.455), mat['conc'], r, verts=6, bevel=0.015),
             S.cyl('ring', 0.69, 0.025, (0, 0.05, 0.42), mat['metal'], r, verts=6, bevel=0.0)]
    parts.append(S.box('slit', (0.46, 0.04, 0.06), (0, -0.545, 0.28), mat['dark'], r, bevel=0.0))
    shutter = S.box('shutter', (0.52, 0.018, 0.11), (0, -0.585, 0.36), mat['paint'], r, bevel=0.004, rot=(0.55, 0, 0))
    parts.append(shutter)
    for k in range(7):
        S.sphere(f'rivet{k}', 0.007, (-0.22 + k * 0.073, -0.6, 0.39), mat['metal'], r, seg=6)
    parts.append(S.cyl('aerial', 0.006, 0.7, (-0.36, 0.32, 0.82), mat['metal'], r, verts=6, bevel=0.0))
    parts.append(S.box('aerial_base', (0.07, 0.07, 0.05), (-0.36, 0.32, 0.5), mat['metal'], r, bevel=0.006))
    spots = [(0.8 * math.cos(a), 0.05 + 0.8 * math.sin(a), a + math.pi / 2)
             for a in (math.radians(d) for d in range(205, 345, 23))]
    _bags('foot', r, mat, rnd, spots)
    return parts


def pillbox_net(r, mat, rnd, damaged):
    for k in range(5):
        S.sphere(f'bunch{k}', 0.1, (-0.4 + k * 0.2, 0.12 + rnd.uniform(-0.04, 0.04), 0.52), mat['fold'], r,
                 scale=(1.3, 0.9, 0.7), seg=12)
    N.net('net', r, (-0.82, 0.04, 0.82, 1.02), rnd, iters=26, tufts=2200, holes=_burnt(rnd, damaged))


def _burnt(rnd, damaged):
    return [(rnd.uniform(-0.5, 0.6), rnd.uniform(-0.4, 0.6), rnd.uniform(0.08, 0.14)) for _ in range(3)] if damaged else []


TYPES = [(dome, dome_net), (casemate, casemate_net), (dugout, dugout_net), (pillbox, pillbox_net)]


def _materials():
    mat = B.materials()
    mat.update({
        'burlap': K.burlap(), 'dark': M.plain('b_slit', (0.015, 0.015, 0.015)),
        'scar': M.plain('b_scar', (0.12, 0.11, 0.1), rough=1.0, noise=0.4),
        'wood': M.plain('b_pole', (0.3, 0.22, 0.13), rough=0.85, noise=0.3),
        'log': M.plain('b_log', (0.27, 0.19, 0.11), rough=0.95, noise=0.45),
        'earth': M.plain('b_earth', (0.42, 0.3, 0.18), rough=1.0, noise=0.35),
        'rock': M.plain('b_rock', (0.5, 0.42, 0.32), rough=0.9, noise=0.3),
        'fold': N.cloth_mat(N.DESERT),
    })
    return mat


def _item(look, damaged):
    def run():
        r = S.root('bunker')
        M.set_reference(r)
        mat = _materials()
        body, cover = TYPES[look]
        parts = body(r, mat, random.Random(182 + look * 17))
        cover(r, mat, random.Random(183 + look * 29), damaged)
        if damaged:
            B.damage(r, parts, SIZE, mat, seed=7 + look, height=HEIGHT)
        return (0.0, 0.0, HEIGHT * 0.4), SIZE + HEIGHT * 0.9 + 0.4
    return run


def _name(look, damaged):
    return ('damaged' if damaged else 'done') + (f'_v{look}' if look else '')


SHEETS = [{'name': 'bunker_facing', 'items': [(_name(v, d), _item(v, d)) for v in range(4) for d in (False, True)]}]
