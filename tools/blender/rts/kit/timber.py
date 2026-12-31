"""Old timber and torn sheet iron for the steppe's farms (doc 266): planks, beams, poles and wire that sag, warp and break
off jagged, all in one flora.Plant; and corrugated or plain sheets with ragged holes. A plank carries its own grain: the
vertex attribute 'gp' runs along the board, across it and through it, and every board starts at another place of the
noise, so no two look alike under steppe_mats.boards()."""
import math

import bmesh
import bpy
from mathutils import Vector
from mathutils import noise as N

from kit import flora as F
from kit import shapes as S


class Timber(F.Plant):
    def __init__(self, seed=0):
        super().__init__(seed)
        self.gp = self.bm.verts.layers.float_vector.new('gp')
        self.count = 0

    def obj(self, *args, **kw):
        o = super().obj(*args, **kw)
        o.data.set_sharp_from_angle(angle=math.radians(50))  # boards keep their edges, poles stay round
        return o

    def vert(self, co, gp=None):
        v = self.bm.verts.new(co)
        v[self.gp] = gp if gp is not None else Vector(co) * 1.0
        return v

    def plank(self, a, b, width, thick, up=(0, 0, 1), mat=0, warp=0.012, broken=(0.0, 0.0), segs=4, rv=None):
        """A board from a to b, its broad face turned to `up`: it bows by `warp`, and an end that is `broken` runs out in
        splinters up to that long."""
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        side = d.cross(Vector(up))
        side = (side if side.length > 1e-4 else d.cross(Vector((1, 0, 0)))).normalized()
        nrm = side.cross(d).normalized()
        self.count += 1
        at, rv = self.count * 3.7, self.r.random() if rv is None else rv
        bow, twist = self.r.gauss(0, warp), self.r.gauss(0, warp * 1.5)
        ends = [[self.r.uniform(0.0, 1.0) * k for _ in range(4)] for k in broken]
        length = (b - a).length
        rows = []
        for i in range(segs + 1):
            t = i / segs
            row = []
            for j in range(4):
                c = (j / 3 - 0.5) * width
                along = length * t + (ends[0][j] if i == 0 else -ends[1][j] if i == segs else 0.0)
                q = a + d * along + side * c + nrm * (bow * 4 * t * (1 - t) + twist * (t - 0.5) * c * 12)
                row.append([self.vert(q + nrm * s * thick / 2, Vector((along + at, c + at, s * thick))) for s in (1, -1)])
            rows.append(row)
        self._skin(rows, mat, rv)

    def _skin(self, rows, mat, rv):
        for r0, r1 in zip(rows, rows[1:]):
            for j in range(3):
                self.face([r0[j][0], r0[j + 1][0], r1[j + 1][0], r1[j][0]], mat, rv)
                self.face([r0[j][1], r1[j][1], r1[j + 1][1], r0[j + 1][1]], mat, rv)
            self.face([r0[0][0], r1[0][0], r1[0][1], r0[0][1]], mat, rv)
            self.face([r0[3][0], r0[3][1], r1[3][1], r1[3][0]], mat, rv)
        for row, flip in ((rows[0], False), (rows[-1], True)):
            for j in range(3):
                ring = [row[j][0], row[j][1], row[j + 1][1], row[j + 1][0]]
                self.face(list(reversed(ring)) if flip else ring, mat, rv * 0.6)

    def pole(self, a, b, r0, r1=None, mat=0, sag=0.0, sides=8, wobble=0.08, segs=6):
        """A round pole, a little crooked."""
        length = (Vector(b) - Vector(a)).length
        pts = F.curve(a, b, (0, 0, -sag), n=segs, jitter=length * 0.008, rnd=self.r)
        self.count += 1
        rings = F.tube(self, pts, F.taper(segs + 1, r0, r1 or r0 * 0.8), mat, self.r.random(), sides=sides, wobble=wobble)
        for i, ring in enumerate(rings):
            for k, v in enumerate(ring):
                v[self.gp] = Vector((self.count * 3.7 + length * i / segs, r0 * k * 6.28 / sides, 0))
        return pts

    def wire(self, pts, r=0.0035, mat=0):
        F.tube(self, pts, [r] * len(pts), mat, 0.5, sides=4)

    def boarding(self, origin, along, up, n, width, height, thick=0.014, mat=0, gone=(), short=(), out=None, gap=0.006, broken=0.05, warp=0.008):
        """A wall of `n` upright boards from `origin`, side by side `along`, standing `up` by `height` (a number, or a
        function of 0 .. 1 along the wall); `gone` boards are missing, `short` ones broken off half-way."""
        o, al, u = Vector(origin), Vector(along).normalized(), Vector(up).normalized()
        out = Vector(out) if out is not None else al.cross(u)
        for i in range(n):
            if i in gone:
                continue
            h = height((i + 0.5) / n) if callable(height) else height
            cut = self.r.uniform(0.3, 0.65) if i in short else 1.0
            foot = o + al * (width * (i + 0.5)) + out * self.r.uniform(-0.004, 0.004)
            tip = foot + u * h * cut + al * self.r.gauss(0, 0.006)
            self.plank(foot, tip, width - gap, thick, up=out, mat=mat, warp=warp, broken=(0.0, 0.16 if cut < 1 else broken * self.r.random()))


def sink(root, at=0.0):
    """Cut away what the models under `root` have below the ground (nothing hides it in the beauty pass, doc 151)."""
    bpy.context.view_layer.update()
    for o in root.children_recursive:
        if o.type != 'MESH':
            continue
        inv = o.matrix_world.inverted()
        no = (o.matrix_world.to_3x3().transposed() @ Vector((0, 0, 1))).normalized()
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=inv @ Vector((o.matrix_world.translation.x, o.matrix_world.translation.y, at)),
                               plane_no=no, clear_inner=True)
        bm.to_mesh(o.data)
        bm.free()


def sheet(name, at, mat, parent, nu, nv, hole=None, thick=0.006):
    """A sheet of iron: `at`(u, v) its points for u, v in 0 .. 1; the faces where `hole`(u, v) is true are torn out."""
    bm = bmesh.new()
    grid = [[bm.verts.new(at(i / nu, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
    for j in range(nv):
        for i in range(nu):
            if hole and hole((i + 0.5) / nu, (j + 0.5) / nv):
                continue
            bm.faces.new([grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]])
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    obj = S._mesh_object(name, bm, mat, parent)
    mod = obj.modifiers.new('thick', 'SOLIDIFY')
    mod.thickness = thick
    S._smooth(obj)
    return obj


def ragged(u, v, scale=6.0, seed=0.0):
    """A rough -1 .. 1 for the edges of holes."""
    return N.noise(Vector((u * scale + seed, v * scale, seed))) + 0.5 * N.noise(Vector((u * scale * 2.7, v * scale * 2.7 + seed, seed)))


def wheel(name, r0, wide, mat, parent, loc, rot, spokes=8, rim=0.03, hub=0.06, bent=0.0):
    """A spoked iron wheel, lying in its own XY plane, turned and set by `rot` and `loc`; `bent` buckles its rim."""
    p = F.Plant(int(r0 * 1000))
    ring = [Vector((math.cos(a) * r0, math.sin(a) * r0, bent * math.sin(2 * a))) for a in (k * 2 * math.pi / 40 for k in range(41))]
    for s in (-1, 1):
        F.tube(p, [q + Vector((0, 0, s * wide / 2)) for q in ring], [rim * 0.5] * 41, 0, 0.5, sides=5, cap=False)
    for q0, q1 in zip(ring, ring[1:]):
        up = Vector((0, 0, wide / 2))
        p.face([p.vert(q0 - up), p.vert(q1 - up), p.vert(q1 + up), p.vert(q0 + up)], 0, 0.5)
    F.tube(p, [(0, 0, -wide * 0.8), (0, 0, wide * 0.8)], [hub, hub], 0, 0.5, sides=12)
    F.tube(p, [(0, 0, wide * 0.8), (0, 0, wide * 1.1)], [hub * 0.6, hub * 0.5], 0, 0.5, sides=10)
    for k in range(spokes):
        a = k * 2 * math.pi / spokes
        F.tube(p, [(math.cos(a) * hub * 0.8, math.sin(a) * hub * 0.8, 0), tuple(ring[round(k * 40 / spokes)])], [0.011, 0.009], 0, 0.5, sides=5)
    o = p.obj(name, [mat], parent, smooth=True)
    o.location, o.rotation_euler = loc, rot
    return o
