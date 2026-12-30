"""The flak gun (docs 149, 237), 2 × 2, in three looks: an octagonal concrete platform with a railing; a round pit of
sandbags with a timber deck; a steel trailer with its wheels blocked and its legs out. On each an open mount with twin
rapid-fire barrels, a gunner in the seat and sights turns in 16 directions (flak_gun). We stand behind it (doc 255):
the steps and the ammunition towards the camera (south, -y), the sandbags in front."""
import math

from kit import build as B
from kit import camp as C
from kit import camp_life as L
from kit import crew
from kit import sacks as K
from kit import shapes as S
from kit import twin

SET = 'army'
TOP = 0.26
PIVOT_Z = TOP + 0.02
R90 = math.radians(90)


def _shell_rack(o, m, rnd, n=5):
    parts = [S.box('rack', (0.13, 0.4, 0.12), (0, 0, 0.06), m['olive'], o, bevel=0.01)]
    for i in range(n):
        y = (i - (n - 1) / 2) * 0.075
        parts += [S.cyl('shell', 0.022, 0.1, (0, y, 0.15), m['yellow'], o, verts=10, bevel=0.0), S.cyl('shell_tip', 0.022, 0.05, (0, y, 0.225), m['crimson' if i % 2 else 'steel'], o, verts=10, r2=0.004, bevel=0.0)]
    return parts


def _around(r, m, rnd):
    """Everybody's clutter at the foot of the gun."""
    f = C.holder(r, (0, 0, 0), math.pi)
    parts = []
    for _ in range(30):
        a, d = rnd.uniform(0, 6.28), rnd.uniform(0.3, 0.6)
        parts.append(S.cyl('case', 0.012, 0.06, (math.cos(a) * d, math.sin(a) * d, TOP + 0.03), m['yellow'], r, rot=(R90, 0, rnd.uniform(0, 3)), verts=7, bevel=0.0))
    return parts + C.put(f, m, C.crate_open, 0.72, 0.72, 0.4, 0.8) + C.put(f, m, C.crates, -0.78, 0.68, 0.5, 0.62, n=3)


def _platform(r, m, rnd):
    oct_ = [(math.cos(a) * 0.76, math.sin(a) * 0.76) for a in (i * math.pi / 4 + math.pi / 8 for i in range(8))]
    parts = [S.cyl('platform', 0.82, TOP, (0, 0, TOP / 2), m['conc'], r, verts=8, bevel=0.015, rot=(0, 0, math.pi / 8)), S.cyl('deck', 0.5, 0.02, (0, 0, TOP + 0.01), m['metal'], r, verts=24, bevel=0.0)]
    parts += S.railing('rail', oct_[2:] + oct_[:1], TOP, m['steel'], r, step=0.35, height=0.16) + [S.box('step', (0.36, 0.14, 0.09 + k * 0.08), (0.0, -0.93 + k * 0.1, 0.045 + k * 0.04), m['conc'], r, bevel=0.005) for k in range(2)]
    parts += C.put(r, m, _shell_rack, -0.6, 0.12, 0.0, 1.0, z=TOP) + C.put(r, m, _shell_rack, 0.6, 0.12, 0.0, 1.0, z=TOP) + K.wall(r, m['burlap'], rnd, [(-0.9, 0.1), (-0.66, 0.7), (0.0, 0.94), (0.66, 0.7), (0.9, 0.1)], 4)
    return parts + _around(r, m, rnd) + [S.box('patch', (0.2, 0.012, 0.12), (0.42, -0.71, 0.13), m['rust'], r, bevel=0.002, rot=(0, 0, 0.78))]


def _pit(r, m, rnd):
    parts = []
    for i in range(-5, 6):
        half = math.sqrt(max(0.05, 0.66 ** 2 - (i * 0.12) ** 2))
        parts.append(S.box('deck_board', (0.112, half * 2 + rnd.uniform(-0.05, 0.08), 0.03), (i * 0.12, 0, TOP - 0.015), m['plank' if rnd.random() < 0.7 else 'wood'], r, bevel=0.004, rot=(0, 0, rnd.uniform(-0.02, 0.02))))
    parts += [S.cyl('under', 0.62, TOP - 0.05, (0, 0, TOP / 2 - 0.02), m['soot'], r, verts=28, bevel=0.0), S.cyl('deck', 0.36, 0.02, (0, 0, TOP + 0.01), m['metal'], r, verts=24, bevel=0.0)]
    arc = lambda a0, a1, k, n=14: [(math.cos(math.radians(a0 + (a1 - a0) * i / n)) * k, math.sin(math.radians(a0 + (a1 - a0) * i / n)) * k) for i in range(n + 1)]
    parts += K.wall(r, m['burlap'], rnd, arc(-52, 232, 0.76), 5) + K.wall(r, m['burlap'], rnd, arc(-8, 188, 0.89), 2)
    parts += [S.box('pit_step', (0.42, 0.15, 0.08 + k * 0.08), (0.0, -0.92 + k * 0.13, 0.04 + k * 0.04), m['wood'], r, bevel=0.006) for k in range(2)]
    return parts + _around(r, m, rnd) + C.put(r, m, _shell_rack, -0.42, -0.4, 0.8, 0.9, z=TOP) + C.put(r, m, _shell_rack, 0.42, -0.4, -0.8, 0.9, z=TOP) + C.put(r, m, L.tools, 0.9, -0.62, 0.4, 0.8)


def _trailer(r, m, rnd):
    parts = [S.box('bed', (1.0, 1.2, 0.08), (0, 0, TOP - 0.04), m['olive'], r, bevel=0.015), S.cyl('deck', 0.48, 0.02, (0, 0, TOP + 0.01), m['metal'], r, verts=24, bevel=0.0), S.box('bumper', (1.02, 0.03, 0.08), (0, -0.61, TOP - 0.05), m['stripes'], r, bevel=0.004)]
    for sx in (-1, 1):
        for sy in (-0.38, 0.38):
            parts += [S.cyl('wheel', 0.17, 0.12, (sx * 0.58, sy, 0.17), m['rubber'], r, rot=(0, R90, 0), verts=20), S.cyl('hub', 0.07, 0.13, (sx * 0.58, sy, 0.17), m['steel'], r, rot=(0, R90, 0), verts=12), S.box('chock', (0.1, 0.09, 0.07), (sx * 0.58, sy - 0.18, 0.035), m['wood'], r, bevel=0.003)]
        for sy in (-1, 1):
            parts += [S.pipe('leg', [(sx * 0.45, sy * 0.55, TOP - 0.05), (sx * 0.82, sy * 0.8, 0.1), (sx * 0.82, sy * 0.8, 0.02)], 0.024, m['steel'], r), S.cyl('leg_foot', 0.08, 0.025, (sx * 0.82, sy * 0.8, 0.012), m['rust'], r, verts=12, bevel=0.0)]
    parts += [S.pipe('drawbar', [(0, 0.6, TOP - 0.05), (0, 0.95, 0.06)], 0.03, m['steel'], r)] + C.put(r, m, _shell_rack, -0.42, 0.42, 0.0, 0.85, z=TOP) + C.put(r, m, _shell_rack, 0.42, 0.42, 0.0, 0.85, z=TOP) + K.wall(r, m['burlap'], rnd, [(-0.9, 0.3), (-0.6, 0.9), (0.0, 0.98), (0.6, 0.9), (0.9, 0.3)], 4)
    return parts + _around(r, m, rnd) + C.put(r, m, C.jerrycans, 0.0, 0.52, 0.0, 0.8, z=TOP, n=3)


def base(r, m, v):
    m['burlap'] = K.burlap()
    return (_platform, _pit, _trailer)[v](r, m, twin.rng(211 + v))


def gun(r, mat):
    z = PIVOT_Z
    elev = math.radians(25)
    parts = [S.cyl('ring', 0.3, 0.06, (0, 0, z + 0.03), mat['metal'], r, verts=24),
             S.box('cradle', (0.24, 0.3, 0.2), (0, 0.04, z + 0.22), mat['paint'], r, bevel=0.02, rot=(elev, 0, 0))]
    for side in (-1, 1):
        x = side * 0.09
        parts.append(S.cyl(f'barrel{side}', 0.022, 0.7, (x, 0.42, z + 0.4), mat['metal'], r, rot=(R90 + elev, 0, 0),
                           verts=10))
        parts.append(S.cyl(f'flash{side}', 0.032, 0.08, (x, 0.74, z + 0.55), mat['metal'], r, rot=(R90 + elev, 0, 0),
                           verts=10))
        parts.append(S.box(f'seat{side}', (0.12, 0.12, 0.04), (side * 0.24, -0.16, z + 0.18), mat['canvas'], r,
                           bevel=0.01))
        parts.append(S.cyl(f'seat_post{side}', 0.015, 0.14, (side * 0.24, -0.16, z + 0.09), mat['metal'], r, verts=6))
        parts.append(S.cyl(f'drum{side}', 0.07, 0.06, (side * 0.18, 0.06, z + 0.3), mat['green'], r,
                           rot=(0, R90, 0), verts=14))
    parts.append(S.cyl('sight_ring', 0.06, 0.008, (0, 0.05, z + 0.48), mat['metal'], r, rot=(R90 + elev, 0, 0),
                       verts=16, bevel=0.0))
    parts.append(S.pipe('sight_post', [(0, -0.02, z + 0.3), (0, 0.04, z + 0.46)], 0.008, mat['metal'], r))
    return parts + crew.soldier(r, 'gunner', (0.24, -0.17, z - 0.08), {**crew.SEATED, 'drop': 0.0})


build, SHEETS = B.turret('flak', 2, base, gun, PIVOT_Z, 0.9, gun_ortho=3.0, looks=3)
