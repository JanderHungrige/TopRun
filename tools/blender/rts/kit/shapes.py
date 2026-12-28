"""Hard-surface building blocks for the RTS models (doc 121): bevelled boxes, profiles pushed into prisms, cylinders,
pipes, sandbags. Every part is parented to the model's root so the whole model turns as one."""
import math

import bmesh
import bpy
from mathutils import Vector


def root(name='root'):
    """The empty every part hangs on; turning it turns the model."""
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _mesh_object(name, bm, mat, parent):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    if mat is not None:
        me.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    return obj


def _bevel(obj, width, segments=2, angle=35.0):
    if width <= 0:
        return obj
    mod = obj.modifiers.new('bevel', 'BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(angle)
    return obj


def _smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def box(name, size, loc, mat, parent=None, bevel=0.015, rot=(0.0, 0.0, 0.0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    obj = _mesh_object(name, bm, mat, parent)
    obj.location = loc
    obj.rotation_euler = rot
    return _bevel(obj, bevel)


def prism(name, profile, width, loc, mat, parent=None, bevel=0.015, axis='X'):
    """A 2D profile [(y, z), ...] (counter-clockwise) pushed `width` along X (centred), or along Y for axis='Y'
    (then the profile is [(x, z), ...])."""
    bm = bmesh.new()
    half = width / 2.0
    def co(a, z, s):
        return Vector((s, a, z)) if axis == 'X' else Vector((a, s, z))
    front = [bm.verts.new(co(a, z, -half)) for a, z in profile]
    back = [bm.verts.new(co(a, z, half)) for a, z in profile]
    bm.faces.new(list(reversed(front)) if axis == 'X' else front)
    bm.faces.new(back if axis == 'X' else list(reversed(back)))
    n = len(profile)
    for i in range(n):
        j = (i + 1) % n
        quad = [front[i], front[j], back[j], back[i]]
        bm.faces.new(quad if axis == 'X' else list(reversed(quad)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = _mesh_object(name, bm, mat, parent)
    obj.location = loc
    return _bevel(obj, bevel)


def cyl(name, radius, depth, loc, mat, parent=None, rot=(0.0, 0.0, 0.0), verts=20, bevel=0.008, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=radius,
                          radius2=radius if r2 is None else r2, depth=depth)
    obj = _mesh_object(name, bm, mat, parent)
    obj.location = loc
    obj.rotation_euler = rot
    _smooth(obj)
    return _bevel(obj, bevel, segments=1, angle=60.0)


def sphere(name, radius, loc, mat, parent=None, scale=(1.0, 1.0, 1.0), rot=(0.0, 0.0, 0.0), seg=16):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=radius)
    obj = _mesh_object(name, bm, mat, parent)
    obj.location = loc
    obj.scale = scale
    obj.rotation_euler = rot
    _smooth(obj)
    return obj


def pipe(name, points, radius, mat, parent=None):
    """A bent pipe or cable through the points."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for p, xyz in zip(sp.points, points):
        p.co = (*xyz, 1.0)
    obj = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(obj)
    cu.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    return obj


def sandbag(name, loc, mat, parent=None, rot_z=0.0, size=0.11):
    """A squashed, slightly lumpy sack."""
    s = sphere(name, size, loc, mat, parent, scale=(1.0, 0.62, 0.42), rot=(0.0, 0.0, rot_z), seg=12)
    mod = s.modifiers.new('lump', 'DISPLACE')
    tex = bpy.data.textures.new(name + '_tex', 'CLOUDS')
    tex.noise_scale = 0.08
    mod.texture = tex
    mod.strength = 0.012
    return s


def sandbag_row(prefix, start, step, count, z, mat, parent=None, rot_z=0.0, size=0.11):
    out = []
    for i in range(count):
        p = Vector(start) + Vector(step) * i
        out.append(sandbag(f'{prefix}{i}', (p.x, p.y, z), mat, parent, rot_z, size))
    return out


def text(name, body, loc, size, mat, parent=None, rot=(math.radians(90), 0.0, 0.0), extrude=0.003):
    """Stencilled numbers or letters, a hair proud of the surface."""
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.size = size
    cu.extrude = extrude
    cu.align_x = 'CENTER'
    obj = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(obj)
    cu.materials.append(mat)
    obj.location = loc
    obj.rotation_euler = rot
    if parent is not None:
        obj.parent = parent
    return obj


def frustum(name, bottom, top, z0, z1, loc, mat, parent=None, shift_y=0.0, bevel=0.02):
    """A block with sloped walls: `bottom` and `top` are (width, depth); the top may sit `shift_y` back or forward.
    Sloped walls catch the light from a camera that looks straight north, where upright side walls vanish."""
    bm = bmesh.new()
    (bw, bd), (tw, td) = bottom, top
    lo = [bm.verts.new((x * bw / 2, y * bd / 2, z0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    hi = [bm.verts.new((x * tw / 2, y * td / 2 + shift_y, z1)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    bm.faces.new(list(reversed(lo)))
    bm.faces.new(hi)
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new([lo[i], lo[j], hi[j], hi[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = _mesh_object(name, bm, mat, parent)
    obj.location = loc
    return _bevel(obj, bevel)


def on_slope(y0, y1, z0, z1, z):
    """A point on a sloped front wall that runs from (y0, z0) at the bottom to (y1, z1) at the top: its y at height z
    and the wall's tilt (radians about X) for parts laid flat on it."""
    t = (z - z0) / (z1 - z0)
    return y0 + (y1 - y0) * t, math.atan2(y0 - y1, z1 - z0)


def railing(prefix, corners, z, mat, parent=None, step=0.4, height=0.16):
    """Posts and two rails along a closed loop of (x, y) corners at roof height z."""
    parts = []
    loop = list(corners) + [corners[0]]
    for (ax, ay), (bx, by) in zip(loop, loop[1:]):
        n = max(1, round(math.hypot(bx - ax, by - ay) / step))
        for i in range(n):
            px, py = ax + (bx - ax) * i / n, ay + (by - ay) * i / n
            parts.append(cyl(f'{prefix}post{len(parts)}', 0.008, height, (px, py, z + height / 2), mat, parent,
                             verts=6, bevel=0.0))
    for k, h in enumerate((height, height * 0.5)):
        parts.append(pipe(f'{prefix}rail{k}', [(x, y, z + h) for x, y in loop], 0.007, mat, parent))
    return parts
