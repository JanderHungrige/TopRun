"""Shared parts of the commander's buildings (doc 148): the palette, a concrete pad filling the footprint, hazard
stripes, floodlights, stencils, and the damaged state (soot over every material, broken masts and rails, rubble).

A building is modelled facing +Y inside its footprint (size × size cells, centred on the origin) and turned 180°, so
its front faces the camera. Its sheet is an items sheet with the frames 'done' and 'damaged'."""
import math
import random

import bpy

from kit import materials as M
from kit import paint as P
from kit import shapes as S

OLIVE = (0.27, 0.27, 0.17)
SAND = (0.40, 0.31, 0.17)
MARGIN = 0.08
FRAGILE = ('mast', 'antenna', 'whip', 'pole', 'dish', 'flag', 'rail', 'guy', 'sock', 'lamp', 'flood')


def stripes(name='hazard', scale=6.0):
    t = M.Tree(name)
    wave = t.node('ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL')
    wave.inputs['Scale'].default_value = scale
    t.link(t.coords(), 'Object', wave, 'Vector')
    m = t.ramp(wave, 'Fac', [(0.48, (0.62, 0.46, 0.05, 1)), (0.52, (0.05, 0.05, 0.04, 1))])
    t.link(m, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.8
    return t.mat


def materials():
    return {
        'paint': P.worn_paint('b_olive', OLIVE, wear=0.6, rust=0.45, dust=0.75),
        'sand': P.worn_paint('b_sand', SAND, wear=0.6, rust=0.4, dust=0.6),
        'green': P.worn_paint('b_green', (0.2, 0.24, 0.16), wear=0.7, rust=0.6, dust=0.6),
        'metal': M.gun_metal(), 'conc': M.concrete(), 'glass': M.glass(), 'canvas': M.canvas(),
        'warm': M.light('b_warm', (1.0, 0.78, 0.45), 6.0), 'red': M.light('b_red', (1.0, 0.12, 0.08), 12.0),
        'amber': M.light('b_amber', (1.0, 0.55, 0.1), 10.0), 'stripes': stripes(),
        'stencil': M.plain('b_stencil', (0.78, 0.74, 0.62), rough=0.8),
        'white': P.worn_paint('b_white', (0.62, 0.62, 0.58), wear=0.4, rust=0.3, dust=0.6),
    }


def pad(r, size, mat):
    s = size - 2 * MARGIN
    drift(s * r.scale.x)
    return [S.box('pad', (s, s, 0.08), (0.0, 0.0, 0.04), mat['conc'], r, bevel=0.03)]


RAMP = 0.26  # cells over which the drift slopes from the pad's top to the ground, so it hides the pad's sides


def drift(side, top=0.085, at=(0.0, 0.0)):
    """Sand drifted over a pad's edges (doc 151): a sheet lying on the pad (`top` high) and sloping down to the ground
    round it, in world space (west is west whatever way the building faces), its middle at `at`. It casts no shadow."""
    import bmesh
    half, n = side / 2, 48
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=n, y_segments=n, size=half + 0.5)
    for v in bm.verts:
        d = max(abs(v.co.x), abs(v.co.y)) - half
        k = min(1.0, max(0.0, d / RAMP))
        v.co.z = top + 0.012 + (0.006 - top - 0.012) * k * k * (3 - 2 * k)
    me = bpy.data.meshes.new('drift')
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new('drift', me)
    obj.location = (at[0], at[1], 0.0)
    bpy.context.scene.collection.objects.link(obj)
    me.materials.append(M.sand_drift('drift_sand', half))
    obj.visible_shadow = False
    return obj


def sign(r, text, loc, size, mat, tilt=0.0):
    """Stencilled letters on a front wall (the model faces +Y)."""
    return S.text('sign_' + text, text, loc, size, mat['stencil'], r, rot=(math.radians(90) - tilt, 0, math.pi))


def flood(r, name, loc, mat, aim=-30.0):
    return [S.cyl(name + '_pole', 0.025, loc[2], (loc[0], loc[1], loc[2] / 2), mat['metal'], r, verts=8),
            S.box(name + '_lamp', (0.14, 0.06, 0.08), (loc[0], loc[1], loc[2] + 0.04), mat['warm'], r,
                  rot=(math.radians(aim), 0, 0))]


def _blasts(t, centres, radius):
    """1 near any blast centre (model space), ragged by noise, 0 away from them."""
    tc = t.coords()
    noise = t.ramp(t.noise(3.0, 6.0, 0.75), 'Fac', [(0.35, (0.2, 0.2, 0.2, 1)), (0.65, (1, 1, 1, 1))])
    out = None
    for c in centres:
        d = t.node('ShaderNodeVectorMath', operation='DISTANCE')
        t.link(tc, 'Object', d, 0)
        d.inputs[1].default_value = c
        near = t.ramp(d, 'Value', [(0.0, (1, 1, 1, 1)), (radius, (0, 0, 0, 1))])
        if out is None:
            out = near
        else:
            out = t.mix(out, 'Color' if out.bl_idname != 'ShaderNodeMix' else 'Result', near, 'Color', blend='LIGHTEN')
    rag = t.mix(out, 'Color' if out.bl_idname != 'ShaderNodeMix' else 'Result', noise, 'Color', blend='MULTIPLY')
    return t.ramp(rag, 'Result', [(0.14, (0, 0, 0, 1)), (0.32, (1, 1, 1, 1))])


def _soot_all(centres, radius):
    """Every non-glowing material of the model gets scorch around the blast centres: black soot, a rim of brown."""
    for mat in list(bpy.data.materials):
        nt = mat.node_tree
        bsdf = next((n for n in nt.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled'), None) if nt else None
        if bsdf is None or bsdf.inputs['Emission Strength'].default_value > 0 or mat.get('sooted'):
            continue
        mat['sooted'] = True
        t = M.Tree.__new__(M.Tree)
        t.mat, t.nodes, t.links = mat, nt.nodes, nt.links
        sock = bsdf.inputs['Base Color']
        src = sock.links[0].from_socket if sock.links else t.rgb(tuple(sock.default_value)[:3]).outputs[0]
        mask = _blasts(t, centres, radius)
        mix = t.node('ShaderNodeMix', data_type='RGBA', blend_type='MIX')
        t.links.new(mask.outputs['Color'], mix.inputs[0])
        t.links.new(src, mix.inputs[6])
        mix.inputs[7].default_value = (0.035, 0.03, 0.028, 1)
        t.links.new(mix.outputs[2], sock)


def _break(parts, rnd):
    """Masts, rails and lamps: some knocked off, the rest bent over."""
    for obj in parts:
        if not any(k in obj.name for k in FRAGILE):
            continue
        if rnd.random() < 0.35:
            obj.hide_render = True
        else:
            obj.rotation_euler.x += rnd.uniform(-0.6, 0.6)
            obj.rotation_euler.y += rnd.uniform(-0.6, 0.6)


def rubble(r, size, mat, rnd, n=22):
    out = []
    pool = [mat['conc'], mat['metal'], mat['paint'], mat['canvas']]
    for i in range(n):
        a = rnd.uniform(0, 2 * math.pi)
        d = rnd.uniform(0.2, size * 0.5)
        s = rnd.uniform(0.06, 0.16) * max(1.0, size / 3.0)
        out.append(S.box(f'rubble{i}', (s * 1.4, s, s * 0.7), (math.cos(a) * d, math.sin(a) * d, s * 0.3),
                         pool[i % len(pool)], r, rot=(rnd.uniform(0, 1), rnd.uniform(0, 1), a), bevel=0.01))
    return out


def damage(r, parts, size, mat, seed=1, height=1.0):
    """Masts and rails broken, scorch round three blasts (front, a side, the roof), rubble on the pad."""
    rnd = random.Random(seed)
    _break(parts, rnd)
    h = size * 0.5
    centres = [(rnd.uniform(-h, h) * 0.5, h * 0.55, height * 0.18), (h * rnd.choice((-0.7, 0.7)), 0.0, height * 0.3),
               (rnd.uniform(-h, h) * 0.4, -h * 0.1, height * 0.38)]
    _soot_all(centres, size * 0.5)
    return rubble(r, size, mat, rnd)


def sheet(name, size, model, height=1.2, scale=1.0, turn=True):
    """The building's items sheet: 'done' and 'damaged'. `model(r, mat)` builds the parts in the root's space; with
    `turn` the model is built facing north and turned to face the camera."""
    def setup(damaged):
        def run():
            r = S.root(name)
            r.scale = (scale, scale, scale)
            if turn:
                r.rotation_euler.z = math.pi
            M.set_reference(r)
            mat = materials()
            parts = model(r, mat)
            if damaged:
                damage(r, parts, size / scale, mat, seed=len(name), height=height / scale)
            return (0.0, 0.0, height * 0.4), size + height * 0.9 + 0.4
        return run
    return [{'name': name, 'items': [('done', setup(False)), ('damaged', setup(True))]}]


def turret(name, size, base_model, gun_model, pivot_z, height, gun_ortho=2.4, gun_catcher=True):
    """A turreted defence (doc 149): (build, SHEETS). The gun turns over a still base, which catches its shadow; the
    gun sheet comes first because the base's items sheet clears the scene."""
    def build():
        base = S.root(name + '_base')
        M.set_reference(base)
        hull = base_model(base, materials())
        gun = S.root(name + '_gun')
        M.set_reference(gun)
        return {'root': gun, 'hull': hull, 'turret': gun_model(gun, materials())}
    gun_sheet = {'name': name + '_gun', 'part': 'turret', 'dirs': 16, 'ortho': gun_ortho, 'catcher': gun_catcher,
                 'target': (0.25, 0.1, pivot_z), 'pivot': (0.0, 0.0, pivot_z), 'preview_angle': 35.0}
    return build, [gun_sheet] + sheet(name, size, base_model, height, turn=False)
