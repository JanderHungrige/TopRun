"""What lies on a desert map's terrain (doc 241): blocks fallen from the cliffs, from fist to cart size, in heaps under
the notches; loose slabs on the rims; boulders on canyon floors and river banks. Built in the terrain's sheared space
(doc 186): a stone's foot goes where its ground point projects onto its cell, the stone itself stands upright."""
import math
import random

import bmesh
import bpy
from mathutils import Vector, noise

from kit import fields as F
from kit import heightfield as HF


def block_mesh(name, seed, mat, flat=0.7):
    """A broken block: the hull of a few points, its faces roughened and its edges worn."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    for _ in range(rnd.randint(9, 15)):
        v = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized() * rnd.uniform(0.8, 1.05)
        bm.verts.new((v.x * rnd.uniform(0.9, 1.15), v.y, v.z * flat))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    reach = max(v.co.length for v in bm.verts)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.07, segments=2, profile=0.6, affect='EDGES', clamp_overlap=True)
    for v in bm.verts:  # a bevel on a short edge can throw a corner far out: a black needle beside the stone (doc 254)
        if v.co.length > reach:
            v.co *= reach / v.co.length
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2, use_grid_fill=True)
    off = Vector((seed * 3.1, seed * 1.7, 0))
    for v in bm.verts:
        v.co += v.co.normalized() * (0.07 * noise.noise(v.co * 2.2 + off) + 0.035 * noise.noise(v.co * 6.0 + off))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    for poly in me.polygons:
        poly.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(32))
    return me


def _at(a, x, y):
    w = a.shape[0] - 1
    return a[min(w, max(0, round(y * HF.S))), min(w, max(0, round(x * HF.S)))]


def put(mesh, x, y, z, size, rnd, sink=0.25):
    """A stone on the ground point (x, y) of height z, turned and tilted at random, a part of it in the ground."""
    bx, by, bz = HF.to_blender(x, y, z)
    o = bpy.data.objects.new('block', mesh)
    bpy.context.scene.collection.objects.link(o)
    o.location = (bx, by, bz + size * (0.55 - sink))
    o.scale = (size * rnd.uniform(0.8, 1.25), size * rnd.uniform(0.75, 1.1), size * rnd.uniform(0.7, 1.05))
    o.rotation_euler = (rnd.uniform(-0.35, 0.35), rnd.uniform(-0.35, 0.35), rnd.uniform(0, 6.28))
    return o


def edges(kind, level):
    """Each level's outline as (level, signed distance)."""
    n = kind.shape[0]
    gx, gy = HF.sample_grid(n)
    return [(lv, F.outline(level >= lv, gx, gy, HF.S)) for lv in (1, 2) if (level >= lv).any()]


def _spots(rnd, n, count, near):
    """Random ground points over the map (`count` a cell); only those `near` what is rendered come out."""
    for _ in range(int(n * n * count)):
        x, y = rnd.uniform(0, n), rnd.uniform(0, n)
        if near is None or near(x, y):
            yield x, y


def fallen(kind, level, field, meshes, rnd, near, thick=9.0):
    """Blocks at the cliffs' feet: many small, a few large, crowded where the noise heaps the scree."""
    land, z, masks = field
    n = kind.shape[0]
    for lv, d in edges(kind, level):
        for x, y in _spots(rnd, n, thick, near):
            s = _at(d, x, y)
            if s < -1.0 or s > 1.45 or _at(masks['way'], x, y) > 0:
                continue
            heap = 0.5 + 0.9 * _at(land.slow, x, y)
            if 0.02 < s < 0.95:
                continue  # the wall itself
            rim = s >= 0.95
            if rnd.random() > (0.2 if rim else heap * (1 - abs(s + 0.1) / 1.1)):
                continue
            size = min(0.3, 0.05 * math.exp(rnd.gauss(0, 0.65))) * (1.0 if rim else 1.3)
            if rnd.random() < 0.03 and not rim:
                size = rnd.uniform(0.22, 0.38)
            put(rnd.choice(meshes), x, y, float(_at(z, x, y)), size, rnd)


def beside_ramps(field, meshes, rnd, n, near, count=14.0):
    """Stones rolled to the shoulders of the ramps, thinning out onto the way."""
    _land, z, masks = field
    for x, y in _spots(rnd, n, count, near):
        if rnd.random() < 0.55 * _at(masks['edge'], x, y):
            put(rnd.choice(meshes), x, y, float(_at(z, x, y)), min(0.24, 0.05 * math.exp(rnd.gauss(0, 0.6))), rnd)


def on_floors(field, meshes, rnd, n, near, count=1.6):
    """Boulders on canyon floors and along river banks."""
    _land, z, masks = field
    for x, y in _spots(rnd, n, count, near):
        if _at(masks['deep'], x, y) and rnd.random() < 0.5:
            put(rnd.choice(meshes), x, y, float(_at(z, x, y)), min(0.3, 0.07 * math.exp(rnd.gauss(0, 0.6))), rnd)
        elif _at(masks['river'], x, y) and _at(z, x, y) > HF.WATER - 0.08 and rnd.random() < 0.6:
            put(rnd.choice(meshes), x, y, float(_at(z, x, y)), min(0.16, 0.045 * math.exp(rnd.gauss(0, 0.5))), rnd)


def rocks(kind, level, field, mat, near, thick=9.0):
    """All the loose stone of a map: under the cliffs, beside the ramps, on canyon floors and river banks."""
    rnd = random.Random(241)
    meshes = [block_mesh(f'block{i}', 900 + i, mat, flat=rnd.uniform(0.55, 0.9)) for i in range(14)]
    fallen(kind, level, field, meshes, rnd, near, thick)
    beside_ramps(field, meshes, rnd, kind.shape[0], near)
    on_floors(field, meshes, rnd, kind.shape[0], near)


def extras(scene, kind, level, field, mats, near=None):
    rocks(kind, level, field, mats['stone'], near)
