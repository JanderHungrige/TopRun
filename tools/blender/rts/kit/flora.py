"""Plants for the jungle set (doc 224): leaves, fronds, tubes (trunks, roots, canes, stalks), leaf clusters and blobs,
all added into one bmesh a plant, so a crown of thousands of leaves is one object. Every face carries 'rnd' (0..1),
which the leaf and bark materials (kit/flora_mats.py) turn into a tone, so no two leaves are quite alike; a face's
material index picks the plant's material (leaf, bark, moss ...).

Units are cells (1 Blender unit); +Z up. A soldier is about 0.54 tall."""
import math
import random

import bmesh
import bpy
from mathutils import Vector

DOWN = Vector((0.0, 0.0, -1.0))
UP = Vector((0.0, 0.0, 1.0))


class Plant:
    """One bmesh with a per-face tone ('rnd') and material index; obj() turns it into an object."""

    def __init__(self, seed=0):
        self.bm = bmesh.new()
        self.rnd = self.bm.faces.layers.float.new('rnd')
        self.r = random.Random(seed)

    def face(self, verts, mat, rv):
        f = self.bm.faces.new(verts)
        f.material_index = mat
        f[self.rnd] = rv
        return f

    def vert(self, co):
        return self.bm.verts.new(co)

    def obj(self, name, mats, parent=None, smooth=True, clip=None):
        """The plant as an object; `clip` cuts away what lies below that height (a prop's ground: the beauty pass's
        floor does not hide what is under it, doc 151)."""
        if clip is not None:
            geom = list(self.bm.verts) + list(self.bm.edges) + list(self.bm.faces)
            bmesh.ops.bisect_plane(self.bm, geom=geom, plane_co=(0.0, 0.0, clip), plane_no=(0.0, 0.0, 1.0),
                                   clear_inner=True)
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in mats:
            me.materials.append(m)
        if smooth:
            me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        obj = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(obj)
        if parent is not None:
            obj.parent = parent
        return obj


def ovate(t):
    """A leaf's width along its length (0 at the stalk, 1 at the tip): widest a third of the way."""
    return math.sin(math.pi * min(1.0, t) ** 0.75) ** 0.9


def lance(t):
    """A narrow leaf or leaflet: widest near the base, a long point."""
    return math.sin(math.pi * min(1.0, t) ** 0.55)


def heart(t):
    """A broad, heart-shaped leaf: widest low, a short drip tip."""
    return math.sin(math.pi * min(1.0, t) ** 0.6) ** 0.7 * (1.0 - 0.25 * t)


def _frame(d, up):
    d = Vector(d).normalized()
    side = d.cross(Vector(up))
    if side.length < 1e-5:
        side = d.cross(Vector((1.0, 0.0, 0.0)))
    side.normalize()
    return d, side, side.cross(d).normalized()


def leaf(p, base, d, up, length, width, mat, rv, droop=0.3, fold=0.3, segs=3, shape=ovate, curl=0.0):
    """One leaf from `base` along `d`, its face turned toward `up`: it droops (toward the ground) by `droop` of its
    length at the tip, is folded along its midrib by `fold` and its edges curl by `curl` (litter)."""
    d, side, nrm = _frame(d, up)
    base = Vector(base)
    rows = []
    for i in range(segs + 1):
        t = i / segs
        c = base + d * (length * t) + DOWN * (droop * length * t * t)
        w = width * shape(t)
        if w < 1e-4:
            rows.append([p.vert(c)])
            continue
        drop = nrm * ((curl - fold) * w)  # the edges below the midrib (a tent) or curled up above it (litter)
        rows.append([p.vert(c - side * w + drop), p.vert(c), p.vert(c + side * w + drop)])
    for a, b in zip(rows, rows[1:]):
        _strip(p, a, b, mat, rv)


def _strip(p, a, b, mat, rv):
    """Faces between two rows of a leaf (a row is one point at the stalk and tip, else left, middle, right)."""
    if len(a) == 1 and len(b) == 1:
        return
    if len(a) == 1:
        p.face([a[0], b[1], b[0]], mat, rv)
        p.face([a[0], b[2], b[1]], mat, rv)
    elif len(b) == 1:
        p.face([a[0], a[1], b[0]], mat, rv)
        p.face([a[1], a[2], b[0]], mat, rv)
    else:
        p.face([a[0], a[1], b[1], b[0]], mat, rv)
        p.face([a[1], a[2], b[2], b[1]], mat, rv)


def tube(p, pts, radii, mat, rv=0.5, sides=6, cap=True, wobble=0.0, tip_rv=None):
    """A tube through the points with a radius at each (trunks, branches, roots, canes, stalks); parallel-transported
    rings, so it never twists. `wobble` roughens the rings (bark, roots); `tip_rv` tones the last segment and the cap
    apart (a burnt stalk's ashen tip)."""
    pts = [Vector(q) for q in pts]
    n = len(pts)
    tan = [(pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized() for i in range(n)]
    ref = UP if abs(tan[0].z) < 0.9 else Vector((1.0, 0.0, 0.0))
    nrm = tan[0].cross(ref).normalized()
    rings = []
    for i in range(n):
        nrm = (nrm - tan[i] * nrm.dot(tan[i])).normalized()
        bi = tan[i].cross(nrm)
        ring = []
        for k in range(sides):
            a = 2 * math.pi * k / sides
            r = radii[i] * (1.0 + (p.r.uniform(-wobble, wobble) if wobble else 0.0))
            ring.append(p.vert(pts[i] + (nrm * math.cos(a) + bi * math.sin(a)) * r))
        rings.append(ring)
    tip = rv if tip_rv is None else tip_rv
    for i, (a, b) in enumerate(zip(rings, rings[1:])):
        for k in range(sides):
            j = (k + 1) % sides
            p.face([a[k], a[j], b[j], b[k]], mat, tip if i == n - 2 else rv)
    if cap and radii[-1] > 1e-4:
        p.face(list(reversed(rings[-1])), mat, tip)
    return rings


def curve(a, b, bend=(0.0, 0.0, 0.0), n=6, jitter=0.0, rnd=None):
    """Points from a to b along a quadratic bend (the middle pushed by `bend`), a little jittered."""
    a, b, m = Vector(a), Vector(b), Vector(bend)
    out = []
    for i in range(n + 1):
        t = i / n
        q = a.lerp(b, t) + m * (4 * t * (1 - t))
        if jitter and rnd is not None and 0 < i < n:
            q += Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * jitter
        out.append(q)
    return out


def taper(n, r0, r1, power=1.0):
    return [r0 + (r1 - r0) * (i / max(1, n - 1)) ** power for i in range(n)]


def arch(base, heading, length, rise, steps=8, gravity=1.0):
    """A frond's or stem's path: leaves `base` rising at `rise` radians toward `heading` (an angle) and bending down
    by `gravity` x 1.6 radians by its tip, more toward the tip."""
    pts, seg = [Vector(base)], length / steps
    ch, sh = math.cos(heading), math.sin(heading)
    for k in range(steps):
        e = rise - gravity * 1.6 * ((k + 0.5) / steps) ** 1.3
        pts.append(pts[-1] + Vector((ch * math.cos(e), sh * math.cos(e), math.sin(e))) * seg)
    return pts


def frond(p, base, heading, length, rise, mats, rv, leaflets=14, leaflet=0.3, width=0.035, gravity=1.0,
          spread=1.1, droop=0.5, rachis=0.012, shape=lance, start=0.12, sides=4):
    """A palm or fern frond: an arching stalk (mats[1]) with paired leaflets (mats[0]) down both sides, longest in
    the middle, each hanging off the stalk by `spread` radians and drooping."""
    pts = arch(base, heading, length, rise, steps=8, gravity=gravity)
    tube(p, pts, taper(len(pts), rachis, rachis * 0.25), mats[1], rv, sides=sides, cap=False)
    for i in range(leaflets):
        t = start + (1 - start) * i / max(1, leaflets - 1)
        q = _along(pts, t)
        d = (_along(pts, min(1.0, t + 0.02)) - _along(pts, max(0.0, t - 0.02))).normalized()
        side = d.cross(UP).normalized()
        size = leaflet * (0.45 + 0.55 * math.sin(math.pi * (0.15 + 0.85 * t)))
        for s in (-1, 1):
            a = spread + p.r.uniform(-0.15, 0.15)
            ld = (d * math.cos(a) + side * s * math.sin(a)).normalized()
            leaf(p, q, ld, UP, size, width * (0.6 + 0.4 * size / leaflet), mats[0],
                 min(1.0, max(0.0, rv + p.r.gauss(0, 0.06))), droop=droop, fold=0.35, segs=3, shape=shape)
    return pts


def _along(pts, t):
    f = t * (len(pts) - 1)
    i = min(len(pts) - 2, int(f))
    return pts[i].lerp(pts[i + 1], f - i)


def cluster(p, centre, radii, n, size, mat, rv, spread=0.12, shape=ovate, droop=0.25, aspect=0.45, up_bias=0.5):
    """A clump of leaves on the surface of an ellipsoid (a crown's lobe): each leaf faces out, mostly up, its tone
    near `rv` (a lobe in the sun's flush of new leaves is a little paler)."""
    c, (rx, ry, rz) = Vector(centre), radii
    for _ in range(n):
        v = Vector((p.r.gauss(0, 1), p.r.gauss(0, 1), p.r.gauss(0, 1) + up_bias)).normalized()
        depth = p.r.uniform(0.78, 1.04)
        pos = c + Vector((v.x * rx, v.y * ry, v.z * rz)) * depth
        out = Vector((v.x / rx, v.y / ry, v.z / rz)).normalized()
        tang = out.cross(Vector((p.r.uniform(-1, 1), p.r.uniform(-1, 1), p.r.uniform(-1, 1)))).normalized()
        d = (tang + out * 0.35 + DOWN * 0.25).normalized()
        s = size * p.r.uniform(0.7, 1.25)
        tone = min(1.0, max(0.0, rv + p.r.gauss(0, spread) + 0.12 * (v.z - 0.3)))
        leaf(p, pos, d, out + UP * 0.6, s, s * aspect, mat, tone, droop=droop, fold=0.3, segs=2, shape=shape)


def blob(p, centre, radii, mat, rv, subdiv=2, rough=0.18):
    """A lumpy ellipsoid (the dark inside of a crown, a moss cushion, a mud lump)."""
    c = Vector(centre)
    got = bmesh.ops.create_icosphere(p.bm, subdivisions=subdiv, radius=1.0)
    verts = got['verts']
    for v in verts:
        k = 1.0 + p.r.uniform(-rough, rough)
        v.co = c + Vector((v.co.x * radii[0], v.co.y * radii[1], v.co.z * radii[2])) * k
    faces = {f for v in verts for f in v.link_faces}
    for f in faces:
        f.material_index = mat
        f[p.rnd] = rv
    return verts
