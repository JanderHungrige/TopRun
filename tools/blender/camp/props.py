"""What stands in the camp (doc 220): the map table with its lamp and folding chairs, the ribbon board, the field kitchen
and the open-air cinema. Metres; each piece builds round its holder, standing on z = 0, its front to -y."""
import math

import numpy as np

import cloth
from kit import camp as K
from kit import shapes as S

R90 = math.radians(90)
KIT = 3.4  # metres to one cell of the RTS kit's models


def put(parent, loc, turn=0.0, s=1.0):
    return K.holder(parent, loc, math.radians(turn), s)


def panel(name, w, h, mat, parent, loc=(0, 0, 0), rot=(0, 0, 0), bow=0.0):
    """A sheet with a picture on it, standing upright and facing -y; `bow` lets it belly back like cloth."""
    u, v = np.meshgrid(np.linspace(0, 1, 25), np.linspace(0, 1, 15))
    y = bow * np.sin(u * math.pi) * np.sin(v * math.pi)
    obj = cloth.sheet(name, np.stack([(u - 0.5) * w, y, (v - 0.5) * h], -1), mat, parent)
    uv = obj.data.uv_layers.new(name='UVMap')
    for loop in obj.data.loops:
        co = obj.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = (co.x / w + 0.5, co.z / h + 0.5)
    obj.location, obj.rotation_euler = loc, rot
    return obj


def chair(o, m, cloth_mat):
    """A folding camp chair: crossed legs, a canvas seat and back."""
    for sx in (-0.24, 0.24):
        S.box('leg', (0.035, 0.75, 0.035), (sx, 0, 0.24), m['wood'], o, bevel=0.0, rot=(0.72, 0, 0))
        S.box('leg', (0.035, 0.75, 0.035), (sx * 0.9, 0, 0.24), m['wood'], o, bevel=0.0, rot=(-0.72, 0, 0))
        S.box('back_post', (0.035, 0.035, 0.6), (sx, 0.27, 0.72), m['wood'], o, bevel=0.0, rot=(-0.2, 0, 0))
    u, v = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(-1, 1, 9))
    cloth.sheet('seat', np.stack([u * 0.24, v * 0.26, 0.47 - 0.07 * (1 - u ** 2)], -1), cloth_mat, o, 0.015)
    cloth.sheet('back', np.stack([u * 0.24, 0.3 + 0.05 * (1 - u ** 2) + v * 0.035, 0.85 + v * 0.14], -1), cloth_mat, o, 0.015)


def _markers(o, m, rnd):
    """Little wooden blocks for the units, two colours, and a pencil line of string between them."""
    for k in range(13):
        own = k % 2 == 0
        x, y = rnd.uniform(-0.9, 0.9), rnd.uniform(-0.42, 0.42)
        S.box('marker', (0.07, 0.05, 0.05 if own else 0.08), (x, y, 0.945), m['blue_block' if own else 'red_block'], o, bevel=0.006, rot=(0, 0, rnd.uniform(0, 3)))


def map_table(o, m, map_mat, rnd):
    """A plank table on trestles, the map weighed down at its corners, mugs, a lantern, field glasses."""
    for k in range(6):
        S.box('plank', (2.6, 0.215, 0.05), (rnd.uniform(-0.03, 0.03), -0.56 + k * 0.224, 0.87), m['wood'], o, bevel=0.008, rot=(0, 0, rnd.uniform(-0.006, 0.006)))
    for sx in (-0.95, 0.95):
        for sy in (-1, 1):
            S.box('trestle', (0.07, 0.06, 0.98), (sx, sy * 0.36, 0.42), m['wood'], o, bevel=0.006, rot=(sy * 0.32, 0, 0))
        S.box('trestle_bar', (0.06, 0.74, 0.06), (sx, 0, 0.3), m['wood'], o, bevel=0.004)
        S.box('trestle_top', (0.08, 1.2, 0.07), (sx, 0, 0.81), m['wood'], o, bevel=0.004)
    S.box('stretcher', (1.95, 0.05, 0.07), (0, 0, 0.42), m['wood'], o, bevel=0.004)
    panel('map', 2.1, 1.08, map_mat, o, (-0.08, 0, 0.905), (-R90, 0, 0.03))
    _markers(o, m, rnd)
    for x, y in ((1.12, 0.35), (-1.12, -0.42)):
        S.cyl('mug', 0.05, 0.1, (x, y, 0.95), m['enamel'], o, verts=14, bevel=0.004)
    S.cyl('roll', 0.045, 0.75, (1.12, -0.1, 0.94), m['paper'], o, rot=(R90, 0, 0.12), verts=12, bevel=0.0)
    S.cyl('roll', 0.04, 0.6, (1.2, -0.05, 0.935), m['cloth'], o, rot=(R90, 0, 0.3), verts=12, bevel=0.0)
    for sx in (-1, 1):
        S.cyl('glasses', 0.04, 0.17, (-1.12 + sx * 0.05, 0.3, 0.94), m['black'], o, rot=(R90, 0, 0.4), verts=12, r2=0.03)
    S.box('radio', (0.42, 0.24, 0.32), (0.95, 0.66, 1.06), m['olive'], o, bevel=0.015, rot=(0, 0, -0.15))


def lamp(o, m, z, hang):
    """A tin-shaded lamp on a cable."""
    S.pipe('cable', [(0.02, 0, z + hang), (0, 0, z + hang / 2), (0, 0, z + 0.1)], 0.012, m['black'], o)
    S.cyl('shade', 0.3, 0.2, (0, 0, z), m['shade'], o, verts=24, r2=0.06, bevel=0.0)
    S.sphere('bulb', 0.07, (0, 0, z - 0.1), m['bulb'], o, seg=12)


def ribbon_board(o, m, rnd):
    """The board on two posts under a little roof: rows of ribbons, each with its medal, a few places still free."""
    for sx in (-0.72, 0.72):
        S.box('post', (0.09, 0.09, 2.4), (sx, 0.03, 1.2), m['wood'], o, bevel=0.008, rot=(0, sx * 0.02, 0))
    S.box('board', (1.4, 0.05, 1.0), (0, 0, 1.72), m['felt'], o, bevel=0.0)
    for z, h in ((2.24, 0.08), (1.2, 0.08)):
        S.box('frame', (1.56, 0.08, h), (0, -0.01, z), m['plank'], o, bevel=0.008)
    for sx in (-1, 1):
        S.box('frame', (0.08, 0.08, 1.1), (sx * 0.72, -0.01, 1.72), m['plank'], o, bevel=0.008)
    S.box('eave', (1.8, 0.5, 0.05), (0, -0.08, 2.44), m['plank'], o, bevel=0.006, rot=(0.28, 0, 0))
    colours = ('r_red', 'r_blue', 'r_gold', 'r_white', 'r_green')
    for row in range(3):
        for k in range(6):
            if row == 2 and k > 2:
                continue
            x, z = -0.55 + k * 0.22, 2.02 - row * 0.32
            a, b = rnd.sample(colours, 2)
            S.box('ribbon', (0.13, 0.02, 0.13), (x, -0.035, z), m[a], o, bevel=0.0)
            S.box('stripe', (0.045, 0.024, 0.13), (x, -0.036, z), m[b], o, bevel=0.0)
            S.cyl('medal', 0.045, 0.02, (x, -0.04, z - 0.115), m['brass'], o, rot=(R90, 0, 0), verts=12, bevel=0.0)


def kitchen(o, m, k, fly, rnd):
    """The field kitchen under its fly: a range with the soup pot and a stovepipe, a table, sacks, cans, the kettle."""
    u, v = np.meshgrid(np.linspace(0, 1, 21), np.linspace(0, 1, 15))
    z = 2.55 - 0.35 * v - 0.14 * np.sin(u * math.pi) * np.sin(v * math.pi) + 0.03 * np.sin(u * 14 + v * 3)
    cloth.sheet('fly', np.stack([(u - 0.5) * 3.7, 1.25 - v * 2.5, z], -1), fly, o)
    for sx in (-1.75, 1.75):
        for y, h in ((1.2, 2.55), (-1.2, 2.2)):
            S.cyl('fly_pole', 0.035, h, (sx, y, h / 2), m['wood'], o, verts=8, bevel=0.0)
        S.pipe('fly_rope', [(sx, -1.2, 2.2), (sx * 1.3, -2.2, 0.0)], 0.011, m['rope'], o)
    S.box('range', (1.15, 0.65, 0.62), (-0.55, 0.1, 0.52), m['iron'], o, bevel=0.03)
    S.box('range_door', (0.36, 0.03, 0.24), (-0.75, -0.24, 0.48), m['fire'], o, bevel=0.0)
    for sx in (-1.0, -0.1):
        S.box('range_leg', (0.07, 0.5, 0.22), (sx, 0.1, 0.11), m['iron'], o, bevel=0.0)
    S.pipe('stovepipe', [(-0.98, 0.3, 0.8), (-0.98, 0.3, 2.2), (-1.0, 0.36, 3.15)], 0.075, m['iron'], o)
    S.cyl('pot', 0.3, 0.42, (-0.42, 0.08, 1.04), m['steel'], o, verts=24, r2=0.32, bevel=0.015)
    S.cyl('soup', 0.29, 0.02, (-0.42, 0.08, 1.225), m['soup'], o, verts=24, bevel=0.0)
    S.cyl('ladle', 0.014, 0.6, (-0.3, 0.02, 1.42), m['steel'], o, rot=(0.3, 0.35, 0), verts=6, bevel=0.0)
    S.sphere('kettle', 0.15, (-0.95, 0.0, 0.95), m['enamel'], o, scale=(1, 1, 0.85))
    S.box('counter', (1.35, 0.6, 0.05), (0.95, 0.0, 0.84), m['plank'], o, bevel=0.008)
    for sx in (0.4, 1.5):
        for sy in (-0.22, 0.22):
            S.box('counter_leg', (0.06, 0.06, 0.82), (sx, sy, 0.41), m['wood'], o, bevel=0.0)
    for i in range(5):
        S.cyl('bowl', 0.1, 0.06, (0.5 + i * 0.2, rnd.uniform(-0.15, 0.1), 0.9), m['enamel'], o, verts=14, r2=0.13, bevel=0.0)
    S.box('bread', (0.34, 0.16, 0.13), (1.42, 0.12, 0.93), m['crust'], o, bevel=0.05)
    K.put(o, k, K.sacks, 1.15, 0.55, 0.3, 2.6)
    K.put(o, k, K.jerrycans, 0.7, -0.62, 0.2, 2.6, n=3)
    K.put(o, k, K.crates, -1.35, -0.75, 0.25, 2.4, n=3)


def cinema(o, m, k, film, rnd):
    """The open-air cinema: a sheet laced into a pole frame, benches of planks on crates, the projector on its box."""
    w, h, low = 5.2, 2.95, 1.45
    for sx in (-1, 1):
        S.cyl('mast', 0.075, low + h + 0.7, (sx * (w / 2 + 0.28), 0.05, (low + h + 0.7) / 2), m['wood'], o, verts=9, bevel=0.0, rot=(0, sx * 0.012, 0))
        S.pipe('stay', [(sx * (w / 2 + 0.28), 0.05, low + h + 0.5), (sx * (w / 2 + 2.1), 0.9, 0)], 0.014, m['rope'], o)
    for z in (low - 0.16, low + h + 0.16):
        S.cyl('spar', 0.055, w + 0.9, (0, 0.05, z), m['wood'], o, rot=(0, R90, 0), verts=8, bevel=0.0)
    panel('sheet', w + 0.3, h + 0.2, m['sheet'], o, (0, 0.03, low + h / 2), bow=0.12)
    panel('film', w - 0.1, (w - 0.1) * 9 / 16, film, o, (0, -0.02, low + h / 2), bow=0.12)
    for i in range(9):
        x = (i / 8 - 0.5) * w
        for z in (low - 0.08, low + h + 0.1):
            S.cyl('lace', 0.013, 0.2, (x, 0.0, z), m['rope'], o, verts=5, bevel=0.0)
    for row, y in enumerate((-2.6, -3.8)):
        for sx in (-1, 1):
            c = put(o, (sx * 1.25 + rnd.uniform(-0.1, 0.1), y, 0), rnd.uniform(-5, 5))
            S.box('bench', (2.0, 0.32, 0.055), (0, 0, 0.47), m['plank'], c, bevel=0.006)
            for bx in (-0.75, 0.75):
                S.box('bench_box', (0.34, 0.3, 0.44), (bx, 0, 0.22), m['olive' if (row + (bx > 0)) % 2 else 'wood'], c, bevel=0.015)
    p = put(o, (0.15, -5.3, 0), 6)
    S.box('stand', (0.6, 0.55, 0.85), (0, 0, 0.42), m['olive'], p, bevel=0.02)
    S.box('projector', (0.24, 0.46, 0.3), (0, 0, 1.02), m['iron'], p, bevel=0.02)
    for y in (-0.16, 0.2):
        S.cyl('reel', 0.19, 0.05, (0.02, y, 1.33), m['steel'], p, rot=(0, R90, 0), verts=20, bevel=0.0)
    S.cyl('lens', 0.05, 0.16, (0, 0.3, 1.04), m['black'], p, rot=(R90, 0, 0), verts=12, bevel=0.0)


def bulbs(name, a, b, m, parent, sag=0.5, every=0.75):
    """A string of small bulbs between two points."""
    a, b = np.array(a, dtype=float), np.array(b, dtype=float)
    n = max(4, int(np.linalg.norm(b - a) / every))
    pts = [a + (b - a) * t - np.array([0, 0, sag * 4 * t * (1 - t)]) for t in np.linspace(0, 1, n + 1)]
    S.pipe(name, [tuple(p) for p in pts], 0.009, m['black'], parent)
    for p in pts[1:-1]:
        S.sphere('bulb_small', 0.055, (p[0], p[1], p[2] - 0.08), m['bulb'], parent, seg=8)


def pictures(root):
    """Where the game's own pictures come from: the welcome reel on the screen, the Dunes map on the table."""
    return {'film': f'{root}/src/assets/rts/reels/welcomea.png', 'map': f'{root}/src/assets/rts/terrain/dunes.webp'}
