"""A building site (doc 249), two items sheets the game puts together (src/render/rts/site-look.ts): the ground with what
lies ready, one tier of scaffold behind and one before the building (stacked tier on tier) and the crane's mast; and the
crane's arm in steps of a turn with its load, which cast no shadow. Sizes 2 and 3 are the footprints in cells;
everything stands round the footprint's middle, the crane round its own foot. The game reads TIER, ARM, ARM_STEP and MAST from src/data/rts/site-art.ts: keep them the same."""
import math
import random

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import dress as D
from kit import materials as M
from kit import shapes as S

SET = 'army'
TIER = 0.46  # cells: the height of one tier of scaffold
MAST = 2.3   # the height the crane's arm turns at
ARM = 1.75   # its reach
ARM_STEP = 3  # degrees between two frames of the arm
ARMS = 25    # frames: 0° points north, then clockwise to 72° (nearly east)


def _earth():
    t = M.Tree('s_earth')
    n = t.noise(5.0, 6.0, 0.7)
    t.link(t.ramp(n, 'Fac', [(0.3, (0.085, 0.055, 0.033, 1)), (0.7, (0.19, 0.125, 0.075, 1))]), 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.97
    return t.mat


def _mats():
    return {**B.materials(0), 'earth': _earth(), 'primer': M.plain('s_primer', (0.36, 0.12, 0.05), rough=0.75, noise=0.35)}


def _pit(r, m, rnd, h):
    """The dug ground under it all: a trodden patch with a ragged edge, flat and dark."""
    out = []
    for i in range(22):
        a = i / 22 * 2 * math.pi + rnd.uniform(-0.12, 0.12)
        d = h * 0.72 * min(1.2, 1 / max(abs(math.cos(a)), abs(math.sin(a))))
        out.append(S.sphere('pit', rnd.uniform(0.24, 0.38) * h, (math.cos(a) * d, math.sin(a) * d, 0.0), m['earth'], r,
                            scale=(1.0, 1.0, 0.009), rot=(0, 0, rnd.uniform(0, 3)), seg=12))
    return out + [S.cyl('pit', h * 0.8, 0.008, (0, 0, 0.0), m['earth'], r, verts=14, bevel=0.0)]


def _spoil(r, m, rnd, h):
    """The dug earth thrown up round the hole: many small clods in loose heaps, open where people walk in."""
    out = []
    for i in range(17):
        a = i / 17 * 2 * math.pi + rnd.uniform(-0.12, 0.12)
        if (abs(math.cos(a)) < 0.42 and math.sin(a) < 0) or rnd.random() < 0.2:
            continue
        d = h * min(1.18, 1 / max(abs(math.cos(a)), abs(math.sin(a)))) * rnd.uniform(0.88, 0.98)
        x, y, w = math.cos(a) * d, math.sin(a) * d, rnd.uniform(0.09, 0.17)
        out.append(S.sphere('heap', w, (x, y, -0.01), m['earth'], r, scale=(1.5, 1.1, 0.42), rot=(0, 0, rnd.uniform(0, 3)), seg=12))
        for _ in range(16):
            b, e = rnd.uniform(0, 6.28), w * rnd.random() ** 0.6 * 1.7
            z = max(0.0, w * 0.4 * (1 - e / (w * 1.5)))
            out.append(S.sphere('clod', rnd.uniform(0.016, 0.042), (x + math.cos(b) * e, y + math.sin(b) * e, z), m['earth'], r,
                                scale=(1.2, 1.0, 0.8), rot=(0, 0, b), seg=6))
    for _ in range(int(h * 34)):
        a, d = rnd.uniform(0, 6.28), h * rnd.uniform(0.6, 1.08)
        out.append(S.sphere('crumb', rnd.uniform(0.008, 0.02), (math.cos(a) * d, math.sin(a) * d, 0.012), m['earth'], r, seg=6))
    return out


def _slab(r, m, rnd, h):
    """The floor: poured in fields of their own sizes, one of them still a mesh of bars on the bare earth."""
    n = 3 if h > 1.2 else 2
    w = 2 * h * 0.82 / n
    open_field = (n - 1, n - 1)
    lines = [[-h * 0.82 + w * i + (0 if i in (0, n) else rnd.uniform(-0.12, 0.12) * w) for i in range(n + 1)] for _ in range(2)]
    out = []
    for i in range(n):
        for k in range(n):
            (x0, x1), (y0, y1) = (lines[0][i], lines[0][i + 1]), (lines[1][k], lines[1][k + 1])
            if (i, k) == open_field:
                out += _mesh(r, m, rnd, x0, x1, y0, y1)
                continue
            cut = rnd.uniform(0.02, 0.09)
            out.append(S.box('slab', (x1 - x0 - 0.02, y1 - y0 - cut, 0.05), ((x0 + x1) / 2, (y0 + y1) / 2 + cut * rnd.uniform(-0.5, 0.5), rnd.uniform(0.01, 0.03)),
                             m['conc'], r, rot=(0, 0, rnd.uniform(-0.05, 0.05)), bevel=0.018))
    for i in range(int(h * 9)):
        x = -h * 0.8 + i * (h * 1.6) / (h * 9) + rnd.uniform(-0.04, 0.04)
        y = h * 0.8 if rnd.random() < 0.5 else -h * 0.8
        tip = (x + rnd.uniform(-0.04, 0.04), y + rnd.uniform(-0.04, 0.04), rnd.uniform(0.08, 0.2))
        out.append(S.pipe('bar', [(x, y, 0.02), tip], 0.008, m['rust'], r))
    return out


def _mesh(r, m, rnd, x0, x1, y0, y1):
    """Steel mesh laid out for the next pour."""
    out = []
    for i in range(8):
        k = i / 7
        x, y = x0 + (x1 - x0) * k, y0 + (y1 - y0) * k
        out.append(S.pipe('mesh', [(x, y0, 0.03), (x + rnd.uniform(-0.02, 0.02), y1, 0.03)], 0.008, m['rust'], r))
        out.append(S.pipe('mesh', [(x0, y, 0.04), (x1, y + rnd.uniform(-0.02, 0.02), 0.04)], 0.008, m['rust'], r))
    return out


def _pegs(r, m, rnd, h):
    """Pegs and a rope round it all."""
    e = h * 1.06
    at = [(-e, -e), (0.1, -e * 1.02), (e, -e), (e * 1.02, 0.1), (e, e), (-0.1, e), (-e, e), (-e * 1.02, -0.1)]
    out = [S.cyl('peg', 0.016, 0.24, (x, y, 0.1), m['wood'], r, rot=(rnd.uniform(-0.15, 0.15), rnd.uniform(-0.15, 0.15), 0), verts=6, bevel=0.0) for x, y in at]
    for a, b in zip(at, at[1:] + at[:1]):
        out += D.cable(r, m, (*a, 0.2), (*b, 0.2), 0.05, 0.006)
    return out


def ground(size):
    def model(r, m, rnd):
        h = size / 2
        parts = _pit(r, m, rnd, h) + _spoil(r, m, rnd, h) + _slab(r, m, rnd, h) + _pegs(r, m, rnd, h)
        parts += C.put(r, m, C.planks, -h * 0.55, -h * 0.72, 0.2, n=8, length=0.55) + C.put(r, m, C.sacks, h * 0.6, -h * 0.7, 0.4)
        parts += C.put(r, m, L.pipes, h * 0.35, h * 0.45, 1.2, length=0.7) + C.put(r, m, L.barrow, h * 0.05, -h * 0.55, 2.2)
        for i in range(5):
            parts.append(S.box('girder', (0.05, 0.75, 0.05), (-h * 0.5 + i * 0.07, h * 0.3, 0.06 + (i % 2) * 0.05), m['primer'], r, rot=(0, 0, 0.5 + i * 0.03), bevel=0.006))
        if size > 2:
            parts += C.put(r, m, C.pallet, h * 0.55, -0.1, 0.3) + C.put(r, m, L.timber, -h * 0.55, -h * 0.25, -0.4)
        return parts
    return model


def _run(r, m, rnd, a, b, z, deck=True):
    """One side's bay row from `a` to `b`: poles that stand a little out of true, ledgers, a brace, planks to walk on."""
    n = max(2, round(math.hypot(b[0] - a[0], b[1] - a[1]) / 0.58))
    at = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
    out = []
    for x, y in at:
        out.append(S.pipe('pole', [(x, y, z), (x + rnd.uniform(-0.008, 0.008), y, z + TIER + 0.02)], 0.017, m['steel'], r))
        out.append(S.cyl('clamp', 0.026, 0.03, (x, y, z + TIER - 0.05), m['rust'], r, verts=8, bevel=0.0))
    for k, (p, q) in enumerate(zip(at, at[1:])):
        out.append(S.pipe('ledger', [(*p, z + TIER - 0.05), (*q, z + TIER - 0.05)], 0.012, m['steel'], r))
        lo, hi = (p, q) if k % 2 else (q, p)
        out.append(S.pipe('brace', [(*lo, z + 0.03), (*hi, z + TIER - 0.05)], 0.009, m['steel'], r))
        if deck:
            _deck(r, m, rnd, p, q, z, out)
    return out


def _deck(r, m, rnd, p, q, z, out):
    """Planks from pole to pole, some a little askew."""
    (x0, y0), (x1, y1) = p, q
    length, turn = math.hypot(x1 - x0, y1 - y0), math.atan2(y1 - y0, x1 - x0)
    nx, ny = -math.sin(turn), math.cos(turn)
    for i in range(2):
        off = (i - 0.5) * 0.085
        mid = ((x0 + x1) / 2 + nx * off, (y0 + y1) / 2 + ny * off, z + TIER - 0.03 + i * 0.004)
        out.append(S.box('deck', (length * rnd.uniform(1.0, 1.1), 0.078, 0.018), mid, m['plank'], r, rot=(0, 0, turn + rnd.uniform(-0.03, 0.03)), bevel=0.003))


def tier(size, front):
    """One tier: the rows behind and beside the building, or the row before it with its ladder."""
    def model(r, m, rnd):
        h = size / 2 - 0.02
        if not front:
            return _run(r, m, rnd, (-h, h), (h, h), 0.0) + _run(r, m, rnd, (-h, -h), (-h, h), 0.0) + _run(r, m, rnd, (h, -h), (h, h), 0.0)
        parts = _run(r, m, rnd, (-h, -h), (h, -h), 0.0)
        return parts + C.put(r, m, L.ladder, h * 0.42, -h - 0.07, 0.0, length=TIER * 1.2, lean=0.2)
    return model


def mast(r, m, rnd):
    parts = D.lattice(r, m, 0, 0, 0.12, 0.09, MAST, mat='yellow', bays=8, rad=0.018)
    parts.append(S.box('foot', (0.62, 0.62, 0.07), (0, 0, 0.035), m['conc'], r))
    for x in (-0.2, 0.2):
        parts.append(S.box('ballast', (0.2, 0.42, 0.14), (x, 0.02, 0.13), m['conc'], r, rot=(0, 0, rnd.uniform(-0.04, 0.04))))
    return parts + [S.box('cabin', (0.2, 0.22, 0.2), (0.14, -0.1, MAST - 0.2), m['yellow'], r), S.box('pane', (0.02, 0.17, 0.11), (0.245, -0.1, MAST - 0.18), m['glass'], r, bevel=0.0)]


def _boom(r, m, reach, w, z):
    """A three-chord boom along +Y from the mast, tapering to its tip."""
    out = []
    n = max(3, round(abs(reach) / 0.2))
    chord = (lambda i, sx, up: (sx * w * (1 - 0.5 * i / n), reach * i / n, z + up * (0.13 - 0.07 * i / n)))
    for sx, up in ((-1, 0), (1, 0), (0, 1)):
        out.append(S.pipe('chord', [chord(i, sx, up) for i in range(n + 1)], 0.014, m['yellow'], r))
    for i in range(n):
        for sx in (-1, 1):
            out.append(S.pipe('web', [chord(i, sx, 0), chord(i + 1, 0, 1)], 0.008, m['yellow'], r))
        out.append(S.pipe('web', [chord(i, -1, 0), chord(i + 1, 1, 0)], 0.008, m['yellow'], r))
    return out


def arm(k):
    def model(r, m, rnd):
        o = C.holder(r, (0, 0, 0), -math.radians(k * ARM_STEP))
        parts = _boom(o, m, ARM, 0.07, MAST) + _boom(o, m, -0.62, 0.07, MAST)
        parts.append(S.box('counter', (0.2, 0.2, 0.18), (0, -0.58, MAST - 0.04), m['conc'], o))
        parts.append(S.pipe('peak', [(0, 0, MAST), (0, 0, MAST + 0.36)], 0.02, m['yellow'], o))
        for y in (ARM * 0.75, -0.55):
            parts.append(S.pipe('tie', [(0, 0, MAST + 0.36), (0, y, MAST + 0.08)], 0.008, m['black'], o))
        return parts + [S.box('trolley', (0.12, 0.1, 0.05), (0, ARM * 0.92, MAST - 0.03), m['black'], o), S.sphere('warn', 0.022, (0, 0, MAST + 0.38), m['red'], o, seg=8)]
    return model


def load(r, m, rnd):
    """What hangs on its hook: two girders in a sling."""
    parts = [S.box('girder', (0.62, 0.05, 0.05), (0, y, 0.02), m['primer'], r, bevel=0.006) for y in (-0.035, 0.035)]
    return parts + [S.pipe('sling', [(x, 0, 0.04), (0, 0, 0.24)], 0.008, m['black'], r) for x in (-0.2, 0.2)]


ITEMS = [('ground2', ground(2), 3.4, 0.1), ('ground3', ground(3), 4.5, 0.1), ('mast', mast, 4.4, MAST * 0.5)]
ITEMS += [(f'{side}{s}', tier(s, side == 'front'), s + 1.4, TIER / 2) for s in (2, 3) for side in ('back', 'front')]
SWING = [('load', load, 0.9, 0.1)] + [(f'arm{k}', arm(k), 4.6, MAST) for k in range(ARMS)]


def _item(name, model, ortho, z):
    def run():
        r = S.root(name)
        M.set_reference(r)
        model(r, _mats(), random.Random(7 + len(name)))
        return (0.0, 0.0, z), ortho
    return run


def _sheet(name, items, **kw):
    return {'name': name, 'grow': 0.3, 'east': 0.1, 'samples': 48, **kw, 'items': [(n, _item(n, fn, o, z)) for n, fn, o, z in items]}


SHEETS = [_sheet('site', ITEMS, east=0.45), _sheet('site_crane', SWING, shadow=False)]
