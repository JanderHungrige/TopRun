"""Granite boulders (doc 266): blocks the weather has rounded, with the level joints granite splits along worn in as grooves,
hollows and bulges, and flat broken faces where a piece came off. Built whole, not from a heightfield, so a block can
overhang, lean on another or lie split in two."""
import math

import bmesh
import bpy
from mathutils import Vector
from mathutils import noise as N


def _joint(q, z, seed, joints, depth):
    """How deep the level joints cut in at height z (as a share of the size)."""
    out = 0.0
    for k in range(joints):
        at = -0.62 + 1.3 * (k + 0.5) / joints + 0.12 * math.sin(seed * 3.1 + k * 2.3)
        off = (z - at + 0.1 * N.noise(q * 1.3 + Vector((0, 0, seed + k)))) / 0.045
        out = max(out, depth * math.exp(-off * off))
    return out


def boulder(name, size, loc, seed, mat, parent, rot=(0.0, 0.0, 0.0), square=3.2, joints=2, depth=0.055, rough=0.13, cuts=(), subdiv=5):
    """One boulder of half-sizes `size` with its middle at `loc`. `square`: 2 is an egg, 5 nearly a block. `cuts`: broken
    faces as (normal, distance from the middle as a share of the size)."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    off = Vector((seed * 5.17 % 31, seed * 2.39 % 17, seed * 7.7 % 23))
    planes = [(Vector(n).normalized(), d) for n, d in cuts]
    for v in bm.verts:
        n = v.co.normalized()
        r = (abs(n.x) ** square + abs(n.y) ** square + abs(n.z) ** square) ** (-1 / square)
        q = n * r + off
        r *= 1 + rough * 1.5 * N.noise(q * 0.9) + rough * 0.7 * N.noise(q * 2.3) + rough * 0.24 * N.noise(q * 6.1) + rough * 0.1 * N.noise(q * 14.0)
        r *= 1 - _joint(q, n.z * r, seed, joints, depth)
        p = n * r
        for pn, d in planes:  # what stands over a broken face is gone; the face itself is stepped and rough
            over = p.dot(pn) - d - 0.05 * N.noise(q * 2.1) - 0.02 * N.noise(q * 8.0)
            if over > 0:
                p -= pn * over
        v.co = Vector((p.x * size[0], p.y * size[1], p.z * size[2]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=math.radians(42))
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location, obj.rotation_euler = loc, rot
    return obj


def rubble(prefix, spots, seed, mat, parent):
    """Loose stones from (x, y, size): few-sided pieces of the same rock, half sunk."""
    for i, (x, y, s) in enumerate(spots):
        k = (seed + i * 3) % 11
        boulder(f'{prefix}{i}', (s * (1 + 0.04 * k), s * (0.75 + 0.03 * k), s * 0.62), (x, y, s * 0.22), seed + i, mat, parent,
                rot=(0.1 * math.sin(i * 2.1), 0.12 * math.cos(i * 1.7), i * 1.9), square=2.6, joints=0, rough=0.24,
                cuts=[((math.cos(i * 2.4), math.sin(i * 2.4), 0.5), 0.62)], subdiv=3)
