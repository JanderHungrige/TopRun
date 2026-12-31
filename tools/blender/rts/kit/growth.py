"""The Swarm's growths (doc 150): resin and chitin mounds. Shared materials, ribs, pores, roots, and the damaged state
(cracked plates knocked loose, spires broken, wounds that ooze green glow)."""
import math
import random

from kit import creature as C
from kit import materials as M
from kit import organic as O
from kit import shapes as S
from kit import twin

FRAGILE = ('pod', 'sac', 'plate')


def materials():
    return {'shell': O.chitin('g_chitin', base=(0.17, 0.03, 0.03)),
            'resin': O.chitin('g_resin', base=(0.13, 0.045, 0.03), ridge=(0.24, 0.1, 0.05), seams=False),
            'limb': O.limb('g_limb'), 'flesh': O.flesh('g_flesh'), 'glow': O.glow('g_glow'), 'bone': O.bone('g_bone'),
            'membrane': O.membrane('g_membrane'), 'mouth': M.plain('g_mouth', (0.03, 0.01, 0.01), rough=0.4)}


def ribs(r, mat, n, radius, height, centre=(0.0, 0.0), z0=0.05, prefix='rib'):
    """Chitin ribs arching from the ground up the mound."""
    out = []
    for i in range(n):
        a = i * 2 * math.pi / n + 0.2
        p0 = (centre[0] + math.cos(a) * radius, centre[1] + math.sin(a) * radius, z0)
        p1 = (centre[0] + math.cos(a) * radius * 0.55, centre[1] + math.sin(a) * radius * 0.55, height * 0.75)
        p2 = (centre[0] + math.cos(a) * radius * 0.15, centre[1] + math.sin(a) * radius * 0.15, height)
        out.append(C.cone(f'{prefix}{i}a', p0, p1, 0.07, 0.05, mat['limb'], r))
        out.append(C.cone(f'{prefix}{i}b', p1, p2, 0.05, 0.03, mat['limb'], r))
    return out


def pores(r, mat, pts, size=0.04):
    return [S.sphere(f'pore{i}', size, p, mat['glow'], r, scale=(1, 1, 0.6), seg=10) for i, p in enumerate(pts)]


def roots(r, mat, n, inner, outer, seed=3):
    rnd = random.Random(seed)
    out = []
    for i in range(n):
        a = i * 2 * math.pi / n + rnd.uniform(-0.2, 0.2)
        p0 = (math.cos(a) * inner, math.sin(a) * inner, 0.06)
        p1 = (math.cos(a + 0.15) * outer, math.sin(a + 0.15) * outer, 0.0)
        out.append(C.cone(f'root{i}', p0, p1, 0.06, 0.012, mat['limb'], r, verts=8))
    return out


def _snap_spires(parts, rnd):
    """Broken spires lose tip and eye together and leave their stump; the first one always goes."""
    for k in range(3):
        if k > 0 and rnd.random() < 0.5:
            continue
        for obj in parts:
            if obj.name.startswith((f'spire{k}b', f'spire_eye{k}')):
                obj.hide_render = True


def damage(r, parts, mat, size, seed):
    rnd = random.Random(seed)
    _snap_spires(parts, random.Random(seed + 1))
    for obj in parts:
        if any(k in obj.name for k in FRAGILE):
            if rnd.random() < 0.4:
                obj.hide_render = True
            else:
                obj.rotation_euler.x += rnd.uniform(-0.5, 0.5)
                obj.rotation_euler.y += rnd.uniform(-0.5, 0.5)
    wounds = []
    for i in range(7):
        a, d = rnd.uniform(0, 2 * math.pi), rnd.uniform(0.15, size * 0.32)
        wounds.append(S.sphere(f'wound{i}', rnd.uniform(0.05, 0.1), (math.cos(a) * d, math.sin(a) * d - 0.1,
                                                                    rnd.uniform(0.1, 0.5)), mat['glow'], r,
                               scale=(1.4, 1.0, 0.5), rot=(0, 0, a), seg=10))
    for i in range(6):
        a, d = rnd.uniform(0, 2 * math.pi), rnd.uniform(size * 0.25, size * 0.45)
        wounds.append(C.shell(f'shard{i}', rnd.uniform(0.06, 0.12), (math.cos(a) * d, math.sin(a) * d, 0.03),
                              mat['shell'], r, scale=(1.3, 0.8, 0.35), rot=(0, 0, a), bumps=0.0, seg=10))
    for i in range(4):
        a, d = rnd.uniform(0, 2 * math.pi), rnd.uniform(0.1, size * 0.4)
        wounds.append(S.sphere(f'ooze{i}', rnd.uniform(0.1, 0.18), (math.cos(a) * d, math.sin(a) * d, 0.0),
                               mat['glow'], r, scale=(1.5, 1.2, 0.08), seg=12))
    return parts + wounds


def brood(r, mat, size, seed, n=None):
    """What the second form of a growth has grown besides: egg sacs, a nub of chitin, runners over the ground."""
    rnd = random.Random(seed)
    out = []
    for i in range(4 + round(size) if n is None else n):
        a = i * 2.4 + twin.DETAIL * 1.1 + rnd.uniform(-0.3, 0.3)
        d = size * rnd.uniform(0.4, 0.47)
        x, y, s = math.cos(a) * d, math.sin(a) * d, rnd.uniform(0.07, 0.12)
        out.append(C.shell(f'nub{i}', s * 1.5, (x, y, 0.02), mat['resin'], r, scale=(1.2, 1.0, 0.6), rot=(0, 0, a), bumps=0.02, seg=12))
        out.append(S.sphere(f'sac{i}', s, (x, y, s * 1.1), mat['membrane'], r, scale=(0.9, 0.9, 1.15), seg=14))
        out.append(S.sphere(f'sac_core{i}', s * 0.5, (x, y, s), mat['glow'], r, seg=8))
        out.append(C.cone(f'runner{i}', (x, y, 0.03), (x * 0.5, y * 0.5, 0.12), 0.03, 0.05, mat['limb'], r, verts=7))
    return out


def litter(r, mat, size, seed):
    """What lies about the other sister (doc 250): shed shells, gnawed bones, thorns out of the ground, a puddle of glow."""
    rnd = random.Random(seed)
    out = []
    for i, (a, kind) in enumerate(zip((0.35, 0.95, 1.6, 2.2, 2.8, 3.5, 5.9), ('husk', 'bone', 'thorn', 'husk', 'bone', 'thorn', 'husk'))):
        a, d = a + rnd.uniform(-0.2, 0.2), size * rnd.uniform(0.42, 0.49)
        x, y = math.cos(a) * d, math.sin(a) * d
        if kind == 'husk':
            out += [C.shell(f'husk{i}_{k}', 0.11 - k * 0.02, (x + k * 0.1, y + k * 0.03, 0.03), mat['shell'], r, scale=(1.3, 0.8, 0.5), rot=(0, 0.2 * k, a + k * 0.4), bumps=0.02, seg=12) for k in range(3)]
        elif kind == 'bone':
            out += [C.cone(f'bone{i}_{k}', (x + rnd.uniform(-0.12, 0.12), y + rnd.uniform(-0.12, 0.12), 0.02), (x + rnd.uniform(-0.16, 0.16), y + rnd.uniform(-0.16, 0.16), rnd.uniform(0.02, 0.12)), 0.022, 0.012, mat['bone'], r, verts=7) for k in range(5)]
        else:
            out += [C.cone(f'thorn{i}_{k}', (x + k * 0.07 - 0.07, y + rnd.uniform(-0.04, 0.04), 0.0), (x * 1.04 + k * 0.1 - 0.1, y * 1.04, rnd.uniform(0.2, 0.36)), 0.035, 0.004, mat['limb'], r, verts=7) for k in range(3)]
            out.append(S.sphere(f'puddle{i}', 0.08, (x * 0.93, y * 0.93, 0.0), mat['glow'], r, scale=(1.4, 0.9, 0.1), seg=12))
    return out


def _grown_otherwise(parts, seed):
    """A sister's pods, spurs and ribs have grown a little larger, smaller or more bent (doc 250)."""
    if not twin.DETAIL:
        return
    rnd = twin.rng(seed)
    for obj in parts:
        if any(k in obj.name for k in ('pod', 'web', 'spur', 'rib', 'plate', 'nub', 'bone', 'spire', 'thorn')) and 'core' not in obj.name:
            obj.rotation_euler.z += rnd.uniform(-0.12, 0.12)
            obj.scale *= rnd.uniform(0.9, 1.12)


def sheet(name, size, model, height=1.2, sisters=3):
    """The growth's items sheet: 'done' and 'damaged' of it and its sisters (doc 250). Its second form (doc 237: the other way
    round, turned, with a brood at its foot) is the main building's, or kept for later."""
    def setup(damaged, v, detail):
        def run():
            twin.begin(detail)
            r = S.root(name)
            r.rotation_euler.z = twin.stance() * 2
            if v:
                r.scale.x = -1.0
                r.rotation_euler.z = 0.32
            M.set_reference(r)
            mat = materials()
            parts = model(r, mat)
            _grown_otherwise(parts, len(name))
            if v or detail == 1:
                parts += brood(r, mat, size, seed=len(name) + detail)
            elif detail:
                parts += litter(r, mat, size, seed=len(name))
            twin.shades(1.3)
            if damaged:
                damage(r, parts, mat, size, seed=len(name) * 3 + v)
            return (0.0, 0.0, height * 0.4), size + height * 0.9 + 0.4
        return run
    return [twin.items(name, setup, 2, sisters)]
