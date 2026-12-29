"""The jungle set's materials (doc 224): leaves (a tone per leaf from the face's 'rnd', see-through in the sun), bark
with lichen and moss, moss, wet dark stone with moss on top, charred stalks, wet mud and cane. Built on
materials.Tree, so the camo mask pass renders them black.

The jungle's props stand on dark loam, not sand: `jungle_floor()` turns the catcher plane's bounce light to the loam's
tone and `mud_low()` darkens what stands low with wet mud instead of the desert's dust (doc 151)."""
import bpy

from kit import materials as M

LOAM = (0.085, 0.06, 0.04)  # the jungle floor's mid tone (linear), for the bounce light
MUD = (0.07, 0.05, 0.032)
MOSS = [(0.25, (0.035, 0.065, 0.014, 1)), (0.55, (0.075, 0.125, 0.024, 1)), (0.85, (0.15, 0.19, 0.04, 1))]

CANOPY = [(0.0, (0.018, 0.05, 0.016, 1)), (0.35, (0.04, 0.1, 0.025, 1)), (0.7, (0.09, 0.17, 0.035, 1)),
          (0.9, (0.18, 0.26, 0.05, 1)), (0.97, (0.36, 0.28, 0.06, 1)), (1.0, (0.4, 0.16, 0.04, 1))]
FIG = [(0.0, (0.012, 0.035, 0.014, 1)), (0.45, (0.03, 0.075, 0.025, 1)), (0.85, (0.07, 0.13, 0.035, 1)),
       (1.0, (0.16, 0.2, 0.05, 1))]
PALM = [(0.0, (0.035, 0.08, 0.02, 1)), (0.4, (0.09, 0.17, 0.035, 1)), (0.8, (0.18, 0.26, 0.06, 1)),
        (0.93, (0.3, 0.3, 0.08, 1)), (1.0, (0.34, 0.2, 0.08, 1))]
FERN = [(0.0, (0.03, 0.08, 0.018, 1)), (0.45, (0.07, 0.17, 0.03, 1)), (0.85, (0.15, 0.28, 0.045, 1)),
        (1.0, (0.3, 0.32, 0.07, 1))]
BROAD = [(0.0, (0.02, 0.06, 0.02, 1)), (0.5, (0.05, 0.13, 0.035, 1)), (0.85, (0.11, 0.21, 0.05, 1)),
         (1.0, (0.22, 0.3, 0.08, 1))]
REED = [(0.0, (0.06, 0.1, 0.025, 1)), (0.5, (0.14, 0.19, 0.05, 1)), (0.85, (0.26, 0.27, 0.09, 1)),
        (1.0, (0.4, 0.3, 0.12, 1))]
LITTER = [(0.0, (0.036, 0.025, 0.016, 1)), (0.3, (0.082, 0.048, 0.024, 1)), (0.55, (0.15, 0.07, 0.028, 1)),
          (0.75, (0.21, 0.125, 0.05, 1)), (0.9, (0.17, 0.135, 0.08, 1)), (1.0, (0.08, 0.09, 0.034, 1))]


def _out(node):
    return 'Result' if node.bl_idname == 'ShaderNodeMix' else 'Color'


def _tone(t):
    return t.node('ShaderNodeAttribute', attribute_name='rnd', attribute_type='GEOMETRY')


def _translucent(t, col, fac):
    """Mixes a Translucent BSDF of the same colour under the surface: a leaf glows where the sun is behind it."""
    nt = t.mat.node_tree
    mode = next(link.to_node for link in nt.links if link.from_node == t.bsdf)
    tr = t.node('ShaderNodeBsdfTranslucent')
    t.link(col, _out(col), tr, 'Color')
    mix = t.node('ShaderNodeMixShader')
    mix.inputs[0].default_value = fac
    nt.links.new(t.bsdf.outputs['BSDF'], mix.inputs[1])
    nt.links.new(tr.outputs['BSDF'], mix.inputs[2])
    nt.links.new(mix.outputs[0], mode.inputs[1])


def leaf(name, tones, rough=0.45, trans=0.22, coat=0.0, mottle=0.18):
    """Leaves: each leaf's tone from its 'rnd' through `tones`, a faint mottle, glossy when wet, partly see-through."""
    t = M.Tree(name)
    col = t.ramp(_tone(t), 'Fac', tones)
    lo, hi = 1 - mottle, 1 + mottle * 0.5
    spots = t.ramp(t.noise(30.0, 3.0, 0.5), 'Fac', [(0.3, (lo, lo, lo, 1)), (0.7, (hi, hi, hi, 1))])
    col = t.mix(col, 'Color', spots, 'Color', blend='MULTIPLY')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = rough
    t.bsdf.inputs['Coat Weight'].default_value = coat
    t.bsdf.inputs['Coat Roughness'].default_value = 0.2
    _translucent(t, col, trans)
    t.mat['nodust'] = True
    return t.mat


def bark(name='bark', base=(0.12, 0.1, 0.08), lichen=0.4, moss=0.5, stretch=(4.0, 4.0, 0.35)):
    """Bark: fibres running up the trunk, pale lichen in patches, moss low down and on what faces up."""
    t = M.Tree(name)
    fib = t.noise(5.0, 7.0, 0.65, stretch=stretch)
    lo, hi = tuple(c * 0.45 for c in base), tuple(min(1.0, c * 1.45) for c in base)
    col = t.ramp(fib, 'Fac', [(0.35, (*lo, 1)), (0.5, (*base, 1)), (0.7, (*hi, 1))])
    lich = M._mask(t, t.noise(2.2, 4.0, 0.6), 'Fac', 0.62, 0.7)
    lich_amt = t.mix(t.rgb((0, 0, 0)), 'Color', lich, 'Color', t.rgb((lichen,) * 3), 'Color')
    col = t.mix(col, 'Color', t.rgb((0.32, 0.33, 0.27)), 'Color', lich_amt, 'Result')
    col = _moss_on(t, col, moss)
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.85
    bump = t.node('ShaderNodeBump', Strength=0.7, Distance=0.02)
    t.link(fib, 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return t.mat


def _moss_on(t, col, amount, low=0.5):
    """Moss where the surface faces up or stands low (below `low` cells), broken up by a noise."""
    geo = t.node('ShaderNodeNewGeometry')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(geo, 'Normal', sep, 'Vector')
    up = t.ramp(sep, 'Z', [(0.35, (0, 0, 0, 1)), (0.8, (1, 1, 1, 1))])
    pos = t.node('ShaderNodeSeparateXYZ')
    t.link(t.coords(), 'Object', pos, 'Vector')
    near = t.ramp(pos, 'Z', [(0.0, (1, 1, 1, 1)), (low, (0, 0, 0, 1))])
    where = t.mix(up, 'Color', near, 'Color', blend='LIGHTEN')
    patch = t.ramp(t.noise(3.5, 5.0, 0.65), 'Fac', [(0.38, (0, 0, 0, 1)), (0.55, (amount,) * 3 + (1,))])
    m = t.mix(where, 'Result', patch, 'Color', blend='MULTIPLY')
    moss = t.ramp(t.noise(14.0, 4.0, 0.6), 'Fac', MOSS)
    return t.mix(col, _out(col), moss, 'Color', m, 'Result')


def moss(name='moss'):
    """A moss cushion: green to ochre, velvety (sheen), with a fine lumpy bump."""
    t = M.Tree(name)
    col = t.ramp(t.noise(6.0, 5.0, 0.6), 'Fac', MOSS)
    dots = M._mask(t, t.noise(45.0, 2.0, 0.5), 'Fac', 0.66, 0.7)
    col = t.mix(col, 'Color', t.rgb((0.26, 0.22, 0.06)), 'Color', dots, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.8
    t.bsdf.inputs['Sheen Weight'].default_value = 0.6
    t.bsdf.inputs['Sheen Tint'].default_value = (0.5, 0.6, 0.3, 1)
    bump = t.node('ShaderNodeBump', Strength=0.9, Distance=0.015)
    t.link(t.noise(40.0, 4.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return t.mat


def wet_rock(name='wet_rock', base=(0.07, 0.068, 0.062), moss=0.85, low=0.15):
    """Wet dark stone: grainy, with darker cracks, a wet sheen, and moss on what faces up."""
    t = M.Tree(name)
    n = t.noise(4.0, 6.0, 0.6)
    col = t.ramp(n, 'Fac', [(0.3, (*[c * 0.6 for c in base], 1)), (0.5, (*base, 1)),
                            (0.75, (*[c * 1.6 for c in base], 1))])
    crack = M._mask(t, t.noise(10.0, 9.0, 0.8), 'Fac', 0.63, 0.68)
    col = t.mix(col, 'Color', t.rgb(tuple(c * 0.3 for c in base)), 'Color', crack, 'Color')
    col = _moss_on(t, col, moss, low)
    t.link(col, 'Result', t.bsdf, 'Base Color')
    wet = t.ramp(t.noise(2.0, 3.0, 0.5), 'Fac', [(0.35, (0.32, 0.32, 0.32, 1)), (0.65, (0.62, 0.62, 0.62, 1))])
    t.link(wet, 'Color', t.bsdf, 'Roughness')
    bump = t.node('ShaderNodeBump', Strength=0.6, Distance=0.03)
    t.link(t.noise(14.0, 8.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return t.mat


def char(name='char'):
    """Charred stalks: soot black with a dull silver sheen, crazed into cracks, grey ash at the broken tips."""
    t = M.Tree(name)
    vor = t.node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
    vor.inputs['Scale'].default_value = 60.0
    t.link(t.coords(), 'Object', vor, 'Vector')
    crack = t.ramp(vor, 'Distance', [(0.0, (0.0, 0.0, 0.0, 1)), (0.06, (1, 1, 1, 1))])
    col = t.ramp(t.noise(8.0, 5.0, 0.6), 'Fac', [(0.3, (0.006, 0.0055, 0.005, 1)), (0.7, (0.022, 0.019, 0.016, 1))])
    col = t.mix(col, 'Color', crack, 'Color', blend='MULTIPLY')
    tone = _tone(t)
    ash = t.ramp(tone, 'Fac', [(0.6, (0, 0, 0, 1)), (1.0, (1, 1, 1, 1))])
    col = t.mix(col, 'Result', t.rgb((0.13, 0.125, 0.115)), 'Color', ash, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.75
    t.bsdf.inputs['Sheen Weight'].default_value = 0.12
    bump = t.node('ShaderNodeBump', Strength=0.6, Distance=0.01)
    t.link(vor, 'Distance', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return t.mat


def mud(name='mud', base=MUD, rough=0.35):
    """Wet mud: dark brown, glossy in its hollows, with grit."""
    t = M.Tree(name)
    col = t.ramp(t.noise(5.0, 5.0, 0.6), 'Fac', [(0.3, (*[c * 0.6 for c in base], 1)),
                                                 (0.7, (*[c * 1.5 for c in base], 1))])
    grit = M._mask(t, t.noise(50.0, 2.0, 0.5), 'Fac', 0.68, 0.72)
    col = t.mix(col, 'Color', t.rgb((0.2, 0.16, 0.11)), 'Color', grit, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    wet = t.ramp(t.noise(3.0, 3.0, 0.5), 'Fac', [(0.4, (rough * 0.6,) * 3 + (1,)), (0.6, (rough * 1.8,) * 3 + (1,))])
    t.link(wet, 'Color', t.bsdf, 'Roughness')
    bump = t.node('ShaderNodeBump', Strength=0.5, Distance=0.02)
    t.link(t.noise(18.0, 6.0, 0.6), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return t.mat


def cane(name='cane', tones=REED, rings=11.0):
    """Canes, reed stems and palm trunks: the face's tone through `tones`, darker rings at the nodes (`rings` a cell
    up)."""
    t = M.Tree(name)
    col = t.ramp(_tone(t), 'Fac', tones)
    pos = t.node('ShaderNodeSeparateXYZ')
    t.link(t.coords(), 'Object', pos, 'Vector')
    k = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(pos, 'Z', k, 0)
    k.inputs[1].default_value = rings
    fr = t.node('ShaderNodeMath', operation='FRACT')
    t.link(k, 'Value', fr, 0)
    ring = t.ramp(fr, 'Value', [(0.0, (0.35, 0.35, 0.3, 1)), (0.08, (1, 1, 1, 1)), (0.9, (1, 1, 1, 1)),
                                (1.0, (0.6, 0.6, 0.55, 1))])
    col = t.mix(col, 'Color', ring, 'Color', blend='MULTIPLY')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.4
    t.mat['nodust'] = True
    return t.mat


def jungle_floor():
    """The catcher plane bounces the loam's tone in the beauty pass, not the desert's sand (doc 151)."""
    plane = bpy.data.objects.get('shadow_catcher')
    if plane is None:
        return
    mat = bpy.data.materials.get('ground_bounce_jungle') or M.plain('ground_bounce_jungle', LOAM, rough=1.0, noise=0.0)
    plane.data.materials.clear()
    plane.data.materials.append(mat)


def mud_low(ref, height=0.18):
    """Wet mud splashed up what stands low (the desert's dust low, doc 151, in the jungle's tone)."""
    keep = M.DUST, M.DUST_HEIGHT
    M.DUST, M.DUST_HEIGHT = MUD, height
    try:
        for obj in bpy.data.objects:
            if obj.type in ('MESH', 'CURVE') and obj.name != 'shadow_catcher':
                for slot in obj.material_slots:
                    if slot.material is not None and slot.material.get('mud'):
                        slot.material['nodust'] = False
                        M.dust_low(slot.material, ref)
    finally:
        M.DUST, M.DUST_HEIGHT = keep
