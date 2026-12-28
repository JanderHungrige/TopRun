"""What the RTS infantry carry (doc 146): the rifleman's carbine and pack, the rocket team's launcher and rocket pack,
the engineer's frame pack with gas bottles and the heavy combination tool, the sniper's long rifle and camo cape, the
medic's pack and aid case (doc 171). In metres, hung on the figure's joints."""
import math

from kit import figure as F
from kit import marks as K
from kit import materials as M
from kit import shapes as S

R90 = math.radians(90)


def carbine(j, mat, glint):
    """A bullpup carbine along +Y with its grip at the 'gun' joint (a child of the chest)."""
    gun = j['gun'] = F.joint('gun', j['chest'], (0.08, 0.22, 0.12))
    S.box('receiver', (0.07, 0.42, 0.11), (0, 0.02, 0.03), mat['metal'], gun, bevel=0.012)
    S.box('stock', (0.065, 0.1, 0.13), (0, -0.22, 0.01), mat['armour'], gun, bevel=0.015)
    S.box('guard', (0.075, 0.16, 0.08), (0, 0.27, 0.04), mat['armour'], gun, bevel=0.015)
    S.cyl('barrel', 0.016, 0.24, (0, 0.44, 0.05), mat['metal'], gun, rot=(R90, 0, 0), verts=8)
    S.box('brake', (0.035, 0.05, 0.035), (0, 0.57, 0.05), mat['metal'], gun, bevel=0.006)
    S.box('mag', (0.04, 0.06, 0.13), (0, -0.1, -0.07), mat['metal'], gun, bevel=0.008)
    S.box('grip', (0.04, 0.05, 0.1), (0, 0.06, -0.06), mat['metal'], gun, bevel=0.008)
    S.cyl('scope', 0.025, 0.14, (0, 0.06, 0.12), mat['metal'], gun, rot=(R90, 0, 0), verts=10)
    S.box('lens', (0.03, 0.01, 0.03), (0, 0.135, 0.12), glint, gun, bevel=0.004)


def small_pack(j, mat):
    chest = j['chest']
    S.box('pack', (0.3, 0.16, 0.3), (0, -0.2, 0.3), mat['web'], chest, bevel=0.04)
    S.box('roll', (0.32, 0.1, 0.08), (0, -0.2, 0.49), mat['cloth'], chest, bevel=0.035)
    S.box('radio', (0.1, 0.06, 0.14), (0.1, -0.3, 0.3), mat['metal'], chest, bevel=0.015)
    S.cyl('whip', 0.005, 0.5, (0.12, -0.3, 0.6), mat['metal'], chest, verts=5, bevel=0.0)


def launcher(j, mat, tip):
    """A long tube on the right shoulder along +Y, from the 'gun' joint (a child of the chest)."""
    gun = j['gun'] = F.joint('gun', j['chest'], (0.2, 0.0, 0.5))
    S.cyl('tube', 0.07, 1.15, (0, 0.12, 0.08), mat['armour'], gun, rot=(R90, 0, 0), verts=16)
    S.cyl('bell', 0.085, 0.12, (0, -0.47, 0.08), mat['metal'], gun, rot=(R90, 0, 0), verts=16, r2=0.07)
    S.cyl('tip', 0.074, 0.08, (0, 0.7, 0.08), tip, gun, rot=(R90, 0, 0), verts=16)
    S.box('sight', (0.05, 0.12, 0.08), (-0.08, 0.2, 0.15), mat['metal'], gun, bevel=0.01)
    S.box('grip', (0.04, 0.05, 0.12), (0, 0.18, -0.04), mat['metal'], gun, bevel=0.008)
    for i, y in enumerate((-0.25, 0.4)):
        S.cyl(f'band{i}', 0.076, 0.03, (0, y, 0.08), mat['web'], gun, rot=(R90, 0, 0), verts=16)


def rocket_pack(j, mat, tip):
    chest = j['chest']
    S.box('rack', (0.34, 0.12, 0.36), (0, -0.19, 0.3), mat['web'], chest, bevel=0.03)
    for i, x in enumerate((-0.1, 0.0, 0.1)):
        S.cyl(f'spare{i}', 0.045, 0.42, (x, -0.27, 0.34), mat['armour'], chest, verts=12)
        S.sphere(f'head{i}', 0.047, (x, -0.27, 0.56), tip, chest, scale=(1, 1, 1.4), seg=10)


def frame_pack(j, mat):
    """The engineer's frame pack: two gas bottles, a toolbox, a coiled hose and a lamp."""
    chest = j['chest']
    S.box('frame', (0.36, 0.06, 0.5), (0, -0.17, 0.28), mat['metal'], chest, bevel=0.01)
    for i, x in enumerate((-0.09, 0.09)):
        S.cyl(f'bottle{i}', 0.075, 0.46, (x, -0.27, 0.3), mat['accent'], chest, verts=14)
        S.sphere(f'cap{i}', 0.072, (x, -0.27, 0.54), mat['accent'], chest, scale=(1, 1, 0.6), seg=12)
        S.cyl(f'valve{i}', 0.02, 0.06, (x, -0.27, 0.6), mat['metal'], chest, verts=8)
    S.box('toolbox', (0.34, 0.14, 0.14), (0, -0.26, 0.03), mat['web'], chest, bevel=0.02)
    hose = [(0.18 * math.cos(a), -0.4 + 0.05 * math.sin(a), 0.3 + 0.18 * math.sin(a))
            for a in (k * 0.5 for k in range(13))]
    S.pipe('hose', hose, 0.015, mat['boot'], chest)


def tool(j, mat):
    """A heavy wrench-and-cutter in the right hand, its head forward of the fist."""
    hand = j['hand1']
    tool = j['tool'] = F.joint('tool', hand, (0.0, 0.03, -0.05))
    S.cyl('haft', 0.022, 0.5, (0, 0.18, 0), mat['metal'], tool, rot=(R90, 0, 0), verts=8)
    S.box('jaw', (0.06, 0.12, 0.14), (0, 0.44, 0.02), mat['metal'], tool, bevel=0.015)
    S.box('cutter', (0.05, 0.08, 0.06), (0, 0.48, -0.08), mat['accent'], tool, bevel=0.01)


def headlamp(j, lamp):
    S.cyl('lamp', 0.04, 0.05, (0.0, 0.17, 0.18), lamp, j['head'], rot=(R90, 0, 0), verts=10)


def stripe(j, mat):
    S.cyl('stripe', 0.172, 0.04, (0, -0.01, 0.12), mat['accent'], j['head'], verts=20)


def long_rifle(j, mat, glint):
    """The sniper's long rifle along +Y with its grip at the 'gun' joint: a long barrel, a big scope, a folded bipod."""
    gun = j['gun'] = F.joint('gun', j['chest'], (0.08, 0.22, 0.12))
    S.box('receiver', (0.06, 0.4, 0.09), (0, 0.04, 0.03), mat['metal'], gun, bevel=0.01)
    S.box('stock', (0.055, 0.26, 0.12), (0, -0.26, 0.0), mat['armour'], gun, bevel=0.015)
    S.box('cheek', (0.05, 0.1, 0.04), (0, -0.2, 0.08), mat['armour'], gun, bevel=0.01)
    S.cyl('barrel', 0.014, 0.62, (0, 0.54, 0.05), mat['metal'], gun, rot=(R90, 0, 0), verts=8)
    S.cyl('can', 0.024, 0.14, (0, 0.88, 0.05), mat['metal'], gun, rot=(R90, 0, 0), verts=10)
    S.cyl('scope', 0.03, 0.26, (0, 0.06, 0.13), mat['metal'], gun, rot=(R90, 0, 0), verts=10)
    S.box('lens', (0.035, 0.01, 0.035), (0, 0.195, 0.13), glint, gun, bevel=0.004)
    for side in (-1, 1):
        S.cyl(f'bipod{side}', 0.008, 0.2, (side * 0.02, 0.36, -0.01), mat['metal'], gun, rot=(R90, 0, 0), verts=6)
    S.box('grip', (0.04, 0.05, 0.1), (0, -0.04, -0.06), mat['metal'], gun, bevel=0.008)


def ghillie(j, mat):
    """A frayed camo cape over the shoulders and pack and a hood over the helmet, breaking the outline: burlap the
    camo tint leaves alone, so the cape stands apart from the uniform."""
    chest, head = j['chest'], j['head']
    burlap = M.canvas((0.3, 0.27, 0.16))
    S.sphere('hood', 0.2, (0, -0.04, 0.12), burlap, head, scale=(1.05, 1.15, 0.85), seg=10)
    S.box('cape', (0.48, 0.2, 0.42), (0, -0.16, 0.3), burlap, chest, bevel=0.06)
    for i in range(9):
        x = -0.22 + i * 0.055
        z = 0.08 + (i % 3) * 0.05
        S.box(f'frond{i}', (0.05, 0.03, 0.2), (x, -0.25, z), burlap, chest, bevel=0.01,
              rot=(math.radians(10 + 7 * (i % 4)), math.radians(-12 + 6 * (i % 5)), 0))
    for i in range(5):
        a = i * 1.26
        S.box(f'tuft{i}', (0.05, 0.05, 0.12), (0.12 * math.cos(a), -0.06 + 0.1 * math.sin(a), 0.22), burlap,
              head, bevel=0.01, rot=(math.radians(20 * math.sin(a)), math.radians(20 * math.cos(a)), 0))


def med_pack(j, mat, aid):
    """The medic's big pack with the first-aid sign on its back and a stretcher roll on top (doc 171)."""
    chest = j['chest']
    S.box('medpack', (0.36, 0.2, 0.4), (0, -0.22, 0.28), mat['web'], chest, bevel=0.04)
    S.cyl('stretcher', 0.05, 0.4, (0, -0.2, 0.52), mat['cloth'], chest, rot=(0, R90, 0), verts=12)
    K.first_aid('aid_pack', chest, (0, -0.325, 0.3), 'back', 0.18, aid)
    K.first_aid('aid_helmet', j['head'], (0, -0.01, 0.27), 'up', 0.11, aid)


def med_kit(j, mat, aid):
    """A small aid case in the left hand."""
    kit = j['kit'] = F.joint('kit', j['hand-1'], (0.0, 0.02, -0.1))
    S.box('kit_case', (0.08, 0.2, 0.14), (0, 0, -0.04), aid[0], kit, bevel=0.015)
    S.box('kit_handle', (0.02, 0.08, 0.03), (0, 0, 0.04), mat['metal'], kit, bevel=0.004)
