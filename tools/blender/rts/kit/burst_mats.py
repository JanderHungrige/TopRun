"""What a burst is made of (doc 277): each ground's colours, and the grains, clouds and torn clods they are put on."""
import bpy
import numpy as np
from mathutils import Vector, noise

from kit import materials as M

# the skin that is thrown off first, the earth under it (dark, mid, pale), the dust of both, the floor's bounce
GROUND = {
    'snow': dict(skin=(0.80, 0.89, 1.0), earth=[(0.018, 0.013, 0.010), (0.055, 0.040, 0.029), (0.13, 0.095, 0.066)], dust=(0.17, 0.135, 0.11), low=(0.74, 0.87, 1.0), floor=(0.66, 0.8, 0.97), surface=0.34, glow=0.62),
    'sand': dict(skin=(0.62, 0.40, 0.20), earth=[(0.10, 0.052, 0.024), (0.27, 0.15, 0.068), (0.47, 0.29, 0.14)], dust=(0.52, 0.34, 0.185), low=(0.70, 0.49, 0.29), floor=(0.5, 0.32, 0.17), surface=0.5),
    'jungle': dict(skin=(0.055, 0.10, 0.022), earth=[(0.016, 0.009, 0.005), (0.062, 0.031, 0.014), (0.14, 0.072, 0.034)], dust=(0.14, 0.10, 0.066), low=(0.17, 0.13, 0.088), floor=(0.07, 0.10, 0.03), surface=0.13),
    'steppe': dict(skin=(0.44, 0.33, 0.13), earth=[(0.028, 0.019, 0.012), (0.095, 0.064, 0.040), (0.21, 0.15, 0.10)], dust=(0.27, 0.21, 0.15), low=(0.38, 0.31, 0.22), floor=(0.30, 0.25, 0.13), surface=0.22),
    # a hit in a river throws up water, one on a frozen lake water and broken ice; neither leaves a crater
    'water': dict(skin=(0.80, 0.90, 0.95), earth=[(0.16, 0.25, 0.28), (0.42, 0.56, 0.60), (0.74, 0.86, 0.90)], dust=(0.74, 0.84, 0.88), low=(0.80, 0.90, 0.94), floor=(0.16, 0.25, 0.27), surface=0.5, glow=0.3, more={'clods': 0}),
    'ice': dict(skin=(0.72, 0.88, 0.98), earth=[(0.20, 0.36, 0.44), (0.46, 0.66, 0.76), (0.78, 0.90, 0.96)], dust=(0.78, 0.88, 0.94), low=(0.82, 0.92, 1.0), floor=(0.5, 0.68, 0.8), surface=0.6, glow=0.4),
}


def geo(name, kind, mat, voxel=0.05):
    """A mesh of loose points shown as balls, or as a cloud."""
    me = bpy.data.meshes.new(name)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ng = bpy.data.node_groups.new(name, 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    n = ng.nodes
    i, o = n.new('NodeGroupInput'), n.new('NodeGroupOutput')
    pts, rad, setm = n.new('GeometryNodeMeshToPoints'), n.new('GeometryNodeInputNamedAttribute'), n.new('GeometryNodeSetMaterial')
    rad.data_type = 'FLOAT'
    rad.inputs['Name'].default_value = 'rad'
    setm.inputs['Material'].default_value = mat
    ng.links.new(i.outputs[0], pts.inputs['Mesh'])
    ng.links.new(rad.outputs['Attribute'], pts.inputs['Radius'])
    last = pts.outputs[0]
    if kind == 'cloud':
        vol = n.new('GeometryNodePointsToVolume')
        vol.inputs['Resolution Mode'].default_value = 'Size'
        vol.inputs['Voxel Size'].default_value = voxel
        vol.inputs['Density'].default_value = 1.0
        ng.links.new(last, vol.inputs['Points'])
        ng.links.new(rad.outputs['Attribute'], vol.inputs['Radius'])
        last = vol.outputs[0]
    ng.links.new(last, setm.inputs['Geometry'])
    ng.links.new(setm.outputs[0], o.inputs[0])
    ob.modifiers.new('g', 'NODES').node_group = ng
    return ob


def fill(ob, co, rad, col=None):
    me = ob.data
    me.clear_geometry()
    me.vertices.add(len(co))
    me.vertices.foreach_set('co', np.asarray(co, np.float32).ravel())
    a = me.attributes.get('rad') or me.attributes.new('rad', 'FLOAT', 'POINT')
    a.data.foreach_set('value', np.asarray(rad, np.float32))
    if col is not None:
        c = me.attributes.get('col') or me.attributes.new('col', 'FLOAT_COLOR', 'POINT')
        c.data.foreach_set('color', np.asarray(col, np.float32).ravel())
    me.update()
    ob.update_tag()


def grain_mat():
    t = M.Tree('grain')
    at = t.node('ShaderNodeAttribute')
    at.attribute_name = 'col'
    t.link(at, 'Color', t.bsdf, 'Base Color')
    t.bsdf.inputs['Roughness'].default_value = 0.95
    return t.mat


class Cloud:
    """A cloud of points: its object, the socket of its density, the one that moves its noise, and its shader's inputs."""

    def __init__(self, ob, dense, drift, look):
        self.ob, self.dense, self.drift, self.look = ob, dense, drift, look


def _times(nt, a, b=None):
    """Two values multiplied; a second one that is no socket is a number that can be changed later."""
    m = nt.nodes.new('ShaderNodeMath')
    m.operation = 'MULTIPLY'
    nt.links.new(a, m.inputs[0])
    if b is not None and not isinstance(b, float):
        nt.links.new(b, m.inputs[1])
    elif b is not None:
        m.inputs[1].default_value = b
    return m


def _torn(nt, scale, lo, hi):
    """Noise between 0 and 1 that tears a cloud, and its mapping node."""
    tex, mp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeMapping')
    nz, rmp = nt.nodes.new('ShaderNodeTexNoise'), nt.nodes.new('ShaderNodeMapRange')
    for k, v in (('Scale', scale), ('Detail', 3.5), ('Roughness', 0.66)):
        nz.inputs[k].default_value = v
    rmp.inputs['From Min'].default_value, rmp.inputs['From Max'].default_value = lo, hi
    nt.links.new(tex.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs[0], nz.inputs['Vector'])
    nt.links.new(nz.outputs['Fac'] if 'Fac' in nz.outputs else nz.outputs[0], rmp.inputs['Value'])
    return rmp.outputs['Result'], mp


def cloud(name, color, scale, glow, lo, hi, voxel):
    """Lit dust: `scale`, `lo`, `hi` are its noise, `glow` how much light it gives back whatever falls on it."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out, vol = nt.nodes.new('ShaderNodeOutputMaterial'), nt.nodes.new('ShaderNodeVolumePrincipled')
    torn, mp = _torn(nt, scale, lo, hi)
    dense = _times(nt, _times(nt, torn, nt.nodes.new('ShaderNodeVolumeInfo').outputs['Density']).outputs[0], 1.0)
    nt.links.new(dense.outputs[0], vol.inputs['Density'])
    nt.links.new(_times(nt, dense.outputs[0], float(glow)).outputs[0], vol.inputs['Emission Strength'])
    vol.inputs['Density Attribute'].default_value = ''
    vol.inputs['Color'].default_value = vol.inputs['Emission Color'].default_value = (*color, 1)
    vol.inputs['Anisotropy'].default_value = 0.1
    nt.links.new(vol.outputs[0], out.inputs['Volume'])
    return Cloud(geo(name, 'cloud', mat, voxel), dense.inputs[1], mp.inputs['Location'], vol.inputs)


def clod_mats(g, b):
    """Every clod's stuff: the ground's own skin, or earth."""
    skin = M.plain('skin_lump', g['skin'], rough=0.9, noise=0.0)
    earth = [M.plain(f'lump{i}', c, rough=0.95, noise=0.0) for i, c in enumerate(g['earth'])]
    return [skin if b.cskin[i] < g['surface'] * 0.55 else earth[i % 2] for i in range(len(b.cr))]


def _lump(rnd, s):
    """One torn shape."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.0)
    o = bpy.context.active_object
    off, sq = Vector((s * 7.3, s * 1.9, s * 4.1)), rnd.uniform(0.62, 1.15, 3)
    for v in o.data.vertices:
        p = v.co.copy()
        d = 1 + 0.55 * noise.noise(p * 1.3 + off) + 0.28 * noise.noise(p * 3.4 + off) + 0.12 * noise.noise(p * 8 + off)
        v.co = Vector((p.x * sq[0], p.y * sq[1], p.z * sq[2])) * d
    me = o.data
    bpy.data.objects.remove(o)
    return me


def lumps(rnd, mats):
    """A torn clod for each of the materials: a few shapes, shared."""
    shapes, out = [_lump(rnd, s) for s in range(7)], []
    for i, mat in enumerate(mats):
        me = shapes[i % 7].copy()
        me.materials.clear()
        me.materials.append(mat)
        o = bpy.data.objects.new('clod', me)
        bpy.context.scene.collection.objects.link(o)
        out.append(o)
    return out


def mix(tones, x):
    a = np.array(tones)
    f = np.clip(x, 0, 1) * (len(a) - 1)
    i = np.minimum(f.astype(int), len(a) - 2)
    w = (f - i)[:, None]
    return a[i] * (1 - w) + a[i + 1] * w
