"""Fences, walls and sandbags through a cell from edge to edge (doc 238), along a Bend: frames r<mask> in several looks.
What a crew has left against a line (tyres, a patch of tin, a coil of wire) comes with the look."""
import math
import random

from kit import build as B
from kit import camp as C
from kit import materials as M
from kit import pieces as L
from kit import sacks as K
from kit import shapes as S
from kit.bends import Bend

R90 = math.radians(90)
MASKS = (5, 10, 3, 6, 12, 9)
WALL_BLOCKS = 3


def _holder(r, x, y, heading, z=0.0):
    """A holder whose +y runs along the line."""
    return C.holder(r, (x, y, z), heading - R90)


# ---- wall: precast blocks, each set down by hand ----

def wall_block(r, mat, x, y, heading, length, rnd, look):
    o = _holder(r, x + rnd.uniform(-0.007, 0.007), y + rnd.uniform(-0.007, 0.007), heading + rnd.uniform(-0.03, 0.03))
    h = L.WALL_H + rnd.uniform(-0.015, 0.015)
    out = [S.frustum('block', (0.34, length), (0.2, length), 0.0, h, (0, 0, 0), mat['conc'], o, bevel=0.018),
           S.box('cap', (0.24, length * 0.98, 0.05), (0, 0, h + 0.02), mat['conc'], o, bevel=0.012)]
    lean = math.atan(0.07 / h)
    for side in (-1, 1):
        rot = (0, -side * lean, 0)
        if rnd.random() < 0.75:
            out.append(S.box('stripe', (0.01, length * 0.96, 0.05), (side * 0.114, 0, h - 0.12), mat['stripes'], o, rot=rot, bevel=0.0))
        if rnd.random() < 0.55:
            y0, w = rnd.uniform(-0.04, 0.04), rnd.uniform(0.1, 0.17)
            out.append(S.box('plate', (0.012, w, 0.2), (side * 0.145, y0, 0.3), mat['paint'], o, rot=rot, bevel=0.004))
            for dy in (-1, 1):
                out.append(S.cyl('bolt', 0.011, 0.012, (side * 0.152, y0 + dy * (w / 2 - 0.025), 0.36), mat['metal'], o, rot=(0, R90, 0), verts=6, bevel=0.0))
        elif rnd.random() < 0.6:
            out.append(S.cyl('eye', 0.022, 0.02, (side * 0.13, 0, 0.42), mat['metal'], o, rot=(0, R90, 0), verts=10, bevel=0.0))
    if look == 2 and rnd.random() < 0.5:
        out.append(S.box('cap_plank', (0.2, length * 0.7, 0.02), (0, 0, h + 0.055), C.materials()['plank'], o, bevel=0.003, rot=(0, 0, rnd.uniform(-0.15, 0.15))))
    return out


def _coil(r, mat, bend, z, radius=0.07):
    """A coil of barbed wire along the top."""
    pts, turns = [], round(bend.length / 0.055)
    for i in range(turns * 8 + 1):
        a = i / 8 * 2 * math.pi
        x, y, h = bend.at(bend.length * i / (turns * 8), math.cos(a) * radius)
        pts.append((x, y, z + radius + math.sin(a) * radius))
    return [S.pipe('coil', pts, 0.004, mat['metal'], r)]


def wall_run(r, mat, bend, look, rnd):
    out = []
    step = bend.length / WALL_BLOCKS
    for i in range(WALL_BLOCKS):
        x, y, h = bend.at((i + 0.5) * step)
        out += wall_block(r, mat, x, y, h, step * 1.03, rnd, look)
    if look == 1:
        out += _coil(r, mat, bend, L.WALL_H + 0.04)
    return out


# ---- fence: posts not quite upright, the mesh hung between them ----

def fence_run(r, mat, bend, look, rnd):
    n = 2 if bend.mask in (5, 10) else 3
    stops = [bend.length * i / (n * 2) for i in range(n * 2 + 1)]
    out = []
    for a, b in zip(stops, stops[1:]):
        (xa, ya, _), (xb, yb, _) = bend.at(a), bend.at(b)
        o = _holder(r, (xa + xb) / 2, (ya + yb) / 2, math.atan2(yb - ya, xb - xa))
        w = math.hypot(xb - xa, yb - ya) + 0.004
        out += [S.box('mesh', (w, 0.006, L.FENCE_H - 0.06), (0, 0, L.FENCE_H / 2), mat['mesh'], o, bevel=0.0, rot=(0, 0, R90)),
                S.box('top_rail', (0.016, w, 0.016), (0, 0, L.FENCE_H - 0.01), mat['metal'], o, bevel=0.0)]
    for i in range(n):
        x, y, h = bend.at(bend.length * (2 * i + 1) / (n * 2))
        out.append(S.cyl('mid_post', 0.019, L.FENCE_H + 0.03, (x, y, L.FENCE_H / 2), mat['metal'], r, verts=8, rot=(rnd.uniform(-0.05, 0.05), rnd.uniform(-0.05, 0.05), 0)))
    for off, z in ((0.03, 0.02), (0.06, 0.05), (0.09, 0.08)):
        pts = [bend.at(bend.length * i / 12, off)[:2] + (L.FENCE_H + z - (0.012 * math.sin(math.pi * i / 6) ** 2 if look else 0.0),) for i in range(13)]
        out.append(S.pipe('wire', pts, 0.0035, mat['metal'], r))
    x, y, h = bend.at(bend.length * rnd.uniform(0.3, 0.7), -0.012)
    o = _holder(r, x, y, h)
    if look == 1:  # a hole mended with tin
        out.append(S.box('patch', (0.012, 0.2, 0.24), (0, 0, 0.24), C.materials()['rust'], o, bevel=0.002, rot=(rnd.uniform(-0.15, 0.15), 0, 0)))
    elif look == 2:  # a rag and a tyre against it
        out.append(S.box('rag', (0.008, 0.08, 0.16), (0.01, 0, 0.46), C.materials()['cloth'], o, bevel=0.0, rot=(0.2, 0.08, 0)))
        out.append(S.cyl('tyre', 0.11, 0.06, (0.09, 0.02, 0.1), C.materials()['rubber'], o, verts=18, bevel=0.014, rot=(0, R90 - 0.35, 0)))
        out.append(S.cyl('tyre_hub', 0.05, 0.066, (0.09, 0.02, 0.1), C.materials()['soot'], o, verts=14, bevel=0.0, rot=(0, R90 - 0.35, 0)))
    return out


# ---- sandbags: the courses of doc 180 laid along the bend ----

def bag_run(r, mat, bend, look, rnd):
    n = round(bend.length / K.PITCH)
    p = bend.length / n
    out = []

    def lay(name, s, off, c, along):
        x, y, h = bend.at(s, off)
        out.append(K.sack(name, (x + rnd.uniform(-0.008, 0.008), y + rnd.uniform(-0.008, 0.008), K.course_z(c)), h + (0.0 if along else R90), mat['burlap'], r, rnd,
                          squash=0.05 * (2 - c), scale=min(1.0, p / K.PITCH + 0.03)))
    for side in (-1, 1):
        for i in range(n + 1):
            if (i > 0 or bend.owns(0)) and (i < n or bend.owns(1)):
                lay(f'bag{side}_0_{i}', i * p, side * K.W * 0.52, 0, True)
        for i in range(n):
            lay(f'bag{side}_1_{i}', (i + 0.5) * p, side * K.W * 0.52, 1, True)
    k = round(bend.length / 0.125)
    for i in range(k):
        lay(f'cap_{i}', (i + 0.5) * bend.length / k, 0.0, 2, False)
    return out


RUNS = {'fence': fence_run, 'wall': wall_run, 'sandbags': bag_run}


def cell(kind, mask, look, damaged):
    """A setup for one frame; a damaged twin breaks the parts its whole one shows."""
    def run():
        r = S.root(f'{kind}_r{mask}')
        M.set_reference(r)
        mat = L.materials()
        seed = sum(map(ord, kind)) + mask * 31 + look * 1009
        parts = RUNS[kind](r, mat, Bend(mask, look), look, random.Random(seed))
        if damaged:
            L.break_up(r, parts, mat, kind, seed + 7)
        return (0.0, 0.0, 0.3), 1.3
    return run


def frames(kind, looks):
    return [(L.frame_name(f'r{m}', v, d), cell(kind, m, v, d)) for v in range(looks) for d in (False, True) for m in MASKS]
