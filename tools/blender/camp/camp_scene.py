"""Camp Promise as a real scene (doc 220): the base of the field base's picture. Rendered without its sky; the sky and
the pixels are dev/pixel-plate.py's work.

  blender --background --factory-startup --python tools/blender/camp/camp_scene.py -- <day|evening|night> OUT.png
      [--samples N] [--scale PERCENT] [--coarse]

Beside OUT.png it writes OUT.json: where the things the game needs to know lie in the picture (chimneys, lamps, ...)."""
import argparse
import json
import math
import os
import random
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'rts')]

import chart  # noqa: E402
import cloth  # noqa: E402
import ground as G  # noqa: E402
import landmarks as LM  # noqa: E402
import life  # noqa: E402
import light  # noqa: E402
import mats  # noqa: E402
import people  # noqa: E402
import props as P  # noqa: E402
from kit import camp as K  # noqa: E402
from kit import scene as SC  # noqa: E402

CAM = (0.0, 0.0, 3.4)
TENTS = [  # x, y, turn (0 = door to the camera), width, length, wall, ridge, colour
    (-11.2, 15.4, 42, 4.4, 6.4, 1.5, 3.1, 'sand'), (-10.6, 23.0, 30, 4.2, 5.6, 1.4, 2.9, 'olive'),
    (-5.4, 38.0, 12, 4.4, 5.6, 1.4, 3.0, 'pale'), (17.6, 26.0, -36, 5.4, 8.6, 1.8, 3.7, 'olive'),
    (6.4, 31.0, -14, 4.4, 5.6, 1.4, 3.0, 'sand'), (12.4, 38.0, -20, 4.4, 5.6, 1.4, 3.0, 'pale'),
    (-18.5, 33.0, 30, 4.4, 5.6, 1.4, 3.0, 'sand'), (1.4, 44.0, 4, 4.4, 5.6, 1.4, 2.9, 'olive'),
    (-15.0, 47.0, 22, 4.4, 5.6, 1.4, 3.0, 'pale'), (-22.5, 45.0, 28, 4.4, 5.6, 1.4, 3.0, 'olive'), (9.5, 49.0, -8, 4.4, 5.6, 1.4, 3.0, 'sand'), (18.5, 52.0, -20, 4.4, 5.6, 1.4, 3.0, 'olive'),
]


def paints(look):
    f, b = mats.flat, light.LOOKS[look]
    return {
        'wood': f('wood', (0.27, 0.16, 0.08), noise=0.5), 'plank': f('plank', (0.44, 0.3, 0.17), noise=0.45), 'rope': f('rope', (0.5, 0.39, 0.23)),
        'black': f('black', (0.03, 0.028, 0.025), 0.6), 'iron': f('iron', (0.07, 0.065, 0.06), 0.55, 0.5), 'steel': f('steel', (0.4, 0.39, 0.37), 0.4, 0.8),
        'olive': f('olive', (0.2, 0.2, 0.09)), 'enamel': f('enamel', (0.17, 0.33, 0.42), 0.35), 'paper': f('paper', (0.72, 0.6, 0.4)), 'cloth': f('cloth', (0.62, 0.56, 0.44)),
        'shade': f('shade', (0.13, 0.17, 0.1), 0.45), 'felt': f('felt', (0.1, 0.13, 0.09)), 'brass': f('brass', (0.75, 0.5, 0.14), 0.35, 0.8), 'crust': f('crust', (0.5, 0.25, 0.08)),
        'soup': f('soup', (0.5, 0.2, 0.05), 0.3), 'sheet': f('sheet', (0.82, 0.77, 0.67), noise=0.1), 'pebble': f('pebble', (0.4, 0.26, 0.15), noise=0.5), 'straw': f('straw', (0.46, 0.35, 0.15), noise=0.4),
        'blue_block': f('blue_block', (0.06, 0.2, 0.42)), 'red_block': f('red_block', (0.55, 0.07, 0.04)),
        'r_red': f('r_red', (0.62, 0.05, 0.04)), 'r_blue': f('r_blue', (0.05, 0.16, 0.5)), 'r_gold': f('r_gold', (0.8, 0.5, 0.07)), 'r_white': f('r_white', (0.8, 0.77, 0.7)), 'r_green': f('r_green', (0.07, 0.3, 0.12)),
        'bulb': mats.glow('bulb', (1.0, 0.66, 0.3), b['bulb']), 'fire': mats.glow('fire', (1.0, 0.32, 0.05), 1.5 + 5 * b['lamps']),
        'window': mats.glow('window', (1.0, 0.5, 0.16), 5.0 * b['lamps']) if b['lamps'] else f('window', (0.05, 0.03, 0.02)),
    }


def tents(m, look, coarse):
    cloths = {'sand': mats.canvas('canvas_sand', (0.56, 0.38, 0.19)), 'olive': mats.canvas('canvas_olive', (0.2, 0.23, 0.1)), 'pale': mats.canvas('canvas_pale', (0.74, 0.63, 0.45))}
    lamps = light.LOOKS[look]['lamps']
    for n, (x, y, turn, w, l, wall, ridge, colour) in enumerate(TENTS):
        o = P.put(None, (x, y, float(G.height(x, y))), turn)
        cloth.tent(o, m, cloths[colour], w, l, wall, ridge, seed=n + 1, bays=3 if l > 7 else 2)
        if lamps and n not in (4, 6, 9):
            light.point((0, 0.2, 1.7), 95 * lamps * (l / 6), parent=o)
    return cloths


def _stand(fn, x, y, turn, *args, **kw):
    """`fn` built on the ground at (x, y)."""
    o = P.put(None, (x, y, float(G.height(x, y))), turn)
    fn(o, *args, **kw)
    return o


def foreground(m, k, cloths, film, paper, look, rnd):
    b = light.LOOKS[look]
    _stand(P.map_table, 3.45, 7.4, -7, m, paper, rnd)
    for x, y, turn in ((5.0, 6.6, 96), (3.75, 9.3, 172)):
        _stand(P.chair, x, y, turn, m, cloths['olive'])
    _stand(P.ribbon_board, -3.1, 8.0, 14, m, rnd)
    _stand(P.kitchen, -6.7, 11.2, 24, m, k, cloths['pale'], rnd)
    P.lamp(P.put(None, (3.4, 7.3, 0)), m, 2.75, 1.25)
    _stand(P.cinema, -0.35, 20.4, 0, m, k, film, rnd)
    if b['lamps']:
        light.point((3.4, 7.3, 2.55), 150 * b['lamps'], size=0.08)
        light.point((-7.1, 10.4, 1.0), 45 * b['lamps'], (1.0, 0.36, 0.08), 0.2)
        light.point((-6.7, 10.8, 2.2), 40 * b['lamps'])
        light.point((-0.35, 18.4, 2.6), 40 * b['lamps'], (0.9, 0.85, 0.75), 1.2)
        light.point((-8.6, 28.6, 8.6), 40 * b['lamps'])
        light.point((-2.95, 7.45, 2.32), 9 * b['lamps'], size=0.05)


GREAT = {'rect': (0.75, 5.3, 10.8, 12.4), 'leaves': 5000,
         'poles': [(1.35, 8.0, 4.7), (5.6, 6.8, 4.75), (3.2, 12.0, 4.4), (7.6, 11.6, 4.6)],
         'ties': [(0.75, 10.4, 4.1, 0.1), (3.6, 5.3, 4.15, 0.1), (5.4, 12.4, 3.95, 0.1), (8.2, 5.3, 3.9, 0.1), (10.8, 5.6, 3.0, 0.1), (10.8, 9.0, 3.1, 0.1), (10.8, 12.4, 2.8, 0.1), (0.95, 5.6, 4.15, 0.1), (0.75, 12.4, 3.8, 0.1)]}
OVER_TANK = {'rect': (6.6, 16.2, 16.4, 24.4), 'leaves': 3500,
             'poles': [(8.2, 17.2, 3.9), (13.4, 17.6, 4.0), (10.8, 21.4, 3.6)],
             'ties': [(6.6, 16.2, 3.1, 0.1), (6.6, 20.0, 1.6, 0.1), (10.8, 16.2, 3.3, 0.1), (16.4, 16.2, 2.6, 0.1), (16.4, 20.0, 0.8, 0.1), (16.4, 24.4, 0.3, 0.1), (7.0, 24.4, 0.3, 0.1), (11.4, 24.4, 0.3, 0.1)]}


def nets(m, rnd, coarse):
    """The great net over the map table, its right side sloping to the ground, and a low one over the tank."""
    pair = (mats.net_cloth(), mats.scrim())
    for name, n in (('great', GREAT), ('tank', OVER_TANK)):
        pins = [(x, y, h, 0.75) for x, y, h in n['poles']] + n['ties']
        cloth.net(name, None, n['rect'], pins, pair, rnd, int(n['leaves'] * (0.5 if coarse else 1)))
        for x, y, h in n['poles']:
            z = float(G.height(x, y))
            P.S.cyl('net_pole', 0.055, h, (x, y, z + h / 2), m['wood'], None, verts=9, bevel=0.0, rot=(0.02, -0.02, 0))
        for x, y, h, _r in n['ties']:
            out = P.np.sign([x - (n['rect'][0] + n['rect'][2]) / 2, y - (n['rect'][1] + n['rect'][3]) / 2]) * h * 0.45
            if y > 6 and x > 4.5:
                P.S.pipe('net_rope', [(x, y, h), (x + out[0], y + out[1], 0)], 0.013, m['rope'], None)


def strings(m):
    """The evening's light bulbs, from pole to pole."""
    for a, b in (((2.55, 20.4, 4.9), (6.6, 16.2, 3.1)), ((-3.25, 20.4, 4.9), (-9.0, 21.4, 2.9)), ((1.35, 8.0, 4.0), (5.6, 6.8, 4.1))):
        P.bulbs('string', a, b, m, None)


def camera(scale):
    scene = bpy.context.scene
    data = bpy.data.cameras.new('cam')
    data.lens, data.sensor_width, data.clip_end = 25.0, 36.0, 3000.0
    cam = bpy.data.objects.new('cam', data)
    scene.collection.objects.link(cam)
    cam.location = CAM
    cam.rotation_euler = (math.radians(85.6), 0, 0)
    scene.camera = cam
    scene.render.resolution_percentage = scale
    bpy.context.view_layer.update()
    return cam


def marks(cam, chimneys):
    """The picture's points of interest in the game's 1280 × 720 units."""
    spots = {'lamp': (3.4, 7.3, 2.75), 'tower_top': (-9.3, 31.0, 11.3), 'map': (3.45, 7.4, 0.9), 'board': (-3.1, 8.0, 1.75), 'screen': (-0.35, 20.4, 2.9), 'pot': (-7.05, 11.1, 1.3)}
    spots.update({f'chimney{i}': c for i, c in enumerate(chimneys)})
    out = {}
    for name, p in spots.items():
        v = world_to_camera_view(bpy.context.scene, cam, Vector(p))
        out[name] = [round(v.x * 1280), round((1 - v.y) * 720)]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('look', choices=light.LOOKS)
    ap.add_argument('out')
    ap.add_argument('--samples', type=int, default=160)
    ap.add_argument('--scale', type=int, default=100)
    ap.add_argument('--coarse', action='store_true')
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:])
    scene = SC.reset()
    SC.setup_render(scene, 1280, 720, a.samples)
    scene.cycles.transparent_max_bounces = 24
    light.setup(a.look)
    light.haze(a.look)
    rnd = random.Random(7)
    m, k, pics = paints(a.look), K.materials(), P.pictures(REPO)
    G.build(*((420, 520) if a.coarse else (900, 1150)))
    cloths = tents(m, a.look, a.coarse)
    foreground(m, k, cloths, mats.picture('film', pics['film'], light.LOOKS[a.look]['film']), mats.picture('chart', chart.image()), a.look, rnd)
    _stand(LM.tower, -9.3, 31.0, 14, m, k, mats.flat('tin', (0.3, 0.2, 0.14), 0.6, 0.4, 0.5), rnd)
    chimneys = LM.village(m, mats.clay(), rnd)
    LM.mesas(mats.stone(), rnd)
    LM.scrub(m, rnd, 60 if a.coarse else 150)
    nets(m, rnd, a.coarse)
    strings(m)
    life.build(k, rnd)
    people.vehicles()
    people.crew()
    cam = camera(a.scale)
    scene.render.filepath = os.path.abspath(a.out)
    bpy.ops.render.render(write_still=True)
    with open(os.path.splitext(a.out)[0] + '.json', 'w') as f:
        json.dump(marks(cam, chimneys), f, indent=1)


if __name__ == '__main__':
    main()
