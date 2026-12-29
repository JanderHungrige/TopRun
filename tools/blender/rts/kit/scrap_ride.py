"""Wave 16's Warpack vehicles' parts (doc 202): spoked wheels that turn over the walk frames, scrap plates, girders and
the brute crews that sit in them. In the vehicle's model units (forward +Y), materials from brute_figure.materials."""
import math

from kit import brute_figure as B
from kit import figure as F
from kit import materials as M
from kit import shapes as S

R90 = math.radians(90)
SEATED = {'chest': (-12, 0, 0), 'head': (8, 0, 0), 'shoulder-1': (50, 20, 0), 'shoulder1': (50, -20, 0),
          'elbow-1': (50, 0, 0), 'elbow1': (50, 0, 0), 'hip-1': (70, 10, 0), 'hip1': (70, -10, 0),
          'knee-1': (-70, 0, 0), 'knee1': (-70, 0, 0)}


def wheel(name, loc, r, w, mat, parent):
    """A tyre on a rusted rim with two crossed spokes, on a joint of its own so a pose can spin it."""
    hub = F.joint(name, parent, loc)
    rubber = M.rubber()
    S.cyl(f'{name}_tyre', r, w, (0, 0, 0), rubber, hub, rot=(0, R90, 0), verts=18)
    S.cyl(f'{name}_rim', r * 0.66, w * 1.06, (0, 0, 0), mat['iron'], hub, rot=(0, R90, 0), verts=14)
    for k in range(2):
        S.box(f'{name}_spoke{k}', (w * 1.14, r * 1.2, r * 0.16), (0, 0, 0), mat['rust'], hub,
              rot=(k * R90, 0, 0), bevel=0.004)
    S.cyl(f'{name}_cap', r * 0.18, w * 1.2, (0, 0, 0), mat['metal'], hub, rot=(0, R90, 0), verts=10)
    return hub


def spin(hubs, frame, step=math.radians(22.5)):
    """Turns the wheels to a walk frame (two crossed spokes repeat every 90°, so four frames make a turn)."""
    for h in hubs:
        h.rotation_euler = (-frame * step, 0, 0)


def plate(name, size, loc, mat, parent, tilt=(0.0, 0.0, 0.0)):
    """A scrap plate with a weld seam along its top."""
    p = S.box(name, size, loc, mat, parent, rot=tilt, bevel=0.012)
    return p


def girder(name, a, b, mat, parent, w=0.07):
    """A box girder from point a to point b."""
    ax, ay, az = a
    bx, by, bz = b
    length = math.dist(a, b)
    mid = ((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2)
    pitch = math.atan2(bz - az, math.hypot(bx - ax, by - ay))
    yaw = math.atan2(-(bx - ax), by - ay)
    return S.box(name, (w, length, w), mid, mat, parent, rot=(pitch, 0, yaw), bevel=0.006)


def crew(name, parent, loc, scale, pose=None):
    """A brute sitting where `loc` puts his hips; returns his joints."""
    j, _ = B.build(name, scale)
    j['root'].parent = parent
    j['root'].location = (loc[0], loc[1], loc[2] - F.HIP_Z * scale)
    F.apply(j, {**SEATED, **(pose or {})})
    return j
