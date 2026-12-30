"""Rock formations and earth ruins as heightfields (doc 243): the cliffs' own recipe (kit/heightfield.py's beds, the
block patterns of kit/fields.py) on a patch of a few cells, unsheared, so a formation matches the cliffs beside it. A
patch is `Patch(w, h, seed)`: x to the east, y to the north, its middle at (0, 0)."""
import math

import bpy
import numpy as np

from kit import fields as F
from kit import heightfield as HF

S = 30  # samples a cell


class Patch:
    def __init__(self, w, h, seed):
        nx, ny = round(w * S) + 1, round(h * S) + 1
        self.x, self.y = np.meshgrid(np.linspace(-w / 2, w / 2, nx), np.linspace(h / 2, -h / 2, ny))
        ox, oy = 3.0 + (seed * 7) % 23, 3.0 + (seed * 13) % 19  # another corner of the noise for every seed
        gx, gy = self.x + ox + w, self.y + oy + h
        self.big, self.big2, self.crack, self.lean = F.blocks(gx, gy, 0.62, 31)
        self.small, self.small2, self.crack2, self.lean2 = F.blocks(gx, gy, 0.27, 32)
        self.slow = F.noise(gx, gy, (0.6, 1.3, 2.7), 33)
        self.fine = F.noise(gx, gy, (4.0, 8.0, 16.0), 36)
        self.gx, self.gy = gx, gy
        self.z = np.zeros(self.x.shape)
        self.fade, self.stone, self.tone = (np.zeros(self.x.shape) for _ in range(3))
        push = 0.2 * (self.big - 0.5) + 0.3 * self.lean + 0.1 * (self.small - 0.5) + 0.2 * self.lean2 + 0.1 * self.slow
        self.push = F.blur(push, 0.9)

    def skirt(self, d, high=0.09, reach=0.5):
        """Scree and blown sand at the foot of what stands where `d` > 0, thinning out over `reach`."""
        fan = reach * np.clip(0.7 + 0.9 * self.slow, 0.25, 1.4)
        low = F.step(d, -fan, 0.05)
        scree, val = F.stones(self.gx, self.gy, 0.12, 71, 0.65)
        z = high * low + 0.55 * scree * low
        at = z > self.z
        self.z = np.maximum(self.z, z * (low > 0.02))
        self.stone = np.where(at & (scree > 0.012), 1, self.stone)
        self.tone = np.where(at, val, self.tone)
        self.fade = np.maximum(self.fade, np.clip((low - 0.2 + 0.3 * self.fine) / 0.16, 0, 1) * F.step(low, 0.03, 0.15))

    def stack(self, cx, cy, rx, ry, top, run=0.42, turn=0.0):
        """A stack of beds: steep walls in ledges, a slabby top."""
        c, s = math.cos(turn), math.sin(turn)
        u, v = (self.x - cx) * c + (self.y - cy) * s, -(self.x - cx) * s + (self.y - cy) * c
        r = np.hypot(u / rx, v / ry)
        d = (1 - r) * min(rx, ry) + self.push
        self.skirt(d)
        t = np.clip(d / run + 0.12 * (self.small2 - 0.5) + 0.1 * self.lean2, 0, 1) * (d > 0)
        xs, ys = zip(*HF.BEDS)
        slab = 0.22 * (self.big2 - 0.5) + 0.16 * self.lean + 0.18 * self.lean2
        split = (0.13 * (1 - F.step(self.crack, 0.0, 0.04)) + 0.05 * (1 - F.step(self.crack2, 0.0, 0.03))) * F.step(t, 0.1, 0.5)
        z = top * np.interp(t, xs, ys) * (1 + 0.12 * self.slow) + slab * F.step(t, 0.7, 1.0) - split
        up = (d > 0) & (z > self.z)
        self.z = np.where(up, z, self.z)
        self.stone = np.where(d > -0.03, 1, self.stone)
        self.tone = np.where(up, 0.55 * self.big + 0.45 * self.small, self.tone)
        self.fade = np.where(d > -0.02, 1, self.fade)

    def wall(self, a, b, thick, top, seed=0, ruin=0.5, gap=None):
        """An earth wall from a to b: its top worn down in bites (`ruin`), its sides slumped, a `gap` = (from, to) along it."""
        ax, ay, bx, by = *a, *b
        length = math.hypot(bx - ax, by - ay)
        ux, uy = (bx - ax) / length, (by - ay) / length
        along, off = (self.x - ax) * ux + (self.y - ay) * uy, (self.x - ax) * uy - (self.y - ay) * ux
        wob = 0.03 * self.fine + 0.035 * self.lean2
        d = np.minimum(np.minimum(along, length - along) + 0.12 * self.slow, thick / 2 - np.abs(off) + 0.025 * self.slow) + wob * 0.6
        if gap:
            d = np.minimum(d, np.maximum(gap[0] - along, along - gap[1]) + 0.03 * self.slow)
        bite = np.interp(along, np.linspace(0, length, 9), np.random.default_rng(seed).uniform(1 - ruin, 1, 9))
        h = top * np.clip(bite + 0.12 * self.slow + 0.1 * (self.small - 0.5), 0.12, 1.1)
        t = np.clip(d / 0.05, 0, 1)
        self.skirt(d, high=0.07, reach=0.28)
        z = h * (0.12 * F.step(d, -0.02, 0.02) + 0.88 * t)
        up = (d > 0) & (z > self.z)
        self.z = np.where(up, z, self.z)
        self.stone = np.where(up, 1, self.stone)
        self.tone = np.where(up, 0.35 + 0.3 * self.big + 0.2 * self.small, self.tone)
        self.fade = np.where(d > -0.01, 1, self.fade)

    def round(self, cx, cy, r_in, r_out, top, open_at=None, ruin=0.35, seed=0):
        """A ring wall; `open_at` = (angle, half width) leaves a doorway."""
        r, a = np.hypot(self.x - cx, self.y - cy), np.arctan2(self.y - cy, self.x - cx)
        d = np.minimum(r_out - r, r - r_in) + 0.02 * self.lean2 + 0.02 * self.slow
        if open_at:
            away = np.abs((a - open_at[0] + math.pi) % (2 * math.pi) - math.pi)
            d = np.minimum(d, (away - open_at[1]) * r)
        bite = np.interp(a, np.linspace(-math.pi, math.pi, 11), np.append(b := np.random.default_rng(seed).uniform(1 - ruin, 1, 10), b[0]))
        self.skirt(np.where(r > r_out, r_out - r, d), high=0.08, reach=0.3)
        z = top * np.clip(bite + 0.1 * self.slow, 0.1, 1.1) * np.clip(d / 0.05, 0, 1)
        up = (d > 0) & (z > self.z)
        self.z = np.where(up, z, self.z)
        self.stone = np.where(up, 1, self.stone)
        self.tone = np.where(up, 0.4 + 0.3 * self.big, self.tone)
        self.fade = np.where(d > -0.01, 1, self.fade)

    def mesh(self, name, mat, parent=None):
        """The patch as a mesh with the terrain materials' attributes; faces nobody sees are left out. A hair above the
        ground: level with it, the unseen floor of the beauty pass would shade it black in patches."""
        ny, nx = self.x.shape
        verts = np.stack([self.x, self.y, self.z + 0.012], axis=-1).reshape(-1, 3).astype(np.float32)
        j, i = np.mgrid[0:ny - 1, 0:nx - 1]
        a = (j * nx + i).ravel()
        faces = np.stack([a, a + nx, a + nx + 1, a + 1], axis=-1)
        f = self.fade.ravel()
        faces = faces[f[faces].max(axis=1) > 0.01]
        me = bpy.data.meshes.new(name)
        me.vertices.add(len(verts))
        me.vertices.foreach_set('co', verts.ravel())
        me.loops.add(len(faces) * 4)
        me.loops.foreach_set('vertex_index', faces.ravel().astype(np.int32))
        me.polygons.add(len(faces))
        me.polygons.foreach_set('loop_start', np.arange(0, len(faces) * 4, 4, dtype=np.int32))
        me.update(calc_edges=True)
        me.polygons.foreach_set('use_smooth', np.ones(len(faces), dtype=bool))
        me.set_sharp_from_angle(angle=math.radians(55))
        for key, arr in (('fade', self.fade), ('stone', self.stone), ('tone', self.tone)):
            at = me.attributes.new(key, 'FLOAT', 'POINT')
            at.data.foreach_set('value', np.clip(arr, 0, 1).ravel().astype(np.float32))
        pos = np.stack([self.gx, self.gy, self.z], axis=-1).reshape(-1, 3).astype(np.float32)
        me.attributes.new('gpos', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', pos.ravel())
        me.materials.append(mat)
        obj = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(obj)
        obj.parent = parent
        return obj

    def at(self, x, y):
        """The height at a point."""
        ny, nx = self.x.shape
        i = min(nx - 1, max(0, round((x - self.x[0, 0]) * S)))
        j = min(ny - 1, max(0, round((self.y[0, 0] - y) * S)))
        return float(self.z[j, i])
