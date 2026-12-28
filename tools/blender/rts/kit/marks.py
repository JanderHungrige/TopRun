"""Markings shared by the role units (doc 171): the first-aid sign, a white cross on a green square (ISO 7010 E003),
never a red cross or a red crescent (protected emblems)."""
import math

from kit import figure as F
from kit import materials as M
from kit import shapes as S

FACE = {  # the rotation that turns a sign lying face-up (+Z) to face this way
    'up': (0.0, 0.0, 0.0),
    'right': (0.0, math.radians(90), 0.0),
    'left': (0.0, math.radians(-90), 0.0),
    'back': (math.radians(90), 0.0, 0.0),
    'front': (math.radians(-90), 0.0, 0.0),
}


def aid_materials():
    """The sign's green and white; plain colours the camo tint leaves alone (no mask)."""
    return M.plain('aid_green', (0.0, 0.24, 0.1), rough=0.55, noise=0.1), M.plain('aid_white', (0.9, 0.9, 0.86), rough=0.6, noise=0.05)


def first_aid(name, parent, loc, face, size, mats):
    """A first-aid sign `size` across at `loc` on `parent`, facing `face` (a FACE key)."""
    green, white = mats
    sign = F.joint(name, parent, loc)
    sign.rotation_euler = FACE[face]
    t = size * 0.08
    S.box(f'{name}_plate', (size, size, t), (0, 0, 0), green, sign, bevel=t * 0.3)
    bar = size * 0.22
    S.box(f'{name}_bar', (size * 0.66, bar, t), (0, 0, t * 0.6), white, sign, bevel=0.0)
    S.box(f'{name}_post', (bar, size * 0.66, t * 1.2), (0, 0, t * 0.7), white, sign, bevel=0.0)  # proud of the bar
    return sign
