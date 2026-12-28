"""The gate (doc 149): a heavy two-leaf steel gate between two wall pillars, hazard stripes and a warning lamp.
Frames <axis>_<state>: axis ew (the gate line runs east–west) or ns, state closed or open (leaves swung back), and a
damaged twin of each (_dmg). The pillars match the wall's, so the gate sits in a wall or a fence line."""
import math

from kit import build as B
from kit import materials as M
from kit import pieces as L
from kit import shapes as S

SET = 'army'
POST_X = 0.38
LEAF = 0.27
LEAF_H = 0.66


def _leaf(r, mat, side, open_):
    """A leaf hinged at its pillar; open, it swings back (north) by 95 degrees."""
    hinge = S.root(f'hinge{side}')
    hinge.parent = r
    hinge.location = (side * (POST_X - 0.13), 0.0, 0.0)
    hinge.rotation_euler.z = (-side * math.radians(95)) if open_ else 0.0
    x = -side * LEAF / 2
    parts = [S.box(f'leaf{side}', (LEAF, 0.05, LEAF_H), (x, 0, LEAF_H / 2 + 0.02), mat['paint'], hinge, bevel=0.008),
             S.box(f'leaf_band{side}', (LEAF, 0.056, 0.08), (x, 0, LEAF_H - 0.08), mat['stripes'], hinge, bevel=0.0)]
    for k in range(3):
        parts.append(S.box(f'leaf_rib{side}{k}', (LEAF - 0.04, 0.065, 0.03), (x, 0, 0.12 + k * 0.17), mat['metal'],
                           hinge, bevel=0.004))
    return parts


def _gate(axis, open_, damaged):
    def run():
        r = S.root(f'gate_{axis}')
        M.set_reference(r)
        mat = L.materials()
        if axis == 'ns':
            r.rotation_euler.z = math.radians(90)
        parts = []
        for side in (-1, 1):
            post = S.root(f'post{side}')
            post.parent = r
            post.location = (side * POST_X, 0, 0)
            parts += L.wall_post(post, mat)
            parts += _leaf(r, mat, side, open_)
        parts.append(S.cyl('warn', 0.035, 0.05, (POST_X, -0.04, L.WALL_H + 0.24), M.light('gate_amber', (1.0, 0.5, 0.05),
                                                                                         8.0), r, verts=10))
        parts.append(S.box('rail', (2 * POST_X, 0.06, 0.02), (0, 0, 0.01), mat['metal'], r, bevel=0.0))
        if damaged:
            L.damage(r, parts, mat, 'wall', seed=len(axis) + int(open_))
        return (0.0, 0.0, 0.35), 1.6
    return run


SHEETS = [{'name': 'gate', 'catcher': False, 'dust': True, 'grow': 0.3, 'east': 0.0, 'items': [
    (f'{axis}_{state}' + ('_dmg' if d else ''), _gate(axis, state == 'open', d))
    for d in (False, True) for axis in ('ew', 'ns') for state in ('closed', 'open')]}]
