"""The winter set's materials (doc 273): snow, blue-grey stone, bark and boards with snow on every ledge, wet earth where
it has thawed. `snowed()` lays snow over any material of the kit where its surface faces up, so a thing's own colours
stay its own. Nothing here is dusty (materials.dust_low): what stands low stands in snow; `winter_floor()` gives the bounce light the
snow's tone."""
import bpy

from kit import flora_mats as FM
from kit import materials as M
from kit import steppe_mats as SM

SNOW = (0.66, 0.8, 0.97)  # the ground's mid tone (linear), for the bounce light: well under white, or troops and smoke vanish on it
SNOW_LIT, SNOW_SHADE = (0.86, 0.93, 1.0, 1), (0.44, 0.58, 0.83, 1)
ICE = (0.27, 0.43, 0.51)
WET, WET_DARK, WET_PALE = (0.062, 0.05, 0.039), (0.032, 0.026, 0.021, 1), (0.115, 0.094, 0.072, 1)
STONE = (0.135, 0.15, 0.172)
# spruce needles, from the black inside of a branch to its tip; and their kin
NEEDLES = [(0.0, (0.006, 0.014, 0.012, 1)), (0.45, (0.018, 0.04, 0.032, 1)), (0.8, (0.04, 0.078, 0.058, 1)), (1.0, (0.085, 0.13, 0.09, 1))]
PINE = [(0.0, (0.012, 0.024, 0.018, 1)), (0.5, (0.035, 0.066, 0.046, 1)), (1.0, (0.1, 0.145, 0.095, 1))]
LARCH = [(0.0, (0.05, 0.03, 0.016, 1)), (0.5, (0.16, 0.095, 0.04, 1)), (1.0, (0.36, 0.24, 0.1, 1))]
STRAW = [(0.0, (0.05, 0.04, 0.026, 1)), (0.4, (0.2, 0.16, 0.1, 1)), (0.75, (0.4, 0.34, 0.22, 1)), (1.0, (0.6, 0.55, 0.42, 1))]
RIME = [(0.0, (0.2, 0.2, 0.2, 1)), (0.5, (0.45, 0.48, 0.52, 1)), (1.0, (0.78, 0.83, 0.89, 1))]
HEATHER = [(0.0, (0.03, 0.02, 0.02, 1)), (0.5, (0.12, 0.06, 0.065, 1)), (1.0, (0.26, 0.13, 0.15, 1))]
BERRY = [(0.0, (0.15, 0.012, 0.014, 1)), (1.0, (0.48, 0.04, 0.035, 1))]
GRASS = [(0.0, (0.05, 0.095, 0.025, 1)), (0.4, (0.15, 0.245, 0.06, 1)), (0.75, (0.28, 0.4, 0.11, 1)), (1.0, (0.45, 0.53, 0.2, 1))]


def winter_floor():
    """The catcher plane bounces the snow's tone in the beauty pass, not the desert's sand (doc 151)."""
    plane = bpy.data.objects.get('shadow_catcher')
    if plane is None:
        return
    mat = bpy.data.materials.get('ground_bounce_winter') or M.plain('ground_bounce_winter', SNOW, rough=1.0, noise=0.0)
    plane.data.materials.clear()
    plane.data.materials.append(mat)


def _snow_col(t):
    """Snow's own tones: lit crests a touch warm, hollows blue."""
    return t.ramp(t.noise(2.6, 5.0, 0.6), 'Fac', [(0.3, SNOW_SHADE), (0.55, (*SNOW, 1)), (0.8, SNOW_LIT)])


def snow(name='w_snow', grain=26.0):
    """Packed snow: soft, a fine grain in it, its shade blue."""
    t = M.Tree(name)
    col = _snow_col(t)
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.72
    t.bsdf.inputs['Subsurface Weight'].default_value = 0.12
    t.bsdf.inputs['Subsurface Radius'].default_value = (0.02, 0.03, 0.05)
    bump = t.node('ShaderNodeBump', Strength=0.35, Distance=0.012)
    t.link(t.noise(grain, 5.0, 0.65), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return t.mat


def snowed(mat, lo=0.34, hi=0.62, much=1.0):
    """Snow on a built material wherever it faces up steeply enough (`lo` … `hi` on the normal's height), its rim torn by a
    noise; `much` thins it out in patches."""
    if mat.get('snowed'):
        return mat
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')

    def node(kind, **at):
        n = nodes.new(kind)
        for k, v in at.items():
            (setattr(n, k, v) if hasattr(n, k) else n.inputs[k].__setattr__('default_value', v))
        return n
    geo, sep = node('ShaderNodeNewGeometry'), node('ShaderNodeSeparateXYZ')
    links.new(geo.outputs['Normal'], sep.inputs['Vector'])
    torn = node('ShaderNodeTexNoise', Scale=7.0, Detail=5.0, Roughness=0.65)
    co = node('ShaderNodeTexCoord')
    links.new(co.outputs['Object'], torn.inputs['Vector'])
    add = node('ShaderNodeMath', operation='MULTIPLY_ADD')
    links.new(torn.outputs['Fac'], add.inputs[0])
    add.inputs[1].default_value = 0.5
    links.new(sep.outputs['Z'], add.inputs[2])
    where = node('ShaderNodeMapRange')
    links.new(add.outputs['Value'], where.inputs['Value'])
    for key, v in (('From Min', lo + 0.25 + 0.3 * (1 - much)), ('From Max', hi + 0.25 + 0.3 * (1 - much)), ('To Min', 0.0), ('To Max', 1.0)):
        where.inputs[key].default_value = v
    tone = node('ShaderNodeTexNoise', Scale=2.6, Detail=4.0)
    links.new(co.outputs['Object'], tone.inputs['Vector'])
    ramp = node('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.3, SNOW_SHADE
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.72, SNOW_LIT
    links.new(tone.outputs['Fac'], ramp.inputs['Fac'])
    mix = node('ShaderNodeMix', data_type='RGBA')
    links.new(where.outputs['Result'], mix.inputs['Factor'])
    base = bsdf.inputs['Base Color']
    if base.links:
        links.new(base.links[0].from_socket, mix.inputs['A'])
    else:
        mix.inputs['A'].default_value = base.default_value
    links.new(ramp.outputs['Color'], mix.inputs['B'])
    links.new(mix.outputs['Result'], base)
    mat['snowed'] = True
    return mat


def stone(name='w_stone', base=STONE, much=1.0, joints=True):
    """Blue-grey stone, black where water runs, snow on every ledge."""
    return snowed(SM.granite(name, base=base, lichen=0.15, joints=joints), much=much)


def bark(name='w_bark', base=(0.1, 0.082, 0.07), lichen=0.25):
    return snowed(FM.bark(name, base, lichen=lichen, moss=0.0), 0.45, 0.75, 0.9)


def boards(name='w_boards', paint=None, left=0.3, base=(0.2, 0.185, 0.17), much=1.0):
    return snowed(SM.boards(name, paint, left, base=base, foot=0.02), much=much)


def iron(name='w_iron', paint=None, left=0.5, much=1.0):
    return snowed(SM.iron(name, paint, left, foot=0.02), much=much)


def ice(name='w_ice', deep=0.5):
    """Ice: pale blue, clear in its depth, white where it has cracked."""
    t = M.Tree(name)
    col = t.ramp(t.noise(3.0, 5.0, 0.6), 'Fac', [(0.3, (*[c * (1 - 0.6 * deep) for c in ICE], 1)), (0.55, (*ICE, 1)), (0.8, (0.52, 0.68, 0.76, 1))])
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.16
    t.bsdf.inputs['Coat Weight'].default_value = 0.5
    t.mat['nodust'] = True
    return t.mat


def wet_earth(name='w_wet'):
    """Thawed ground: dark, crumbly, wet."""
    t = M.Tree(name)
    col = t.ramp(t.noise(7.0, 6.0, 0.65), 'Fac', [(0.3, WET_DARK), (0.55, (*WET, 1)), (0.8, WET_PALE)])
    t.link(col, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.55
    bump = t.node('ShaderNodeBump', Strength=0.7, Distance=0.02)
    t.link(t.noise(24.0, 6.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    t.mat['nodust'] = True
    return t.mat
