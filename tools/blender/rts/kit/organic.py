"""The Swarm's materials (doc 150): glossy oxblood chitin with pale ridges, wine-dark flesh, acid-green glow, bone
spines and veined wing membrane. Built on materials.Tree, so the camo mask pass renders them black (not tinted)."""
from kit import materials as M


def chitin(name='chitin', base=(0.16, 0.025, 0.03), ridge=(0.62, 0.52, 0.4), seams=True):
    """Shell plates: mottled oxblood with a clear coat; convex ridges and edges bleach to bone; dark bands between
    the plates (a wave pattern along the body)."""
    t = M.Tree(name)
    mottle = t.ramp(t.noise(4.0, 5.0, 0.6), 'Fac', [(0.3, (0, 0, 0, 1)), (0.7, (1, 1, 1, 1))])
    col = t.mix(t.rgb(base), 'Color', t.rgb(tuple(c * 0.5 for c in base)), 'Color', mottle, 'Color')
    geo = t.node('ShaderNodeNewGeometry')
    ridges = t.ramp(geo, 'Pointiness', [(0.52, (0, 0, 0, 1)), (0.6, (1, 1, 1, 1))])
    col = t.mix(col, 'Result', t.rgb(ridge), 'Color', ridges, 'Color')
    if seams:
        wave = t.node('ShaderNodeTexWave', wave_type='BANDS', bands_direction='Y')
        wave.inputs['Scale'].default_value = 3.0
        wave.inputs['Distortion'].default_value = 2.0
        t.link(t.coords(), 'Object', wave, 'Vector')
        band = t.ramp(wave, 'Fac', [(0.0, (1, 1, 1, 1)), (0.12, (0, 0, 0, 1))])
        col = t.mix(col, 'Result', t.rgb((0.03, 0.005, 0.008)), 'Color', band, 'Color')
    t.link(col, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.42
    t.bsdf.inputs['Coat Weight'].default_value = 0.8
    t.bsdf.inputs['Coat Roughness'].default_value = 0.12
    bump = t.node('ShaderNodeBump', Strength=0.45, Distance=0.02)
    t.link(t.noise(18.0, 6.0, 0.7), 'Fac', bump, 'Height')
    t.link(bump, 'Normal', t.bsdf, 'Normal')
    return t.mat


def flesh(name='flesh', col=(0.28, 0.04, 0.07)):
    t = M.Tree(name)
    veins = t.ramp(t.noise(9.0, 8.0, 0.75), 'Fac', [(0.55, (0, 0, 0, 1)), (0.6, (1, 1, 1, 1))])
    c = t.mix(t.rgb(col), 'Color', t.rgb((0.5, 0.1, 0.12)), 'Color', veins, 'Color')
    t.link(c, 'Result', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.35
    t.bsdf.inputs['Subsurface Weight'].default_value = 0.6
    t.bsdf.inputs['Subsurface Radius'].default_value = (0.08, 0.02, 0.02)
    t.bsdf.inputs['Subsurface Scale'].default_value = 0.05
    return t.mat


def glow(name='glow', col=(0.3, 0.95, 0.0), strength=1.5):
    """Acid green-yellow light: eyes, sacs, pores. A noise keeps it from looking flat."""
    t = M.Tree(name)
    n = t.ramp(t.noise(6.0, 4.0, 0.6), 'Fac', [(0.3, (0.45, 0.45, 0.45, 1)), (0.7, (1, 1, 1, 1))])
    c = t.mix(t.rgb(col), 'Color', n, 'Color', blend='MULTIPLY')
    t.link(c, 'Result', t.bsdf, 'Base Color')
    t.link(c, 'Result', t.bsdf, 'Emission Color')
    t.bsdf.inputs['Emission Strength'].default_value = strength
    t.bsdf.inputs['Roughness'].default_value = 0.2
    t.bsdf.inputs['Coat Weight'].default_value = 1.0
    return t.mat


def bone(name='bone'):
    return M.plain(name, (0.66, 0.58, 0.45), rough=0.45, noise=0.25)


def membrane(name='membrane'):
    """A wing: thin amber-green skin with dark veins, partly see-through."""
    t = M.Tree(name)
    vor = t.node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
    vor.inputs['Scale'].default_value = 7.0
    t.link(t.coords(), 'Object', vor, 'Vector')
    vein = t.ramp(vor, 'Distance', [(0.0, (1, 1, 1, 1)), (0.04, (0, 0, 0, 1))])
    c = t.mix(t.rgb((0.42, 0.38, 0.16)), 'Color', t.rgb((0.08, 0.02, 0.02)), 'Color', vein, 'Color')
    t.link(c, 'Result', t.bsdf, 'Base Color')
    alpha = t.ramp(vein, 'Color', [(0.0, (0.55, 0.55, 0.55, 1)), (1.0, (1, 1, 1, 1))])
    t.link(alpha, 'Color', t.bsdf, 'Alpha')
    t.bsdf.inputs['Roughness'].default_value = 0.3
    t.bsdf.inputs['Transmission Weight'].default_value = 0.3
    return t.mat


def limb(name='limb', base=(0.09, 0.02, 0.02)):
    """Legs and arms: dark chitin, its knuckles only a little paler."""
    return chitin(name, base=base, ridge=(0.2, 0.07, 0.05), seams=False)


def materials(prefix, base=(0.18, 0.03, 0.03)):
    """A creature's set: shell, limbs, flesh, glow and bone."""
    return {'shell': chitin(prefix + '_chitin', base=base), 'limb': limb(prefix + '_limb'), 'flesh': flesh(),
            'glow': glow(), 'bone': bone()}
