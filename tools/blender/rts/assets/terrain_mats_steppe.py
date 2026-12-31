"""The steppe's terrain materials (doc 266, `terrain_render.py <map> --world steppe`): banks of black earth over pale clay
under a mat of turf, washed out in runnels; gully floors of dark crumbled soil with dry grass; cold blue-grey water over
gravel; fords of pale pebbles; ramps of trodden earth. Every texture is read in game cells ('gpos', like terrain_mats.py),
so what lies flat meets the tiled turf (ground_steppe.py). The flat ground stays a shadow catcher (doc 186)."""
from assets import ground_steppe as GS
from assets import terrain_mats as TM
from assets.terrain_mats_jungle import _below_lip, _math
from kit import materials as M
from kit import steppe_mats as SM

CLAY = [(0.0, (0.15, 0.11, 0.07, 1)), (0.3, (0.2, 0.152, 0.098, 1)), (0.5, (0.25, 0.197, 0.13, 1)), (0.62, (0.185, 0.14, 0.092, 1)),
        (0.85, (0.225, 0.175, 0.117, 1)), (1.0, (0.15, 0.11, 0.07, 1))]
ROAD = [(0.3, (0.07, 0.05, 0.028, 1)), (0.55, (0.13, 0.096, 0.056, 1)), (0.8, (0.215, 0.165, 0.1, 1))]
WARM = (1.0, 0.94, 0.8)  # what the sky's blue takes from bare earth, given back


def _warm(t, col):
    return t.mix(col, 'Result', t.rgb(WARM), 'Color', blend='MULTIPLY')


def _clay(t, z):
    """Beds of clay and loess by height, bent by a slow noise."""
    band = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(t.noise(1.1, 7.0, 0.62), 'Fac', band, 0)
    band.inputs[1].default_value = 0.9
    t.link(z, 'Z', band, 2)
    col = t.ramp(_math(t, 'FRACT', _math(t, 'MULTIPLY', (band, 'Value'), value=1.7))[0], 'Value', CLAY)
    grain = t.ramp(t.noise(8.0, 6.0, 0.62), 'Fac', [(0.3, (0.74, 0.74, 0.74, 1)), (0.7, (1.18, 1.18, 1.18, 1))])
    return t.mix(col, 'Color', grain, 'Color', blend='MULTIPLY')


def _layers(t, col, z):
    """The black earth under the turf, running down into the clay in ragged tongues."""
    rag = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(t.noise(2.6, 6.0, 0.66, stretch=(2.2, 2.2, 0.5)), 'Fac', rag, 0)
    rag.inputs[1].default_value = -0.75
    t.links.new(_below_lip(t, z).outputs[0], rag.inputs[2])
    black = t.ramp(rag, 'Value', [(0.0, (1, 1, 1, 1)), (0.1, (0, 0, 0, 1))])
    soil = t.ramp(t.noise(12.0, 5.0, 0.65), 'Fac', [(0.3, SM.SOIL_DARK), (0.72, (0.105, 0.08, 0.054, 1))])
    return t.mix(col, 'Result', soil, 'Color', black, 'Color')


def _sward(t):
    """The tiled ground's turf with the black earth showing through it."""
    soil = t.ramp(t.noise(11.0, 4.0, 0.6), 'Fac', [(0.3, SM.SOIL_DARK), (0.7, SM.SOIL_PALE)])
    return t.mix(GS._tones(t), 'Result', soil, 'Color', GS._bare(t), 'Color')


def _turfed(t, col):
    """Turf on what lies nearly flat, and wherever nothing of the bank is left ('stone')."""
    geo, sep = t.node('ShaderNodeNewGeometry'), t.node('ShaderNodeSeparateXYZ')
    t.link(geo, 'Normal', sep, 'Vector')
    up = t.ramp(sep, 'Z', [(0.86, (0, 0, 0, 1)), (0.97, (1, 1, 1, 1))])
    grown = t.ramp(t.noise(3.4, 6.0, 0.66), 'Fac', [(0.42, (0.0, 0.0, 0.0, 1)), (0.6, (1, 1, 1, 1))])
    on = t.mix(up, 'Color', grown, 'Color', blend='MULTIPLY')
    bare = t.ramp(TM.attr(t, 'stone'), 'Fac', [(0.3, (1, 1, 1, 1)), (0.7, (0, 0, 0, 1))])
    return t.mix(col, 'Result', _sward(t), 'Result', t.mix(on, 'Result', bare, 'Color', blend='LIGHTEN'), 'Result')


def clay_bank(name='cliff'):
    """A bank: turf over black earth over clay, runnels washed down it, lime in crumbs, damp at its foot."""
    t = M.Tree(name)
    z = TM._height(t)
    col = _layers(t, _clay(t, z), z)
    run = M._mask(t, t.noise(3.4, 5.0, 0.62, stretch=(2.6, 2.6, 0.16)), 'Fac', 0.55, 0.68)
    col = t.mix(col, 'Result', t.rgb((0.075, 0.055, 0.037)), 'Color', t.mix(t.rgb((0, 0, 0)), 'Color', run, 'Color', t.rgb((0.7,) * 3), 'Color'), 'Result')
    lime = M._mask(t, t.noise(21.0, 3.0, 0.6), 'Fac', 0.68, 0.72)
    col = t.mix(col, 'Result', t.rgb((0.4, 0.36, 0.28)), 'Color', lime, 'Color')
    col = _turfed(t, _warm(t, col))
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    bump = t.node('ShaderNodeBump', Strength=0.75, Distance=0.04)
    t.link(t.mix(t.noise(10.0, 8.0, 0.68), 'Fac', t.noise(34.0, 3.0, 0.6), 'Fac', t.rgb((0.35,) * 3), 'Color'), 'Result', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.see_through(TM.retarget(t.mat), attr='fade')


def gully_floor(name='rubble'):
    """A gully's floor: crumbled black soil and clay washed down, grass coming back in patches, a damp thread."""
    t = M.Tree(name)
    col = t.ramp(t.noise(3.0, 6.0, 0.62), 'Fac', [(0.3, (0.042, 0.031, 0.021, 1)), (0.56, (0.085, 0.063, 0.042, 1)), (0.8, (0.15, 0.115, 0.075, 1))])
    col = t.mix(col, 'Color', t.rgb(WARM), 'Color', blend='MULTIPLY')
    grass = M._mask(t, t.noise(1.6, 6.0, 0.68), 'Fac', 0.5, 0.6)
    dim = t.mix(_sward(t), 'Result', t.rgb((0.7, 0.7, 0.7)), 'Color', blend='MULTIPLY')
    col = t.mix(col, 'Result', dim, 'Result', grass, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.93
    bump = t.node('ShaderNodeBump', Strength=0.7, Distance=0.04)
    t.link(t.noise(17.0, 6.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.retarget(t.mat)


def _pebbles(t):
    """River gravel, grey and dun: its colour, and the pattern for the bump."""
    vor = t.node('ShaderNodeTexVoronoi', feature='F1')
    vor.inputs['Scale'].default_value = 21.0
    t.link(t.coords(), 'Object', vor, 'Vector')
    peb = t.ramp(vor, 'Color', [(0.0, (0.13, 0.125, 0.11, 1)), (0.5, (0.26, 0.245, 0.205, 1)), (1.0, (0.42, 0.395, 0.33, 1))])
    gaps = t.ramp(vor, 'Distance', [(0.0, (1, 1, 1, 1)), (0.42, (0.42, 0.38, 0.33, 1))])
    return t.mix(peb, 'Color', gaps, 'Color', blend='MULTIPLY'), vor


def shore(name='bed'):
    """A river's banks and bed: black earth going to grey silt under the water, gravel where the 'gravel' attribute says."""
    t = M.Tree(name)
    z = TM._height(t)
    depth = t.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
    t.link(z, 'Z', depth, 'Value')
    depth.inputs['From Min'].default_value, depth.inputs['From Max'].default_value = 0.0, -0.4
    col = t.ramp(depth, 'Result', [(0.0, (0.15, 0.118, 0.078, 1)), (0.35, (0.105, 0.082, 0.057, 1)), (0.7, (0.1, 0.092, 0.074, 1)),
                                   (1.0, (0.068, 0.068, 0.058, 1))])
    grain = t.ramp(t.noise(9.0, 6.0, 0.6), 'Fac', [(0.3, (0.78, 0.78, 0.78, 1)), (0.7, (1.16, 1.16, 1.16, 1))])
    col = t.mix(col, 'Color', grain, 'Color', blend='MULTIPLY')
    col = _warm(t, col)
    peb, vor = _pebbles(t)
    stones = TM.attr(t, 'gravel')
    col = t.mix(col, 'Result', peb, 'Result', stones, 'Fac')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.link(t.ramp(depth, 'Result', [(0.0, (0.92, 0.92, 0.92, 1)), (0.6, (0.5, 0.5, 0.5, 1))]), 'Color', t.bsdf, 'Roughness')
    bump = t.node('ShaderNodeBump', Strength=0.8, Distance=0.03)
    t.link(_math(t, 'MULTIPLY', (vor, 'Distance'), (stones, 'Fac'))[0], 'Value', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.see_through(TM.retarget(t.mat), attr='fade')


def water(name='water'):
    """Cold water under a wide sky: blue-grey, ruffled by the wind."""
    t = M.Tree(name)
    col = t.ramp(t.noise(1.2, 3.0, 0.5), 'Fac', [(0.3, (0.05, 0.068, 0.073, 1)), (0.7, (0.085, 0.108, 0.112, 1))])
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.1
    t.bsdf.inputs['IOR'].default_value = 1.6
    bump = t.node('ShaderNodeBump', Strength=0.16, Distance=0.02)
    t.link(t.noise(13.0, 3.0, 0.55, stretch=(1.0, 2.6, 1.0)), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.see_through(TM.retarget(t.mat), fac=0.76, tint=(0.4, 0.47, 0.47))


def road():
    """A ramp's trodden earth: brown, crumbly, clods and grit, turf left in rags between the ways."""
    t = M.Tree('steppe_road')
    col = t.ramp(t.noise(3.2, 8.0, 0.7), 'Fac', ROAD)
    crumb = t.ramp(t.noise(30.0, 4.0, 0.7), 'Fac', [(0.34, (0.55, 0.55, 0.55, 1)), (0.5, (1, 1, 1, 1)), (0.68, (1.4, 1.36, 1.28, 1))])
    col = t.mix(col, 'Color', crumb, 'Color', blend='MULTIPLY')
    grit = M._mask(t, t.noise(46.0, 2.0, 0.5), 'Fac', 0.68, 0.71)
    col = t.mix(col, 'Result', t.rgb((0.3, 0.275, 0.22)), 'Color', grit, 'Color')
    left = M._mask(t, t.noise(4.2, 9.0, 0.8), 'Fac', 0.53, 0.6)
    dim = t.mix(_sward(t), 'Result', t.rgb((0.86, 0.78, 0.66)), 'Color', blend='MULTIPLY')
    col = t.mix(col, 'Result', dim, 'Result', left, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    bump = t.node('ShaderNodeBump', Strength=0.8, Distance=0.03)
    t.link(t.noise(24.0, 6.0, 0.72), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return t.mat


def ballast(name='ballast'):
    """A railway's bed: grey broken stone, oily between the rails, earth and weeds working up through it."""
    t = M.Tree(name)
    peb, vor = _pebbles(t)
    dirt = M._mask(t, t.noise(1.7, 6.0, 0.68), 'Fac', 0.48, 0.62)
    soil = t.ramp(t.noise(12.0, 5.0, 0.65), 'Fac', [(0.3, SM.SOIL_DARK), (0.72, SM.SOIL_PALE)])
    dim = t.mix(peb, 'Result', t.rgb((0.72, 0.68, 0.62)), 'Color', blend='MULTIPLY')
    col = t.mix(dim, 'Result', soil, 'Color', dirt, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.93
    bump = t.node('ShaderNodeBump', Strength=1.0, Distance=0.05)
    bump.invert = True
    t.link(vor, 'Distance', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.see_through(TM.retarget(t.mat), attr='fade')


def all_mats():
    return {'cliff': clay_bank(), 'rubble': gully_floor(), 'bed': shore(), 'water': water(), 'sand': TM.retarget(GS.turf()),
            'track_ns': TM.track('track_ns', road), 'track_ew': TM.track('track_ew', road), 'ballast': ballast(),
            'stone': SM.granite('scree', joints=False)}
