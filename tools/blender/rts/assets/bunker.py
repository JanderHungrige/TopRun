"""The bunker (docs 149, 182, 255) in four types, each 2 × 2 under a camo net that hangs half over it (kit/nets.py). We
stand behind our own bunkers: the firing slit looks away from the camera (north), the way in is at the back, between
walls of sacks with the stores beside it, and a machine gun looks out of the right side:
  v0 dome      the squat concrete dome, a cast porch with a steel door; the net over its west half;
  v1 casemate  angular cast concrete, a double door under a heavy lintel; the net a canopy on two poles over the front;
  v2 dugout    log walls, a log roof under a mound of earth, a timbered way in with a blanket; the net over the west half;
  v3 pillbox   six-sided concrete, a steel door ajar with the lamp on, an aerial; the net bunched on the roof, hanging north.
Frames done / damaged, then done_v1 / damaged_v1 … (the game picks the type by the cell, doc 180)."""
import math
import random

import bpy

from kit import build as B
from kit import camp as C
from kit import materials as M
from kit import nets as N
from kit import sacks as K
from kit import shapes as S
from kit import twin

SET = 'army'
SIZE, HEIGHT = 2, 0.8
R90 = math.radians(90)


def _slab(name, size, loc, m, r, rot=(0.0, 0.0, 0.0), bevel=0.01):
    return S.box(name, size, loc, m, r, bevel=bevel, rot=rot)


def _way_in(r, mat, rnd, y, half=0.3, long=0.34, courses=4):
    """The trodden way to a door at (0, y): a wall of sacks on each side, lower towards its end, boards between them."""
    parts = []
    for s in (-1, 1):
        x = s * half
        parts += K.wall(r, mat['burlap'], rnd, [(x, y), (x + s * 0.02, y - long * 0.55)], courses)
        parts += K.wall(r, mat['burlap'], rnd, [(x + s * 0.02, y - long * 0.4), (x + s * 0.1, y - long)], courses - 2)
    for k in range(4):
        parts.append(_slab(f'board{k}', (half * 1.5, 0.07, 0.018), (rnd.uniform(-0.015, 0.015), y - 0.08 - k * 0.09, 0.012), mat['plank'], r, (0, 0, rnd.uniform(-0.05, 0.05)), 0.003))
    return parts


def _stores(r, mat, rnd, spots):
    """What stands by the door: ('crate' | 'open' | 'can' | 'crates', x, y, turn, size)."""
    kinds = {'crate': C.crate, 'open': C.crate_open, 'can': C.jerrycans, 'crates': C.crates}
    parts = []
    for kind, x, y, turn, size in spots:
        parts += C.put(r, mat, kinds[kind], x, y, turn, size, **({'n': 2} if kind == 'can' else {'n': 3} if kind == 'crates' else {}))
    return parts


def _gun(r, mat, x, y, z, turn=0.35):
    """The machine gun out of the right side: its slit with a hood and the barrel in its jacket, a little ahead of due east."""
    c, s = math.cos(turn), math.sin(turn)
    parts = [_slab('gun_slit', (0.05, 0.36, 0.1), (x, y, z), mat['dark'], r, bevel=0.0), _slab('gun_hood', (0.13, 0.46, 0.03), (x + 0.03, y, z + 0.075), mat['conc'], r)]
    for name, rad, a, b in (('gun_jacket', 0.03, 0.0, 0.2), ('gun_barrel', 0.017, 0.18, 0.36), ('gun_muzzle', 0.026, 0.34, 0.4)):
        mid, long = (a + b) / 2, b - a
        parts.append(S.cyl(name, rad, long, (x + c * mid, y + s * mid, z + 0.005), mat['metal'], r, rot=(0, R90, turn), verts=12, bevel=0.0))
    return parts


def _door(r, mat, y, w=0.3, h=0.36, leaf='paint', ajar=False):
    """A doorway at (0, y) facing the camera: frame, leaf (or the dark and a lamp behind it), a lamp over it."""
    parts = [_slab('door_dark', (w, 0.03, h), (0, y, h / 2), mat['dark'], r, bevel=0.0)]
    for s in (-1, 1):
        parts.append(_slab('door_jamb', (0.05, 0.07, h + 0.04), (s * (w / 2 + 0.02), y - 0.02, h / 2), mat['conc'], r))
    parts.append(_slab('door_lintel', (w + 0.16, 0.1, 0.07), (0, y - 0.03, h + 0.04), mat['conc'], r))
    if ajar:
        parts += [_slab('door_leaf', (0.025, w * 0.9, h - 0.02), (w / 2 - 0.02, y - w * 0.42, h / 2), mat[leaf], r, (0, 0, 0.3), 0.004), S.sphere('door_glow', 0.05, (-0.04, y - 0.01, h * 0.72), mat['lamp'], r, seg=10)]
    else:
        parts += [_slab('door_leaf', (w - 0.02, 0.03, h - 0.02), (0, y - 0.02, h / 2), mat[leaf], r, bevel=0.005), S.cyl('door_wheel', 0.045, 0.02, (0, y - 0.045, h * 0.52), mat['metal'], r, rot=(R90, 0, 0), verts=14, bevel=0.0)]
        parts += [_slab('door_hinge', (0.07, 0.015, 0.025), (-w / 2 + 0.05, y - 0.04, z), mat['metal'], r, bevel=0.0) for z in (h * 0.25, h * 0.78)]
    return parts + [S.sphere('door_lamp', 0.018, (0, y - 0.1, h + 0.05), mat['lamp'], r, seg=8)]


def _front(r, mat, rnd, y):
    """The sacks at the foot of the front, seen only at its ends."""
    return K.wall(r, mat['burlap'], rnd, [(-0.86, y - 0.16), (-0.7, y), (0.7, y), (0.86, y - 0.16)], 2)


def dome(r, mat, rnd):
    parts = [S.frustum('body', (1.6, 1.3), (1.38, 1.04), 0.0, 0.42, (0, 0.14, 0), mat['conc'], r, bevel=0.03),
             S.sphere('roof', 0.72, (0, 0.14, 0.42), mat['conc'], r, scale=(1.0, 0.76, 0.28), seg=24)]
    parts += [S.frustum('porch', (0.56, 0.34), (0.5, 0.3), 0.0, 0.46, (0, -0.5, 0), mat['conc'], r, bevel=0.02)] + _door(r, mat, -0.665)
    parts.append(S.cyl('periscope', 0.025, 0.22, (0.3, 0.3, 0.68), mat['metal'], r, verts=8))
    parts.append(S.box('periscope_head', (0.05, 0.07, 0.05), (0.3, 0.33, 0.8), mat['metal'], r, bevel=0.005))
    return parts + _gun(r, mat, 0.74, 0.12, 0.27) + _way_in(r, mat, rnd, -0.68) + _front(r, mat, rnd, 0.9) + _stores(r, mat, rnd, [('crates', 0.66, -0.74, 0.2, 0.72), ('open', -0.62, -0.72, -0.25, 0.8)])


def dome_net(r, mat, rnd, damaged):
    N.net('net', r, (-1.02, -0.28, 0.3, 1.02), rnd, iters=24, tufts=3200, holes=_burnt(rnd, damaged))


def casemate(r, mat, rnd):
    body = [(-0.62, 0.0), (0.62, 0.0), (0.62, 0.32), (0.32, 0.5), (-0.62, 0.5)]  # the roof falls to the front
    parts = [S.prism('body', body, 1.5, (0, 0.08, 0), mat['conc'], r, bevel=0.025)]
    parts += [_slab('lintel', (0.86, 0.2, 0.1), (0, -0.56, 0.45), mat['conc'], r, bevel=0.02)] + _door(r, mat, -0.56, w=0.4, h=0.36)
    parts.append(_slab('door_split', (0.012, 0.05, 0.34), (0, -0.585, 0.17), mat['dark'], r, bevel=0.0))
    for k, (x, z) in enumerate([(-0.6, 0.3), (0.58, 0.16), (0.5, 0.36), (-0.52, 0.1)]):
        parts.append(S.sphere(f'scar{k}', rnd.uniform(0.03, 0.05), (x, -0.545, z), mat['scar'], r, scale=(1.0, 0.25, 0.8), seg=10))
    parts += [S.cyl('vent', 0.045, 0.14, (-0.42, -0.2, 0.56), mat['metal'], r, verts=10), S.cyl('vent_cap', 0.07, 0.025, (-0.42, -0.2, 0.64), mat['metal'], r, verts=12)]
    parts += [_slab('hatch', (0.26, 0.26, 0.04), (0.36, -0.18, 0.52), mat['paint'], r), S.cyl('hatch_wheel', 0.05, 0.02, (0.36, -0.18, 0.55), mat['metal'], r, verts=12, bevel=0.0)]
    return parts + _gun(r, mat, 0.76, 0.06, 0.26, 0.2) + _way_in(r, mat, rnd, -0.6, half=0.4) + _stores(r, mat, rnd, [('open', 0.74, -0.76, 0.3, 0.8), ('crate', -0.76, -0.7, 0.15, 1.0), ('can', -0.72, -0.92, 0.0, 0.8)])


def casemate_net(r, mat, rnd, damaged):
    wood = mat['wood']
    poles = [(-0.7, 0.98, 0.5), (0.7, 0.98, 0.5)]
    pins = []
    for k, (x, y, h) in enumerate(poles):
        N.pole(f'pole{k}', x, y, h, r, wood)
        pins += N.spreader(x, y, h + 0.01, radius=0.06)
    pins += N.rope_line(poles[0], poles[1], sag=0.05)
    N.net('net', r, (-0.9, 0.2, 0.8, 1.06), rnd, pins=pins, iters=260, sag=0.0012, tufts=2000, holes=_burnt(rnd, damaged))


def _log(name, length, loc, r, mat, along_y=False):
    rot = (math.radians(90), 0.0, 0.0) if along_y else (0.0, math.radians(90), 0.0)
    return S.cyl(name, 0.048, length, loc, mat['log'], r, rot=rot, verts=10, bevel=0.0)


def dugout(r, mat, rnd):
    parts = []
    for c, z in enumerate((0.05, 0.14, 0.23, 0.32)):
        for s in (-1, 1):  # the back wall leaves the doorway open
            parts.append(_log(f'back{s}{c}', 0.5, (s * 0.46, -0.52, z), r, mat))
            parts.append(_log(f'side{s}{c}', 1.2, (s * 0.7, 0.06, z), r, mat, along_y=True))
    parts += [_slab('way_dark', (0.42, 0.04, 0.36), (0, -0.46, 0.18), mat['dark'], r, bevel=0.0)]
    parts += [S.cyl('prop', 0.04, 0.4, (s * 0.22, -0.58, 0.2), mat['log'], r, verts=10, bevel=0.0) for s in (-1, 1)] + [_log('way_beam', 0.62, (0, -0.58, 0.42), r, mat)]
    parts += [_slab('blanket', (0.2, 0.025, 0.32), (-0.1, -0.545, 0.21), mat['blanket'], r, (0.05, 0, 0.06), 0.006), S.sphere('way_lamp', 0.022, (0.13, -0.56, 0.32), mat['lamp'], r, seg=8)]
    for k in range(15):
        parts.append(_log(f'roof{k}', 1.26, (-0.7 + k * 0.1, 0.08, 0.41), r, mat, along_y=True))
    mound = S.sphere('mound', 0.78, (0.0, 0.14, 0.38), mat['earth'], r, scale=(1.0, 0.76, 0.32), seg=24)
    lumps = mound.modifiers.new('lumps', 'DISPLACE')
    tex = bpy.data.textures.new('mound_tex', 'CLOUDS')
    tex.noise_scale = 0.2
    lumps.texture, lumps.strength = tex, 0.05
    parts.append(mound)
    for k, (x, y) in enumerate([(0.42, -0.22), (0.52, 0.12), (0.26, -0.34)]):
        parts.append(K.sack(f'mound_bag{k}', (x, y, 0.58 - abs(x) * 0.25), rnd.uniform(0, 3), mat['burlap'], r, rnd))
    for k in range(6):
        parts.append(S.sphere(f'stone{k}', rnd.uniform(0.025, 0.045), (rnd.uniform(0.1, 0.6), rnd.uniform(-0.3, 0.4), 0.57), mat['rock'], r, scale=(1.2, 1.0, 0.6), seg=8))
    parts += [S.cyl('stove', 0.024, 0.34, (0.2, 0.24, 0.68), mat['metal'], r, verts=10), S.cyl('stove_cap', 0.045, 0.02, (0.2, 0.24, 0.86), mat['metal'], r, verts=10)]
    return parts + _gun(r, mat, 0.75, 0.1, 0.24) + _way_in(r, mat, rnd, -0.62, half=0.36, courses=5) + _stores(r, mat, rnd, [('crate', 0.7, -0.76, -0.2, 0.95), ('open', -0.72, -0.76, 0.25, 0.8)])


def dugout_net(r, mat, rnd, damaged):
    for k in range(6):
        S.sphere(f'fold{k}', 0.085, (0.06 + rnd.uniform(-0.02, 0.02), -0.4 + k * 0.22, 0.6 - abs(k - 2.5) * 0.04), mat['fold'], r, scale=(0.9, 1.5, 0.75), seg=12)
    N.net('net', r, (-1.0, -0.42, 0.14, 0.98), rnd, iters=24, tufts=2800, holes=_burnt(rnd, damaged))


def pillbox(r, mat, rnd):
    parts = [S.cyl('body', 0.72, 0.44, (0, 0.1, 0.22), mat['conc'], r, verts=6, bevel=0.02, r2=0.66, rot=(0, 0, math.pi / 6)),
             S.cyl('roof', 0.7, 0.07, (0, 0.1, 0.475), mat['conc'], r, verts=6, bevel=0.015, rot=(0, 0, math.pi / 6)),
             S.cyl('ring', 0.71, 0.025, (0, 0.1, 0.44), mat['metal'], r, verts=6, bevel=0.0, rot=(0, 0, math.pi / 6))]
    parts += _door(r, mat, -0.53, w=0.28, h=0.35, ajar=True)
    for k in range(8):
        parts.append(S.sphere(f'rivet{k}', 0.008, (-0.26 + k * 0.074, -0.525, 0.44), mat['metal'], r, seg=6))
    parts += [S.cyl('aerial', 0.006, 0.7, (0.34, 0.3, 0.84), mat['metal'], r, verts=6, bevel=0.0), _slab('aerial_base', (0.07, 0.07, 0.05), (0.34, 0.3, 0.52), mat['metal'], r)]
    parts += [_slab('hatch', (0.24, 0.24, 0.04), (0.2, -0.08, 0.52), mat['paint'], r), S.cyl('hatch_bar', 0.012, 0.16, (0.2, -0.08, 0.55), mat['metal'], r, rot=(0, R90, 0.4), verts=8, bevel=0.0)]
    return parts + _gun(r, mat, 0.6, 0.06, 0.27, 0.25) + _way_in(r, mat, rnd, -0.6, half=0.32) + _stores(r, mat, rnd, [('crates', -0.68, -0.7, -0.2, 0.72), ('can', 0.62, -0.62, 0.3, 0.85)])


def pillbox_net(r, mat, rnd, damaged):
    for k in range(5):
        S.sphere(f'bunch{k}', 0.1, (-0.44 + k * 0.17, 0.24 + rnd.uniform(-0.04, 0.04), 0.54), mat['fold'], r, scale=(1.3, 0.9, 0.7), seg=12)
    N.net('net', r, (-0.94, 0.16, 0.5, 1.04), rnd, iters=26, tufts=2200, holes=_burnt(rnd, damaged))


def _burnt(rnd, damaged):
    return [(rnd.uniform(-0.5, 0.6), rnd.uniform(-0.4, 0.6), rnd.uniform(0.08, 0.14)) for _ in range(3)] if damaged else []


TYPES = [(dome, dome_net), (casemate, casemate_net), (dugout, dugout_net), (pillbox, pillbox_net)]


def _materials():
    mat = {**C.materials(), **B.materials()}
    mat.update({
        'burlap': K.burlap(), 'dark': M.plain('b_slit', (0.015, 0.015, 0.015)),
        'scar': M.plain('b_scar', (0.12, 0.11, 0.1), rough=1.0, noise=0.4),
        'wood': M.plain('b_pole', (0.3, 0.22, 0.13), rough=0.85, noise=0.3),
        'log': M.plain('b_log', (0.27, 0.19, 0.11), rough=0.95, noise=0.45),
        'earth': M.plain('b_earth', (0.42, 0.3, 0.18), rough=1.0, noise=0.35),
        'rock': M.plain('b_rock', (0.5, 0.42, 0.32), rough=0.9, noise=0.3),
        'fold': N.cloth_mat(N.DESERT), 'blanket': M.plain('b_blanket', (0.3, 0.12, 0.08), rough=0.95, noise=0.3),
        'plank': M.plain('b_plank', (0.45, 0.34, 0.21), rough=0.9, noise=0.4),
    })
    return mat


def _item(look, damaged):
    def run():
        twin.begin(0)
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


SHEETS = [{'name': 'bunker', 'items': [(_name(v, d), _item(v, d)) for v in range(4) for d in (False, True)]}]
