"""What grows on a jungle map's terrain (doc 224, `terrain_render.py <map> --world jungle`): creepers hanging from the
lip of every face the camera sees (a plateau's south cliff, a canyon's far wall), draped down the rock; ferns on the
canyon floors; reeds along the river banks. Built in the terrain's sheared space (doc 186): a plant's foot goes where
its ground point projects onto its cell, the plant itself stands upright like a sprite."""
import math
import random

import bpy
from mathutils import Vector

from assets import terrain_desert as TD
from kit import flora as F
from kit import flora_mats as FM
from kit import heightfield as HF


def _lips(kind, level, rnd):
    """(gx, lip z, Blender y of the face, length) for every creeper: plateau south cliffs and canyon far walls. The wall
    itself wanders off its cells (doc 241): `_drape` finds it by ray from well in front."""
    n = kind.shape[0]
    out = []
    for y in range(1, n - 1):
        for x in range(n):
            if kind[y, x] == 'c' and level[y + 1, x] < level[y, x] and kind[y + 1, x] != 'r':
                lv = int(level[y, x])
                out += [(x + rnd.random(), HF.H * lv, -y - lv, rnd.uniform(0.2, 0.95)) for _ in range(7)]
            elif kind[y, x] == 'n' and kind[y - 1, x] != 'n':
                out += [(x + rnd.random(), 0.0, -y, rnd.uniform(0.3, 1.8)) for _ in range(7)]
    return out


def _hit(scene, deps, origin):
    """The first face toward the camera (facing south) a ray running north from `origin` meets: a ray that starts
    inside rock meets the back of the near wall first, which is skipped."""
    o = Vector(origin)
    for _ in range(3):
        hit, loc, nrm, _i, _o, _m = scene.ray_cast(deps, o, Vector((0.0, 1.0, 0.0)), distance=4.0)
        if not hit:
            return None
        if nrm.y < -0.3:
            return loc
        o = loc + Vector((0.0, 0.01, 0.0))
    return None


def _drape(scene, x, z, face_y, length, steps=8):
    """Points down a face from just under its lip, each set a hair in front of the rock (a ray that misses, past an
    edge of the face, is skipped; two in a row end the strand)."""
    deps = bpy.context.evaluated_depsgraph_get()
    pts, misses = [], 0
    for k in range(steps + 1):
        loc = _hit(scene, deps, (x, face_y - 2.0, z - 0.05 - length * k / steps))
        if loc is None:
            misses += 1
            if misses == 2:
                break
            continue
        misses = 0
        pts.append(loc - Vector((0.0, 0.025, 0.0)))
    return pts


def _creepers(p, scene, kind, level, rnd, near):
    for x, z, face_y, length in _lips(kind, level, rnd):
        if near is not None and not near(x, -face_y - (z / HF.H if z > 0 else 0)):
            continue
        pts = _drape(scene, x, z, face_y, length)
        if len(pts) < 3:
            continue
        F.tube(p, pts, F.taper(len(pts), 0.01, 0.005), 1, 0.4, sides=4)
        for q in pts[:-1]:
            for _ in range(3):
                a = rnd.uniform(-1.4, 1.4)
                d = Vector((math.sin(a), -0.6, -math.cos(a) * 0.5))
                at = q + Vector((rnd.uniform(-0.05, 0.05), -0.01, rnd.uniform(-0.03, 0.03)))
                F.leaf(p, at, d, Vector((0, -1, 0.4)),
                       rnd.uniform(0.04, 0.075), 0.022, 0, rnd.random(), droop=0.3, segs=2)
        F.cluster(p, pts[0] + Vector((0, 0.03, 0.02)), (0.09, 0.07, 0.05), 14, 0.05, 0, rnd.uniform(0.3, 0.8))


def _ground(z, gx, gy):
    w = z.shape[0]
    return float(z[min(w - 1, round(gy * HF.S)), min(w - 1, round(gx * HF.S))])


def _ferns(p, kind, z, rnd, near):
    """Fern clumps on the canyon floors."""
    n = kind.shape[0]
    for y in range(n):
        for x in range(n):
            if kind[y, x] != 'n' or (near is not None and not near(x, y)):
                continue
            for _ in range(2 if rnd.random() < 0.7 else 0):
                gx, gy = x + rnd.random(), y + rnd.random()
                zz = _ground(z, gx, gy)
                if zz > -HF.CANYON * 0.85:
                    continue
                bx, by, bz = HF.to_blender(gx, gy, zz)
                for _ in range(rnd.randint(5, 9)):
                    F.frond(p, (bx, by, bz - 0.01), rnd.uniform(0, 6.3), rnd.uniform(0.18, 0.34), rnd.uniform(0.7, 1.2),
                            (2, 3), rnd.uniform(0.2, 0.8), leaflets=9, leaflet=0.07, width=0.014, gravity=1.1,
                            rachis=0.004, sides=3)


def _bank_spots(kind, rnd):
    """(gx, gy) of a reed clump in every river cell beside dry ground (three in four), near the side it shares."""
    n = kind.shape[0]
    out = []
    for y in range(n):
        for x in range(n):
            if kind[y, x] != 'w':
                continue
            for dx, dy in ((0, -1), (0, 1), (-1, 0), (1, 0)):
                if 0 <= x + dx < n and 0 <= y + dy < n and kind[y + dy, x + dx] == '.' and rnd.random() < 0.75:
                    along, off = rnd.random(), 0.25 + rnd.uniform(-0.1, 0.1)
                    gx = x + (along if dx == 0 else (off if dx < 0 else 1 - off))
                    gy = y + (along if dy == 0 else (off if dy < 0 else 1 - off))
                    out.append((gx, gy))
    return out


def _reeds(p, kind, z, rnd, near):
    """Reeds on the river banks, where the bank meets the water."""
    for gx, gy in _bank_spots(kind, rnd):
        if near is not None and not near(gx, gy):
            continue
        bx, by, bz = HF.to_blender(gx, gy, max(_ground(z, gx, gy), HF.WATER))
        for _ in range(rnd.randint(14, 26)):
            a = rnd.uniform(0, 6.3)
            F.leaf(p, (bx + rnd.uniform(-0.15, 0.15), by + rnd.uniform(-0.08, 0.08), bz - 0.01),
                   (math.cos(a) * 0.25, math.sin(a) * 0.25, 1.0), (math.cos(a), math.sin(a), 0.0),
                   rnd.uniform(0.25, 0.48), 0.012, 4, rnd.random(), droop=0.3, fold=0.2, segs=4, shape=F.lance)


def extras(scene, kind, level, field, mats, near=None):
    """Builds the creepers, ferns and reeds (after the terrain, which the creepers are draped on), and the fallen blocks."""
    rnd = random.Random(224)
    _land, z, _masks = field
    p = F.Plant(224)
    _creepers(p, scene, kind, level, rnd, near)
    _ferns(p, kind, z, rnd, near)
    _reeds(p, kind, z, rnd, near)
    TD.rocks(kind, level, field, mats['stone'], near, thick=6.0)
    return p.obj('jungle_growth', [FM.leaf('t_creeper', FM.BROAD, rough=0.5), FM.bark('t_vine', (0.06, 0.05, 0.03)),
                                   FM.leaf('t_fern', FM.FERN, rough=0.5), FM.leaf('t_fern_stalk', FM.FERN, trans=0.1),
                                   FM.leaf('t_reed', FM.REED, rough=0.45)])
