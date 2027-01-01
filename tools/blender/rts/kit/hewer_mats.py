"""The Ice Hewers' materials (doc 276) and the two things everything of theirs is made of: shaggy white pelt in long tufts
(`fur`, `mane`) and rough blocks and shards of pale blue ice (`block`, `shard`). One accent, dark madder red, for cords and
painted marks; no green, no scrap metal, no glow."""
import math
import random

import bmesh
from mathutils import Matrix, Vector

from kit import materials as M
from kit import shapes as S
from kit import winter_mats as WM


def skin(name='h_skin', base=(0.155, 0.195, 0.25)):
    """Blue-grey hide, darker in its folds, a little sheen of cold on it."""
    t = M.Tree(name)
    col = t.ramp(t.noise(5.0, 5.0, 0.6), 'Fac', [(0.28, (*[c * 0.62 for c in base], 1)), (0.55, (*base, 1)), (0.8, (*[min(1, c * 1.4) for c in base], 1))])
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.55
    t.bsdf.inputs['Subsurface Weight'].default_value = 0.1
    bump = t.node('ShaderNodeBump', Strength=0.35, Distance=0.02)
    t.link(t.noise(22.0, 6.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return t.mat


def pelt(name='h_pelt', tone=(0.74, 0.83, 0.95), deep=(0.15, 0.2, 0.29)):
    """Shaggy hair: white with frost at the tips, blue-grey where it lies deep (the sun is warm: a neutral white turns brown)."""
    t = M.Tree(name)
    col = t.ramp(t.noise(9.0, 6.0, 0.7), 'Fac', [(0.28, (*deep, 1)), (0.5, (*[c * 0.72 for c in tone], 1)), (0.74, (*tone, 1))])
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.85
    t.mat['nodust'] = True
    return t.mat


def clear(name='h_ice', strength=0.16):
    """Their ice: clear pale blue, white where it was struck, a cold light standing in it."""
    t = M.Tree(name)
    col = t.ramp(t.noise(4.0, 5.0, 0.6), 'Fac', [(0.28, (0.16, 0.36, 0.5, 1)), (0.55, (0.34, 0.58, 0.7, 1)), (0.8, (0.74, 0.88, 0.95, 1))])
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.link(col, 'Color', t.bsdf, 'Emission Color')
    t.bsdf.inputs['Emission Strength'].default_value = strength
    t.bsdf.inputs['Roughness'].default_value = 0.14
    t.bsdf.inputs['Coat Weight'].default_value = 0.6
    t.mat['nodust'] = True
    return t.mat


def bone(name='h_bone'):
    """Old bone: yellowed, grey where the weather sat in it, dark in its long cracks."""
    t = M.Tree(name)
    stain = t.ramp(t.noise(3.2, 8.0, 0.75), 'Fac', [(0.3, (0.17, 0.14, 0.1, 1)), (0.5, (0.42, 0.37, 0.27, 1)), (0.72, (0.6, 0.56, 0.45, 1))])
    crack = t.ramp(t.noise(11.0, 9.0, 0.8), 'Fac', [(0.3, (0.5, 0.46, 0.42, 1)), (0.6, (1, 1, 1, 1))])
    col = t.mix(stain, 'Color', crack, 'Color', blend='MULTIPLY')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.75
    bump = t.node('ShaderNodeBump', Strength=0.5, Distance=0.02)
    t.link(crack, 'Color', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return t.mat


def materials():
    """All of them; nothing of theirs is dusty from the ground up (materials.dust_low)."""
    out = {
        'skin': skin(), 'pelt': pelt(), 'grey': pelt('h_grey', (0.42, 0.42, 0.44), (0.12, 0.12, 0.14)), 'ice': clear(),
        'iron': M.plain('h_iron', (0.03, 0.032, 0.036), rough=0.45, metal=0.7, noise=0.3),
        'bone': bone(),
        'hide': M.plain('h_hide', (0.085, 0.06, 0.048), rough=0.85, noise=0.3),
        'wood': M.plain('h_wood', (0.13, 0.095, 0.07), rough=0.85, noise=0.35),
        'cord': M.plain('h_cord', (0.17, 0.02, 0.022), rough=0.95, noise=0.45),
        'eye': M.plain('h_eye', (0.9, 0.95, 1.0), rough=0.2, noise=0.0),
        'dark': M.plain('h_dark', (0.02, 0.022, 0.03), rough=0.9),
        'snow': WM.snow('h_snow'),
    }
    for m in out.values():
        m['nodust'] = True
    return out


def _tuft(bm, at, way, length, r, rnd):
    """One lock of hair: a three-sided spike from `at` along `way`, bent a little down at its tip."""
    way = way.normalized()
    side = way.cross(Vector((0.3, 0.2, 1.0))).normalized()
    up = way.cross(side)
    turn = rnd.uniform(0, 6.28)
    foot = [bm.verts.new(at + (side * math.cos(turn + k * 2.09) + up * math.sin(turn + k * 2.09)) * r) for k in range(3)]
    mid = at + way * length * 0.55
    ring = [bm.verts.new(mid + (v.co - at) * 0.75) for v in foot]
    tip = bm.verts.new(at + way * length + Vector((0, 0, -length * 0.22)))
    for k in range(3):
        n = (k + 1) % 3
        bm.faces.new((foot[k], foot[n], ring[n], ring[k]))
        bm.faces.new((ring[k], ring[n], tip))


def fur(name, half, loc, mat, parent, n=150, length=0.14, r=0.026, droop=1.1, seed=1, keep=None, rot=(0, 0, 0)):
    """An ellipsoid (`half` sizes) covered in tufts that hang: `keep(x, y, z)` on the unit sphere says where hair grows."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=9, radius=1.0)
    bmesh.ops.scale(bm, vec=Vector([h * 0.95 for h in half]), verts=bm.verts)
    for k in range(n):
        z = 1 - 2 * (k + 0.5) / n
        a = k * 2.39996 + rnd.uniform(-0.25, 0.25)
        ring = math.sqrt(max(0.0, 1 - z * z))
        u = Vector((ring * math.cos(a), ring * math.sin(a), z))
        if keep and not keep(u.x, u.y, u.z):
            continue
        at = Vector((u.x * half[0], u.y * half[1], u.z * half[2])) * 0.9
        way = Vector((u.x / half[0], u.y / half[1], u.z / half[2])).normalized() * 0.75 + Vector((0, 0, -droop * (0.4 + 0.6 * ring)))
        _tuft(bm, at, way, length * rnd.uniform(0.7, 1.25), r * rnd.uniform(0.8, 1.25), rnd)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = S._mesh_object(name, bm, mat, parent)
    obj.location, obj.rotation_euler = loc, rot
    return obj


def fringe(name, points, mat, parent, length=0.2, r=0.028, each=3, seed=1, out=(0, 0, 0)):
    """Strands hanging from a line of points: a mantle's hem, a cuff, a roof's edge."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    for a, b in zip(points, points[1:]):
        for k in range(each):
            p = Vector(a).lerp(Vector(b), (k + rnd.random()) / each)
            away = Vector((p.x - out[0], p.y - out[1], 0))
            way = (away.normalized() * 0.3 if away.length > 0.01 else Vector()) + Vector((rnd.uniform(-0.15, 0.15), rnd.uniform(-0.15, 0.15), -1))
            _tuft(bm, p, way, length * rnd.uniform(0.7, 1.3), r * rnd.uniform(0.8, 1.2), rnd)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return S._mesh_object(name, bm, mat, parent)


def ring(radius, z, n=12, centre=(0, 0), squash=1.0, start=0.0, sweep=2 * math.pi):
    """Points on an ellipse, closed when the sweep is the whole turn."""
    return [(centre[0] + math.cos(start + sweep * k / n) * radius, centre[1] + math.sin(start + sweep * k / n) * radius * squash, z) for k in range(n + 1)]


def block(name, size, loc, mat, parent, seed=1, rough=0.1, rot=(0, 0, 0), bevel=0.02):
    """A hewn block of ice: a box whose corners were knocked about."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    for v in bm.verts:
        v.co = Vector([c * s + rnd.uniform(-rough, rough) * s for c, s in zip(v.co, size)])
    obj = S._mesh_object(name, bm, mat, parent)
    obj.location, obj.rotation_euler = loc, rot
    return S._bevel(obj, bevel, segments=1, angle=20.0)


def shard(name, length, r, loc, way, mat, parent, seed=1, sides=5):
    """A long splinter of ice from `loc` along `way`, its point cut skew."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    low = [bm.verts.new((math.cos(k * 6.283 / sides) * r, math.sin(k * 6.283 / sides) * r, 0)) for k in range(sides)]
    high = [bm.verts.new((v.co.x * 0.72, v.co.y * 0.72, length * rnd.uniform(0.55, 0.75))) for v in low]
    tip = bm.verts.new((rnd.uniform(-r, r) * 0.4, rnd.uniform(-r, r) * 0.4, length))
    bm.faces.new(list(reversed(low)))
    for k in range(sides):
        n = (k + 1) % sides
        bm.faces.new((low[k], low[n], high[n], high[k]))
        bm.faces.new((high[k], high[n], tip))
    bm.transform(Matrix.Translation(loc) @ Vector(way).to_track_quat('Z', 'Y').to_matrix().to_4x4())
    return S._mesh_object(name, bm, mat, parent)
