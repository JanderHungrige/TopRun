"""The camp picture's materials (doc 220): sand, tent canvas and net cloth that let light through, clay, a picture on a
sheet, and the haze that pales whatever stands far off. Built with the RTS kit's node helper (kit/materials.py)."""
import bpy

from kit import materials as M

HAZE = {'colour': (0.78, 0.72, 0.62), 'reach': 420.0, 'most': 0.8}


def _surface_link(t):
    return t.out.inputs['Surface'].links[0]


def through(t, colour_node, colour_out, share):
    """Lets light through a cloth: part of what falls on its back shows on its front."""
    lucent = t.node('ShaderNodeBsdfTranslucent')
    t.link(colour_node, colour_out, lucent, 'Color')
    mix = t.node('ShaderNodeMixShader')
    mix.inputs[0].default_value = share
    was = _surface_link(t).from_socket
    t.links.new(was, mix.inputs[1])
    t.links.new(lucent.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], t.out.inputs['Surface'])


def hazy(t):
    """Mixes the air's colour in with distance."""
    cam = t.node('ShaderNodeCameraData')
    far = t.node('ShaderNodeMapRange')
    far.interpolation_type = 'SMOOTHSTEP'
    for key, v in (('From Min', 30.0), ('From Max', HAZE['reach']), ('To Min', 0.0), ('To Max', HAZE['most'])):
        far.inputs[key].default_value = v
    t.links.new(cam.outputs['View Distance'], far.inputs['Value'])
    air = t.node('ShaderNodeEmission', Strength=1.0)
    air.inputs['Color'].default_value = (*HAZE['colour'], 1)
    mix = t.node('ShaderNodeMixShader')
    t.links.new(far.outputs[0], mix.inputs[0])
    t.links.new(_surface_link(t).from_socket, mix.inputs[1])
    t.links.new(air.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], t.out.inputs['Surface'])
    return t.mat


def _attr(t, name):
    return t.node('ShaderNodeAttribute', attribute_type='GEOMETRY', attribute_name=name)


def sand():
    t = M.Tree('sand')
    broad = t.ramp(t.noise(0.06, 5.0, 0.6), 'Fac', [(0.35, (0.66, 0.39, 0.17, 1)), (0.5, (0.76, 0.49, 0.23, 1)), (0.66, (0.84, 0.6, 0.32, 1))])
    fine = t.ramp(t.noise(3.2, 8.0, 0.7), 'Fac', [(0.3, (0.8, 0.8, 0.8, 1)), (0.7, (1.1, 1.08, 1.05, 1))])
    base = t.mix(broad, 'Color', fine, 'Color', blend='MULTIPLY')
    worn = t.mix(base, 'Result', t.rgb((0.42, 0.25, 0.125)), 'Color', _attr(t, 'worn'), 'Fac')
    t.link(worn, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 1.0
    return hazy(t)


def canvas(name, col, seam=0.9, share=0.3):
    """Tent cloth: sun-bleached in broad patches, dirt creeping up from the ground, sewn from strips."""
    t = M.Tree(name)
    pale = tuple(min(1.0, c * 1.28 + 0.03) for c in col)
    bleach = t.mix(t.rgb(col), 'Color', t.rgb(pale), 'Color', t.ramp(t.noise(0.55, 5.0, 0.6), 'Fac', [(0.38, (0, 0, 0, 1)), (0.64, (1, 1, 1, 1))]), 'Color')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(t.coords(), 'Object', sep, 'Vector')
    low = t.node('ShaderNodeMapRange')
    for key, v in (('From Min', 0.0), ('From Max', 0.75), ('To Min', 0.62), ('To Max', 0.0)):
        low.inputs[key].default_value = v
    t.links.new(sep.outputs['Z'], low.inputs['Value'])
    dirt = t.mix(bleach, 'Result', t.rgb((0.36, 0.22, 0.11)), 'Color', low, 'Result')
    wave = t.node('ShaderNodeMath', operation='PINGPONG')
    wave.inputs[1].default_value = seam / 2
    t.links.new(sep.outputs['Y'], wave.inputs[0])
    line = t.ramp(wave, 'Value', [(0.0, (0.62, 0.6, 0.56, 1)), (0.05, (1, 1, 1, 1))])
    sewn = t.mix(dirt, 'Result', line, 'Color', blend='MULTIPLY')
    t.link(sewn, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    through(t, sewn, 'Result', share)
    return hazy(t)


NET = ((0.3, 0.17, 0.08), (0.62, 0.44, 0.21), (0.62, 0.44, 0.21), (0.3, 0.29, 0.1), (0.3, 0.29, 0.1))


def _camo(t, palette, src, out):
    """The net's blotches: one flat tone each, as dyed cloth has them."""
    ramp = t.node('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (*palette[0], 1)
    el[1].position, el[1].color = 0.4, (*palette[1], 1)
    for pos, col in zip((0.5, 0.57, 0.66), palette[2:]):
        el.new(pos).color = (*col, 1)
    t.link(src, out, ramp, 'Fac')
    return ramp


def net_cloth(palette=NET):
    """The net itself: dyed cloth cut into leaves, so that a good quarter of it is holes and light falls through."""
    t = M.Tree('net_cloth')
    ramp = _camo(t, palette, _attr(t, 'tone'), 'Fac')
    t.link(ramp, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 1.0
    through(t, ramp, 'Color', 0.4)
    cut = t.node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', Scale=3.4)
    t.link(t.coords(), 'Object', cut, 'Vector')
    torn = t.node('ShaderNodeMath', operation='ADD')
    t.links.new(cut.outputs['Distance'], torn.inputs[0])
    t.links.new(t.noise(1.3, 3.0, 0.6).outputs[0], torn.inputs[1])
    solid = t.node('ShaderNodeMath', operation='LESS_THAN')
    t.links.new(torn.outputs[0], solid.inputs[0])
    solid.inputs[1].default_value = 0.71
    hole = t.node('ShaderNodeBsdfTransparent')
    mix = t.node('ShaderNodeMixShader')
    t.links.new(solid.outputs[0], mix.inputs[0])
    t.links.new(hole.outputs[0], mix.inputs[1])
    t.links.new(_surface_link(t).from_socket, mix.inputs[2])
    t.links.new(mix.outputs[0], t.out.inputs['Surface'])
    return hazy(t)


def scrim(palette=NET):
    """The leaves of cloth that stand off the net; each has its own tone (face attribute `tone`)."""
    t = M.Tree('scrim')
    ramp = _camo(t, palette, _attr(t, 'tone'), 'Fac')
    t.link(ramp, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 1.0
    through(t, ramp, 'Color', 0.35)
    return hazy(t)


def clay():
    t = M.Tree('clay')
    c = t.ramp(t.noise(0.5, 6.0, 0.65), 'Fac', [(0.35, (0.5, 0.29, 0.15, 1)), (0.65, (0.7, 0.45, 0.25, 1))])
    t.link(c, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 1.0
    return hazy(t)


def stone():
    t = M.Tree('far_stone')
    c = t.ramp(t.noise(0.02, 8.0, 0.7, stretch=(1, 1, 5)), 'Fac', [(0.3, (0.32, 0.15, 0.08, 1)), (0.7, (0.58, 0.32, 0.18, 1))])
    t.link(c, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 1.0
    return hazy(t)


def picture(name, path, glow=0.0, tint=(1.0, 1.0, 1.0)):
    """A picture on a sheet (the film on the screen, the map on the table): the mesh's UV map places it."""
    t = M.Tree(name)
    img = t.node('ShaderNodeTexImage', interpolation='Linear')
    img.image = bpy.data.images.load(path) if isinstance(path, str) else path
    c = t.mix(img, 'Color', t.rgb(tint), 'Color', blend='MULTIPLY')
    t.link(c, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.9
    if glow:
        t.link(c, 'Result', t.bsdf, 'Emission Color')
        t.bsdf.inputs['Emission Strength'].default_value = glow
    return t.mat


def flat(name, col, rough=0.9, metal=0.0, noise=0.25):
    return M.plain(name, col, rough=rough, metal=metal, noise=noise)


def glow(name, col, strength):
    return M.light(name, col, strength)
