"""Camp Confidence as a real scene (doc 265): world 3's field base on an abandoned farm in the steppe. Rendered without its
sky; the sky and the pixels are dev/pixel-plate.py's work.

  blender --background --factory-startup --python tools/blender/camp/steppe_scene.py -- <day|evening|night> OUT.png
      [--samples N] [--scale PERCENT] [--coarse]

Beside OUT.png it writes OUT.json: where the things the game needs to know lie in the picture."""
import argparse
import json
import os
import random
import sys

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'rts')]

import camp_scene as CS  # noqa: E402
import chart  # noqa: E402
import cloth  # noqa: E402
import ground as G  # noqa: E402
import light  # noqa: E402
import mats  # noqa: E402
import people  # noqa: E402
import props as P  # noqa: E402
import steppe_farm as FARM  # noqa: E402
import steppe_land as LAND  # noqa: E402
from kit import camp as K  # noqa: E402
from kit import camp_life as L  # noqa: E402
from kit import crew as C  # noqa: E402
from kit import figure as F  # noqa: E402
from kit import materials as M  # noqa: E402
from kit import scene as SC  # noqa: E402

LOOKS = {  # late autumn: a low sun without warmth
    'day': {'sun': ((1.0, 0.93, 0.82), 4.2, 26, 256), 'sky': ((0.54, 0.6, 0.7), 1.1), 'lamps': 0.0, 'bulb': 0.5, 'film': 0.3,
            'haze': ((0.5, 0.52, 0.52), 360.0, 0.72), 'exposure': 0.3},
    'evening': {'sun': ((1.0, 0.46, 0.2), 4.6, 8, 292), 'sky': ((0.4, 0.38, 0.6), 0.4), 'lamps': 0.45, 'bulb': 9.0, 'film': 0.45,
                'haze': ((0.24, 0.15, 0.16), 380.0, 0.85), 'exposure': 0.42},
    'night': {'sun': ((0.4, 0.55, 1.0), 0.75, 38, 325), 'sky': ((0.09, 0.15, 0.36), 0.17), 'lamps': 0.7, 'bulb': 14.0, 'film': 0.55,
              'haze': ((0.018, 0.028, 0.06), 320.0, 0.85), 'exposure': 0.5},
}
TENTS = [  # x, y, turn (0 = door to the camera), width, length, wall, ridge, colour, patches
    (-10.8, 15.2, 46, 4.4, 6.4, 1.5, 3.0, 'dun', 4), (-7.6, 28.0, 24, 4.4, 5.6, 1.4, 2.9, 'grey', 3), (11.0, 28.4, -28, 5.2, 7.6, 1.7, 3.5, 'dun', 5),
    (8.6, 45.0, -10, 4.4, 5.6, 1.4, 2.9, 'olive', 2), (-19.4, 21.8, 52, 4.4, 5.6, 1.4, 2.9, 'olive', 3), (17.0, 47.0, -24, 4.4, 5.6, 1.4, 2.9, 'grey', 2),
]
PIECES = [  # piece, x, y, turn, scale, options
    (L.fire, -2.0, 14.2, 0.3, 1.2, {}), (K.crates, -7.2, 13.4, 0.4, 1.0, {'n': 4}), (K.drums, 6.6, 17.4, 0.0, 1.0, {'n': 3}), (K.tyres, 1.9, 19.6, 0.3, 1.0, {'n': 4}),
    (L.tools, 5.6, 16.0, 0.5, 1.0, {}), (L.scrap, 5.6, 20.4, 0.4, 1.2, {}), (K.water_butt, -9.0, 30.2, 0.2, 1.1, {}), (K.tarp_load, 8.4, 24.8, -0.2, 1.2, {}),
    (L.barrow, -3.6, 26.0, 2.2, 1.1, {}), (K.pallet, 10.4, 13.6, 0.4, 1.1, {}), (K.sacks, 10.6, 14.0, 0.4, 1.0, {}), (K.cable_drum, 14.6, 25.4, 0.8, 1.0, {'lying': True}),
    (K.crates, 14.2, 31.0, -0.3, 1.1, {'n': 5}), (L.washing, -5.4, 32.6, 0.2, 1.4, {}), (L.timber, -13.0, 25.4, 0.6, 1.2, {}), (K.planks, 2.4, 25.0, 0.1, 1.1, {}),
    (K.container, 15.4, 38.0, 0.5, 1.5, {}), (K.jerrycans, 6.3, 10.4, 0.2, 0.9, {'n': 4}), (K.crate_open, -1.0, 9.9, 0.5, 0.9, {}), (K.crates, -6.4, 8.8, 0.2, 0.95, {'n': 3}), (L.ladder, -9.6, 27.0, 0.0, 1.4, {}),
]
CREW = [  # x, y, turn (0 = back to the camera), pose, metres above the ground: fewer than anywhere before, out of the wind
    (-3.9, 9.0, 170, people.LEAN, 0), (7.4, 11.6, 14, people.STIR, 0), (2.4, 16.8, -30, people.LEAN, 0), (-1.2, 15.6, 158, C.SEATED, -0.34), (-3.2, 13.0, 40, C.SEATED, -0.34),
    (18.7, 32.2, 172, people.STAND, 7.6), (1.6, 23.6, 12, F.walk(1), 0),
]
NET = {'rect': (-9.6, 5.4, -1.3, 12.0), 'leaves': 4600,
       'poles': [(-5.2, 6.2, 4.5), (-1.75, 7.0, 4.55), (-7.4, 11.0, 4.5), (-3.3, 11.6, 4.8)],
       'ties': [(-1.3, 5.6, 4.1, 0.1), (-1.3, 9.6, 4.3, 0.1), (-3.4, 5.4, 4.2, 0.1), (-9.6, 5.4, 3.0, 0.1), (-9.6, 9.0, 3.3, 0.1), (-9.6, 12.0, 2.6, 0.1), (-5.4, 12.0, 4.4, 0.1), (-1.5, 12.0, 4.5, 0.1)]}
OVER_TANK = {'rect': (9.0, 18.0, 17.6, 25.0), 'leaves': 2600,
             'poles': [(10.2, 19.0, 3.8), (15.0, 19.4, 3.7), (12.6, 23.0, 3.4)],
             'ties': [(9.0, 18.0, 3.1, 0.1), (9.0, 21.6, 1.4, 0.1), (12.6, 18.0, 3.2, 0.1), (17.6, 18.0, 1.6, 0.1), (17.6, 21.6, 0.3, 0.1), (17.6, 25.0, 0.2, 0.1), (9.2, 25.0, 0.3, 0.1), (13.0, 25.0, 0.3, 0.1)]}
DRY = ((0.09, 0.07, 0.045), (0.34, 0.29, 0.18), (0.42, 0.37, 0.26), (0.2, 0.19, 0.1), (0.13, 0.11, 0.07))


def cloths():
    return {'dun': mats.canvas('canvas_dun', (0.35, 0.29, 0.18)), 'olive': mats.canvas('canvas_olive', (0.16, 0.17, 0.09)), 'grey': mats.canvas('canvas_grey', (0.3, 0.29, 0.25)),
            'sand': mats.canvas('canvas_sand', (0.52, 0.38, 0.21)), 'jungle': mats.canvas('canvas_jungle', (0.09, 0.13, 0.06))}


def tents(m, c, look, rnd):
    lamps = LOOKS[look]['lamps']
    for n, (x, y, turn, w, l, wall, ridge, colour, much) in enumerate(TENTS):
        o = P.put(None, (x, y, float(G.height(x, y))), turn)
        cloth.tent(o, m, c[colour], w, l, wall, ridge, seed=n + 21, bays=3 if l > 7 else 2)
        FARM.patch(o, rnd, w, l, wall, ridge, [c[k] for k in rnd.choices([k for k in c if k != colour], k=much)])
        if lamps and n not in (3, 5):
            light.point((0, 0.2, 1.7), 95 * lamps * (l / 6), parent=o)


def foreground(m, k, c, film, paper, look, rnd):
    b = LOOKS[look]
    CS._stand(P.map_table, -3.35, 7.5, 7, m, paper, rnd)
    for x, y, turn in ((-5.1, 7.0, -92), (-2.7, 9.3, 190)):
        CS._stand(P.chair, x, y, turn, m, c['olive'])
    CS._stand(P.ribbon_board, 3.75, 8.1, -18, m, rnd)
    CS._stand(P.kitchen, 7.9, 12.6, -28, m, k, c['grey'], rnd)
    P.lamp(P.put(None, (-3.35, 7.4, 0)), m, 2.75, 1.3)
    screen = CS._stand(P.cinema, -2.5, 21.6, 6, m, k, film, rnd)
    FARM.torn_sheet(screen, m, (c['dun'], c['olive']), rnd)
    if b['lamps']:
        light.point((-3.35, 7.4, 2.55), 150 * b['lamps'], size=0.08)
        light.point((7.6, 11.8, 1.0), 45 * b['lamps'], (1.0, 0.36, 0.08), 0.2)
        light.point((7.9, 12.2, 2.2), 40 * b['lamps'])
        light.point((-2.0, 14.2, 0.7), 120 * b['lamps'], (1.0, 0.4, 0.1), 0.25)
        light.point((-2.3, 19.6, 2.6), 40 * b['lamps'], (0.9, 0.85, 0.75), 1.2)
        light.point((19.0, 32.0, 9.6), 40 * b['lamps'])
        light.point((3.6, 7.55, 2.32), 9 * b['lamps'], size=0.05)


def nets(m, rnd, coarse):
    pair = (mats.net_cloth(DRY), mats.scrim(DRY))
    for name, n in (('great', NET), ('tank', OVER_TANK)):
        pins = [(x, y, h, 0.75) for x, y, h in n['poles']] + n['ties']
        cloth.net(name, None, n['rect'], pins, pair, rnd, int(n['leaves'] * (0.5 if coarse else 1)), bite=1.1)
        for x, y, h in n['poles']:
            P.S.cyl('net_pole', 0.055, h, (x, y, float(G.height(x, y)) + h / 2), m['wood'], None, verts=9, bevel=0.0, rot=(0.02, 0.03, 0))
        for x, y, h, _r in n['ties']:
            out = P.np.sign([x - (n['rect'][0] + n['rect'][2]) / 2, y - (n['rect'][1] + n['rect'][3]) / 2]) * h * 0.45
            if y > 6 and h > 1 and not (y > 9 and x > -2 and x < 0):
                P.S.pipe('net_rope', [(x, y, h), (x + out[0], y + out[1], 0)], 0.013, m['rope'], None)


def life(k):
    for n, (piece, x, y, turn, s, options) in enumerate(PIECES):
        K.put(None, k, piece, x, y, turn, 3.1 * s, float(G.height(x, y)), seed=n + 40, **options)


def crew():
    suits = {'crew_armour': mats.flat('vest', (0.21, 0.19, 0.13), noise=0.3), 'crew_cloth': mats.flat('fatigues', (0.5, 0.45, 0.33), noise=0.35)}
    for n, (x, y, turn, pose, up) in enumerate(CREW):
        parts = C.soldier(None, f'crew{n}', (0, 0, 0), pose)
        for slot in (slot for o in parts for slot in o.material_slots):
            slot.material = suits.get(slot.material.name.split('.')[0], slot.material)
        root = parts[0]
        while root.parent is not None:
            root = root.parent
        people._place(root, x, y, turn, z=up)
        M.set_reference(None)


def marks(cam, spots):
    """The picture's points of interest in the game's 1280 × 720 units."""
    out = {}
    for name, p in spots.items():
        v = world_to_camera_view(bpy.context.scene, cam, Vector(p))
        out[name] = [round(v.x * 1280), round((1 - v.y) * 720)]
    return out


def spots():
    """Where grass is left in the camp: (x, y, reach, how many)."""
    out = [(x, y, 0.4, 5) for n in (NET, OVER_TANK) for x, y, _h in n['poles']] + [(x + 1.2, y + 0.3, 1.5, 9) for x, y, *_ in FARM.GATES]
    for x, y, turn, w, l, *_ in TENTS:
        c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
        for side in (-1, 1):
            for k in (-0.4, -0.13, 0.13, 0.4):
                u, v = side * (w / 2 + 0.35), k * l
                out.append((x + u * c - v * s, y + u * s + v * c, 0.45, 4))
    return out + [(3.05, 8.3, 0.4, 5), (4.45, 7.9, 0.45, 6), (5.4, 5.4, 0.8, 9), (-1.6, 5.0, 0.6, 7), (6.6, 7.4, 1.1, 12), (-7.0, 7.2, 1.2, 9), (0.0, 17.5, 0.9, 6), (5.0, 13.0, 0.9, 8), (-9.0, 11.0, 1.0, 9)]


def build(a, rnd):
    m, k, pics = CS.paints(a.look), K.materials(), P.pictures(REPO)
    LAND.land(a.coarse)
    c = cloths()
    FARM.buildings()
    wheel = FARM.windwheel(m, 5.4, 33.0, 9.6)
    FARM.gates(rnd)
    tents(m, c, a.look, rnd)
    paper = mats.picture('chart', chart.image(shift=41.0, second=True))
    film = f'{REPO}/src/assets/rts/reels/steppewa.png'
    foreground(m, k, c, mats.picture('film', film if os.path.exists(film) else pics['film'], LOOKS[a.look]['film']), paper, a.look, rnd)
    aerial = FARM.nest(m, k, rnd)
    FARM.vehicles(m, rnd)
    nets(m, rnd, a.coarse)
    life(k)
    crew()
    LAND.poplars(rnd)
    LAND.poles(m, rnd)
    LAND.grass(rnd, 2600 if a.coarse else 9000, [(x, y, w * 0.72) for x, y, _t, w, *_ in TENTS] + [(-3.35, 7.6, 3.6), (7.9, 12.6, 2.6), (3.75, 8.1, 1.0), (-2.5, 20.6, 3.4), (3.7, 18.2, 2.0)])
    LAND.tufts(rnd, spots())
    LAND.puddles()
    LAND.mane(rnd)
    return {'lamp': (-3.35, 7.4, 2.75), 'beacon': aerial, 'map': (-3.35, 7.5, 0.9), 'board': (3.75, 8.1, 1.75), 'screen': (-2.5, 21.6, 2.9), 'wheel': (wheel[0], wheel[1] - 0.7, wheel[2]),
            'stove': (8.8, 13.3, 3.15), 'fire': (-2.0, 14.2, 0.6)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('look', choices=LOOKS)
    ap.add_argument('out')
    ap.add_argument('--samples', type=int, default=160)
    ap.add_argument('--scale', type=int, default=100)
    ap.add_argument('--coarse', action='store_true')
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:])
    scene = SC.reset()
    SC.setup_render(scene, 1280, 720, a.samples)
    scene.cycles.transparent_max_bounces = 24
    light.LOOKS = LOOKS
    light.setup(a.look)
    light.haze(a.look)
    spots = build(a, random.Random(11))
    cam = CS.camera(a.scale)
    scene.render.filepath = os.path.abspath(a.out)
    bpy.ops.render.render(write_still=True)
    with open(os.path.splitext(a.out)[0] + '.json', 'w') as f:
        json.dump(marks(cam, spots), f, indent=1)


if __name__ == '__main__':
    main()
