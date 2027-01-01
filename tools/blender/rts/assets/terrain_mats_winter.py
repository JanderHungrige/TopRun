"""The winter's terrain materials (doc 273, `terrain_render.py <map> --world winter`): steps of blue-grey slate under a lip of
snow that hangs over, snow on every ledge, water frozen in runs down the face; gullies drifted half full; black water with
ice along its banks; stony fords; ramps of trodden snow strewn with sand. Every texture is read in game cells ('gpos', like
terrain_mats.py), so what lies flat meets the tiled snow (ground_winter.py). Frozen lakes are not here: the game draws them
(src/render/rts/ice-look.ts)."""
from assets import ground_winter as GW
from assets import terrain_mats as TM
from assets.terrain_mats_jungle import _below_lip, _math
from kit import heightfield as HF
from kit import materials as M
from kit import winter_mats as WM

BEDS = [(0.0, (0.06, 0.07, 0.088, 1)), (0.16, (0.13, 0.15, 0.185, 1)), (0.34, (0.095, 0.11, 0.137, 1)), (0.5, (0.175, 0.2, 0.245, 1)),
        (0.66, (0.085, 0.099, 0.125, 1)), (0.82, (0.145, 0.166, 0.205, 1)), (1.0, (0.06, 0.07, 0.088, 1))]


def _snow(t):
    """The ground's snow, finer: what lies on ledges and in gullies."""
    return t.ramp(t.noise(1.7, 6.0, 0.62), 'Fac', [(0.3, WM.SNOW_SHADE), (0.52, (*WM.SNOW, 1)), (0.72, WM.SNOW_LIT)])


def _slate(t, z):
    """Level beds of slate by height, each block of rock a tone of its own, dark in the cracks."""
    band = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(t.noise(0.9, 4.0, 0.55), 'Fac', band, 0)
    band.inputs[1].default_value = 0.5
    t.link(z, 'Z', band, 2)
    col = t.ramp(_math(t, 'FRACT', _math(t, 'MULTIPLY', (band, 'Value'), value=3.1))[0], 'Value', BEDS)
    tone = t.ramp(TM.attr(t, 'tone'), 'Fac', [(0.0, (0.66, 0.68, 0.72, 1)), (0.45, (1, 1, 1, 1)), (1.0, (1.4, 1.38, 1.34, 1))])
    col = t.mix(col, 'Color', tone, 'Color', blend='MULTIPLY')
    grain = t.ramp(t.noise(8.0, 7.0, 0.65), 'Fac', [(0.3, (0.72, 0.72, 0.74, 1)), (0.7, (1.2, 1.2, 1.18, 1))])
    col = t.mix(col, 'Result', grain, 'Color', blend='MULTIPLY')
    crack = M._mask(t, t.noise(11.0, 9.0, 0.8, stretch=(1.0, 1.0, 0.35)), 'Fac', 0.64, 0.69)
    return t.mix(col, 'Result', t.rgb((0.018, 0.02, 0.026)), 'Color', crack, 'Color')


def _lip(t, z):
    """1 where the snow hangs over the edge of what lies above: a ragged hand's breadth, in drips."""
    hang = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(t.noise(3.1, 4.0, 0.6, stretch=(1.6, 1.6, 0.1)), 'Fac', hang, 0)
    hang.inputs[1].default_value = -0.36
    t.links.new(_below_lip(t, z).outputs[0], hang.inputs[2])
    return t.ramp(hang, 'Value', [(0.0, (1, 1, 1, 1)), (0.03, (0, 0, 0, 1))])


def _lying(t):
    """1 where snow can lie: on what faces up, torn by a noise, and wherever nothing of the rock is left ('stone')."""
    geo, sep = t.node('ShaderNodeNewGeometry'), t.node('ShaderNodeSeparateXYZ')
    t.link(geo, 'Normal', sep, 'Vector')
    rag = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(t.noise(5.0, 6.0, 0.66), 'Fac', rag, 0)
    rag.inputs[1].default_value = 0.62
    t.link(sep, 'Z', rag, 2)
    up = t.node('ShaderNodeMapRange')  # a ramp would clip its stops at 1
    t.link(rag, 'Value', up, 'Value')
    up.inputs['From Min'].default_value, up.inputs['From Max'].default_value = 1.24, 1.3
    bare = t.ramp(TM.attr(t, 'stone'), 'Fac', [(0.35, (1, 1, 1, 1)), (0.65, (0, 0, 0, 1))])
    return t.mix(up, 'Result', bare, 'Color', blend='LIGHTEN')


def slate(name='cliff'):
    """A cliff: slate in beds, frozen runs down it, snow on its ledges and hanging over its lip."""
    t = M.Tree(name)
    z = TM._height(t)
    col = _slate(t, z)
    run = M._mask(t, t.noise(2.7, 5.0, 0.6, stretch=(3.0, 3.0, 0.14)), 'Fac', 0.6, 0.66)
    col = t.mix(col, 'Result', t.rgb((0.34, 0.5, 0.6)), 'Color', t.mix(t.rgb((0, 0, 0)), 'Color', run, 'Color', t.rgb((0.75,) * 3), 'Color'), 'Result')
    on = t.mix(_lying(t), 'Result', _lip(t, z), 'Color', blend='LIGHTEN')
    col = t.mix(col, 'Result', _snow(t), 'Color', on, 'Result')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.link(t.ramp(run, 'Color', [(0.0, (0.86, 0.86, 0.86, 1)), (1.0, (0.25, 0.25, 0.25, 1))]), 'Color', t.bsdf, 'Roughness')
    bump = t.node('ShaderNodeBump', Strength=0.7, Distance=0.04)
    soft = t.noise(22.0, 3.0, 0.5)
    t.link(t.mix(t.noise(9.0, 9.0, 0.7), 'Fac', t.mix(t.rgb((0.5,) * 3), 'Color', soft, 'Fac', t.rgb((0.15,) * 3), 'Color'), 'Result', on, 'Result'), 'Result', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.see_through(TM.retarget(t.mat), attr='fade')


def gully_floor(name='rubble'):
    """A gully's floor: drifted snow, dark scree coming through where the wind has swept it."""
    t = M.Tree(name)
    rock = t.ramp(t.noise(9.0, 6.0, 0.66), 'Fac', [(0.3, (0.05, 0.056, 0.066, 1)), (0.7, (0.15, 0.165, 0.19, 1))])
    swept = M._mask(t, t.noise(1.5, 7.0, 0.68), 'Fac', 0.55, 0.63)
    dim = t.mix(_snow(t), 'Color', t.rgb((0.84, 0.88, 0.95)), 'Color', blend='MULTIPLY')
    col = t.mix(dim, 'Result', rock, 'Color', swept, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.85
    bump = t.node('ShaderNodeBump', Strength=0.55, Distance=0.04)
    t.link(t.noise(14.0, 6.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.retarget(t.mat)


def _pebbles(t):
    """River stones, grey and glazed: their colour, and the pattern for the bump."""
    vor = t.node('ShaderNodeTexVoronoi', feature='F1')
    vor.inputs['Scale'].default_value = 17.0
    t.link(t.coords(), 'Object', vor, 'Vector')
    peb = t.ramp(vor, 'Color', [(0.0, (0.09, 0.1, 0.115, 1)), (0.5, (0.2, 0.215, 0.24, 1)), (0.8, (0.34, 0.36, 0.39, 1)), (1.0, WM.SNOW_LIT)])
    gaps = t.ramp(vor, 'Distance', [(0.0, (1, 1, 1, 1)), (0.42, (0.3, 0.34, 0.4, 1))])
    return t.mix(peb, 'Color', gaps, 'Color', blend='MULTIPLY'), vor


def shore(name='bed'):
    """A river's banks: snow running down to a shelf of grey-blue ice, its rim white, black under the water; stones where the
    'gravel' attribute says."""
    t = M.Tree(name)
    rag = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(t.noise(2.4, 6.0, 0.64), 'Fac', rag, 0)
    rag.inputs[1].default_value = 0.26
    t.link(TM._height(t), 'Z', rag, 2)
    w = HF.WATER + 0.13
    depth = t.node('ShaderNodeMapRange')
    t.link(rag, 'Value', depth, 'Value')
    depth.inputs['From Min'].default_value, depth.inputs['From Max'].default_value = 0.13, w - 0.2
    col = t.ramp(depth, 'Result', [(0.0, (*WM.SNOW, 1)), (0.3, WM.SNOW_SHADE), (0.38, (0.3, 0.44, 0.54, 1)), (0.56, (0.19, 0.31, 0.39, 1)), (0.63, (0.62, 0.74, 0.84, 1)),
                                   (0.67, (0.05, 0.07, 0.085, 1)), (1.0, (0.02, 0.026, 0.033, 1))])
    peb, vor = _pebbles(t)
    stones = TM.attr(t, 'gravel')
    col = t.mix(col, 'Color', peb, 'Result', stones, 'Fac')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.link(t.ramp(depth, 'Result', [(0.3, (0.8, 0.8, 0.8, 1)), (0.4, (0.18, 0.18, 0.18, 1))]), 'Color', t.bsdf, 'Roughness')
    bump = t.node('ShaderNodeBump', Strength=0.8, Distance=0.03)
    t.link(_math(t, 'MULTIPLY', (vor, 'Distance'), (stones, 'Fac'))[0], 'Value', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.see_through(TM.retarget(t.mat), attr='fade')


def water(name='water'):
    """Black water, just not frozen: slow, smoking, hardly a ripple."""
    t = M.Tree(name)
    col = t.ramp(t.noise(1.2, 3.0, 0.5), 'Fac', [(0.3, (0.012, 0.018, 0.024, 1)), (0.7, (0.028, 0.04, 0.05, 1))])
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.07
    bump = t.node('ShaderNodeBump', Strength=0.08, Distance=0.02)
    t.link(t.noise(9.0, 3.0, 0.55, stretch=(1.0, 2.6, 1.0)), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return TM.see_through(TM.retarget(t.mat), fac=0.58, tint=(0.4, 0.48, 0.55))


def road():
    """A ramp: snow trodden grey, strewn with sand so that wheels hold."""
    t = M.Tree('winter_road')
    col = t.ramp(t.noise(3.0, 7.0, 0.68), 'Fac', [(0.3, (0.3, 0.33, 0.38, 1)), (0.55, (0.44, 0.49, 0.56, 1)), (0.75, (0.6, 0.68, 0.78, 1))])
    grit = M._mask(t, t.noise(1.8, 8.0, 0.74), 'Fac', 0.48, 0.66)
    sand = t.ramp(t.noise(32.0, 4.0, 0.7), 'Fac', [(0.35, (0.11, 0.095, 0.08, 1)), (0.68, (0.3, 0.27, 0.235, 1))])
    col = t.mix(col, 'Color', sand, 'Color', t.mix(t.rgb((0, 0, 0)), 'Color', grit, 'Color', t.rgb((0.5,) * 3), 'Color'), 'Result')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.85
    bump = t.node('ShaderNodeBump', Strength=0.7, Distance=0.03)
    t.link(t.noise(20.0, 6.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return t.mat


def all_mats():
    return {'cliff': slate(), 'rubble': gully_floor(), 'bed': shore(), 'water': water(), 'sand': TM.retarget(GW.snow_shade()),
            'track_ns': TM.track('track_ns', road), 'track_ew': TM.track('track_ew', road), 'stone': WM.stone('scree', joints=False)}
