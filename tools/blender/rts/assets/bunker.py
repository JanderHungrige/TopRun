"""The bunker (doc 149): a squat concrete bunker with a rounded roof, its firing slit facing south, sandbags along the
front, a camo net over the roof, a periscope and an entry trench at the back. 2 × 2, no turret."""
import math

from kit import build as B
from kit import materials as M
from kit import shapes as S

SET = 'army'
R90 = math.radians(90)


def _net():
    t = M.Tree('camo_net')
    n = t.noise(6.0, 6.0, 0.7)
    c = t.ramp(n, 'Fac', [(0.4, (0.18, 0.2, 0.11, 1)), (0.6, (0.33, 0.28, 0.16, 1))])
    t.link(c, 'Color', t.bsdf, 'Base Color')
    holes = t.noise(28.0, 2.0, 0.5)
    a = t.ramp(holes, 'Fac', [(0.45, (0, 0, 0, 1)), (0.52, (1, 1, 1, 1))])
    t.link(a, 'Color', t.bsdf, 'Alpha')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    return t.mat


def model(r, mat):
    parts = [S.frustum('body', (1.6, 1.36), (1.38, 1.1), 0.0, 0.42, (0, 0.05, 0), mat['conc'], r, bevel=0.03),
             S.sphere('roof', 0.72, (0, 0.05, 0.42), mat['conc'], r, scale=(1.0, 0.8, 0.28), seg=24)]
    y, tilt = S.on_slope(-0.63, -0.5, 0.0, 0.42, 0.3)
    parts.append(S.box('slit', (0.8, 0.04, 0.07), (0, y - 0.01, 0.3), M.plain('b_slit', (0.015, 0.015, 0.015)), r,
                       rot=(tilt, 0, 0), bevel=0.0))
    parts.append(S.box('slit_hood', (0.9, 0.1, 0.03), (0, y - 0.04, 0.36), mat['conc'], r, bevel=0.01))
    net = S.sphere('net', 0.78, (0.05, 0.1, 0.45), _net(), r, scale=(1.0, 0.82, 0.3), seg=24)
    mod = net.modifiers.new('drape', 'DISPLACE')
    import bpy
    tex = bpy.data.textures.new('net_tex', 'CLOUDS')
    tex.noise_scale = 0.25
    mod.texture = tex
    mod.strength = 0.06
    parts.append(net)
    parts += S.sandbag_row('front', (-0.72, -0.82, 0), (0.16, 0, 0), 10, 0.05, mat['canvas'], r, size=0.1)
    parts += S.sandbag_row('front2', (-0.64, -0.82, 0), (0.16, 0, 0), 9, 0.13, mat['canvas'], r, size=0.1)
    parts.append(S.cyl('periscope', 0.025, 0.22, (0.35, 0.2, 0.68), mat['metal'], r, verts=8))
    parts.append(S.box('periscope_head', (0.05, 0.07, 0.05), (0.35, 0.17, 0.8), mat['metal'], r, bevel=0.005))
    parts.append(S.box('entry', (0.36, 0.3, 0.06), (-0.4, 0.78, 0.0), M.plain('b_pit', (0.05, 0.04, 0.03)), r,
                       bevel=0.0))
    parts.append(S.cyl('vent', 0.05, 0.12, (-0.3, 0.25, 0.62), mat['metal'], r, verts=10))
    parts.append(B.sign(r, 'B-7', (0.55, y - 0.02, 0.15), 0.08, mat, tilt=-tilt + math.pi) if False else
                 S.box('plate', (0.18, 0.01, 0.08), (0.55, y - 0.02, 0.15), mat['stencil'], r, bevel=0.0))
    return parts


SHEETS = B.sheet('bunker', 2, model, height=0.8, turn=False)
