"""Snow as a thing (doc 273): what has drifted up round the foot of whatever stands in it and melts out into the ground's own
white; caps on flat tops; icicles along an edge."""
import math

import numpy as np

from assets.land_jungle import _faded
from kit import fields as K
from kit import flora as F
from kit import rockform as R
from kit import winter_mats as WM

TONES = [(0.0, WM.SNOW_SHADE), (0.5, (*WM.SNOW, 1)), (1.0, WM.SNOW_LIT)]


def drift(r, w, h, seed, high=0.1, much=1.0, lee=0.25, soft=0.55, tones=None, wild=0.14):
    """Snow banked up round a foot of `w` x `h` cells: highest against what stands there and on its lee (east) side, gone to
    nothing at the rim, which the piece's transparency melts away. With other `tones` it is the soot a fire leaves."""
    q = R.Patch(w + 1.1, h + 1.1, seed)
    x = q.x - lee * 0.3
    d = 1 - ((np.abs(x) / (w / 2 + 0.34)) ** 2.3 + (np.abs(q.y) / (h / 2 + 0.3)) ** 2.3) ** (1 / 2.3) + wild * q.slow + 0.36 * wild * q.fine
    near = K.step(1 - np.maximum(np.abs(q.x) / q.x.max(), np.abs(q.y) / q.y.max()), 0.0, 0.14)
    bank = K.step(d, 0.0, 0.42)
    q.z = np.maximum(0, high * bank * (1 + 0.35 * q.slow + lee * np.clip(q.x, -1, 1)) + 0.004 * q.fine)
    q.tone = np.clip(0.52 + 0.16 * q.slow + 0.1 * q.fine, 0, 1)
    q.fade = much * K.step(d, -0.02, soft) * near
    q.mesh('drift', _faded('w_drift' if tones is None else 'w_soot', tones or TONES, 0.75, 0.3), r)
    return q


def cap(p, at, size, mat=1, thick=0.05, n=3):
    """A cushion of snow on a flat top of half-size `size` = (x, y)."""
    for k in range(n):
        sx, sy = size[0] * (0.72 if k else 0.98), size[1] * (0.72 if k else 0.98)
        x, y = (0, 0) if k == 0 else (math.cos(k * 2.6) * size[0] * 0.3, math.sin(k * 2.6) * size[1] * 0.3)
        F.blob(p, (at[0] + x, at[1] + y, at[2] + thick * (0.25 + 0.3 * k)), (sx, sy, thick), mat, 0.5, subdiv=3, rough=0.05)


def icicles(p, a, b, n, length=0.2, mat=2, r0=0.015):
    """Icicles hanging from the edge a → b, in uneven teeth."""
    a, b = F.Vector(a), F.Vector(b)
    for i in range(n):
        q = a.lerp(b, (i + p.r.random() * 0.9) / n)
        ln = length * (0.25 + p.r.random() ** 1.6)
        F.tube(p, [q + F.Vector((0, 0, 0.01)), q - F.Vector((0, 0, ln * 0.5)), q - F.Vector((0, 0, ln))], [r0, r0 * 0.6, 0.0012], mat, p.r.random(), sides=5, cap=False)
