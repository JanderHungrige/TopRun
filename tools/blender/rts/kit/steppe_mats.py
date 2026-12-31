"""The steppe set's materials (doc 266): its turf tones and black earth, grey granite with pale lichen and rust, boards
weathered silver with flakes of old paint, rust. Built on materials.Tree. What stands on the steppe is splashed with
black earth at its foot, not with the desert's dust, and `steppe_floor()` gives the bounce light the turf's tone."""
import bpy

from kit import flora_mats as FM
from kit import materials as M

TURF = (0.235, 0.205, 0.105)  # the ground's mid tone (linear), for the bounce light
SOIL = (0.05, 0.036, 0.025)
SOIL_DARK, SOIL_PALE = (0.045, 0.035, 0.025, 1), (0.14, 0.11, 0.075, 1)
DUN, STRAW = (0.358, 0.315, 0.161, 1), (0.47, 0.434, 0.214, 1)
OLIVE, GREY = (0.314, 0.333, 0.144, 1), (0.437, 0.428, 0.251, 1)
# short turf, from the dull foot of a blade to its bleached tip: most of it straw, some still olive
TURF_STRAW = [(0.0, (0.265, 0.235, 0.12, 1)), (0.4, (0.515, 0.47, 0.24, 1)), (0.7, (0.67, 0.62, 0.345, 1)), (1.0, (0.77, 0.725, 0.45, 1))]
TURF_OLIVE = [(0.0, (0.16, 0.17, 0.066, 1)), (0.4, (0.345, 0.365, 0.15, 1)), (0.7, (0.51, 0.525, 0.24, 1)), (1.0, (0.66, 0.655, 0.36, 1))]


def steppe_floor():
    """The catcher plane bounces the turf's tone in the beauty pass, not the desert's sand (doc 151)."""
    plane = bpy.data.objects.get('shadow_catcher')
    if plane is None:
        return
    mat = bpy.data.materials.get('ground_bounce_steppe') or M.plain('ground_bounce_steppe', TURF, rough=1.0, noise=0.0)
    plane.data.materials.clear()
    plane.data.materials.append(mat)


def _out(node):
    return 'Result' if node.bl_idname == 'ShaderNodeMix' else 'Color'


def _up(t, lo, hi):
    """1 where the surface faces up."""
    geo, sep = t.node('ShaderNodeNewGeometry'), t.node('ShaderNodeSeparateXYZ')
    t.link(geo, 'Normal', sep, 'Vector')
    return t.ramp(sep, 'Z', [(lo, (0, 0, 0, 1)), (hi, (1, 1, 1, 1))])


def _soiled(t, col, height, much=0.8):
    """Black earth splashed up the lowest `height` cells, ragged."""
    pos = t.node('ShaderNodeSeparateXYZ')
    t.link(t.coords(), 'Object', pos, 'Vector')
    low = t.ramp(pos, 'Z', [(0.0, (much,) * 3 + (1,)), (height, (0, 0, 0, 1))])
    torn = t.ramp(t.noise(9.0, 5.0, 0.65), 'Fac', [(0.3, (0.3, 0.3, 0.3, 1)), (0.6, (1, 1, 1, 1))])
    fac = t.mix(low, 'Color', torn, 'Color', blend='MULTIPLY')
    return t.mix(col, _out(col), t.rgb(SOIL), 'Color', fac, 'Result')


def _finish(t, col, rough, bump_src, bump_out, strength, dist):
    t.link(col, _out(col), t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = rough
    bump = t.node('ShaderNodeBump', Strength=strength, Distance=dist)
    t.link(bump_src, bump_out, bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return t.mat


def _lichen(t, col, much):
    """Lichen: pale crusts on what faces up, eaten through by the stone, ochre and rust-red spots."""
    wide = M._mask(t, t.noise(1.9, 4.0, 0.6), 'Fac', 0.59 - 0.2 * much, 0.7 - 0.14 * much)
    torn = M._mask(t, t.noise(9.0, 7.0, 0.76), 'Fac', 0.44, 0.56)
    where = t.mix(t.mix(wide, 'Color', torn, 'Color', blend='MULTIPLY'), 'Result', _up(t, -0.35, 0.6), 'Color', blend='MULTIPLY')
    pale = t.ramp(t.noise(17.0, 4.0, 0.6), 'Fac', [(0.3, (0.27, 0.275, 0.195, 1)), (0.7, (0.42, 0.415, 0.31, 1))])
    col = t.mix(col, _out(col), pale, 'Color', where, 'Result')
    spots = M._mask(t, t.noise(5.5, 7.0, 0.74), 'Fac', 0.665 - 0.05 * much, 0.69 - 0.05 * much)
    ochre = t.ramp(t.noise(2.1, 2.0, 0.5), 'Fac', [(0.42, (0.36, 0.23, 0.065, 1)), (0.58, (0.24, 0.115, 0.055, 1))])
    return t.mix(col, 'Result', ochre, 'Color', spots, 'Color')


def granite(name='granite', base=(0.215, 0.2, 0.178), lichen=1.0, joints=True):
    """Grey granite: speckled, stained dark where rain runs, lichened, earth at its foot."""
    t = M.Tree(name)
    n = t.noise(1.6, 6.0, 0.62)
    col = t.ramp(n, 'Fac', [(0.3, (*[c * 0.62 for c in base], 1)), (0.52, (*base, 1)), (0.75, (*[c * 1.5 for c in base], 1))])
    grain = t.ramp(t.noise(55.0, 2.0, 0.6), 'Fac', [(0.36, (0.6, 0.6, 0.62, 1)), (0.5, (1, 1, 1, 1)), (0.64, (1.4, 1.36, 1.3, 1))])
    col = t.mix(col, 'Color', grain, 'Color', blend='MULTIPLY')
    run = M._mask(t, t.noise(3.2, 5.0, 0.6, stretch=(2.4, 2.4, 0.25)), 'Fac', 0.56, 0.7)
    col = t.mix(col, 'Result', t.rgb(tuple(c * 0.36 for c in base)), 'Color', run, 'Color')
    if joints:
        crack = M._mask(t, t.noise(4.5, 10.0, 0.82, stretch=(0.5, 0.5, 1.6)), 'Fac', 0.655, 0.685)
        col = t.mix(col, 'Result', t.rgb((0.035, 0.032, 0.03)), 'Color', crack, 'Color')
    col = _lichen(t, col, lichen)
    if joints:
        col = _soiled(t, col, 0.16)
    return _finish(t, col, 0.88, t.noise(20.0, 9.0, 0.72), 'Fac', 0.55, 0.025)


# the tall grass, from the olive foot of a stalk to its bleached tip, and its kin
TALL = [(0.0, (0.06, 0.062, 0.026, 1)), (0.25, (0.18, 0.177, 0.07, 1)), (0.5, (0.45, 0.4, 0.175, 1)), (0.75, (0.79, 0.665, 0.325, 1)), (1.0, (0.98, 0.85, 0.51, 1))]
GREEN = [(0.0, (0.055, 0.06, 0.024, 1)), (0.35, (0.17, 0.185, 0.07, 1)), (0.7, (0.36, 0.35, 0.145, 1)), (1.0, (0.68, 0.58, 0.29, 1))]
WORN = [(0.0, (0.07, 0.06, 0.035, 1)), (0.4, (0.24, 0.2, 0.12, 1)), (0.75, (0.48, 0.42, 0.28, 1)), (1.0, (0.7, 0.63, 0.46, 1))]
HEADS = [(0.0, (0.42, 0.325, 0.155, 1)), (0.5, (0.82, 0.68, 0.365, 1)), (1.0, (0.98, 0.89, 0.65, 1))]
SILVER = [(0.0, (0.15, 0.15, 0.085, 1)), (0.5, (0.4, 0.4, 0.26, 1)), (1.0, (0.68, 0.67, 0.49, 1))]
FLANNEL = [(0.0, (0.1, 0.1, 0.045, 1)), (0.5, (0.23, 0.22, 0.11, 1)), (1.0, (0.4, 0.37, 0.21, 1))]
UMBER = [(0.0, (0.045, 0.03, 0.02, 1)), (0.5, (0.15, 0.1, 0.06, 1)), (1.0, (0.42, 0.31, 0.19, 1))]
DOCK = [(0.0, (0.08, 0.04, 0.024, 1)), (0.5, (0.19, 0.09, 0.045, 1)), (1.0, (0.34, 0.18, 0.09, 1))]
CHAR = [(0.0, (0.014, 0.01, 0.007, 1)), (0.6, (0.038, 0.027, 0.018, 1)), (1.0, (0.13, 0.098, 0.068, 1))]
ASH = [(0.0, (0.1, 0.085, 0.066, 1)), (0.5, (0.21, 0.185, 0.15, 1)), (1.0, (0.4, 0.365, 0.31, 1))]
SOOT = [(0.0, (0.012, 0.01, 0.008, 1)), (0.6, (0.03, 0.024, 0.018, 1)), (1.0, (0.095, 0.08, 0.062, 1))]


def grass(name, tones, trans=0.28, rough=0.75, glow=0.0):
    """Dry blades, stalks and seed heads: the face's tone through `tones`, the low sun shining through. `glow` lights the
    palest tips from within, so a tall stand shows gold against the turf however its heads shade one another."""
    mat = FM.leaf(name, tones, rough=rough, trans=trans, mottle=0.08)
    if glow:
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        bsdf = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
        links.new(bsdf.inputs['Base Color'].links[0].from_socket, bsdf.inputs['Emission Color'])
        tone, up = nodes.new('ShaderNodeAttribute'), nodes.new('ShaderNodeMapRange')
        tone.attribute_name = 'rnd'
        links.new(tone.outputs['Fac'], up.inputs['Value'])
        for key, v in (('From Min', 0.45), ('From Max', 1.0), ('To Min', 0.0), ('To Max', glow)):
            up.inputs[key].default_value = v
        links.new(up.outputs['Result'], bsdf.inputs['Emission Strength'])
    return mat


def earth(name='s_earth', pale=1.0):
    """Black earth, turned over: crumbs, darker where it is moist."""
    t = M.Tree(name)
    col = t.ramp(t.noise(7.0, 6.0, 0.65), 'Fac', [(0.3, (*[c * 0.55 * pale for c in SOIL], 1)), (0.55, (*[c * 1.1 * pale for c in SOIL], 1)),
                                                  (0.8, (*[c * 2.1 * pale for c in SOIL], 1))])
    return _finish(t, col, 0.95, t.noise(26.0, 7.0, 0.7), 'Fac', 0.8, 0.02)


def _attr(t, name):
    return t.node('ShaderNodeAttribute', attribute_name=name, attribute_type='GEOMETRY')


def _grain(t, scale, detail, rough, stretch):
    """A noise read along the board (timber.py's 'gp')."""
    mp = t.node('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = stretch
    t.link(_attr(t, 'gp'), 'Vector', mp, 'Vector')
    nz = t.node('ShaderNodeTexNoise', Scale=scale, Detail=detail, Roughness=rough)
    t.link(mp, 'Vector', nz, 'Vector')
    return nz


def _flakes(t, col, paint, left, src):
    """What is left of a coat of paint: flakes where two noises agree, chalky, curling dark at their edges."""
    where = t.node('ShaderNodeMath', operation='MULTIPLY_ADD')
    t.link(t.noise(2.1, 4.0, 0.6), 'Fac', where, 0)
    where.inputs[1].default_value = 0.55
    t.link(src, 'Fac', where, 2)
    at = 0.93 - 0.35 * left
    rim = M._mask(t, where, 'Value', at - 0.012, at)
    on = M._mask(t, where, 'Value', at + 0.004, at + 0.018)
    col = t.mix(col, _out(col), t.rgb(tuple(c * 0.4 for c in paint)), 'Color', rim, 'Color')
    chalk = t.ramp(t.noise(6.0, 5.0, 0.6), 'Fac', [(0.3, (*[c * 0.72 for c in paint], 1)), (0.7, (*[min(1, c * 1.2 + 0.015) for c in paint], 1))])
    return t.mix(col, 'Result', chalk, 'Color', on, 'Color')


OXBLOOD, PALE_BLUE, CREAM = (0.125, 0.036, 0.027), (0.22, 0.31, 0.34), (0.42, 0.39, 0.3)


def boards(name='s_boards', paint=None, left=0.3, base=(0.27, 0.26, 0.24), foot=0.12):
    """Boards weathered silver-grey: the grain standing out, dark checks and knots, flakes of old paint."""
    t = M.Tree(name)
    fib = _grain(t, 9.0, 6.0, 0.62, (0.3, 6.0, 6.0))
    col = t.ramp(fib, 'Fac', [(0.28, (*[c * 0.4 for c in base], 1)), (0.48, (*base, 1)), (0.75, (*[c * 1.6 for c in base], 1))])
    tone = t.ramp(_attr(t, 'rnd'), 'Fac', [(0.0, (0.58, 0.55, 0.5, 1)), (0.5, (0.95, 0.95, 0.94, 1)), (1.0, (1.25, 1.27, 1.28, 1))])
    col = t.mix(col, 'Color', tone, 'Color', blend='MULTIPLY')
    check = M._mask(t, _grain(t, 5.0, 8.0, 0.75, (0.22, 9.0, 9.0)), 'Fac', 0.63, 0.67)
    col = t.mix(col, 'Result', t.rgb((0.035, 0.03, 0.025)), 'Color', check, 'Color')
    if paint:
        col = _flakes(t, col, paint, left, _grain(t, 4.0, 7.0, 0.7, (0.6, 3.0, 3.0)))
    col = _soiled(t, col, foot)
    return _finish(t, col, 0.9, fib, 'Fac', 0.6, 0.012)


def iron(name='s_rust', paint=None, left=0.3, foot=0.1, base=1.0):
    """Rusted iron: scale in dark browns and dull orange, run down in streaks, flakes of old paint."""
    t = M.Tree(name)
    n = t.noise(4.5, 8.0, 0.7)
    col = t.ramp(n, 'Fac', [(0.3, (0.05 * base, 0.028 * base, 0.02 * base, 1)), (0.48, (0.13 * base, 0.062 * base, 0.034 * base, 1)),
                            (0.62, (0.2 * base, 0.105 * base, 0.058 * base, 1)), (0.8, (0.3 * base, 0.18 * base, 0.105 * base, 1))])
    if paint:
        col = _flakes(t, col, paint, left, t.noise(3.6, 8.0, 0.7))
    run = M._mask(t, t.noise(5.0, 5.0, 0.6, stretch=(2.5, 2.5, 0.2)), 'Fac', 0.55, 0.72)
    col = t.mix(col, _out(col), t.rgb((0.1 * base, 0.045 * base, 0.025 * base)), 'Color', run, 'Color')
    col = _soiled(t, col, foot)
    t.bsdf.inputs['Metallic'].default_value = 0.1
    return _finish(t, col, 0.85, t.noise(18.0, 7.0, 0.7), 'Fac', 0.4, 0.012)


def zinc(name='s_zinc', rust=0.4):
    """Galvanised sheet gone dull: grey, spangled, rust eating in from seams and nails."""
    t = M.Tree(name)
    col = t.ramp(t.noise(5.0, 5.0, 0.6), 'Fac', [(0.3, (0.23, 0.235, 0.235, 1)), (0.55, (0.36, 0.365, 0.355, 1)), (0.8, (0.5, 0.5, 0.48, 1))])
    eat = t.noise(2.6, 8.0, 0.72, stretch=(1.3, 1.3, 0.5))
    rim = M._mask(t, eat, 'Fac', 0.63 - 0.2 * rust, 0.68 - 0.2 * rust)
    col = t.mix(col, 'Color', t.rgb((0.235, 0.135, 0.075)), 'Color', rim, 'Color')
    core = M._mask(t, eat, 'Fac', 0.7 - 0.2 * rust, 0.76 - 0.2 * rust)
    col = t.mix(col, 'Result', t.rgb((0.11, 0.05, 0.028)), 'Color', core, 'Color')
    run = M._mask(t, t.noise(6.0, 4.0, 0.6, stretch=(3.0, 3.0, 0.16)), 'Fac', 0.58, 0.75)
    col = t.mix(col, 'Result', t.rgb((0.2, 0.125, 0.075)), 'Color', run, 'Color')
    col = _soiled(t, col, 0.12)
    t.bsdf.inputs['Metallic'].default_value = 0.35
    return _finish(t, col, 0.6, t.noise(14.0, 5.0, 0.6), 'Fac', 0.2, 0.01)


def dark(name='s_dark_in'):
    """The dark inside of a thing."""
    m = M.plain(name, (0.018, 0.015, 0.012), rough=1.0, noise=0.2)
    m['nodust'] = True
    return m


def birch(name='s_birch'):
    """Birch bark: chalk white, peeling, black bars across it, black and furrowed toward the foot."""
    t = M.Tree(name)
    col = t.ramp(t.noise(4.0, 5.0, 0.6, stretch=(1.0, 1.0, 3.0)), 'Fac', [(0.3, (0.42, 0.39, 0.35, 1)), (0.6, (0.72, 0.7, 0.66, 1))])
    bars = M._mask(t, t.noise(5.0, 3.0, 0.55, stretch=(0.7, 0.7, 5.5)), 'Fac', 0.6, 0.63)
    col = t.mix(col, 'Color', t.rgb((0.035, 0.03, 0.028)), 'Color', bars, 'Color')
    pos = t.node('ShaderNodeSeparateXYZ')
    t.link(t.coords(), 'Object', pos, 'Vector')
    low = t.ramp(pos, 'Z', [(0.05, (1, 1, 1, 1)), (0.5, (0, 0, 0, 1))])
    torn = M._mask(t, t.noise(6.0, 6.0, 0.7, stretch=(2.0, 2.0, 0.6)), 'Fac', 0.42, 0.55)
    col = t.mix(col, 'Result', t.rgb((0.05, 0.043, 0.037)), 'Color', t.mix(low, 'Color', torn, 'Color', blend='MULTIPLY'), 'Result')
    return _finish(t, col, 0.8, t.noise(12.0, 6.0, 0.7), 'Fac', 0.4, 0.01)


def brick(name='s_brick'):
    """Old brick, every one its own tone, sooty and lichened, a rag of plaster left on it."""
    t = M.Tree(name)
    col = t.ramp(_attr(t, 'rnd'), 'Fac', [(0.0, (0.085, 0.045, 0.034, 1)), (0.5, (0.17, 0.085, 0.06, 1)), (0.85, (0.25, 0.145, 0.1, 1)),
                                          (1.0, (0.13, 0.105, 0.09, 1))])
    dirt = t.ramp(t.noise(11.0, 6.0, 0.7), 'Fac', [(0.3, (0.6, 0.6, 0.6, 1)), (0.7, (1.2, 1.2, 1.2, 1))])
    col = t.mix(col, 'Color', dirt, 'Color', blend='MULTIPLY')
    lime = M._mask(t, t.noise(2.6, 6.0, 0.66), 'Fac', 0.56, 0.59)
    col = t.mix(col, 'Result', t.rgb((0.5, 0.47, 0.4)), 'Color', lime, 'Color')
    col = _soiled(t, col, 0.15)
    return _finish(t, col, 0.92, t.noise(20.0, 6.0, 0.7), 'Fac', 0.5, 0.01)
