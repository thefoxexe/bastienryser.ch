"""Outils communs aux scripts Blender du site (matériaux, pièces, assemblage par matériau)."""
import math

import bpy  # noqa: I001 — bpy doit être importé avant bmesh
import bmesh
from mathutils import Matrix, Vector

scene = None


def reset():
    global scene
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    return scene


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


_mats = {}


def material(name, hexcolor, rough=0.8, metal=0.0, emit=None, alpha=1.0):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(hexcolor), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*srgb(emit), 1)
        b.inputs['Emission Strength'].default_value = 3.0
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
    _mats[name] = m
    return m


def empty(name, loc=(0, 0, 0), parent=None, rot=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    e.rotation_euler = rot
    scene.collection.objects.link(e)
    if parent:
        e.parent = parent
    return e


def T(loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    from mathutils import Euler
    return Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(scale))


class Builder:
    """Accumule des pièces d'un même matériau dans un seul maillage (un seul appel de dessin)."""

    def __init__(self):
        self.bm = bmesh.new()

    def _tag(self, before):
        return [v for v in self.bm.verts if v.index == -2 or v not in before]

    def box(self, size, loc=(0, 0, 0), rot=(0, 0, 0)):
        bmesh.ops.create_cube(self.bm, size=1, matrix=T(loc, rot, size))
        return self

    def cyl(self, r, h, loc=(0, 0, 0), rot=(0, 0, 0), seg=16, r2=None, caps=True):
        bmesh.ops.create_cone(self.bm, cap_ends=caps, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, matrix=T(loc, rot))
        return self

    def sphere(self, r, loc=(0, 0, 0), sub=1, scale=(1, 1, 1)):
        bmesh.ops.create_icosphere(self.bm, subdivisions=sub, radius=r, matrix=T(loc, (0, 0, 0), scale))
        return self

    def uvsphere(self, r, loc=(0, 0, 0), seg=16, rings=10, scale=(1, 1, 1)):
        bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=rings, radius=r, matrix=T(loc, (0, 0, 0), scale))
        return self

    def bar(self, p0, p1, r, seg=6, square=False):
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        L = d.length
        if L < 1e-6:
            return self
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        m = Matrix.Translation((p0 + p1) / 2) @ q.to_matrix().to_4x4()
        if square:
            bmesh.ops.create_cube(self.bm, size=1, matrix=m @ Matrix.Diagonal((2 * r, 2 * r, L, 1)))
        else:
            bmesh.ops.create_cone(self.bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=L, matrix=m)
        return self

    def poly(self, pts, z0, h):
        """Polygone 2D (x, y) extrudé de z0 à z0 + h."""
        vs = [self.bm.verts.new((x, y, z0)) for x, y in pts]
        f = self.bm.faces.new(vs)
        r = bmesh.ops.extrude_face_region(self.bm, geom=[f])
        top = [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]
        for v in top:
            v.co.z += h
        return self

    def gable(self, w, d, h, loc=(0, 0, 0), rz=0.0):
        """Toit à deux pans : largeur w (x), profondeur d (y), faîtage à h."""
        m = T(loc, (0, 0, rz))
        P = [(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (0, -d / 2, h), (-w / 2, d / 2, 0), (w / 2, d / 2, 0), (0, d / 2, h)]
        v = [self.bm.verts.new(m @ Vector(p)) for p in P]
        for f in ((0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)):
            self.bm.faces.new([v[i] for i in f])
        return self

    def pyramid(self, w, d, h, loc=(0, 0, 0)):
        m = T(loc)
        P = [(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0), (0, 0, h)]
        v = [self.bm.verts.new(m @ Vector(p)) for p in P]
        for f in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)):
            self.bm.faces.new([v[i] for i in f])
        return self

    def build(self, name, mat, parent=None, smooth=False, loc=(0, 0, 0), uv=False):
        if not self.bm.verts:
            return None
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(name, me)
        scene.collection.objects.link(o)
        o.data.materials.append(mat)
        for p in o.data.polygons:
            p.use_smooth = smooth
        o.location = loc
        if parent:
            o.parent = parent
        return o


def plane(name, w, h, mat, loc, rot, parent=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    o = bpy.context.active_object
    o.name = name
    o.scale = (w, h, 1)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.location = loc
    o.rotation_euler = rot
    o.data.materials.append(mat)
    if parent:
        o.parent = parent
    return o


def noisy_ring(cx, cy, r, k, n=48, sq=0.78, seed=0.0):
    pts = []
    for j in range(n):
        a = 2 * math.pi * j / n
        rr = r * k * (1 + 0.11 * math.sin(a * 3 + seed + k * 2) + 0.06 * math.cos(a * 5 - seed * 1.7))
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * sq))
    return pts


def export(path, uv=True):
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_apply=True,
        export_yup=True,
        export_texcoords=uv,
        export_normals=True,
        export_materials='EXPORT',
    )
