"""The jungle's big trees (doc 224), drawn over a jungle map's blocked cells: tree_a (a buttressed rainforest giant,
its crown spread wide), tree_b (a cluster of tall palms), tree_c (a fig wrapped in its own roots). Each stands about
2.6 cells tall with a crown 2.5 cells across, anchored on the ground under its trunk. Used by props_jungle.py."""
import math

from mathutils import Vector

from kit import flora as F
from kit import flora_mats as FM
from kit import materials as M
from kit import shapes as S

LEAF, BARK, MOSS, VINE = 0, 1, 2, 3


def _mats(tones, rough=0.45, coat=0.0, bark=(0.13, 0.11, 0.085)):
    b = FM.bark('j_bark', base=bark)
    b['mud'] = True
    return [FM.leaf('j_leaf', tones, rough=rough, coat=coat), b, FM.moss('j_moss'),
            FM.leaf('j_vine', FM.BROAD, rough=0.5)]


def buttress(p, height, r_top, fins, sides=56, rings=30):
    """A trunk flaring into thin buttress fins at its foot: fins = [(angle, reach on the ground, height it climbs)]."""
    verts = []
    for i in range(rings + 1):
        t = (i / rings) ** 1.6
        z = -0.03 + (height + 0.03) * t
        ring = []
        for k in range(sides):
            a = 2 * math.pi * k / sides
            r = r_top * (1.0 + 0.5 * math.exp(-z / 0.25)) * (1.0 + 0.04 * math.sin(3 * a + z * 7))
            for fa, reach, climb in fins:
                if z < climb:
                    fin = reach * (1 - max(0.0, z) / climb) ** 1.8
                    r += fin * max(0.0, math.cos(a - fa)) ** 60
            ring.append(p.vert((math.cos(a) * r, math.sin(a) * r, z)))
        verts.append(ring)
    for a, b in zip(verts, verts[1:]):
        for k in range(sides):
            j = (k + 1) % sides
            p.face([a[k], a[j], b[j], b[k]], BARK, 0.5)


def _roots(p, fins, extra=6):
    """Surface roots running on from the fins and between them, thick at the trunk and half sunk in the loam."""
    for fa, reach, _c in fins + [(p.r.uniform(0, 6.3), 0.25, 0.2) for _ in range(extra)]:
        far = reach + p.r.uniform(0.15, 0.4)
        bend = p.r.uniform(-0.25, 0.25)
        pts, radii = [], F.taper(6, 0.06 if reach > 0.3 else 0.035, 0.012, power=0.7)
        for k in range(6):
            d = reach * 0.55 + (far - reach * 0.55) * k / 5
            a = fa + bend * (k / 5) ** 2
            pts.append(Vector((math.cos(a) * d, math.sin(a) * d, -radii[k] * 0.35)))
        F.tube(p, pts, radii, BARK, 0.5, sides=7, wobble=0.12)


def _limbs(p, top, lobes, r0=0.07):
    """A limb from the trunk's top to every crown lobe, rising and bending."""
    for c, _rad in lobes[0]:
        c = Vector(c)
        mid = Vector(top).lerp(c, 0.5) + Vector((0, 0, 0.12))
        pts = F.curve(top, c - Vector((0, 0, 0.12)), mid - Vector(top).lerp(c, 0.5), n=5, jitter=0.03, rnd=p.r)
        F.tube(p, pts, F.taper(len(pts), r0, r0 * 0.35), BARK, 0.5, sides=7, wobble=0.08)


def _crown(p, lobes, n, size, rv_lo, rv_hi, shape=F.ovate):
    main, subs = lobes
    for c, rad in main:
        F.blob(p, c, tuple(r * 0.85 for r in rad), LEAF, 0.04, subdiv=2, rough=0.2)
    for c, rad in main + subs:
        F.cluster(p, c, rad, int(n * (rad[0] / 0.4) ** 2), size, LEAF, p.r.uniform(rv_lo, rv_hi), shape=shape)


def _lobes(p, n, reach, z, rad, flat=0.55, dome=0.35):
    """Crown lobes scattered over a disc `reach` across (none too close to another), higher toward the middle (a
    dome), each with two or three smaller lobes on its shoulders: a broad cauliflower crown with dark gaps."""
    out, tries = [], 0
    while len(out) < n and tries < 4000:
        tries += 1
        a, d = p.r.uniform(0, 6.3), reach * math.sqrt(p.r.random())
        x, y = math.cos(a) * d, math.sin(a) * d * 0.95
        rr = rad * p.r.uniform(0.75, 1.15) * (1.0 - 0.2 * d / reach)
        if any(math.hypot(x - c[0], y - c[1]) < (rr + q[0]) * 0.62 for c, q in out):
            continue
        cz = z + dome * (1 - (d / reach) ** 2) + p.r.uniform(-0.06, 0.06)
        out.append(((x, y, cz), (rr, rr, rr * flat)))
    subs = []
    for (x, y, cz), (rr, _r, _z) in out:
        for _ in range(p.r.randint(2, 3)):
            a = p.r.uniform(0, 6.3)
            sr = rr * p.r.uniform(0.45, 0.6)
            lift = rr * flat * p.r.uniform(0.1, 0.5)
            subs.append(((x + math.cos(a) * rr * 0.7, y + math.sin(a) * rr * 0.7, cz + lift), (sr, sr, sr * 0.8)))
    return out, subs


def _liana(p, top, foot, turns=1.5, r=0.012):
    """A liana hanging from a limb and winding down round the trunk to the ground."""
    pts = []
    for k in range(13):
        t = k / 12
        a = turns * 2 * math.pi * t
        q = Vector(top).lerp(Vector(foot), t)
        w = 0.18 * math.sin(math.pi * t)
        pts.append(q + Vector((math.cos(a) * w, math.sin(a) * w, -0.15 * math.sin(math.pi * t))))
    F.tube(p, pts, [r] * len(pts), BARK, 0.3, sides=5)
    for k in range(3, 12, 2):
        F.leaf(p, pts[k], Vector((p.r.uniform(-1, 1), -1, 0.2)), F.UP, 0.08, 0.04, VINE, p.r.random(), droop=0.6)


def _ferns_at_foot(p, n, reach, mat_leaf, mat_stalk, z=0.0, size=1.0):
    for i in range(n):
        a = i * 2 * math.pi / n + p.r.uniform(-0.3, 0.3)
        base = (math.cos(a) * reach, math.sin(a) * reach, z)
        for k in range(6):
            F.frond(p, base, a + p.r.uniform(-1.2, 1.2), p.r.uniform(0.18, 0.26) * size, p.r.uniform(0.6, 1.0),
                    (mat_leaf, mat_stalk), p.r.uniform(0.3, 0.8), leaflets=8, leaflet=0.06, width=0.014,
                    gravity=1.3, rachis=0.004, sides=3)


def tree_a():
    r = S.root('tree_a')
    M.set_reference(r)
    FM.jungle_floor()
    p = F.Plant(224)
    fins = [(a + p.r.uniform(-0.2, 0.2), p.r.uniform(0.45, 0.7), p.r.uniform(0.55, 0.85))
            for a in (0.3, 1.5, 2.6, 3.7, 4.9)]
    buttress(p, 1.95, 0.15, fins)
    _roots(p, fins)
    lobes = _lobes(p, 16, 1.0, 2.1, 0.38)
    _limbs(p, (0, 0, 1.8), lobes)
    _crown(p, lobes, 900, 0.06, 0.25, 0.75)
    _liana(p, (0.55, -0.3, 2.0), (0.12, -0.12, 0.0))
    _liana(p, (-0.6, 0.1, 2.05), (-0.1, 0.1, 0.0), turns=1.0)
    _ferns_at_foot(p, 4, 0.45, VINE, LEAF)
    p.obj('tree_a', _mats(FM.CANOPY), r, clip=0.0)
    FM.mud_low(r)
    return (0.85, 0.0, 1.3), 4.6


def _palm(p, foot, lean, height, fronds, flen, rv, dead=2):
    """One palm: a curved, ringed trunk (BARK is the ringed cane here) and a crown of arching fronds."""
    lx, ly = lean
    pts = [Vector((foot[0] + lx * (t ** 1.6) * height, foot[1] + ly * (t ** 1.6) * height, t * height))
           for t in (k / 10 for k in range(11))]
    F.tube(p, pts, [0.075 if k == 0 else 0.062 - 0.012 * k / 10 for k in range(11)], BARK, 0.5, sides=10)
    top = pts[-1]
    F.tube(p, [top - Vector((0, 0, 0.05)), top + Vector((0, 0, 0.08))], [0.07, 0.03], MOSS, 0.5, sides=8)
    for i in range(fronds + dead):
        a = i * 2 * math.pi / fronds * 0.999 + p.r.uniform(-0.2, 0.2)
        is_dead = i >= fronds
        rise = -0.6 if is_dead else p.r.uniform(-0.1, 0.9)
        F.frond(p, top, a, flen * p.r.uniform(0.8, 1.1), rise, (LEAF, BARK), 0.98 if is_dead else rv,
                leaflets=20, leaflet=0.3, width=0.02, gravity=1.4 if is_dead else 1.0, spread=1.25, droop=0.7)
    for k in range(5):
        a = k * 1.3
        nut = Vector((math.cos(a) * 0.06, math.sin(a) * 0.06, -0.1))
        F.blob(p, top + nut, (0.035, 0.035, 0.04), MOSS, 0.2, subdiv=1, rough=0.05)


def tree_b():
    r = S.root('tree_b')
    M.set_reference(r)
    FM.jungle_floor()
    p = F.Plant(225)
    for foot, lean, h, n, fl in (((0.0, 0.0), (0.05, 0.05), 2.75, 14, 1.1), ((0.2, -0.15), (0.32, -0.12), 2.3, 13, 1.0),
                                 ((-0.18, -0.1), (-0.3, -0.1), 2.05, 12, 1.0),
                                 ((-0.05, 0.22), (-0.1, 0.3), 2.55, 13, 1.05)):
        _palm(p, (*foot, 0.0), lean, h, n, fl, p.r.uniform(0.35, 0.65))
    for foot, lean, h in (((0.35, 0.1), (0.2, 0.0), 0.6), ((-0.32, 0.12), (-0.2, 0.1), 0.4)):
        _palm(p, (*foot, 0.0), lean, h, 9, 0.6, 0.6, dead=1)
    _ferns_at_foot(p, 3, 0.3, VINE, LEAF)
    trunk = FM.cane('j_palm_trunk', [(0.0, (0.1, 0.085, 0.065, 1)), (1.0, (0.2, 0.17, 0.13, 1))], rings=26.0)
    trunk['mud'] = True
    fibre = FM.bark('j_fibre', base=(0.2, 0.13, 0.07), lichen=0.0, moss=0.0)
    p.obj('tree_b', [FM.leaf('j_palm', FM.PALM, rough=0.4), trunk, fibre, FM.leaf('j_vine', FM.FERN)], r, clip=0.0)
    FM.mud_low(r)
    return (0.85, 0.0, 1.4), 4.8


def _strangler(p, n=14, height=1.7):
    """The fig's trunk: roots spiralling up round the long-dead host (a dark core), hugging it, flaring out over the
    ground at the foot, merging and crossing."""
    F.tube(p, [(0, 0, -0.02), (0.01, 0, 0.8), (0, 0.01, height)], [0.12, 0.11, 0.1], BARK, 0.15, sides=12)
    tops = []
    for i in range(n):
        a0 = i * 2 * math.pi / n + p.r.uniform(-0.15, 0.15)
        twist = p.r.uniform(1.2, 2.4) * (1 if i % 3 else -0.7)
        pts = []
        for k in range(17):
            t = k / 16
            rad = 0.42 * (1 - t) ** 4 + 0.125 + 0.015 * math.sin(k * 1.9 + i)
            a = a0 + twist * t
            pts.append(Vector((math.cos(a) * rad, math.sin(a) * rad, -0.03 + t * height)))
        F.tube(p, pts, F.taper(17, 0.05, 0.03), BARK, p.r.uniform(0.35, 0.65), sides=7, wobble=0.1)
        tops.append(pts)
    for k in range(14):
        i = p.r.randrange(n)
        j = (i + p.r.choice((1, 2))) % n
        t = p.r.randint(3, 13)
        F.tube(p, F.curve(tops[i][t], tops[j][min(16, t + 2)], (0, 0, 0.02), n=3), [0.02] * 4, BARK, 0.5, sides=6)


def _aerials(p, lobes, n=14):
    for _ in range(n):
        c, rad = lobes[0][p.r.randrange(len(lobes[0]))]
        a = p.r.uniform(0, 6.3)
        top = Vector(c) + Vector((math.cos(a) * rad[0] * 0.6, math.sin(a) * rad[1] * 0.6, -rad[2] * 0.6))
        low = p.r.uniform(0.0, 0.9) if p.r.random() < 0.6 else 0.0
        pts = [top.lerp(Vector((top.x, top.y, low)), k / 6) + Vector((p.r.uniform(-0.02, 0.02),) * 2 + (0,))
               for k in range(7)]
        F.tube(p, pts, [0.008] * 7, BARK, 0.3, sides=4)


def tree_c():
    r = S.root('tree_c')
    M.set_reference(r)
    FM.jungle_floor()
    p = F.Plant(226)
    _strangler(p)
    _roots(p, [(a, 0.45, 0.3) for a in (0.2, 1.4, 2.5, 3.6, 4.7, 5.6)], extra=4)
    lobes = _lobes(p, 16, 0.98, 1.95, 0.38, flat=0.6, dome=0.3)
    _limbs(p, (0, 0, 1.65), lobes, r0=0.06)
    _crown(p, lobes, 1000, 0.055, 0.2, 0.65)
    _aerials(p, lobes)
    _ferns_at_foot(p, 3, 0.5, VINE, LEAF)
    p.obj('tree_c', _mats(FM.FIG, rough=0.42, coat=0.08, bark=(0.16, 0.15, 0.12)), r, clip=0.0)
    FM.mud_low(r)
    return (0.85, 0.0, 1.25), 4.6


def boulder(name, size, seed, mat, parent):
    """A rounded, weathered boulder: an icosphere pushed out in a few broad bulges and a finer grain, its foot sunk
    flat, smooth-shaded."""
    import bmesh
    import random
    rnd = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0)
    waves = [(Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized() * rnd.uniform(1.5, 3.5),
              rnd.uniform(0, 6.3), rnd.uniform(0.05, 0.12)) for _ in range(11)]
    for v in bm.verts:
        n = v.co.normalized()
        k = 1.0 + sum(a * math.sin(w.dot(n) + ph) for w, ph, a in waves)
        v.co = n * k
        v.co.z = max(v.co.z, -0.35)
    o = S._mesh_object(name, bm, mat, parent)
    o.scale = size
    import bpy
    for kind, scale, strength in (('VORONOI', 0.45, 0.16), ('CLOUDS', 0.3, 0.09), ('CLOUDS', 0.08, 0.025)):
        tex = bpy.data.textures.new(f'{name}_{kind}{scale}', kind)
        tex.noise_scale = scale
        mod = o.modifiers.new('grain', 'DISPLACE')
        mod.texture = tex
        mod.strength = strength
    o.rotation_euler = (0.0, 0.0, rnd.uniform(0, 6.28))
    S._smooth(o)
    return o


def rock_moss():
    """A boulder deep in moss, ferns round its foot and sprouting from its top."""
    r = S.root('rock_moss')
    M.set_reference(r)
    FM.jungle_floor()
    stone = FM.wet_rock('j_rock', moss=1.0, low=0.25)
    for i, (size, off) in enumerate((((0.66, 0.55, 0.48), (0.0, 0.0)), ((0.32, 0.28, 0.24), (0.6, -0.3)),
                                     ((0.24, 0.2, 0.17), (-0.55, -0.32)), ((0.14, 0.12, 0.1), (0.1, -0.62)))):
        o = boulder(f'jrock{i}', size, 90 + i, stone, r)
        o.location = (off[0], off[1], size[2] * 0.28)
    p = F.Plant(227)
    _ferns_at_foot(p, 11, 0.66, 0, 1, size=1.5)
    _ferns_at_foot(p, 5, 0.5, 0, 1, z=0.12, size=1.2)
    p.obj('rock_moss_plants', [FM.leaf('j_fern', FM.FERN), FM.leaf('j_stalk', FM.FERN, trans=0.1)], r, clip=0.0)
    return (0.3, 0.0, 0.15), 2.6
