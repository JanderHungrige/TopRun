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
        _shadow_solid(nt, at.outputs['Fac'], mix.inputs[0])
    nt.links.new(clear.outputs['BSDF'], mix.inputs[1])
    nt.links.new(src, mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    return mat


def _shadow_solid(nt, fade, to):
    """Only what is quite opaque casts a shadow: a half-faded face would lay a grey haze on the ground right under it."""
    path = nt.nodes.new('ShaderNodeLightPath')
    full = nt.nodes.new('ShaderNodeMath')
    full.operation = 'GREATER_THAN'
    full.inputs[1].default_value = 0.965
    pick = nt.nodes.new('ShaderNodeMix')
    pick.data_type = 'FLOAT'
    nt.links.new(fade, full.inputs[0])
    nt.links.new(path.outputs['Is Shadow Ray'], pick.inputs[0])
    nt.links.new(fade, pick.inputs[2])
    nt.links.new(full.outputs[0], pick.inputs[3])
    nt.links.new(pick.outputs[0], to)


def _height(t):
    """The game height z of the shaded point (from 'gpos')."""
    at = t.node('ShaderNodeAttribute', attribute_name='gpos', attribute_type='GEOMETRY')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(at, 'Vector', sep, 'Vector')
    return sep


STRATA = [(0.0, (0.36, 0.2, 0.1, 1)), (0.18, (0.55, 0.33, 0.17, 1)), (0.32, (0.7, 0.48, 0.28, 1)),
          (0.45, (0.5, 0.27, 0.13, 1)), (0.6, (0.74, 0.54, 0.33, 1)), (0.74, (0.45, 0.25, 0.12, 1)),
          (0.88, (0.62, 0.4, 0.22, 1)), (1.0, (0.4, 0.22, 0.11, 1))]


def attr(t, name):
    return t.node('ShaderNodeAttribute', attribute_name=name, attribute_type='GEOMETRY')


def _strata(t):
    """Beds of sandstone by height, bent by a slow noise, each block of rock a tone of its own."""
    z = _height(t)
    band = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(t.noise(0.9, 3.0, 0.5), 'Fac', band, 0)
    band.inputs[1].default_value = 0.7
    t.link(z, 'Z', band, 2)
    wave = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(band, 'Value', wave, 0)
    wave.inputs[1].default_value = 1.9
    fr = t.node('ShaderNodeMath', operation='FRACT')
    t.link(wave, 'Value', fr, 0)
    col = t.ramp(fr, 'Value', STRATA)
    tone = t.ramp(attr(t, 'tone'), 'Fac', [(0.0, (0.66, 0.63, 0.6, 1)), (0.45, (0.95, 0.95, 0.95, 1)), (1.0, (1.22, 1.2, 1.16, 1))])
    return t.mix(col, 'Color', tone, 'Color', blend='MULTIPLY')


def sandstone(name='cliff'):
    """Sandstone in level beds, cracks, a dark varnish streaking down from the lip, dust where it faces up, loose sand
    where the 'stone' attribute says none is left of the rock."""
    t = M.Tree(name)
    col = _strata(t)
    grain = t.ramp(t.noise(7.0, 6.0, 0.6), 'Fac', [(0.3, (0.8, 0.8, 0.8, 1)), (0.7, (1.12, 1.12, 1.12, 1))])
    col = t.mix(col, 'Result', grain, 'Color', blend='MULTIPLY')
    streak = t.noise(2.5, 4.0, 0.6, stretch=(3.0, 3.0, 0.25))
    varnish = M._mask(t, streak, 'Fac', 0.58, 0.72)
    col = t.mix(col, 'Result', t.rgb((0.2, 0.115, 0.065)), 'Color', varnish, 'Color')
    crack = M._mask(t, t.noise(11.0, 9.0, 0.8, stretch=(1.0, 1.0, 0.35)), 'Fac', 0.65, 0.7)
    col = t.mix(col, 'Result', t.rgb((0.12, 0.07, 0.04)), 'Color', crack, 'Color')
    geo = t.node('ShaderNodeNewGeometry')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(geo, 'Normal', sep, 'Vector')
    up = t.ramp(sep, 'Z', [(0.72, (0, 0, 0, 1)), (0.98, (0.55, 0.55, 0.55, 1))])
    blown = t.ramp(t.noise(3.2, 6.0, 0.65), 'Fac', [(0.36, (0.15, 0.15, 0.15, 1)), (0.62, (1, 1, 1, 1))])
    dust = t.mix(up, 'Color', blown, 'Color', blend='MULTIPLY')
    col = t.mix(col, 'Result', t.rgb((0.53, 0.35, 0.2)), 'Color', dust, 'Result')
    dune = t.ramp(t.noise(1.4, 4.0, 0.6), 'Fac', [(0.3, (0.5, 0.33, 0.18, 1)), (0.7, (0.63, 0.44, 0.26, 1))])
    bare = t.ramp(attr(t, 'stone'), 'Fac', [(0.35, (1, 1, 1, 1)), (0.65, (0, 0, 0, 1))])
    col = t.mix(col, 'Result', dune, 'Color', bare, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.93
    bump = t.node('ShaderNodeBump', Strength=0.8, Distance=0.04)
    t.link(t.noise(9.0, 9.0, 0.7), 'Fac', bump, 'Height')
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


def _earth():
    """Trodden desert earth: no wind ripples, clods and pebbles, redder and paler patches."""
    t = M.Tree('earth')
    col = t.ramp(t.noise(1.1, 5.0, 0.6), 'Fac', [(0.3, (0.46, 0.28, 0.145, 1)), (0.7, (0.62, 0.42, 0.235, 1))])
    clod = t.ramp(t.noise(8.0, 6.0, 0.65), 'Fac', [(0.32, (0.8, 0.8, 0.8, 1)), (0.68, (1.1, 1.1, 1.1, 1))])
    col = t.mix(col, 'Color', clod, 'Color', blend='MULTIPLY')
    peb = M._mask(t, t.noise(26.0, 2.0, 0.5), 'Fac', 0.66, 0.7)
    col = t.mix(col, 'Result', t.rgb((0.3, 0.2, 0.125)), 'Color', peb, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    bump = t.node('ShaderNodeBump', Strength=0.55, Distance=0.03)
    t.link(t.noise(10.0, 8.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return t.mat


def track(name, ground=None):
    """A ramp's trodden earth (or `ground()`'s material: the jungle's loam), darker in its wheel ruts ('tone')."""
    base = ground() if ground else _earth()
    nt = base.node_tree
    bsdf = next(n for n in nt.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled')
    src = bsdf.inputs['Base Color'].links[0].from_socket
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name, at.attribute_type = 'tone', 'GEOMETRY'
    rut = nt.nodes.new('ShaderNodeValToRGB')
    el = rut.color_ramp.elements
    el[0].position, el[0].color = 0.1, (1.0, 1.0, 1.0, 1)
    el[1].position, el[1].color = 0.9, (0.87, 0.85, 0.83, 1)
    nt.links.new(at.outputs['Fac'], rut.inputs['Fac'])
    mul = nt.nodes.new('ShaderNodeMix')
    mul.data_type, mul.blend_type = 'RGBA', 'MULTIPLY'
    mul.inputs[0].default_value = 1.0
    nt.links.new(src, mul.inputs[6])
    nt.links.new(rut.outputs['Color'], mul.inputs[7])
    nt.links.new(mul.outputs[2], bsdf.inputs['Base Color'])
    base.name = name
    return see_through(retarget(base), attr='fade')


def sand():
    """The tiled ground's own sand (ground_desert), read in game cells so it meets the tiles."""
    from assets import ground_desert as G
    return retarget(G._sand())


def all_mats(world='desert'):
    """The materials of a world's terrain: the desert's here, the others' in terrain_mats_<world>.py (docs 224, 266, 273)."""
    if world == 'jungle':
        from assets import terrain_mats_jungle as TJ
        return TJ.all_mats()
    if world == 'steppe':
        from assets import terrain_mats_steppe as TS
        return TS.all_mats()
    if world == 'winter':
        from assets import terrain_mats_winter as TW
        return TW.all_mats()
    return {'cliff': sandstone(), 'rubble': rubble(), 'bed': bed(), 'water': water(), 'sand': sand(),
            'track_ns': track('track_ns'), 'track_ew': track('track_ew'),
            'stone': M.rock('scree', (0.5, 0.3, 0.16))}
