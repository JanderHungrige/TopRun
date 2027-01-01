"""The Ice Hewers' sleds and riders (doc 276): runners of bone, decks of planks lashed with madder cord, a rider posed once."""
import math

from mathutils import Vector

from kit import figure as F
from kit import hewer_figure as HF
from kit import hewer_mats as H
from kit import shapes as S

R90 = math.radians(90)


def beam(name, a, b, r, mat, parent, r2=None, verts=8):
    """A round pole from a to b."""
    a, b = Vector(a), Vector(b)
    obj = S.cyl(name, r, (b - a).length, (a + b) / 2, mat, parent, verts=verts, r2=r2)
    obj.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    return obj


def rib(name, points, r, mat, parent, r2=None, steps=5):
    """A grown thing, no tube: a curve through the points, thickest a third along it, thin towards its end (`r2`)."""
    pts = [Vector(p) for p in points]
    line = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for k in range(steps):
            t = k / steps
            line.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    line.append(pts[-1])
    obj = S.pipe(name, line, r, mat, parent)
    thin = (r2 if r2 is not None else r * 0.5) / r
    for k, p in enumerate(obj.data.splines[0].points):
        t = k / (len(line) - 1)
        p.radius = (0.86 + 0.42 * t if t < 0.33 else 1.0 + (thin - 1.0) * ((t - 0.33) / 0.67) ** 1.3) * (1 + 0.07 * math.sin(k * 2.3))
    return obj


def wrap(name, at, way, r, mat, parent, long=0.1):
    """Cord wound round a pole or a crossing: turns of uneven width, one end hanging."""
    way, n = Vector(way).normalized(), max(2, round(long / 0.032))
    parts = []
    for k in range(n):
        o = S.cyl(f'{name}{k}', r * (1.0 + 0.1 * ((k * 5) % 3)), long / n * 0.8, Vector(at) + way * (long * ((k + 0.5) / n - 0.5)), mat, parent, verts=10, bevel=0.004)
        o.rotation_euler = (way + Vector((0.09 * math.sin(k * 2.1), 0.09 * math.cos(k * 1.7), 0))).to_track_quat('Z', 'Y').to_euler()
        parts.append(o)
    end = Vector(at) + Vector((r * 0.9, r * 0.7, -0.01))
    parts.append(S.pipe(f'{name}_end', [end, end + Vector((0.02, 0.02, -0.07)), end + Vector((0.01, 0.03, -0.16))], 0.009, mat, parent))
    return parts


def runners(parent, mat, x, back, front, lift=0.34, r=0.04):
    """Two long runners cut from a beast's ribs, curling up before the sled."""
    for side in (-1, 1):
        way = [(side * x, back, 0.05), (side * x, back * 0.3, 0.035), (side * x, front * 0.6, 0.04), (side * x, front, 0.12),
               (side * x * 0.96, front + 0.16, lift * 0.75), (side * x * 0.9, front + 0.13, lift + 0.06)]
        rib(f'runner{side}', way, r, mat['bone'], parent, r2=r * 0.55)


def deck(parent, mat, x, back, front, z, n=6):
    """Planks across the runners on short posts, corded at the ends."""
    step = (front - back) / n
    for side in (-1, 1):
        beam(f'rail{side}', (side * x * 0.86, back, z), (side * x * 0.86, front, z), 0.032, mat['wood'], parent)
        for k in range(3):
            y = back + (front - back) * (0.12 + 0.38 * k)
            beam(f'post{side}{k}', (side * x, y, 0.04), (side * x * 0.86, y, z), 0.026, mat['bone'], parent)
            S.cyl(f'post_cord{side}{k}', 0.045, 0.05, (side * x * 0.87, y, z), mat['cord'], parent, rot=(R90, 0, 0), verts=8)
    for k in range(n):
        S.box(f'plank{k}', (x * (1.75 + 0.1 * (k % 2)), step * 0.86, 0.035), (0.01 * (k % 3), back + step * (k + 0.5), z + 0.04), mat['wood'], parent, rot=(0, 0, 0.03 * (k % 2)), bevel=0.008)


def rider(name, parent, loc, scale, pose, seed=1, turn=0.0, gear=None):
    """An Ice Hewer posed once and hung on a sled or a beast; `scale` in the parent's own units."""
    j, mat = HF.build(name, scale, seed)
    if gear:
        gear(j, mat)
    F.apply(j, pose)
    j['root'].parent = parent
    j['root'].location = loc
    j['root'].rotation_euler.z = turn
    return j, mat


SEATED = {'chest': (-10, 0, 0), 'head': (8, 0, 0), 'hip-1': (80, 12, 0), 'hip1': (80, -12, 0), 'knee-1': (-78, 0, 0), 'knee1': (-78, 0, 0),
          'shoulder-1': (52, 12, 0), 'shoulder1': (52, -12, 0), 'elbow-1': (34, 0, 0), 'elbow1': (34, 0, 0), 'drop': F.HIP_Z}
ASTRIDE = {**SEATED, 'hip-1': (58, 44, 0), 'hip1': (58, -44, 0), 'knee-1': (-70, 0, 0), 'knee1': (-70, 0, 0)}


def lashed_blocks(parent, mat, at, n, size=0.2, seed=1):
    """Blocks of ice stacked and corded: what a sled carries."""
    for k in range(n):
        x, z = (k % 2 - 0.5) * size * 1.1, (k // 2) * size * 0.86
        H.block(f'stack{seed}{k}', (size, size * 1.1, size * 0.85), (at[0] + x, at[1] + 0.02 * k, at[2] + z), mat['ice'], parent, seed=seed + k, rot=(0, 0, 0.12 * (k % 3 - 1)))
