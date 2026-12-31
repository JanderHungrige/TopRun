"""The steppe's ruins in iron, standing ones (doc 266): a grain silo torn open, a water tank on buckled legs, a windwheel
whose wheel has come down beside the mast. Rust, dull zinc, rags of paint; grass has grown in. Used by props_steppe.py."""
import math

from mathutils import Euler, Matrix, Vector

from assets import ruins_steppe as RU
from kit import flora as F
from kit import shapes as S
from kit import steppe_mats as SM
from kit import timber as TB

TAU = 2 * math.pi


def _silo_shell(r, zinc, rad, high, lean):
    """Ringed zinc sheets, dented, with a hole torn in the south-west side and its edges bent out."""
    def near(u, v):
        return (((u - 0.68 + 0.5) % 1) - 0.5) / 0.115, (v - 0.4) / 0.2

    def hole(u, v):
        a, b = near(u, v)
        return a * a + b * b < 0.92 + 0.75 * TB.ragged(u * 3, v * 1.6, 5.0, 3.0)

    def at(u, v):
        a, z = u * TAU, v * high
        k = math.floor(u * 9 + 0.5 * (math.floor(v * 5) % 2))
        w = rad * (1 + 0.012 * math.sin(z * TAU / 0.072)) + 0.004 * (k % 2) + 0.03 * TB.ragged(u * 2 % 2, v, 2.0, 1.0)
        du, dv = near(u, v)
        d = math.hypot(du, dv)
        w += 0.12 * math.exp(-((d - 1.0) / 0.3) ** 2) * (1 if du > 0 else -0.4)  # one lip bent out, the other in
        w -= 0.1 * math.exp(-((((u - 0.86 + 0.5) % 1) - 0.5) / 0.05) ** 2 - ((v - 0.8) / 0.13) ** 2)  # a dent
        return math.cos(a) * w + lean * z, math.sin(a) * w, z
    TB.sheet('silo', at, zinc, r, 120, 170, hole, 0.007)


def _silo_roof(r, zinc, rad, high, lean):
    """A cone of sheets, a quarter of it blown off, one sheet hanging down over the eave."""
    def at(u, v):
        a, w = u * TAU, rad * 1.07 * (1 - v)
        rib = 0.012 * abs(math.sin(u * 16 * math.pi)) ** 6
        return math.cos(a) * w + lean * high, math.sin(a) * w, high - 0.02 + 0.36 * v + rib + 0.015 * TB.ragged(u * 2, v, 2.0, 4.0)
    TB.sheet('roof', at, zinc, r, 96, 14, lambda u, v: 0.52 < u < 0.645 and v < 0.9 or 0.645 <= u < 0.705 and v < 0.35 + 0.3 * TB.ragged(u, v, 9, 2), 0.007)

    def flap(u, v):
        a = 3.55 + 0.4 * u
        return math.cos(a) * (rad + 0.05 + 0.05 * math.sin(3 * v)) + lean * high, math.sin(a) * (rad + 0.05 + 0.07 * v * (1 - v)), high + 0.02 - 0.52 * v
    TB.sheet('flap', flap, zinc, r, 8, 12, None, 0.007)
    S.cyl('cap', 0.09, 0.1, (lean * high, 0, high + 0.34), zinc, r, verts=16)


def ruin_silo():
    """A grain silo of ringed zinc sheet: a hole torn in its side, the grain run out of it years ago and sprouted."""
    r, p, t, rnd = RU.start('ruin_silo', 891, 2, 2)
    zinc, rust = SM.zinc('s_zinc', 0.42), SM.iron('s_rust')
    rad, high, lean = 0.68, 1.62, 0.035
    _silo_shell(r, zinc, rad, high, lean)
    _silo_roof(r, SM.zinc('s_zinc_roof', 0.6), rad, high, lean)
    for k in range(3):  # hoops, one sprung
        pts = [(math.cos(a) * (rad + 0.02) + lean * z, math.sin(a) * (rad + 0.02), z + (0.09 * math.sin(a * 0.5) if k == 1 else 0))
               for z in ((0.12, 0.88, 1.5)[k],) for a in (i * TAU / 48 + 0.3 for i in range(49 if k != 1 else 31))]
        S.pipe('hoop', pts, 0.011, rust, r)
    a = -0.62  # the ladder, its lower half gone
    c, s = math.cos(a), math.sin(a)
    for off in (-0.07, 0.07):
        S.pipe('rail', [(c * (rad + 0.07) - s * off + lean * z, s * (rad + 0.07) + c * off, z) for z in (0.5 + 1.5 * off, 1.0, 1.72)], 0.011, rust, r)
    for i in range(10):
        z = 0.62 + i * 0.11
        S.pipe('rung', [(c * (rad + 0.07) - s * off + lean * z, s * (rad + 0.07) + c * off, z + (0.03 if i == 2 and off > 0 else 0)) for off in (-0.07, 0.07)],
               0.008, rust, r)
    S.cyl('foot', rad + 0.06, 0.07, (0, 0, 0.03), SM.granite('s_footing', lichen=0.5), r, verts=40, bevel=0.01)
    S.cyl('inside', rad - 0.05, high * 0.9, (0.03, 0, high * 0.46), SM.dark(), r, verts=32, bevel=0.0)
    RU._hay(p, (-0.28, -0.8), 0.17, 420)
    for x, y, a in ((0.52, -0.82, 0.5), (0.86, -0.5, 2.1)):  # sheets on the ground
        TB.sheet('loose', lambda u, v, x=x, y=y, a=a: (x + (u - 0.5) * 0.4 * math.cos(a) - (v - 0.5) * 0.26 * math.sin(a),
                                                       y + (u - 0.5) * 0.4 * math.sin(a) + (v - 0.5) * 0.26 * math.cos(a),
                                                       0.035 + 0.012 * math.sin(u * 34) + 0.12 * u * u), zinc, r, 40, 6, None, 0.006)
    RU.weeds(p, rnd, 1.7, 1.7, 11, [(-0.36, -0.86, 260, 0.14, 0.42), (-0.1, -0.92, 170, 0.12, 0.33), (-0.8, 0.1, 150, 0.1, 0.4)])
    RU.finish(p, t, r, 'ruin_silo', SM.PALE_BLUE)
    return (0.1, 0.0, 0.75), 3.3


def _leg(r, mat, foot, top, kink, rad=0.024):
    """An angle-iron leg, straight or folded at the knee."""
    foot, top = Vector(foot), Vector(top)
    mid = foot.lerp(top, 0.5) + Vector(kink)
    S.pipe('leg', [foot, foot.lerp(mid, 0.85), mid, mid.lerp(top, 0.15), top], rad, mat, r)
    S.box('pad', (0.16, 0.16, 0.05), (foot.x, foot.y, 0.02), SM.granite('s_pad', lichen=0.4), r)
    return mid


def ruin_watertank():
    """A water tank, cream once: two of its legs have folded and it hangs over to the east, the last water long run out of
    the split seam."""
    r, p, t, rnd = RU.start('ruin_watertank', 892, 2, 2)
    rust, coat = SM.iron('s_rust'), SM.iron('s_tank', SM.CREAM, 0.62)
    tilt, mid = Euler((0.1, 0.3, 0.2)), Vector((0.16, -0.02, 1.18))
    rad, high = 0.52, 0.66
    mat = Matrix.Translation(mid) @ tilt.to_matrix().to_4x4()

    def wall(u, v):
        a = u * TAU
        w = rad + 0.006 * (math.floor(v * 3) % 2) - 0.09 * math.exp(-((((u - 0.83 + 0.5) % 1) - 0.5) / 0.07) ** 2 - ((v - 0.35) / 0.25) ** 2)
        return mat @ Vector((math.cos(a) * w, math.sin(a) * w, (v - 0.5) * high))

    def split(u, v):
        return abs(((u - 0.73 + 0.5) % 1) - 0.5) < 0.014 + 0.02 * (1 - v) + 0.012 * TB.ragged(u, v, 8, 1) and v < 0.7
    TB.sheet('tank', wall, coat, r, 96, 24, split, 0.012)
    TB.sheet('lid', lambda u, v: mat @ Vector((math.cos(u * TAU) * rad * 1.06 * (1 - v), math.sin(u * TAU) * rad * 1.06 * (1 - v), high / 2 + 0.2 * v ** 0.9)),
             coat, r, 48, 8,
             lambda u, v: 0.62 < u < 0.7 and 0.1 < v < 0.7, 0.01)
    TB.sheet('floor', lambda u, v: mat @ Vector((math.cos(u * TAU) * rad * (1 - v), math.sin(u * TAU) * rad * (1 - v), -high / 2 - 0.02)), rust, r, 32, 3, None,
             0.02)
    for z in (-high / 2, -high / 6, high / 6, high / 2):
        S.pipe('seam', [mat @ Vector((math.cos(a) * (rad + 0.012), math.sin(a) * (rad + 0.012), z)) for a in (k * TAU / 40 for k in range(41))], 0.011, rust, r)
    knees = []
    for k, kink in enumerate(((0.0, 0.0, 0.0), (0.05, 0.02, 0.0), (0.24, -0.1, -0.12), (0.2, 0.16, -0.1))):
        a = (2.4, 3.9, 5.4, 0.8)[k]
        top = mat @ Vector((math.cos(a) * rad * 0.82, math.sin(a) * rad * 0.82, -high / 2 - 0.03))
        knees.append((_leg(r, rust, (math.cos(a) * 0.72, math.sin(a) * 0.7, 0.0), top, kink), Vector((math.cos(a) * 0.72, math.sin(a) * 0.7, 0.05)), top))
    for i, j in ((0, 1), (1, 2), (3, 0)):  # braces, the fourth pair torn away
        S.pipe('brace', [knees[i][1], knees[j][0]], 0.01, rust, r)
        S.pipe('brace', [knees[i][0], knees[j][2]], 0.01, rust, r)
    S.pipe('hanging', [knees[2][2], knees[2][2] + Vector((0.05, -0.06, -0.3)), knees[2][2] + Vector((0.0, -0.08, -0.62))], 0.01, rust, r)
    foot = mat @ Vector((0, 0, -high / 2))
    S.pipe('riser', [foot, foot + Vector((-0.04, 0, -0.22)), foot + Vector((-0.1, -0.03, -0.42))], 0.036, rust, r)
    S.pipe('riser_low', [(0.0, 0.02, 0.0), (0.02, 0.0, 0.3), (0.06, -0.02, 0.36)], 0.036, rust, r)
    S.pipe('spout', [(0.02, -0.02, 0.18), (0.0, -0.4, 0.2), (0.0, -0.56, 0.18), (0.0, -0.58, 0.1)], 0.02, rust, r)
    for k in range(5):
        t.plank((-0.45 + 0.05 * k, -0.86 + 0.07 * k, 0.03), (0.2 + 0.05 * k, -0.78 + 0.05 * k, 0.03), 0.065, 0.014, broken=(0.04, 0.1))
    RU.bucket(r, (0.02, -0.66, 0.065), (0.12, 0.1, 0.4), SM.iron('s_pail', (0.3, 0.31, 0.3), 0.5), 0.08)
    RU.weeds(p, rnd, 1.7, 1.6, 11, [(0.05, 0.1, 230, 0.2, 0.42), (0.4, -0.5, 170, 0.13, 0.36)])
    RU.finish(p, t, r, 'ruin_watertank', SM.PALE_BLUE)
    return (0.1, 0.0, 0.75), 3.4


def _mast(r, mat, foot, high):
    """A lattice mast of four legs drawing together; its head has buckled over."""
    def leg(k, z):
        w = 0.3 * (1 - 0.86 * z / high)
        a = k * TAU / 4 + TAU / 8
        bend = max(0.0, z / high - 0.78) ** 2 * 3.0
        return Vector((foot[0] + math.cos(a) * w + bend, foot[1] + math.sin(a) * w - 0.4 * bend, z - 0.55 * bend))
    levels = [high * (1 - (1 - i / 7) ** 1.25) for i in range(8)]
    for k in range(4):
        S.pipe('mast', [leg(k, z) for z in levels], 0.015, mat, r)
        for i, (z0, z1) in enumerate(zip(levels, levels[1:])):
            if (i, k) not in ((1, 3), (3, 0)):
                S.pipe('lattice', [leg(k, z0), leg((k + 1) % 4, z1)], 0.0075, mat, r)
            if i % 2:
                S.pipe('girt', [leg(k, z0), leg((k + 1) % 4, z0)], 0.008, mat, r)
    return leg(0, high)


def _blades(name, r, mat, rust, gone, bent):
    """The many-bladed wheel in its own XY plane: two hoops, spokes, sheets set aslant, some missing or folded."""
    hub = F.Plant(3)
    n = 18
    for k in range(n):
        a, w0, w1 = k * TAU / n, 0.24, 0.66
        if k in gone:
            continue
        c, s = math.cos(a), math.sin(a)
        fold = 0.22 if k in bent else 0.0
        rows = []
        for j in range(5):
            f = j / 4
            w, half = w0 + (w1 - w0) * f, 0.035 + 0.05 * f
            z = fold * f * f
            rows.append([hub.vert((c * w - s * o * half, s * w + c * o * half, z + o * half * 0.55 + 0.02 * (1 - o * o))) for o in (-1, 0, 1)])
        for a0, b0 in zip(rows, rows[1:]):
            for i in range(2):
                hub.face([a0[i], a0[i + 1], b0[i + 1], b0[i]], 0, 0.5)
    for w in (0.28, 0.58):
        F.tube(hub, [(math.cos(a) * w, math.sin(a) * w, 0.03 * math.sin(2 * a) - 0.02) for a in (k * TAU / 36 for k in range(37))], [0.011] * 37, 1, 0.5, sides=5,
               cap=False)
    for k in range(6):
        a = k * TAU / 6
        F.tube(hub, [(0, 0, 0.04), (math.cos(a) * 0.62, math.sin(a) * 0.62, -0.02)], [0.013, 0.01], 1, 0.5, sides=5)
    F.tube(hub, [(0, 0, -0.06), (0, 0, 0.12)], [0.06, 0.05], 1, 0.5, sides=12)
    o = hub.obj(name, [mat, rust], r, smooth=False)
    mod = o.modifiers.new('thick', 'SOLIDIFY')
    mod.thickness = 0.006
    return o


def ruin_windwheel():
    """A windwheel that drew water for cattle: the mast stands with its neck bent, the wheel lies against its foot, the
    trough before it holds nothing but weeds."""
    r, p, t, rnd = RU.start('ruin_windwheel', 893, 2, 3)
    zinc, rust = SM.zinc('s_zinc', 0.5), SM.iron('s_rust')
    head = _mast(r, rust, (0.1, 0.72), 2.05)
    S.box('gear', (0.17, 0.12, 0.12), head + Vector((0.05, -0.03, 0)), rust, r, rot=(0.2, 0.7, -0.4))
    S.pipe('axle', [head, head + Vector((-0.16, -0.12, 0.08))], 0.018, rust, r)
    tail = [head + Vector((0.05, 0, 0)), head + Vector((0.3, -0.04, -0.2))]
    S.pipe('tail', tail, 0.013, rust, r)
    vane = SM.iron('s_vane', SM.PALE_BLUE, 0.6)
    TB.sheet('vane', lambda u, v: (tail[1].x + 0.26 * u, tail[1].y - 0.05 * u + 0.05 * math.sin(3 * u), tail[1].z - 0.17 * u + (v - 0.5) * (0.13 + 0.17 * u)), vane,
             r, 12, 8,
             lambda u, v: u > 0.72 and v < 0.35 + 0.3 * TB.ragged(u, v, 7, 1), 0.008)
    wheel = _blades('wheel', r, zinc, rust, {3, 4, 11}, {7, 12, 15})
    wheel.location, wheel.rotation_euler = (-0.18, -0.02, 0.38), (0.62, -0.12, 0.4)
    for x, y, a in ((0.72, -0.12, 0.4), (-0.78, -0.5, 1.9), (0.6, 0.3, 2.6)):  # blades torn off
        TB.sheet('blade', lambda u, v, x=x, y=y, a=a: (x + u * 0.36 * math.cos(a) - (v - 0.5) * 0.12 * math.sin(a),
                                                       y + u * 0.36 * math.sin(a) + (v - 0.5) * 0.12 * math.cos(a),
                                                       0.02 + 0.05 * math.sin(v * 3.1) + 0.05 * u), zinc, r, 8, 6, None, 0.006)

    def trough(u, v):
        a, w = u * TAU, 0.42 + 0.02 * TB.ragged(u, v, 3, 1)
        return 0.1 + math.cos(a) * w * 1.05, -1.0 + math.sin(a) * w * 0.8, v * 0.24
    TB.sheet('trough', trough, zinc, r, 64, 6, lambda u, v: 0.7 < u < 0.74 and v > 0.3, 0.012)
    S.pipe('rim', [trough(k / 40, 1.0) for k in range(41)], 0.014, rust, r)
    S.pipe('feed', [(0.1, 0.62, 0.16), (0.14, -0.1, 0.2), (0.12, -0.66, 0.3), (0.12, -0.72, 0.22)], 0.018, rust, r)
    RU.weeds(p, rnd, 1.6, 2.7, 13, [(0.1, -1.0, 260, 0.24, 0.32), (-0.2, 0.05, 230, 0.24, 0.42), (0.15, 0.7, 170, 0.15, 0.36)])
    RU.finish(p, t, r, 'ruin_windwheel', SM.PALE_BLUE)
    return (0.35, 0.0, 0.7), 4.3


ITEMS = [('ruin_windwheel', ruin_windwheel), ('ruin_silo', ruin_silo), ('ruin_watertank', ruin_watertank)]
