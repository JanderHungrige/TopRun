"""The terrain's materials (doc 186): layered sandstone for cliffs and canyon walls, a rubble floor, wet banks, ford
gravel, water, and the desert's own sand for ramps. Every texture is read in game cells (the 'gpos' attribute: gx, -gy,
z), not on the sheared mesh, so strata stay level and the sand matches the tiled ground (doc 122)."""
from kit import materials as M


def retarget(mat, attr='gpos'):
    """Every texture coordinate of a material read from the mesh attribute `attr` instead."""
    nt = mat.node_tree
    for tc in [n for n in nt.nodes if n.bl_idname == 'ShaderNodeTexCoord']:
        at = nt.nodes.new('ShaderNodeAttribute')
        at.attribute_name = attr
        at.attribute_type = 'GEOMETRY'
        targets = [link.to_socket for link in nt.links if link.from_node == tc]
        for sock in targets:
            nt.links.new(at.outputs['Vector'], sock)  # replaces the link from the coordinates
        nt.nodes.remove(tc)
    return mat


def see_through(mat, fac=None, attr=None, tint=(1.0, 1.0, 1.0)):
    """Draws the material only partly: by a constant (`fac`, how opaque) or a point attribute (`attr`), the rest a
    transparent surface tinted `tint` (water lets the bed show through; a ramp melts into the ground)."""
    nt = mat.node_tree
    out = next(n for n in nt.nodes if n.bl_idname == 'ShaderNodeOutputMaterial')
    src = out.inputs['Surface'].links[0].from_socket
    clear = nt.nodes.new('ShaderNodeBsdfTransparent')
    clear.inputs['Color'].default_value = (*tint, 1.0)
    mix = nt.nodes.new('ShaderNodeMixShader')
    if attr is None:
        mix.inputs[0].default_value = fac
    else:
        at = nt.nodes.new('ShaderNodeAttribute')
        at.attribute_name, at.attribute_type = attr, 'GEOMETRY'
        nt.links.new(at.outputs['Fac'], mix.inputs[0])
    nt.links.new(clear.outputs['BSDF'], mix.inputs[1])
    nt.links.new(src, mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    return mat


def _height(t):
    """The game height z of the shaded point (from 'gpos')."""
    at = t.node('ShaderNodeAttribute', attribute_name='gpos', attribute_type='GEOMETRY')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(at, 'Vector', sep, 'Vector')
    return sep


STRATA = [(0.0, (0.36, 0.2, 0.1, 1)), (0.18, (0.55, 0.33, 0.17, 1)), (0.32, (0.7, 0.48, 0.28, 1)),
          (0.45, (0.5, 0.27, 0.13, 1)), (0.6, (0.74, 0.54, 0.33, 1)), (0.74, (0.45, 0.25, 0.12, 1)),
          (0.88, (0.62, 0.4, 0.22, 1)), (1.0, (0.4, 0.22, 0.11, 1))]


def sandstone(name='cliff'):
    """Sandstone in level strata (by height, bent a little by a noise), cracks, a dark varnish streaking down from the
    lip, dust where it faces up, and a rough bump."""
    t = M.Tree(name)
    z = _height(t)
    warp = t.noise(1.2, 3.0, 0.5)
    band = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(warp, 'Fac', band, 0)
    band.inputs[1].default_value = 0.55
    t.link(z, 'Z', band, 2)
    wave = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(band, 'Value', wave, 0)
    wave.inputs[1].default_value = 2.3
    fr = t.node('ShaderNodeMath', operation='FRACT')
    t.link(wave, 'Value', fr, 0)
    col = t.ramp(fr, 'Value', STRATA)
    grain = t.ramp(t.noise(7.0, 6.0, 0.6), 'Fac', [(0.3, (0.82, 0.82, 0.82, 1)), (0.7, (1.12, 1.12, 1.12, 1))])
    col = t.mix(col, 'Color', grain, 'Color', blend='MULTIPLY')
    streak = t.noise(2.5, 4.0, 0.6, stretch=(3.0, 3.0, 0.25))
    varnish = M._mask(t, streak, 'Fac', 0.56, 0.66)
    col = t.mix(col, 'Result', t.rgb((0.16, 0.09, 0.05)), 'Color', varnish, 'Color')
    crack = M._mask(t, t.noise(11.0, 9.0, 0.8, stretch=(1.0, 1.0, 0.35)), 'Fac', 0.64, 0.69)
    col = t.mix(col, 'Result', t.rgb((0.1, 0.06, 0.035)), 'Color', crack, 'Color')
    geo = t.node('ShaderNodeNewGeometry')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(geo, 'Normal', sep, 'Vector')
    up = t.ramp(sep, 'Z', [(0.55, (0, 0, 0, 1)), (0.9, (0.7, 0.7, 0.7, 1))])
    col = t.mix(col, 'Result', t.rgb((0.64, 0.45, 0.27)), 'Color', up, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.93
    bump = t.node('ShaderNodeBump', Strength=0.85, Distance=0.05)
    rough = t.noise(9.0, 9.0, 0.7)
    t.link(rough, 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return see_through(retarget(t.mat), attr='fade')


def rubble(name='rubble'):
    """A canyon's floor: dark sand, grit and fallen stone."""
    t = M.Tree(name)
    n = t.noise(3.0, 6.0, 0.6)
    col = t.ramp(n, 'Fac', [(0.3, (0.2, 0.12, 0.07, 1)), (0.55, (0.32, 0.2, 0.11, 1)), (0.8, (0.42, 0.28, 0.16, 1))])
    speck = M._mask(t, t.noise(40.0, 2.0, 0.5), 'Fac', 0.66, 0.7)
    col = t.mix(col, 'Color', t.rgb((0.09, 0.06, 0.04)), 'Color', speck, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.96
    bump = t.node('ShaderNodeBump', Strength=0.7, Distance=0.04)
    t.link(t.noise(16.0, 6.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return retarget(t.mat)


def bed(name='bed'):
    """A river's banks and bed: wet dark sand, darker toward the water, with a pale salt line; a ford's pebbles where
    the 'gravel' attribute says."""
    t = M.Tree(name)
    z = _height(t)
    wet = t.ramp(z, 'Z', [(-0.42, (0.14, 0.1, 0.07, 1)), (-0.3, (0.22, 0.15, 0.09, 1)), (-0.05, (0.42, 0.28, 0.15, 1)),
                          (0.0, (0.52, 0.36, 0.2, 1))])
    salt = t.ramp(z, 'Z', [(-0.3, (0, 0, 0, 1)), (-0.27, (0.5, 0.5, 0.5, 1)), (-0.24, (0, 0, 0, 1))])
    col = t.mix(wet, 'Color', t.rgb((0.72, 0.66, 0.55)), 'Color', salt, 'Color')
    grain = t.ramp(t.noise(9.0, 6.0, 0.6), 'Fac', [(0.3, (0.85, 0.85, 0.85, 1)), (0.7, (1.1, 1.1, 1.1, 1))])
    col = t.mix(col, 'Result', grain, 'Color', blend='MULTIPLY')
    vor = t.node('ShaderNodeTexVoronoi', feature='F1')
    vor.inputs['Scale'].default_value = 24.0
    t.link(t.coords(), 'Object', vor, 'Vector')
    peb = t.ramp(vor, 'Color', [(0.0, (0.27, 0.22, 0.16, 1)), (0.5, (0.45, 0.38, 0.29, 1)), (1.0, (0.58, 0.5, 0.39, 1))])
    gaps = t.ramp(vor, 'Distance', [(0.0, (1, 1, 1, 1)), (0.45, (0.5, 0.5, 0.5, 1))])
    peb = t.mix(peb, 'Color', gaps, 'Color', blend='MULTIPLY')
    stones = t.node('ShaderNodeAttribute', attribute_name='gravel', attribute_type='GEOMETRY')
    col = t.mix(col, 'Result', peb, 'Result', stones, 'Fac')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.6
    bump = t.node('ShaderNodeBump', Strength=0.8, Distance=0.03)
    hmul = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(vor, 'Distance', hmul, 0)
    t.link(stones, 'Fac', hmul, 1)
    t.link(hmul, 'Value', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return see_through(retarget(t.mat), attr='fade')


def water(name='water'):
    """Murky desert water: a dark green-brown, a glossy surface with small ripples."""
    t = M.Tree(name)
    n = t.noise(2.0, 3.0, 0.5)
    col = t.ramp(n, 'Fac', [(0.3, (0.075, 0.1, 0.08, 1)), (0.7, (0.12, 0.145, 0.11, 1))])
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.08
    t.bsdf.inputs['Coat Weight'].default_value = 0.3
    bump = t.node('ShaderNodeBump', Strength=0.25, Distance=0.02)
    t.link(t.noise(18.0, 3.0, 0.5, stretch=(1.0, 2.5, 1.0)), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return see_through(retarget(t.mat), fac=0.5, tint=(0.56, 0.6, 0.48))


def track(name, across, ground=None):
    """A ramp's sand (or `ground()`'s material: the jungle's loam), trodden: a little darker and smoother, with wheel
    ruts running up the slope (`across` is the axis the ruts lie across: 'X' for a ramp running north-south)."""
    from assets import ground_desert as G
    base = ground() if ground else G._sand()
    nt = base.node_tree
    bsdf = next(n for n in nt.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled')
    src = bsdf.inputs['Base Color'].links[0].from_socket
    tc = nt.nodes.new('ShaderNodeTexCoord')
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = across
    wave.inputs['Scale'].default_value = 0.7
    wave.inputs['Distortion'].default_value = 2.5
    wave.inputs['Detail'].default_value = 2.0
    nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
    rut = nt.nodes.new('ShaderNodeValToRGB')
    el = rut.color_ramp.elements
    el[0].position, el[0].color = 0.0, (0.8, 0.76, 0.72, 1)
    el[1].position, el[1].color = 0.16, (1.0, 1.0, 1.0, 1)
    nt.links.new(wave.outputs['Fac'], rut.inputs['Fac'])
    mul = nt.nodes.new('ShaderNodeMix')
    mul.data_type, mul.blend_type = 'RGBA', 'MULTIPLY'
    mul.inputs[0].default_value = 1.0
    nt.links.new(src, mul.inputs[6])
    nt.links.new(rut.outputs['Color'], mul.inputs[7])
    dark = nt.nodes.new('ShaderNodeMix')
    dark.data_type, dark.blend_type = 'RGBA', 'MULTIPLY'
    dark.inputs[0].default_value = 1.0
    dark.inputs[7].default_value = (0.95, 0.92, 0.89, 1)
    nt.links.new(mul.outputs[2], dark.inputs[6])
    nt.links.new(dark.outputs[2], bsdf.inputs['Base Color'])
    base.name = name
    return see_through(retarget(base), attr='fade')


def sand():
    """The tiled ground's own sand (ground_desert), read in game cells so it meets the tiles."""
    from assets import ground_desert as G
    return retarget(G._sand())


def all_mats(world='desert'):
    """The materials of a world's terrain: the desert's here, the jungle's in terrain_mats_jungle.py (doc 224)."""
    if world == 'jungle':
        from assets import terrain_mats_jungle as TJ
        return TJ.all_mats()
    return {'cliff': sandstone(), 'rubble': rubble(), 'bed': bed(), 'water': water(), 'sand': sand(),
            'track_ns': track('track_ns', 'X'), 'track_ew': track('track_ew', 'Y'),
            'stone': M.rock('scree', (0.5, 0.3, 0.16))}
