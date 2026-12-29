"""Wave 16's Warpack gear (doc 202): the pipe gun, the scatter gun, the harpoon gun and its chain, the fuel drum and
flame lance, the rag sack and staple tool, the war drum and its mallets, and the bent scrap sheet the skulkers hide
under. Welded junk in the family's materials (kit/brute_figure.materials), hung on the brute figure's joints. Guns sit
on a 'gun' joint at the chest pointing along +Y, so a pose aims them by turning it; each has a muzzle flash, shown only
in the recoil pose."""
import math

from kit import figure as F
from kit import materials as M
from kit import shapes as S

R90 = math.radians(90)


def flash(name, loc, parent, size=0.1):
    obj = S.sphere(name, size, loc, M.light('w_flash', (1.0, 0.7, 0.3), 16.0), parent, seg=8)
    obj.hide_render = True
    return obj


def _gun_joint(j, at=(0.14, 0.3, 0.3)):
    return F.joint('gun', j['chest'], at)


def pipe_gun(j, mat, length=0.95):
    """A long pipe welded to a box breech, a plank stock, a pan of slugs on top and a strap; returns the flash."""
    gun = j['gun'] = _gun_joint(j)
    S.box('breech', (0.12, 0.26, 0.15), (0, 0.04, 0), mat['iron'], gun, bevel=0.025)
    S.box('stock', (0.07, 0.3, 0.1), (0, -0.22, -0.03), mat['hide'], gun, rot=(0.12, 0, 0), bevel=0.02)
    S.cyl('pipe', 0.04, length, (0, 0.16 + length / 2, 0.02), mat['metal'], gun, rot=(R90, 0, 0), verts=12)
    S.cyl('sleeve', 0.055, 0.2, (0, 0.34, 0.02), mat['rust'], gun, rot=(R90, 0, 0), verts=12)
    S.cyl('muzzle', 0.06, 0.06, (0, 0.16 + length, 0.02), mat['iron'], gun, rot=(R90, 0, 0), verts=12)
    S.cyl('pan', 0.09, 0.05, (0, 0.06, 0.1), mat['rust'], gun, verts=14)
    for k in range(4):
        S.box(f'weld{k}', (0.13, 0.02, 0.16), (0, -0.06 + k * 0.06, 0), mat['rust'], gun, bevel=0.004)
    S.box('grip', (0.05, 0.06, 0.14), (0, -0.02, -0.12), mat['hide'], gun, rot=(-0.3, 0, 0), bevel=0.012)
    S.box('mark', (0.012, 0.18, 0.03), (0.062, 0.04, 0.02), mat['bone'], gun, bevel=0.0)
    S.pipe('strap', [(0.06, -0.3, 0.0), (0.2, -0.3, 0.2), (0.24, -0.16, 0.36)], 0.012, mat['hide'], gun)
    return flash('flash', (0, 0.26 + length, 0.02), gun, 0.12)


def scatter_gun(j, mat):
    """A short, fat barrel ending in a bell, a drum of nails below; returns the flash."""
    gun = j['gun'] = _gun_joint(j, (0.12, 0.28, 0.26))
    S.box('breech', (0.13, 0.22, 0.14), (0, 0.02, 0), mat['iron'], gun, bevel=0.025)
    S.cyl('barrel', 0.05, 0.4, (0, 0.32, 0.02), mat['metal'], gun, rot=(R90, 0, 0), verts=12)
    S.cyl('bell', 0.065, 0.14, (0, 0.56, 0.02), mat['rust'], gun, rot=(-R90, 0, 0), verts=14, r2=0.11)
    S.cyl('drum', 0.08, 0.1, (0, 0.12, -0.1), mat['iron'], gun, rot=(0, R90, 0), verts=14)
    S.box('grip', (0.05, 0.06, 0.13), (0, -0.06, -0.1), mat['hide'], gun, rot=(-0.3, 0, 0), bevel=0.012)
    S.box('wrap', (0.11, 0.08, 0.11), (0, 0.24, 0.02), mat['rag'], gun, bevel=0.03)
    return flash('flash', (0, 0.7, 0.02), gun, 0.14)


def harpoon_gun(j, mat):
    """A stubby, thick tube with a barb in its mouth and a chain from the breech; returns (flash, barb)."""
    gun = j['gun'] = _gun_joint(j, (0.14, 0.28, 0.3))
    S.cyl('tube', 0.075, 0.6, (0, 0.3, 0.02), mat['iron'], gun, rot=(R90, 0, 0), verts=14)
    S.cyl('rim', 0.09, 0.06, (0, 0.6, 0.02), mat['rust'], gun, rot=(R90, 0, 0), verts=14)
    S.box('breech', (0.16, 0.2, 0.18), (0, -0.04, 0), mat['iron'], gun, bevel=0.03)
    S.cyl('spring', 0.03, 0.3, (0, 0.2, 0.12), mat['metal'], gun, rot=(R90, 0, 0), verts=8)
    S.box('grip', (0.05, 0.06, 0.14), (0, -0.08, -0.13), mat['hide'], gun, rot=(-0.3, 0, 0), bevel=0.012)
    barb = F.joint('barb', gun, (0, 0.62, 0.02))
    S.cyl('barb_shaft', 0.018, 0.3, (0, 0.0, 0), mat['metal'], barb, rot=(R90, 0, 0), verts=8)
    S.cyl('barb_tip', 0.05, 0.14, (0, 0.2, 0), mat['metal'], barb, rot=(-R90, 0, 0), verts=4, r2=0.002)
    S.box('hooks', (0.12, 0.02, 0.02), (0, 0.14, 0), mat['metal'], barb, bevel=0.002)
    S.pipe('chain_line', [(0, -0.14, 0.0), (0.06, -0.24, -0.12), (0.08, -0.1, -0.3)], 0.014, mat['metal'], gun)
    return flash('flash', (0, 0.7, 0.02), gun, 0.1), barb


def chain_coil(j, mat):
    """A coil of chain and three spare barbs at the left hip."""
    pelvis = j['pelvis']
    for k in range(4):
        S.cyl(f'coil{k}', 0.13 - k * 0.006, 0.03, (-0.26, 0.04, -0.02 - k * 0.035), mat['metal'], pelvis,
              rot=(0, R90, 0), verts=14)
    for k in range(3):
        S.cyl(f'spare{k}', 0.012, 0.34, (-0.3 + k * 0.03, -0.16, 0.1), mat['metal'], pelvis, rot=(0.3, 0, 0), verts=6)


def fuel_drum(j, mat):
    """A dented oil drum strapped upright to the back, a valve and a hose round the right hip to the lance."""
    chest = j['chest']
    S.cyl('drum', 0.2, 0.52, (0, -0.34, 0.4), mat['rust'], chest, verts=18)
    for k, z in enumerate((0.2, 0.4, 0.6)):
        S.cyl(f'hoop{k}', 0.205, 0.03, (0, -0.34, z), mat['iron'], chest, verts=18)
    S.cyl('lid', 0.17, 0.02, (0, -0.34, 0.67), mat['iron'], chest, verts=18)
    S.cyl('valve', 0.03, 0.08, (0.08, -0.34, 0.71), mat['metal'], chest, verts=8)
    S.box('drum_mark', (0.012, 0.14, 0.2), (0.205, -0.34, 0.42), mat['bone'], chest, bevel=0.0)
    hose = [(0.1, -0.3, 0.16), (0.28, -0.12, 0.08), (0.3, 0.12, 0.14), (0.16, 0.26, 0.26)]
    S.pipe('hose', hose, 0.025, mat['hide'], chest)


def flame_lance(j, mat):
    """A length of pipe with a can for a valve and a pilot flame at the nozzle (it always burns)."""
    gun = j['gun'] = _gun_joint(j, (0.14, 0.3, 0.26))
    S.cyl('lance', 0.03, 0.66, (0, 0.33, 0.02), mat['metal'], gun, rot=(R90, 0, 0), verts=10)
    S.box('can', (0.1, 0.14, 0.12), (0, 0.04, 0.02), mat['iron'], gun, bevel=0.02)
    S.cyl('nozzle', 0.05, 0.1, (0, 0.68, 0.02), mat['rust'], gun, rot=(R90, 0, 0), verts=12, r2=0.035)
    S.sphere('pilot', 0.03, (0, 0.74, -0.02), mat['glow'], gun, seg=8)
    S.box('grip', (0.05, 0.06, 0.13), (0, -0.04, -0.1), mat['hide'], gun, rot=(-0.3, 0, 0), bevel=0.012)
    return flash('flash', (0, 0.84, 0.02), gun, 0.16)


def glass_mask(j, mat):
    """A mask of a plate with two round panes of scrap glass."""
    head = j['head']
    S.box('mask', (0.26, 0.04, 0.12), (0, 0.18, 0.12), mat['iron'], head, bevel=0.02)
    glass = M.glass()
    for side in (-1, 1):
        S.cyl(f'pane{side}', 0.045, 0.03, (side * 0.065, 0.2, 0.12), glass, head, rot=(R90, 0, 0), verts=12)
    S.cyl('filter', 0.05, 0.08, (0, 0.2, 0.03), mat['rust'], head, rot=(R90, 0, 0), verts=10)


def rag_sack(j, mat):
    """A bulging rag sack at the right hip, a coil of wire, and a staple tool in the right fist."""
    pelvis = j['pelvis']
    S.sphere('sack', 0.15, (0.28, -0.04, 0.0), mat['rag'], pelvis, scale=(0.8, 1.0, 1.1), seg=12)
    S.cyl('tie', 0.06, 0.04, (0.28, -0.04, 0.16), mat['hide'], pelvis, verts=10)
    for k in range(3):
        S.cyl(f'wire{k}', 0.09, 0.012, (-0.26, 0.02, 0.0 - k * 0.02), mat['metal'], pelvis, rot=(0, R90, 0),
              verts=14)
    hand = j['hand1']
    S.box('stapler', (0.06, 0.2, 0.09), (0, 0.1, -0.08), mat['iron'], hand, bevel=0.015)
    S.cyl('stapler_nose', 0.025, 0.08, (0, 0.23, -0.1), mat['metal'], hand, rot=(R90, 0, 0), verts=8)
    S.box('rag', (0.14, 0.03, 0.18), (0, 0.04, -0.12), mat['rag'], j['hand-1'], bevel=0.01)


def war_drum(j, mat):
    """A big drum on a back frame, tilted so its skin faces up behind the head, bone-white rim marks."""
    chest = j['chest']
    drum = F.joint('drum', chest, (0, -0.42, 0.5))
    drum.rotation_euler = (math.radians(-60), 0, 0)
    S.cyl('shell', 0.34, 0.34, (0, 0, 0), mat['hide'], drum, verts=24)
    S.cyl('skin', 0.33, 0.02, (0, 0, 0.18), mat['bone'], drum, verts=24)
    for k, z in enumerate((-0.15, 0.15)):
        S.cyl(f'rim{k}', 0.35, 0.04, (0, 0, z), mat['iron'], drum, verts=24)
    for k in range(8):
        a = k * math.pi / 4
        S.cyl(f'peg{k}', 0.015, 0.3, (math.cos(a) * 0.35, math.sin(a) * 0.35, 0), mat['rust'], drum, verts=6)
    for side in (-1, 1):
        S.box(f'pole{side}', (0.05, 0.05, 0.9), (side * 0.28, -0.3, 0.4), mat['iron'], chest, bevel=0.01)
        S.box(f'skull{side}', (0.08, 0.08, 0.09), (side * 0.28, -0.3, 0.9), mat['bone'], chest, bevel=0.025)
    S.box('crossbar', (0.6, 0.05, 0.05), (0, -0.3, 0.78), mat['iron'], chest, bevel=0.01)


def mallets(j, mat):
    """A mallet in each fist: a bone handle and a knob of wrapped hide."""
    for side in (-1, 1):
        hand = j[f'hand{side}']
        S.cyl(f'handle{side}', 0.022, 0.46, (0, 0.04, -0.28), mat['bone'], hand, verts=8)
        S.sphere(f'knob{side}', 0.07, (0, 0.04, -0.52), mat['hide'], hand, seg=10)


def scrap_sheet(j, mat):
    """A bent sheet of corrugated scrap over the back like a shell, rags hanging off its edge."""
    chest = j['chest']
    for k in range(5):
        a = math.radians(-50 + k * 25)
        S.box(f'sheet{k}', (0.16, 0.62, 0.025), (math.sin(a) * 0.34, -0.12, 0.44 + math.cos(a) * 0.3),
              mat['iron' if k % 2 == 0 else 'rust'], chest, rot=(0.2, a, 0), bevel=0.005)
    for k in range(4):
        S.box(f'tatter{k}', (0.08, 0.02, 0.22), (-0.3 + k * 0.2, 0.18, 0.4), mat['rag'], chest,
              rot=(0.1, 0, 0.2 * (k - 1.5)), bevel=0.0)
    S.box('sheet_mark', (0.03, 0.3, 0.012), (0, -0.12, 0.76), mat['bone'], chest, bevel=0.0)
