"""The lasher (doc 218): the Swarm's ground defence. A low chitin mound split by a glowing maw, rooted into the sand,
with three barbed tendrils rearing out of it, bone hooks at their tips, spurs down their backs; it whips what comes
within three cells. 2 × 2."""
import math

from kit import creature as C
from kit import growth as G
from kit import shapes as S

SET = 'hive'


def _tendril(r, mat, k, a, lean):
    """A tendril from the mound's shoulder up and over, tapering in five segments, spurs on its back, a hook at the tip."""
    parts = []
    pts = []
    for i in range(7):
        t = i / 6
        rise = math.sin(t * math.pi * 0.85) * 0.7
        reach = 0.26 + lean * t ** 1.4
        pts.append((math.cos(a) * reach, math.sin(a) * reach, 0.3 + rise))
    for i in range(6):
        r0, r1 = 0.09 - i * 0.012, 0.078 - i * 0.012
        parts.append(C.cone(f'tendril{k}{i}', pts[i], pts[i + 1], r0, r1, mat['flesh'], r))
        x, y, z = pts[i]
        parts.append(C.shell(f'scute{k}{i}', r0 * 0.9, (x, y, z + r0 * 0.5), mat['shell'], r, scale=(1.0, 1.0, 0.55),
                             bumps=0.0, seg=10))
        if 0 < i < 5:
            parts.append(C.cone(f'spur{k}{i}', (x, y, z + r0), (x * 0.9, y * 0.9, z + r0 + 0.12), 0.022, 0.003,
                                mat['bone'], r, verts=6))
    x, y, z = pts[-1]
    parts.append(C.cone(f'hook{k}', (x, y, z), (x * 1.08, y * 1.08, z - 0.22), 0.032, 0.004, mat['bone'], r, verts=6))
    parts.append(S.sphere(f'tip_glow{k}', 0.03, (x, y, z), mat['glow'], r, seg=8))
    return parts


def model(r, mat):
    parts = [C.shell('mound', 0.58, (0, 0, 0.02), mat['shell'], r, scale=(1.0, 0.92, 0.55), bumps=0.06, seg=24),
             C.shell('lip', 0.36, (0, 0.05, 0.24), mat['resin'], r, scale=(1.0, 0.8, 0.45), bumps=0.04, seg=20),
             S.sphere('maw', 0.24, (0, 0.06, 0.32), mat['glow'], r, scale=(1.0, 0.32, 0.25), seg=14),
             S.sphere('throat', 0.2, (0, 0.06, 0.3), mat['mouth'], r, scale=(0.9, 0.28, 0.2), seg=12)]
    for t in range(9):
        a = math.pi * (0.15 + 0.7 * t / 8)
        parts.append(C.cone(f'tooth{t}', (math.cos(a) * 0.22, 0.06 + math.sin(a) * 0.07, 0.34),
                            (math.cos(a) * 0.16, 0.06 + math.sin(a) * 0.04, 0.42), 0.022, 0.002, mat['bone'], r, verts=6))
    for k, a in enumerate((math.radians(100), math.radians(220), math.radians(330))):
        parts += _tendril(r, mat, k, a, 0.5 + 0.08 * k)
    for i in range(6):
        a = i * math.pi / 3 + 0.3
        parts.append(C.shell(f'plate{i}', 0.14, (math.cos(a) * 0.5, math.sin(a) * 0.46, 0.12), mat['shell'], r,
                             scale=(1.0, 0.7, 0.45), rot=(0, 0, a), bumps=0.02, seg=12))
    parts += G.ribs(r, mat, 5, 0.6, 0.42, prefix='lrib')
    parts += G.roots(r, mat, 9, 0.55, 0.92, seed=21)
    parts += G.pores(r, mat, [(math.cos(a) * 0.36, math.sin(a) * 0.32, 0.26) for a in (0.9, 2.3, 4.1, 5.4)])
    return parts


SHEETS = G.sheet('lasher', 2, model, height=1.3, sisters=1)
