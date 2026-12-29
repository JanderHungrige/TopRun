"""The bridges (doc 185): a single-span steel truss bridge of worn olive paint over a plank deck with steel tread plates,
on concrete abutments with wing walls, sandbags and an amber lamp on each portal; and the same bridge blown, its two
end spans torn off and sagging into the gap, scorched at the break. Frames 'ns3', 'ns4', 'ew3', 'ew4' and each with
'_down'; the anchor is the bridge's north-west corner on the ground (doc 186), so the frame sits on its cells.

A span needs no piers: the terrain is rendered sheared (doc 186), so a pier would hang below the canyon on screen."""
import math
import random

from kit import build as B
from kit import materials as M
from kit import shapes as S

SET = 'desert'
WIDE = 3  # cells across every bridge
TRUSS = 0.5  # truss height
PANEL = 0.5  # truss panel length
BAR = 0.05
ABUT = 0.45  # abutment length beyond the gap


def _mats():
    m = B.materials()
    m['wood'] = M.plain('br_wood', (0.38, 0.29, 0.18), rough=0.85, noise=0.4)
    m['wood2'] = M.plain('br_wood2', (0.30, 0.23, 0.15), rough=0.9, noise=0.45)
    m['burnt'] = M.burnt()
    m['plate'] = M.plain('br_plate', (0.33, 0.32, 0.29), rough=0.55, metal=0.75, noise=0.35)
    return m


def _bar(name, a, b, mat, r):
    """A square steel member from point a to point b."""
    ax, ay, az = a
    bx, by, bz = b
    dx, dy, dz = bx - ax, by - ay, bz - az
    length = math.sqrt(dx * dx + dy * dy + dz * dz)
    yaw = math.atan2(dy, dx)
    pitch = -math.atan2(dz, math.hypot(dx, dy))
    return S.box(name, (length, BAR, BAR), ((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), mat, r, bevel=0.006,
                 rot=(0.0, pitch, yaw))


def _truss(r, prefix, y, length, mat, x0=0.0):
    """One Warren truss side along +X from x0, at Blender y: chords, diagonals, verticals and gusset plates."""
    n = max(2, round(length / PANEL))
    step = length / n
    z0, z1 = 0.08, 0.08 + TRUSS
    _bar(f'{prefix}_bot', (x0, y, z0), (x0 + length, y, z0), mat['paint'], r)
    _bar(f'{prefix}_top', (x0 + step * 0.5, y, z1), (x0 + length - step * 0.5, y, z1), mat['paint'], r)
    for i in range(n):
        xa, xb, xm = x0 + i * step, x0 + (i + 1) * step, x0 + (i + 0.5) * step
        _bar(f'{prefix}_d{i}a', (xa, y, z0), (xm, y, z1), mat['paint'], r)
        _bar(f'{prefix}_d{i}b', (xm, y, z1), (xb, y, z0), mat['paint'], r)
        S.box(f'{prefix}_g{i}', (0.09, 0.012, 0.08), (xm, y, z1 - 0.02), mat['metal'], r, bevel=0.004)
        if 0 < i:
            _bar(f'{prefix}_v{i}', (xa, y, z0), (xa, y, z0 + TRUSS * 0.55), mat['paint'], r)


def _deck(r, length, mat, rnd, x0=0.0, burnt=False):
    """Stringers, planks across with gaps (a few missing or darker), tread plates and kerbs, along +X from x0."""
    wood = mat['burnt'] if burnt else mat['wood']
    S.box('stringers', (length, WIDE - 0.3, 0.06), (x0 + length / 2, -WIDE / 2, 0.02), mat['metal'], r)
    k, x = 0, x0 + 0.04
    while x < x0 + length - 0.04:
        if rnd.random() > 0.05:
            m = mat['wood2'] if rnd.random() < 0.25 else wood
            S.box(f'plank{k}', (0.1, WIDE - 0.24, 0.035), (x + 0.05, -WIDE / 2, 0.075 + rnd.uniform(-0.004, 0.004)), m, r,
                  bevel=0.006, rot=(0.0, 0.0, rnd.uniform(-0.02, 0.02)))
        x += 0.118
        k += 1
    for j, y in enumerate((-WIDE * 0.3, -WIDE * 0.7)):
        S.box(f'tread{j}', (length, 0.34, 0.014), (x0 + length / 2, y, 0.1), mat['plate'], r, bevel=0.004)
    for j, y in enumerate((-0.22, -WIDE + 0.22)):
        S.box(f'kerb{j}', (length, 0.06, 0.06), (x0 + length / 2, y, 0.12), mat['paint'], r, bevel=0.008)


def _portal(r, x, mat, prefix):
    """The cross beam over an end of the span, with the amber lamp."""
    _bar(f'{prefix}_beam', (x, -0.1, 0.08 + TRUSS), (x, -WIDE + 0.1, 0.08 + TRUSS), mat['paint'], r)
    S.box(f'{prefix}_plate', (0.02, 0.5, 0.12), (x, -WIDE / 2, 0.08 + TRUSS - 0.08), mat['stripes'], r, bevel=0.004)
    S.sphere(f'{prefix}_lamp', 0.03, (x, -0.1, 0.12 + TRUSS), mat['amber'], r)


def _abutment(r, x, out, mat, rnd, prefix):
    """A concrete block on the rim (x is the gap's edge, out = -1 west / +1 east), wing walls and sandbags."""
    S.box(f'{prefix}_block', (ABUT, WIDE + 0.1, 0.16), (x + out * ABUT / 2, -WIDE / 2, 0.0), mat['conc'], r, bevel=0.02)
    for j, y in enumerate((0.02, -WIDE - 0.02)):
        S.box(f'{prefix}_wing{j}', (ABUT, 0.12, 0.26), (x + out * ABUT / 2, y, 0.05), mat['conc'], r, bevel=0.02)
    for k in range(3):
        y = 0.12 if k < 2 else -WIDE - 0.12
        S.sandbag(f'{prefix}_bag{k}', (x + out * (0.12 + 0.18 * (k % 2)), y, 0.06), mat['canvas'], r,
                  rot_z=rnd.uniform(-0.3, 0.3), size=0.09)


def _span(r, length, mat, rnd):
    _deck(r, length, mat, rnd)
    for side, y in (('n', -0.1), ('s', -WIDE + 0.1)):
        _truss(r, f'truss_{side}', y, length, mat)
    _portal(r, 0.0, mat, 'pw')
    _portal(r, length, mat, 'pe')


def _stub(r, x0, length, hinge, droop, mat, rnd, prefix):
    """A torn end span: deck and trusses from x0 for `length`, turned about its abutment end `hinge` by `droop`."""
    part = S.root(prefix)
    part.parent = r
    _deck(part, length, mat, rnd, x0, burnt=True)
    for side, y in (('n', -0.1), ('s', -WIDE + 0.1)):
        _truss(part, f'{prefix}_{side}', y, length, {**mat, 'paint': mat['burnt']} if rnd.random() < 0.5 else mat, x0)
    torn = x0 + (length if hinge == x0 else 0.0)
    for k in range(5):
        y = -0.1 - rnd.uniform(0, WIDE - 0.2)
        _bar(f'{prefix}_rag{k}', (torn, y, 0.1), (torn + rnd.uniform(-0.25, 0.25), y + rnd.uniform(-0.1, 0.1),
             rnd.uniform(-0.25, 0.1)), mat['burnt'], part)
    for obj in part.children:
        obj.location.x -= hinge
    part.location.x = hinge
    part.rotation_euler.y = droop


def _build(along, length, down):
    def run():
        r = S.root(f'bridge_{along}{length}')
        M.set_reference(r)
        mat = _mats()
        rnd = random.Random(length * 7 + (3 if down else 0))
        if down:
            piece = length * 0.28
            _stub(r, 0.0, piece, 0.0, math.radians(14), mat, rnd, 'stub_w')
            _stub(r, length - piece, piece, length, math.radians(-14), mat, rnd, 'stub_e')
        else:
            _span(r, length, mat, rnd)
        _abutment(r, 0.0, -1, mat, rnd, 'aw')
        _abutment(r, length, 1, mat, rnd, 'ae')
        if along == 'ns':  # modelled along +X; a north-south bridge is turned so its west end is the north
            r.rotation_euler.z = math.radians(-90)
            r.location = (0.0, 0.0, 0.0)
            for obj in r.children:
                obj.location.y += WIDE
            return (WIDE / 2, -length / 2, 0.2), length + 2 * ABUT
        return (length / 2, -WIDE / 2, 0.2), length + 2 * ABUT
    return run


ITEMS = [(f'{a}{n}{"_down" if d else ""}', _build(a, n, d)) for a in ('ns', 'ew') for n in (3, 4) for d in (False, True)]
SHEETS = [{'name': 'bridges', 'items': ITEMS, 'samples': 48, 'catcher': False, 'dust': True, 'grow': 0.4, 'east': 0.0}]
