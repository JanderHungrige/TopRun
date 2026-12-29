"""Building blocks for the Swarm's creatures (doc 150): smoothed shell segments, cones between two points, jointed
legs and the walking gait. A creature is modelled about one unit long and scaled into cells by its asset; +Y is
forward. Legs are chains of empties (hip, knee) posed per frame like the figure kit."""
import math

import bpy
from mathutils import Vector

from kit import figure as F
from kit import materials as M
from kit import organic as O
from kit import shapes as S


def shell(name, radius, loc, mat, parent, scale=(1, 1, 1), rot=(0, 0, 0), bumps=0.04, seg=20):
    """A smoothed, bumpy shell segment."""
    obj = S.sphere(name, radius, loc, mat, parent, scale=scale, rot=rot, seg=seg)
    sub = obj.modifiers.new('sub', 'SUBSURF')
    sub.levels = 1
    sub.render_levels = 1
    if bumps > 0:
        mod = obj.modifiers.new('bumps', 'DISPLACE')
        tex = bpy.data.textures.new(name + '_tex', 'VORONOI')
        tex.noise_scale = 0.25
        mod.texture = tex
        mod.strength = bumps
        mod.mid_level = 0.6
    return obj


def cone(name, p0, p1, r0, r1, mat, parent, verts=10):
    """A tapered limb from p0 (radius r0) to p1 (radius r1), in parent space. (Until wave 18 the radii were the wrong
    way round, doc 212.)"""
    a, b = Vector(p0), Vector(p1)
    d = b - a
    obj = S.cyl(name, r0, d.length, (a + b) / 2, mat, parent, verts=verts, r2=r1)
    obj.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()  # the cone's foot (r0) at p0, its top (r1) at p1
    return obj


def leg(prefix, parent, hip, knee, foot, r, mats, claw=0.06):
    """A jointed leg: hip joint at `hip`, femur to `knee`, tibia to `foot` (parent space); returns (hip, knee)
    empties. `mats` = (shell, joint knob)."""
    h = F.joint(prefix + 'hip', parent, hip)
    k_loc = Vector(knee) - Vector(hip)
    cone(prefix + 'femur', (0, 0, 0), k_loc, r, r * 0.8, mats[0], h)
    S.sphere(prefix + 'knob', r * 1.05, k_loc, mats[1], h, seg=10)
    k = F.joint(prefix + 'knee', h, k_loc)
    f_loc = Vector(foot) - Vector(knee)
    cone(prefix + 'tibia', (0, 0, 0), f_loc, r * 0.8, r * 0.3, mats[0], k)
    tip = f_loc + f_loc.normalized() * claw
    cone(prefix + 'claw', f_loc, tip, r * 0.3, 0.004, mats[1], k, verts=6)
    return h, k


def legs6(j, body, width, ys, ground, reach, r, mats, prefix='l', knee_up=0.18, spread=0.22):
    """Pairs of legs along the body at `ys` (front to back), hips `width` out at the body's height, feet `reach`
    further out on the ground (`ground` = the ground's z in the body's space), the front ones reaching forward."""
    n = len(ys)
    for i, y in enumerate(ys):
        fan = spread * (1 - 2 * i / max(1, n - 1))
        for side in (-1, 1):
            hip = (side * width, y, 0.0)
            knee = (side * (width + reach * 0.55), y + fan * 0.5, knee_up)
            foot = (side * (width + reach), y + fan, ground)
            name = f'{prefix}{i}{"r" if side > 0 else "l"}'
            j[name + 'hip'], j[name + 'knee'] = leg(name, body, hip, knee, foot, r, mats)


TRIPOD_A = {'l0l', 'l1r', 'l2l'}  # front left, middle right, back left move together
SIX = ('l0l', 'l0r', 'l1l', 'l1r', 'l2l', 'l2r')
YAW = [1.0, 0.0, -1.0, 0.0]  # group A: forward, passing back, back, swinging forward
LIFT_A = [0.0, 0.0, 0.0, 1.0]
LIFT_B = [0.0, 1.0, 0.0, 0.0]


def gait(frame, legs=SIX, swing=22.0, lift=18.0, group_a=TRIPOD_A):
    """Hip angles for walk frame 0–3: two leg groups in turn, each swept back on the ground, then lifted and swung
    forward. A hip turns about Z to swing and rolls about Y to lift."""
    pose = {}
    for name in legs:
        a = name in group_a
        sweep = YAW[frame] * (1.0 if a else -1.0)
        up = lift * (LIFT_A if a else LIFT_B)[frame]
        side = 1.0 if name.endswith('r') else -1.0
        pose[name + 'hip'] = (0.0, -side * up, side * sweep * swing)
    return pose


def apply(j, pose):
    """Every joint to the pose (unnamed ones straight); 'name@' keys move a joint."""
    for name, obj in j.items():
        if name == 'root' or obj.type != 'EMPTY':
            continue
        obj.rotation_euler = tuple(math.radians(a) for a in pose.get(name, (0, 0, 0)))
        if name + '@' in pose:
            obj.location = pose[name + '@']
        obj.scale = (pose.get(name + '%', 1.0),) * 3


def walk(frame, base=None, bob=0.02, **kw):
    """A walk frame over a base pose: the gait, and the body bobbing on the passing frames."""
    pose = dict(base or {})
    pose.update(gait(frame, **kw))
    return pose


def start(name, scale, body_z, base=(0.18, 0.03, 0.03)):
    """A creature's root (scaled into cells), its body joint and its materials (texture space = the root)."""
    root = S.root(name)
    root.scale = (scale, scale, scale)
    M.set_reference(root)
    mat = O.materials(name, base)
    return {'root': root, 'body': F.joint('body', root, (0, 0, body_z))}, mat


def eyes(parent, mat, pts, r=0.03):
    for i, p in enumerate(pts):
        S.sphere(f'eye{i}', r, p, mat['glow'], parent, seg=10)


def spines(prefix, parent, mat, pts, length=0.1, r=0.025):
    """Bone spines standing up and back from the given points."""
    for i, (x, y, z) in enumerate(pts):
        cone(f'{prefix}{i}', (x, y, z), (x * 1.3, y - length * 0.5, z + length), r, 0.003, mat['bone'], parent, verts=6)
