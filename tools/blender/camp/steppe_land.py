"""The steppe round Camp Confidence (doc 265): black earth where the camp has worn the grass away, dry grass to the horizon
with a burnt strip in it, dead poplars, a line of telegraph poles nobody has mended. Metres; +Y leads into the picture."""
import math

import bpy
import numpy as np
from mathutils import Vector

import ground as G
import mats
import noise2 as N
from assets import steppe_grass as SG
from assets import steppe_trees as ST
from kit import camp as K
from kit import flora as F
from kit import materials as M
from kit import steppe_mats as SM
from kit import timber as TB

TRACKS = [
    ([(1.3, 2.0), (1.0, 6.0), (0.4, 11.0), (0.9, 18.0), (2.2, 27.0), (1.8, 40.0), (-2.0, 60.0), (-1.0, 100.0), (6.0, 170.0)], 0.78, 0.34, 0.09, 0.24),
    ([(0.2, 2.0), (0.1, 6.5), (-0.5, 12.0), (0.2, 19.0), (1.2, 28.0), (2.6, 41.0), (-0.8, 62.0), (-2.4, 100.0), (4.0, 170.0)], 0.78, 0.32, 0.06, 0.22),
    ([(1.6, 13.0), (4.6, 15.6), (8.0, 17.2), (11.6, 18.2)], 1.12, 0.52, 0.11, 0.2),
]
WALKS = [
    ([(-2.6, 9.4), (-0.6, 9.8), (1.2, 9.6), (2.0, 9.4)], 0.62), ([(-3.4, 10.4), (-4.6, 14.0), (-5.6, 18.0), (-6.6, 21.4)], 0.66),
    ([(5.6, 12.4), (3.0, 12.0), (0.2, 13.4), (-3.4, 16.6)], 0.64), ([(3.4, 9.6), (4.8, 10.6), (6.0, 11.4)], 0.6),
]
PUDDLES = [(1.95, 6.9, 0.42, 0.62), (0.05, 8.7, 0.46, 0.8), (-0.55, 12.8, 0.4, 0.8), (2.3, 13.6, 0.7, 0.45)]  # x, y, half axes
BURNT = ((-9.0, 57.0), (120.0, 118.0))  # from here to there across the plain


def swells(x, y):
    """The plain: long, low swells that rise a little toward the horizon."""
    d = np.hypot(x * 0.8, y)
    dips = sum(-0.13 * np.exp(-((x - a) / w) ** 2 - ((y - b) / l) ** 2) for a, b, w, l in PUDDLES)
    return dips + N.smooth(45, 160, d) * (2.4 * N.fbm(x * 0.008, y * 0.011, 3, 21) + 1.1 * N.fbm(x * 0.03, y * 0.03, 2, 22)) - 1.6 * N.smooth(60, 260, d)


def _burnt(x, y):
    """1 where the fire went: a ragged tongue running off to the right."""
    (x0, y0), (x1, y1) = BURNT
    t = np.clip((x - x0) / (x1 - x0), 0, 1)
    edge = 16 * (0.35 + 0.9 * t) * (1 + 0.6 * N.fbm(x * 0.05, y * 0.05, 3, 77))
    off = np.abs(y - (y0 + (y1 - y0) * t ** 0.8))
    return (1 - N.smooth(edge * 0.8, edge * 1.12, off)) * N.smooth(x0 - 4, x0 + 6, x)


def _soil(t):
    col = t.ramp(t.noise(1.1, 8.0, 0.68), 'Fac', [(0.3, (0.062, 0.044, 0.028, 1)), (0.5, (0.125, 0.092, 0.058, 1)), (0.72, (0.235, 0.18, 0.115, 1))])
    straw = t.ramp(t.noise(14.0, 5.0, 0.75, stretch=(1.0, 0.3, 1.0)), 'Fac', [(0.56, (0, 0, 0, 1)), (0.7, (0.42, 0.42, 0.42, 1))])
    return t.mix(col, 'Color', t.rgb((0.36, 0.3, 0.16)), 'Color', straw, 'Color')


def earth():
    """Dry turf in dull tones; bare black earth where the camp stands and the wheels went; ash where the fire was."""
    t = M.Tree('steppe')
    broad = t.ramp(t.noise(0.045, 6.0, 0.62), 'Fac', [(0.34, (0.3, 0.26, 0.12, 1)), (0.48, (0.42, 0.36, 0.17, 1)), (0.6, (0.29, 0.285, 0.125, 1)), (0.72, (0.46, 0.41, 0.22, 1))])
    fine = t.ramp(t.noise(0.9, 9.0, 0.72, stretch=(0.5, 1.6, 1.0)), 'Fac', [(0.3, (0.55, 0.55, 0.52, 1)), (0.52, (1, 1, 1, 1)), (0.72, (1.3, 1.26, 1.16, 1))])
    turf = t.mix(broad, 'Color', fine, 'Color', blend='MULTIPLY')
    col = t.mix(turf, 'Result', _soil(t), 'Result', mats._attr(t, 'bare'), 'Fac')
    col = t.mix(col, 'Result', t.rgb((0.045, 0.032, 0.021)), 'Color', mats._attr(t, 'worn'), 'Fac')
    ash = t.ramp(t.noise(0.35, 7.0, 0.7), 'Fac', [(0.35, (0.02, 0.017, 0.014, 1)), (0.62, (0.045, 0.038, 0.03, 1)), (0.8, (0.12, 0.105, 0.085, 1))])
    col = t.mix(col, 'Result', ash, 'Color', mats._attr(t, 'burnt'), 'Fac')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 1.0
    return mats.hazy(t)


def _beside_road(x, y):
    x, y = np.atleast_1d(x).astype(float), np.atleast_1d(y).astype(float)
    return G._beside(x, y, TRACKS[0][0])[0]


def _bare(x, y):
    """How far the turf is worn off: nearly all of it in the middle of the camp, in patches toward its edge."""
    camp = 1 - N.smooth(16, 40, np.hypot(x * 1.15, (y - 11) * 0.95))
    mane = 0.9 * (1 - N.smooth(0.12, 0.42, np.abs(_beside_road(x, y))))  # the strip of grass that lives on between the ruts
    return np.clip((camp * 1.42 - 0.42 - mane + 0.75 * N.fbm(x * 0.3, y * 0.3, 4, 51)) * 1.7, 0, 1)


def land(coarse):
    """The ground: the desert camp's mesh and marks (ground.py) with the steppe's lie, tracks and looks."""
    G.TRACKS, G.WALKS, G.dunes, mats.sand = TRACKS, WALKS, swells, earth
    o = G.build(*((420, 520) if coarse else (900, 1150)))
    co = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get('co', co)
    x, y = co[0::3], co[1::3]
    for name, data in (('bare', _bare(x, y)), ('burnt', _burnt(x, y))):
        o.data.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', data.astype(np.float32))
    return o


def _clumps():
    """A few of the game's own grass clumps as meshes to strew."""
    out = []
    for n, build in enumerate((SG.feather, SG.rye, SG.old_grass, SG.windswept, SG.brome, SG.foxtail)):
        r, p = SG.start(f'camp_grass{n}', 400 + n)
        build(p)
        SG.done(p, r, f'camp_grass{n}')
        obj = next(o for o in bpy.data.objects if o.parent == r)
        out.append(obj.data)
        bpy.data.objects.remove(obj)
        bpy.data.objects.remove(r)
    M.set_reference(None)
    return out


def _rutted(x, y):
    side = min(abs(float(G._beside(np.array([x]), np.array([y]), pts[0])[0][0])) for pts in TRACKS)
    return side < 1.5


def grass(rnd, count, keep=()):
    """Grass from the camp's edge out to where a clump is smaller than a pixel; in the camp only by tent walls and posts.
    `keep` = (x, y, radius) stays free."""
    meshes = _clumps()
    link = bpy.context.scene.collection.objects.link
    placed = tries = 0
    while placed < count and tries < count * 12:
        tries += 1
        y = 5 + 135 * rnd.random() ** 1.7
        x = rnd.uniform(-1, 1) * (y * 0.8 + 2)
        bare, burnt = float(_bare(np.array([x]), np.array([y]))[0]), float(_burnt(np.array([x]), np.array([y]))[0])
        if rnd.random() < bare * 0.985 or rnd.random() < burnt or any(math.hypot(x - a, y - b) < r for a, b, r in keep) or (y < 60 and _rutted(x, y)):
            continue
        o = bpy.data.objects.new('grass', rnd.choice(meshes))
        link(o)
        s = rnd.uniform(0.8, 1.5) * (1.0 if bare < 0.3 else 0.6) * (1 + y / 160)
        o.location, o.rotation_euler, o.scale = (x, y, float(G.height(x, y))), (0, 0, rnd.uniform(-0.5, 0.5)), (s * 1.3, s * 1.3, s * rnd.uniform(0.8, 1.15))
        placed += 1
    return placed


def tufts(rnd, spots):
    """Grass the boots have spared: at the foot of posts, along the tents' walls and gates. `spots` = (x, y, reach, how many)."""
    meshes = _clumps()
    for x, y, reach, n in spots:
        for _ in range(n):
            a, d = rnd.uniform(0, math.tau), reach * math.sqrt(rnd.random())
            px, py, s = x + math.cos(a) * d, y + math.sin(a) * d, rnd.uniform(0.28, 0.72)
            o = bpy.data.objects.new('tuft', rnd.choice(meshes))
            bpy.context.scene.collection.objects.link(o)
            o.location, o.rotation_euler, o.scale = (px, py, float(G.height(px, py)) - 0.01), (0, 0, rnd.uniform(-0.7, 0.7)), (s * 1.1, s * 1.1, s * rnd.uniform(0.7, 1.0))


def puddles():
    """Last night's rain, standing where the ruts are deepest; the sky lies in it."""
    t = M.Tree('puddle')
    t.bsdf.inputs['Base Color'].default_value = (0.03, 0.026, 0.02, 1)
    t.bsdf.inputs['Roughness'].default_value = 0.05
    for x, y, w, l in PUDDLES:
        bpy.ops.mesh.primitive_circle_add(vertices=40, radius=1, fill_type='NGON', location=(x, y, float(G.height(x, y)) + 0.05))
        o = bpy.context.object
        o.scale = (w * 2, l * 2, 1)
        o.data.materials.append(t.mat)


def mane(rnd):
    """The strip of grass between the ruts, in single low clumps."""
    meshes = _clumps()
    for x, y in G.curve(TRACKS[0][0], 0.42)[0]:
        if 4.5 < y < 46 and rnd.random() < 0.72 and N.value(np.array([y * 0.5]), np.array([0.0]), 5)[0] > 0.3:
            s = rnd.uniform(0.22, 0.46) * (1 + y / 60)
            o = bpy.data.objects.new('mane', rnd.choice(meshes))
            bpy.context.scene.collection.objects.link(o)
            x += rnd.uniform(-0.14, 0.14)
            o.location, o.rotation_euler, o.scale = (x, y, float(G.height(x, y)) - 0.02), (0, 0, rnd.uniform(-0.6, 0.6)), (s, s * 1.2, s * 0.8)

def _tree(build):
    """One of the game's poplars as an object standing at the origin, without its sprite's root."""
    before = set(bpy.data.objects)
    build()
    M.set_reference(None)
    return next(o for o in bpy.data.objects if o not in before and o.parent is None)


def poplars(rnd):
    """A windbreak of dead poplars across the plain, gaps in it, and two old ones by the farm."""
    rows = [(ST.poplar_a, -26.0, 47.0, 8.4), (ST.poplar_b, -21.0, 52.0, 7.4)]
    for i in range(17):
        if i not in (5, 6, 12):
            rows.append(((ST.poplar_a, ST.poplar_b, ST.poplar_c)[(i * 7 + i // 3) % 3], -66 + i * 6.4 + rnd.uniform(-1.3, 1.3), 128 + i * 1.7 + rnd.uniform(-2, 2), rnd.uniform(6.2, 9.0)))
    for build, x, y, s in rows:
        o = _tree(build)
        o.location, o.rotation_euler, o.scale = (x, y, float(G.height(x, y)) - 0.1), (0, 0, rnd.uniform(-0.6, 0.6)), (s, s, s)


def poles(m, rnd):
    """Telegraph poles along the track to the horizon, leaning, one down; the wire hangs from those it still reaches."""
    t = TB.Timber(31)
    last = None
    for i in range(10):
        x, y = 8.6 + i * 1.6 + 0.02 * i ** 3, 34 + i * 15 + i * i * 1.1
        z = float(G.height(x, y))
        if i == 3:
            t.pole((x - 1, y - 2, z + 0.15), (x + 6.4, y - 4, z + 0.3), 0.12, 0.09)
            last = None
            continue
        top = Vector((x + rnd.uniform(-0.7, 0.5), y, z + rnd.uniform(6.6, 7.2)))
        t.pole((x, y, z - 0.3), top, 0.13, 0.09)
        arm = Vector((0.75, 0.1, rnd.uniform(-0.12, 0.12)))
        at = top - Vector((0, 0, 0.45))
        t.pole(at - arm, at + arm, 0.05, 0.05)
        ends = (at - arm * 0.9, at + arm * 0.9)
        for a, b in zip(last or (), ends):
            t.wire([a + (b - a) * k / 8 - Vector((0, 0, 1.1 * 4 * (k / 8) * (1 - k / 8))) for k in range(9)], 0.014 + 0.004 * i, 1)
        if last is None:
            t.wire([ends[0], ends[0] + Vector((-0.4, -0.6, -3.0)), ends[0] + Vector((-1.1, -1.8, 0.2 - at.z + z))], 0.018, 1)
        last = ends
    t.obj('poles', [SM.boards('pole_wood', base=(0.17, 0.15, 0.125), foot=0.0), m['black']])
    return F, K
