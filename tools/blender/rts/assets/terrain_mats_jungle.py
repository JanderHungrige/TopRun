"""The jungle's terrain materials (doc 224, `terrain_render.py <map> --world jungle`): cliffs and canyon walls of dark
basalt in columns, wet streaks down them, moss on every ledge and curtains of creeper hanging from the lips; a wet
canyon floor of mud, moss and litter; muddy river banks; fords of pebbles in mud; still olive-brown water; ramps of
trodden loam. Every texture is read in game cells ('gpos', like terrain_mats.py), so the ramps' and the ground's loam
meet the tiled jungle ground (ground_jungle.py). The flat ground stays a shadow catcher (doc 186)."""
from assets import ground_jungle as GJ
from assets import terrain_mats as TM
from kit import flora_mats as FM
from kit import heightfield as HF
from kit import materials as M


def _math(t, op, a, b=None, value=None):
    n = t.node('ShaderNodeMath', operation=op)
    t.link(a[0], a[1], n, 0)
    if b is not None:
        t.link(b[0], b[1], n, 1)
    elif value is not None:
        n.inputs[1].default_value = value
    return n, 'Value'


def _below_lip(t, z):
    """How far a point lies below the lip it hangs from: a plateau's top (the next whole level above it) or, in a
    canyon (below 0), the ground's edge: dn + up x (dp - dn)."""
    lv = _math(t, 'CEIL', _math(t, 'DIVIDE', (z, 'Z'), value=HF.H))
    dp = _math(t, 'SUBTRACT', _math(t, 'MULTIPLY', lv, value=HF.H), (z, 'Z'))
    dn = _math(t, 'MULTIPLY', (z, 'Z'), value=-1.0)
    up = _math(t, 'GREATER_THAN', (z, 'Z'), value=0.0)
    diff = _math(t, 'SUBTRACT', dp, dn)
    out = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(up[0], up[1], out, 0)
    t.link(diff[0], diff[1], out, 1)
    t.link(dn[0], dn[1], out, 2)
    return out


def _creeper(t, z):
    """Curtains of creeper hanging from the lips: long streaks down the face, each its own length."""
    below = _below_lip(t, z)
    streak = M._mask(t, t.noise(5.0, 4.0, 0.6, stretch=(4.0, 4.0, 0.12)), 'Fac', 0.47, 0.53)
    length = t.node('ShaderNodeMapRange')
    t.link(t.noise(1.3, 2.0, 0.5), 'Fac', length, 'Value')
    length.inputs['From Min'].default_value, length.inputs['From Max'].default_value = 0.35, 0.65
    length.inputs['To Min'].default_value, length.inputs['To Max'].default_value = 0.08, 1.1
    left = t.node('ShaderNodeMath', operation='SUBTRACT')
    t.link(length, 'Result', left, 0)
    t.links.new(below.outputs[0], left.inputs[1])
    hang = t.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
    t.link(left, 'Value', hang, 'Value')
    hang.inputs['From Min'].default_value, hang.inputs['From Max'].default_value = 0.0, 0.12
    fringe = t.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
    t.links.new(below.outputs[0], fringe.inputs['Value'])
    fringe.inputs['From Min'].default_value, fringe.inputs['From Max'].default_value = 0.12, 0.02
    m = t.mix(streak, 'Color', hang, 'Result', blend='MULTIPLY')
    return t.mix(m, 'Result', fringe, 'Result', blend='LIGHTEN')


def basalt(name='cliff'):
    """Dark basalt in columns, wet streaks, moss on what faces up and creeper hanging from the lips."""
    t = M.Tree(name)
    z = TM._height(t)
    tc = t.coords()
    mp = t.node('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 1.0, 0.06)
    t.link(tc, 'Object', mp, 'Vector')
    vor = t.node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
    vor.inputs['Scale'].default_value = 3.2
    t.link(mp, 'Vector', vor, 'Vector')
    col = t.ramp(t.noise(4.0, 6.0, 0.6), 'Fac', [(0.3, (0.055, 0.055, 0.052, 1)), (0.55, (0.1, 0.098, 0.09, 1)),
                                                 (0.8, (0.16, 0.15, 0.135, 1))])
    joint = t.ramp(vor, 'Distance', [(0.0, (0.25, 0.25, 0.25, 1)), (0.05, (1, 1, 1, 1))])
    col = t.mix(col, 'Color', joint, 'Color', blend='MULTIPLY')
    wet = M._mask(t, t.noise(2.5, 4.0, 0.6, stretch=(3.0, 3.0, 0.25)), 'Fac', 0.55, 0.65)
    col = t.mix(col, 'Result', t.rgb((0.018, 0.018, 0.016)), 'Color', wet, 'Color')
    geo = t.node('ShaderNodeNewGeometry')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(geo, 'Normal', sep, 'Vector')
    up = t.ramp(sep, 'Z', [(0.35, (0, 0, 0, 1)), (0.7, (1, 1, 1, 1))])
    moss = t.mix(up, 'Color', M._mask(t, t.noise(3.0, 5.0, 0.65), 'Fac', 0.35, 0.5), 'Color', blend='MULTIPLY')
    col = t.mix(col, 'Result', t.ramp(t.noise(14.0, 4.0, 0.6), 'Fac', FM.MOSS), 'Color', moss, 'Result')
    vine = _creeper(t, z)
    leaves = t.ramp(t.noise(30.0, 4.0, 0.6), 'Fac', [(0.3, (0.025, 0.055, 0.015, 1)), (0.6, (0.06, 0.12, 0.028, 1)),
                                                    (0.85, (0.13, 0.2, 0.045, 1))])
    col = t.mix(col, 'Result', leaves, 'Color', vine, 'Result')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    rough = t.ramp(wet, 'Color', [(0.0, (0.75, 0.75, 0.75, 1)), (1.0, (0.3, 0.3, 0.3, 1))])
    t.link(rough, 'Color', t.bsdf, 'Roughness')
    bump = t.node('ShaderNodeBump', Strength=0.9, Distance=0.05)
    h = t.mix(t.noise(9.0, 9.0, 0.7), 'Fac', t.noise(40.0, 3.0, 0.6), 'Fac', vine, 'Result')
    t.link(h, 'Result', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.see_through(TM.retarget(t.mat), attr='fade')


def canyon_floor(name='rubble'):
    """A canyon's floor: wet black mud, moss, rotting litter, glossy where water stands."""
    t = M.Tree(name)
    col = t.ramp(t.noise(3.0, 6.0, 0.6), 'Fac', [(0.3, (0.025, 0.02, 0.014, 1)), (0.6, (0.05, 0.038, 0.025, 1))])
    lit = t.ramp(t.noise(22.0, 3.0, 0.6), 'Fac', FM.LITTER)
    col = t.mix(col, 'Color', lit, 'Color', M._mask(t, t.noise(1.5, 4.0, 0.6), 'Fac', 0.45, 0.62), 'Color')
    moss = M._mask(t, t.noise(2.2, 5.0, 0.65), 'Fac', 0.55, 0.62)
    col = t.mix(col, 'Result', t.ramp(t.noise(14.0, 4.0, 0.6), 'Fac', FM.MOSS), 'Color', moss, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    wet = t.ramp(t.noise(1.8, 3.0, 0.5), 'Fac', [(0.45, (0.85, 0.85, 0.85, 1)), (0.6, (0.2, 0.2, 0.2, 1))])
    t.link(wet, 'Color', t.bsdf, 'Roughness')
    bump = t.node('ShaderNodeBump', Strength=0.6, Distance=0.03)
    t.link(t.noise(16.0, 6.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.retarget(t.mat)


def bank(name='bed'):
    """A river's banks and bed: loam at the top going to soft wet mud toward the water; a ford's pebbles in mud where
    the 'gravel' attribute says."""
    t = M.Tree(name)
    z = TM._height(t)
    depth = t.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
    t.link(z, 'Z', depth, 'Value')
    depth.inputs['From Min'].default_value, depth.inputs['From Max'].default_value = 0.0, -0.4
    col = t.ramp(depth, 'Result', [(0.0, (0.15, 0.11, 0.072, 1)), (0.5, (0.11, 0.08, 0.052, 1)),
                                   (1.0, (0.075, 0.056, 0.036, 1))])  # bright: the far bank is a wall the sun grazes
    grain = t.ramp(t.noise(9.0, 6.0, 0.6), 'Fac', [(0.3, (0.8, 0.8, 0.8, 1)), (0.7, (1.15, 1.15, 1.15, 1))])
    col = t.mix(col, 'Color', grain, 'Color', blend='MULTIPLY')
    vor = t.node('ShaderNodeTexVoronoi', feature='F1')
    vor.inputs['Scale'].default_value = 22.0
    t.link(t.coords(), 'Object', vor, 'Vector')
    peb = t.ramp(vor, 'Color', [(0.0, (0.08, 0.072, 0.06, 1)), (0.5, (0.15, 0.135, 0.11, 1)),
                                (1.0, (0.23, 0.2, 0.16, 1))])
    gaps = t.ramp(vor, 'Distance', [(0.0, (1, 1, 1, 1)), (0.42, (0.4, 0.33, 0.26, 1))])
    peb = t.mix(peb, 'Color', gaps, 'Color', blend='MULTIPLY')
    stones = t.node('ShaderNodeAttribute', attribute_name='gravel', attribute_type='GEOMETRY')
    col = t.mix(col, 'Result', peb, 'Result', stones, 'Fac')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    rough = t.ramp(depth, 'Result', [(0.0, (0.8, 0.8, 0.8, 1)), (0.6, (0.4, 0.4, 0.4, 1))])
    t.link(rough, 'Color', t.bsdf, 'Roughness')
    bump = t.node('ShaderNodeBump', Strength=0.8, Distance=0.03)
    hmul = t.node('ShaderNodeMath', operation='MULTIPLY')
    t.link(vor, 'Distance', hmul, 0)
    t.link(stones, 'Fac', hmul, 1)
    t.link(hmul, 'Value', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.see_through(TM.retarget(t.mat), attr='fade')


def water(name='water'):
    """Still jungle water: olive-brown and murky, a dull mirror, hardly a ripple."""
    t = M.Tree(name)
    col = t.ramp(t.noise(1.5, 3.0, 0.5), 'Fac', [(0.3, (0.04, 0.036, 0.016, 1)), (0.7, (0.062, 0.054, 0.022, 1))])
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.05
    t.bsdf.inputs['IOR'].default_value = 1.6
    bump = t.node('ShaderNodeBump', Strength=0.06, Distance=0.02)
    t.link(t.noise(10.0, 2.0, 0.5, stretch=(1.0, 2.0, 1.0)), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.see_through(TM.retarget(t.mat), fac=0.82, tint=(0.42, 0.4, 0.26))


def _loam():
    return GJ.loam(-10.0)  # no puddle line: the flat ground's loam, never wet


def all_mats():
    return {'cliff': basalt(), 'rubble': canyon_floor(), 'bed': bank(), 'water': water(),
            'sand': TM.retarget(_loam()), 'track_ns': TM.track('track_ns', 'X', _loam),
            'track_ew': TM.track('track_ew', 'Y', _loam), 'stone': FM.wet_rock('scree', moss=0.8, low=0.0)}
