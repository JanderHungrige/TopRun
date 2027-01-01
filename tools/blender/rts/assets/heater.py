"""The heat plant (doc 273), 2 × 2: an old locomotive boiler on skids that somebody has dragged to the front and lit — iron
bands, a steam dome, a firebox with its door hanging open and the stoker's place before it, a tall guyed stack, pipes lagged
with rags that run off towards the huts, a day tank for the oil on a trestle. The ground round it has thawed."""
import math

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import dress as D
from kit import materials as M
from kit import paint as P
from kit import shapes as S
from kit import twin

SET = 'army'
R90 = math.radians(90)
AXIS = 0.58  # the boiler's height
RAD = 0.34


def _skids(o, m, _):
    parts = []
    for x in (-0.26, 0.26):
        parts.append(S.box('skid', (0.1, 1.72, 0.1), (x, -0.08, 0.05), m['wood'], o, bevel=0.012))
        parts.append(S.box('skid_shoe', (0.11, 0.16, 0.03), (x, 0.76, 0.1), m['steel'], o, rot=(0.3, 0, 0), bevel=0.004))
    for y in (-0.72, -0.3, 0.12):
        parts.append(S.box('sleeper', (0.74, 0.1, 0.07), (0, y, 0.13), m['plank'], o, bevel=0.01))
        parts.append(S.box('saddle', (0.5, 0.07, 0.2), (0, y, 0.25), m['rust'], o, bevel=0.01))
    return parts


def _boiler(o, m, _):
    """The barrel with its bands and rivets, the smokebox, the dome, the valves."""
    parts = [S.cyl('barrel', RAD, 1.02, (0, -0.28, AXIS), m['green'], o, rot=(R90, 0, 0), verts=40, bevel=0.0),
             S.cyl('smokebox', RAD * 1.03, 0.26, (0, -0.86, AXIS), m['black'], o, rot=(R90, 0, 0), verts=40, bevel=0.01),
             S.sphere('smokebox_door', RAD * 0.9, (0, -0.97, AXIS), m['black'], o, scale=(1, 0.22, 1), seg=24)]
    for y in (-0.7, -0.42, -0.14, 0.12):
        parts.append(S.cyl('band', RAD + 0.012, 0.035, (0, y, AXIS), m['steel'], o, rot=(R90, 0, 0), verts=40, bevel=0.0))
    for i in range(14):
        a = i / 13 * math.pi
        for y in (-0.56, -0.02):
            parts.append(S.sphere('rivet', 0.011, (math.cos(a) * (RAD + 0.003), y, AXIS + math.sin(a) * (RAD + 0.003)), m['steel'], o, seg=6))
    parts += [S.cyl('dome', 0.13, 0.2, (0, -0.3, AXIS + RAD + 0.06), m['yellow'], o, verts=22, bevel=0.03),
              S.cyl('dome_lid', 0.1, 0.03, (0, -0.3, AXIS + RAD + 0.17), m['steel'], o, verts=22, bevel=0.01)]
    for x in (-0.05, 0.05):
        parts.append(S.cyl('valve', 0.018, 0.12, (x, -0.06, AXIS + RAD + 0.05), m['steel'], o, verts=8, bevel=0.0))
    parts.append(S.pipe('handrail', [(RAD + 0.05, 0.1, AXIS + 0.12), (RAD + 0.05, -0.9, AXIS + 0.12)], 0.01, m['steel'], o))
    return parts


def _firebox(o, m, _):
    """The furnace: a riveted iron box, the door hanging open on one hinge, fire behind three bars, an ash pan that glows."""
    fire = M.light('heater_fire', (1.0, 0.27, 0.02), 3.2)
    ember = M.light('heater_ember', (1.0, 0.16, 0.01), 1.3)
    iron = P.worn_paint('heater_iron', (0.16, 0.085, 0.055), wear=0.6, rust=0.8, dust=0.2)
    parts = [S.box('furnace', (0.78, 0.42, 0.78), (0, 0.38, 0.52), iron, o, bevel=0.03),
             S.box('furnace_top', (0.84, 0.48, 0.05), (0, 0.38, 0.93), m['black'], o, bevel=0.01),
             S.box('mouth', (0.36, 0.03, 0.27), (0, 0.595, 0.55), m['soot'], o, bevel=0.0),
             S.box('blaze', (0.31, 0.02, 0.2), (0, 0.606, 0.54), fire, o, bevel=0.0)]
    for x in (-0.09, 0.0, 0.09):
        parts.append(S.cyl('grate', 0.012, 0.27, (x, 0.625, 0.55), m['soot'], o, verts=6, bevel=0.0))
    for z in (0.4, 0.7):
        parts.append(S.box('lintel', (0.46, 0.05, 0.04), (0, 0.605, z), m['steel'], o, bevel=0.006))
    parts.append(S.box('door_leaf', (0.03, 0.34, 0.27), (-0.27, 0.75, 0.55), m['black'], o, bevel=0.01, rot=(0, 0, -0.34)))
    parts += [S.box('ash_pan', (0.5, 0.2, 0.07), (0, 0.68, 0.18), m['steel'], o, bevel=0.01), S.box('ash_glow', (0.4, 0.14, 0.02), (0, 0.69, 0.215), ember, o, bevel=0.0)]
    for x in (-0.33, 0.33):
        for z in (0.24, 0.42, 0.6, 0.78):
            parts.append(S.sphere('bolt', 0.016, (x, 0.595, z), m['steel'], o, seg=6))
    for k, (x, r) in enumerate(((0.3, 0.06), (0.16, 0.04))):
        parts += [S.cyl('gauge', r, 0.03, (x, 0.6, 0.8 + k * 0.02), m['steel'], o, rot=(R90, 0, 0), verts=16, bevel=0.0),
                  S.cyl('gauge_face', r * 0.8, 0.032, (x, 0.602, 0.8 + k * 0.02), m['white'], o, rot=(R90, 0, 0), verts=16, bevel=0.0)]
    return parts


def _stack(o, m, _):
    """The stack over the smokebox, patched from three pipes and held by wires."""
    parts = [S.cyl('stack_foot', 0.15, 0.12, (0, -0.86, AXIS + RAD + 0.03), m['black'], o, verts=20, r2=0.11, bevel=0.0)]
    z = AXIS + RAD + 0.08
    for k, (h, rad, mat) in enumerate(((0.36, 0.1, 'rust'), (0.34, 0.092, 'tin'), (0.28, 0.085, 'black'))):
        parts += [S.cyl('mast_stack', rad, h, (0.006 * k, -0.86, z + h / 2), m[mat], o, verts=18, bevel=0.0),
                  S.cyl('mast_ring', rad + 0.016, 0.03, (0.006 * k, -0.86, z + h), m['steel'], o, verts=18, bevel=0.0)]
        z += h
    parts.append(S.cyl('mast_hat', 0.14, 0.06, (0.012, -0.86, z + 0.09), m['black'], o, verts=18, r2=0.02, bevel=0.0))
    for a in (0.4, 2.5, 4.6):
        parts.append(S.pipe('rail_guy', [(0, -0.86, z - 0.2), (math.cos(a) * 0.72, -0.72 + math.sin(a) * 0.3, 0.03)], 0.006, m['black'], o))
    return parts


def _lagged(r, m, points, rad=0.05):
    """A steam pipe wrapped in rags and wire."""
    parts = D.duct(r, m, points, rad * 0.8)
    for a, b in zip(points, points[1:]):
        length = math.dist(a, b)
        n = max(1, int(length / 0.14))
        for i in range(n):
            p, q = (tuple(a[k] + (b[k] - a[k]) * t for k in range(3)) for t in ((i - 0.06) / n, (i + 1.02) / n))
            parts.append(S.pipe('lagging', [p, q], rad * (1.12 + 0.1 * (i % 2)), m['canvas' if i % 3 == 1 else 'cloth'], r))
            parts.append(S.sphere('lagging_tie', rad * 1.2, p, m['rope'], r, scale=(1, 1, 0.5), seg=10))
    return parts


def _oil(r, m, rnd):
    """The day tank on its trestle and the hose to the burner; spare drums below."""
    parts = D.posts(r, m, [(0.56, -0.66, 0.5), (0.9, -0.66, 0.5), (0.56, -0.2, 0.5), (0.9, -0.2, 0.5)])
    o = C.holder(r, (0.73, -0.43, 0.46))
    parts += D.cradle_tank(o, m, 0, 0, 0.16, 0.56, 'sand')
    parts += D.cable(r, m, (0.73, -0.14, 0.56), (0.5, 0.42, 0.4), 0.16, 0.016)
    return parts + C.put(r, m, C.drum, 0.72, -0.44, 0.3, mat='crimson')


def _stoker(r, m, rnd):
    """The stoker's place under a sheet of tin: fuel, a shovel, a stool, somebody's gloves drying on the pipe."""
    parts = C.put(r, m, L.timber, -0.76, 0.42, 1.45, n=8, length=0.62) + C.put(r, m, C.jerrycans, 0.82, 0.3, 1.3, n=3)
    parts += C.put(r, m, C.bucket, 0.16, 0.88) + C.put(r, m, L.tools, -0.3, 0.9, s=0.7) + C.put(r, m, C.drums, 0.72, 0.74, 0.5, n=3)
    return parts + C.put(r, m, L.slabs, -0.62, 0.86, n=3, reach=0.24)


def model(r, m, _v):
    rnd = twin.rng(61)
    o = C.holder(r, (0.0, 0.04, 0.0), -0.42)
    parts = []
    for piece in (_skids, _boiler, _firebox, _stack):
        parts += piece(o, m, rnd)
    parts += _lagged(r, m, [(-0.16, -0.16, 1.0), (-0.52, -0.1, 0.98), (-0.66, -0.06, 0.5), (-0.68, -0.05, 0.12), (-0.98, 0.0, 0.1)])
    parts += _lagged(r, m, [(-0.24, -0.34, 1.0), (-0.66, -0.62, 0.62), (-0.7, -0.66, 0.12), (-0.96, -0.72, 0.1)], 0.04)
    return parts + _oil(r, m, rnd) + _stoker(r, m, rnd)


SHEETS = B.sheet('heater', 2, model, height=1.75, looks=1)
