"""Doc 217's detail for the older infantry's own gear (kit/gear.py's carbine, launcher, frame pack, long rifle, ghillie
and medic pack): rails, optics, slings, rolls, tools, dressings. Hung on the joints those pieces made; in metres."""
import math

from kit import marks as K
from kit import materials as M
from kit import shapes as S

R90 = math.radians(90)


def carbine(j, mat):
    """A rail with an optic, a foregrip and a sling on the carbine (on its 'gun' joint)."""
    gun = j['gun']
    S.box('rail', (0.03, 0.3, 0.012), (0, 0.12, 0.09), mat['metal'], gun, bevel=0.002)
    S.box('optic', (0.04, 0.07, 0.05), (0, 0.24, 0.12), mat['metal'], gun, bevel=0.008)
    S.box('optic_lens', (0.032, 0.006, 0.03), (0, 0.276, 0.12), mat['visor'], gun, bevel=0.0)
    S.box('foregrip', (0.03, 0.035, 0.09), (0, 0.32, -0.04), mat['metal'], gun, bevel=0.006)
    sling = [(0, -0.26, -0.02), (0.03, -0.1, -0.12), (0.04, 0.15, -0.1), (0.02, 0.36, -0.02)]
    S.pipe('sling', sling, 0.008, mat['web'], gun)


def bedroll(j, mat):
    """A sleeping-mat roll across the top of the pack and a folding shovel on its side."""
    chest = j['chest']
    S.cyl('mat_roll', 0.05, 0.36, (0, -0.21, 0.6), mat['kit_olive'], chest, rot=(0, R90, 0), verts=14)
    for i, x in enumerate((-0.1, 0.1)):
        S.cyl(f'mat_strap{i}', 0.054, 0.016, (x, -0.21, 0.6), mat['web'], chest, rot=(0, R90, 0), verts=14)
    S.box('etool_blade', (0.012, 0.09, 0.1), (-0.17, -0.22, 0.2), mat['metal'], chest, bevel=0.004)
    S.cyl('etool_haft', 0.01, 0.2, (-0.17, -0.22, 0.34), mat['kit_olive'], chest, verts=8)


def map_case(j, mat):
    """The squad leader's map case on the hip."""
    S.box('map_case', (0.025, 0.16, 0.2), (0.2, 0.02, -0.02), mat['kit_olive'], j['pelvis'], bevel=0.01)
    S.box('map_flap', (0.03, 0.16, 0.05), (0.2, 0.02, 0.07), mat['web'], j['pelvis'], bevel=0.006)


def launcher(j, mat):
    """A sight box with its lens, a carry handle and hazard bands at the blast end of the launcher; a blast shield."""
    gun = j['gun']
    hazard = M.plain('blast_band', (0.8, 0.58, 0.05), rough=0.6)
    S.box('sight_box', (0.07, 0.1, 0.07), (-0.11, 0.3, 0.12), mat['metal'], gun, bevel=0.01)
    S.box('sight_lens', (0.05, 0.006, 0.04), (-0.11, 0.352, 0.12), mat['visor'], gun, bevel=0.0)
    S.pipe('carry_handle', [(0, -0.05, 0.15), (0, 0.0, 0.2), (0, 0.15, 0.2), (0, 0.2, 0.15)], 0.01, mat['metal'], gun)
    S.box('blast_shield', (0.14, 0.012, 0.14), (0, 0.42, 0.08), mat['metal'], gun, bevel=0.004)
    for i, y in enumerate((-0.43, -0.38)):
        S.cyl(f'blast_band{i}', 0.088, 0.025, (0, y, 0.08), hazard, gun, rot=(R90, 0, 0), verts=16)


def tool_belt(j, mat):
    """The engineer's tool belt (a wrench and a hammer), a cable reel on the hip and gauges on the frame pack."""
    pelvis, chest = j['pelvis'], j['chest']
    S.box('wrench', (0.02, 0.012, 0.16), (0.19, 0.06, -0.04), mat['metal'], pelvis, bevel=0.003)
    S.box('wrench_jaw', (0.04, 0.014, 0.035), (0.19, 0.06, 0.05), mat['metal'], pelvis, bevel=0.004)
    S.cyl('hammer', 0.012, 0.16, (-0.19, 0.06, -0.04), mat['kit_olive'], pelvis, verts=8)
    S.box('hammer_head', (0.06, 0.025, 0.025), (-0.19, 0.06, 0.05), mat['metal'], pelvis, bevel=0.004)
    S.cyl('reel', 0.06, 0.05, (0.2, -0.08, -0.06), mat['accent'], pelvis, rot=(0, R90, 0), verts=14)
    S.cyl('reel_cable', 0.052, 0.055, (0.2, -0.08, -0.06), mat['boot'], pelvis, rot=(0, R90, 0), verts=14)
    for i, x in enumerate((-0.09, 0.09)):
        S.cyl(f'gauge{i}', 0.025, 0.012, (x, -0.35, 0.47), mat['visor'], chest, rot=(R90, 0, 0), verts=12)


def welding_visor(j, mat):
    """A welding visor flipped up on the engineer's helmet."""
    S.box('weld_visor', (0.2, 0.14, 0.02), (0, 0.07, 0.29), mat['boot'], j['head'], bevel=0.01,
          rot=(math.radians(-20), 0, 0))
    S.box('weld_glass', (0.1, 0.05, 0.022), (0, 0.11, 0.285), mat['visor'], j['head'], bevel=0.0,
          rot=(math.radians(-20), 0, 0))


def medic(j, mat, aid):
    """The medic's straps and side pockets, a pouch of white dressings, shears and a green first-aid armband."""
    chest = j['chest']
    dressing = M.plain('dressings', (0.85, 0.84, 0.78), rough=0.85, noise=0.1)
    for side in (-1, 1):
        S.box(f'med_pocket{side}', (0.06, 0.14, 0.18), (side * 0.21, -0.22, 0.24), mat['web'], chest, bevel=0.02)
    S.box('dressing_pouch', (0.1, 0.05, 0.08), (0.14, 0.17, 0.2), mat['web'], chest, bevel=0.012)
    for i in range(3):
        S.cyl(f'dressing{i}', 0.016, 0.06, (0.11 + i * 0.03, 0.17, 0.27), dressing, chest, verts=8)
    S.box('shears', (0.012, 0.01, 0.09), (-0.16, 0.16, 0.34), mat['metal'], chest, bevel=0.002,
          rot=(0, math.radians(20), 0))
    K.first_aid('aid_arm', j['shoulder1'], (0.08, 0.0, -0.12), 'right', 0.07, aid)


def sniper(j, mat):
    """Scope caps and a rangefinder; burlap strips in two tones over the shoulders."""
    gun, chest = j['gun'], j['chest']
    for i, y in enumerate((-0.075, 0.2)):
        S.cyl(f'scope_cap{i}', 0.033, 0.02, (0, y, 0.13), mat['boot'], gun, rot=(R90, 0, 0), verts=10)
    S.box('rangefinder', (0.1, 0.05, 0.05), (0.12, 0.16, 0.36), mat['metal'], chest, bevel=0.008)
    light = M.canvas((0.38, 0.33, 0.2))
    dark = M.canvas((0.2, 0.2, 0.12))
    for i in range(8):
        side = -1 if i % 2 else 1
        x = side * (0.1 + 0.03 * (i // 2))
        S.box(f'strip{i}', (0.035, 0.02, 0.18), (x, 0.08 - 0.05 * (i // 2), 0.42), light if i % 3 else dark, chest,
              bevel=0.006, rot=(math.radians(-14 + 9 * (i % 3)), math.radians(side * 18), 0))
