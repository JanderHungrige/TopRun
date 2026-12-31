"""What was left lying in the steppe's grass (doc 266): a fence post with its wire down, a straw bale rotting where it
rolled off the cart, the bones of a cow. Used by steppe_small.py."""
import math

from mathutils import Vector

from assets import steppe_grass as SG
from kit import flora as F
from kit import meadow as G
from kit import steppe_mats as SM
from kit import timber as TB

BONE = [(0.0, (0.2, 0.18, 0.12, 1)), (0.5, (0.42, 0.39, 0.29, 1)), (1.0, (0.62, 0.59, 0.47, 1))]


def fencepost():
    """A split post leaning on nothing, two strands of wire sprung off it, the next post flat in the grass."""
    r, p = SG.start('fencepost', 843)
    t = TB.Timber(843)
    t.pole((0, 0, -0.03), (0.1, 0.03, 0.62), 0.036, 0.031, sides=9, wobble=0.12, segs=5)
    for k in range(3):  # the top, split by frost
        t.pole((0.095 + 0.012 * k, 0.03 - 0.012 * k, 0.58), (0.1 + 0.03 * k, 0.03 - 0.02 * k, 0.7 - 0.03 * k), 0.014, 0.004, sides=5, segs=2)
    t.pole((0.27, -0.21, 0.03), (-0.2, -0.27, 0.035), 0.033, 0.028, sides=9, wobble=0.12, segs=4)
    t.obj('posts', [SM.boards('s_wood')], r, clip=0.0)
    w = TB.Timber(844)
    for z, end, curl in ((0.5, (0.42, -0.06, 0.1), 0.05), (0.33, (-0.38, 0.05, 0.03), 0.035)):
        start = Vector((0.1 * z / 0.62, 0.03 * z / 0.62 - 0.03, z))
        line = F.curve(start, end, (0, 0, -0.1), n=10)
        ring = [Vector(end) + Vector((math.cos(a) * curl * (1 - a / 16) - curl, math.sin(a) * curl * (1 - a / 16) * 0.7,
                                      a * 0.004)) for a in (k * 0.7 for k in range(1, 17))]
        w.wire([*line, *ring], 0.0055)
        for q in line[2::2]:  # barbs
            w.wire([q + Vector((-0.008, 0, -0.018)), q + Vector((0.008, 0, 0.018))], 0.004)
        w.wire([start + Vector((math.cos(a) * 0.042, math.sin(a) * 0.042 + 0.03, 0.004 * a)) for a in (k * 0.7 for k in range(11))], 0.005)
    w.obj('wire', [SM.iron('s_wire')], r)
    G.blades(p, 150, 0.1, 0.24, spread=0.8, bend=0.8)
    for x in (0.2, 0.0, -0.16):
        first = len(p.bm.verts)
        G.blades(p, 45, 0.07, 0.15, spread=0.8, bend=0.9)
        p.bm.verts.ensure_lookup_table()
        for v in p.bm.verts[first:]:
            v.co += Vector((x, -0.24, 0))
    SG.done(p, r, 'fencepost')
    return (0.15, 0.0, 0.25), 1.35


def _bale_spot(a, along, rad, half):
    """A point on the bale's skin: a cylinder on its side, slumped, turned to the south-east."""
    sag = 1 - 0.2 * max(0.0, math.sin(a)) + 0.16 * max(0.0, -math.sin(a)) * abs(math.cos(a))
    x, z = math.cos(a) * rad * (1.1 + 0.08 * math.sin(3 * a)), rad * 0.82 + math.sin(a) * rad * sag
    c, s = math.cos(0.5), math.sin(0.5)
    y = along * half
    return Vector((x * c - y * s, x * s + y * c, max(0.004, z)))


def bale():
    """A round bale gone grey, slumped, its net torn, one side burst; grass has taken root on top."""
    r, p = SG.start('bale', 845)
    rad, half = 0.24, 0.23
    grid = [[p.vert(_bale_spot(k * math.pi / 16, v, rad * 0.96, half * 0.97)) for k in range(32)] for v in (-1, -0.5, 0, 0.5, 1)]
    for a, b in zip(grid, grid[1:]):
        for k in range(32):
            p.face([a[k], a[(k + 1) % 32], b[(k + 1) % 32], b[k]], G.BLADE, 0.25)
    for row in (grid[0], grid[-1]):
        p.face(row if row is grid[0] else list(reversed(row)), G.BLADE, 0.2)
    for _ in range(3000):  # straw wound round it
        a, v, ln = p.r.uniform(0, 6.3), p.r.uniform(-1, 1), p.r.uniform(0.12, 0.4)
        lift = p.r.uniform(1.0, 1.05)
        pts = [_bale_spot(a + ln * f, v + p.r.gauss(0, 0.025), rad * (lift + (0.12 * f * f if p.r.random() < 0.1 else 0)), half) for f in (0, 0.5, 1)]
        G.ribbon(p, pts, 0.0045, G.BLADE, 0.3, min(1.0, 0.65 + 0.4 * max(0, math.sin(a)) + p.r.gauss(0, 0.12)))
    for side in (-1, 1):  # the ends: wound layers on edge
        for _ in range(1100):
            a, k, ln = p.r.uniform(0, 6.3), math.sqrt(p.r.random()), p.r.uniform(0.2, 0.6)
            k = 0.12 + 0.88 * round(k * 7) / 7 + p.r.gauss(0, 0.012)
            pts = [_bale_spot(a + ln * f, side * p.r.uniform(1.0, 1.06), rad * k, half) for f in (0, 0.5, 1)]
            G.ribbon(p, pts, 0.004, G.BLADE, 0.45, p.r.uniform(0.6, 1.0))
    for _ in range(500):  # what has burst out at its foot
        q = Vector((0.2 + p.r.gauss(0, 0.11), -0.14 + p.r.gauss(0, 0.07), 0.01 + 0.05 * p.r.random()))
        G.ribbon(p, [q, q + Vector((p.r.gauss(0, 1), p.r.gauss(0, 1), p.r.uniform(-0.1, 0.4))) * 0.05], 0.0042, G.BLADE, 0.3, 0.9)
    first = len(p.bm.verts)
    G.blades(p, 60, 0.1, 0.13, spread=0.7, bend=0.8, mat=G.HERB)
    p.bm.verts.ensure_lookup_table()
    for v in p.bm.verts[first:]:
        v.co += Vector((-0.02, 0.02, rad * 1.55))
    G.blades(p, 230, 0.33, 0.16, spread=0.8, bend=0.8, mat=G.HERB)
    SG.done(p, r, 'bale', blade=SM.WORN)
    return (0.15, 0.0, 0.18), 1.4


def bones_a():
    """A cow's bones, long picked clean: the skull with its horns, the ribs of one side like a broken fence, grass through."""
    r, p = SG.start('bones_a', 846)
    F.tube(p, [(-0.44, -0.12, 0.05), (-0.36, -0.1, 0.085), (-0.26, -0.13, 0.07), (-0.17, -0.18, 0.04)], [0.045, 0.062, 0.042, 0.024], G.HEAD, 0.9, sides=11,
           wobble=0.08)
    for s in (-1, 1):
        at = Vector((-0.4, -0.115 + s * 0.05, 0.1))
        F.tube(p, [at, at + Vector((-0.03, s * 0.08, 0.02)), at + Vector((-0.01, s * 0.13, 0.08)), at + Vector((0.03, s * 0.13, 0.13))],
               [0.019, 0.016, 0.01, 0.003], G.DARK, 0.6, sides=7)
        F.blob(p, (-0.335, -0.1 + s * 0.05, 0.1), (0.017, 0.012, 0.015), G.DARK, 0.0, rough=0.05)
    for i in range(17):
        t = i / 16
        F.blob(p, (-0.2 + 0.68 * t, 0.12 + 0.05 * math.sin(2.6 * t), 0.035 + 0.05 * math.sin(math.pi * t)), (0.02, 0.034, 0.03), G.HEAD, p.r.uniform(0.4, 1.0),
               rough=0.15)
    for i in range(10):
        x, size = -0.12 + 0.052 * i, 0.17 + 0.07 * math.sin(math.pi * i / 9)
        if i in (3, 8):  # fallen ones
            F.tube(p, F.curve((x, -0.2, 0.015), (x + 0.17, -0.26, 0.02), (0.02, 0.05, 0.01), n=5), F.taper(6, 0.011, 0.007), G.HEAD, 0.8, sides=6)
            continue
        end = 2.3 if i % 4 else 1.5
        pts = [Vector((x + 0.05 * a / 2 + 0.015 * math.sin(i * 2.0), 0.13 - size * 0.75 * (1 - math.cos(a)),
                       0.05 + size * math.sin(a) * 1.05)) for a in (end * k / 7 for k in range(8))]
        F.tube(p, pts, F.taper(8, 0.0125, 0.007), G.HEAD, p.r.uniform(0.55, 1.0), sides=6)
    for a, b in (((0.36, -0.1, 0.02), (0.56, -0.2, 0.02)), ((0.5, 0.16, 0.02), (0.68, 0.05, 0.02))):
        F.tube(p, F.curve(a, b, (0, 0, 0.01), n=4), [0.021, 0.012, 0.011, 0.013, 0.021], G.HEAD, 0.7, sides=8)
    G.blades(p, 260, 0.4, 0.17, spread=0.8, bend=0.9)
    G.blades(p, 110, 0.14, 0.27, spread=0.6, bend=0.7)
    SG.done(p, r, 'bones_a', head=BONE, dark=SM.UMBER)
    return (0.2, 0.0, 0.12), 1.7


ITEMS = [('fencepost', fencepost), ('bale', bale), ('bones_a', bones_a)]
