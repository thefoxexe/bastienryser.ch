"""
Drone type « Mavic 3 Pro » modélisé en script Blender (bpy), sans logo ni marque.
Unités : 1 = 100 mm. Nez vers +Y, haut vers +Z (export glTF : nez vers -Z, haut vers +Y).

    python tools/blender/mavic.py <sortie.glb> [rendu.png]
"""
import math
import sys

import bpy  # noqa: I001 — bpy doit être importé avant bmesh
import bmesh
from mathutils import Matrix, Vector

OUT = sys.argv[-2] if sys.argv[-1].endswith('.png') else sys.argv[-1]
RENDER = sys.argv[-1] if sys.argv[-1].endswith('.png') else None

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---------------------------------------------------------------- matériaux
def material(name, color, rough=0.5, metal=0.0, emit=None, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat:
        b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = 4.0
    return m


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


M = {
    'body': material('Coque', srgb('#4a4d51'), 0.4, coat=0.2),
    'battery': material('Batterie', srgb('#393c40'), 0.5),
    'dark': material('Mat', srgb('#26282b'), 0.6),
    'motor': material('Moteur', srgb('#2e3033'), 0.35, 0.5),
    'prop': material('Hélice', srgb('#303236'), 0.45),
    'glass': material('Verre', srgb('#07080a'), 0.04, coat=1.0),
    'lens': material('Optique', srgb('#0d1a2e'), 0.02, 0.2, coat=1.0),
    'rim': material('Bague', srgb('#9a9ea4'), 0.28, 1.0),
    'red': material('LED rouge', srgb('#ff2a1a'), 0.3, emit=srgb('#ff2a1a')),
    'green': material('LED verte', srgb('#2aff6a'), 0.3, emit=srgb('#2aff6a')),
    'grille': material('Grille', srgb('#1b1c1e'), 0.8),
}


def obj(name, mesh, mat, parent=None, smooth=True):
    o = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(o)
    o.data.materials.append(mat)
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    if parent:
        o.parent = parent
    return o


def empty(name, loc, parent=None):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    scene.collection.objects.link(e)
    if parent:
        e.parent = parent
    return e


# ---------------------------------------------------------------- outils de maillage
def superellipse(a, b, n=3.2, N=40):
    pts = []
    for i in range(N):
        t = 2 * math.pi * i / N
        c, s = math.cos(t), math.sin(t)
        pts.append((a * math.copysign(abs(c) ** (2 / n), c), b * math.copysign(abs(s) ** (2 / n), s)))
    return pts


def loft(rings, name, cap=True):
    """rings : liste de listes de Vector (même nombre de points)."""
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in r] for r in rings]
    N = len(rings[0])
    for k in range(len(rings) - 1):
        for i in range(N):
            j = (i + 1) % N
            bm.faces.new((vs[k][i], vs[k][j], vs[k + 1][j], vs[k + 1][i]))
    if cap:
        for r, flip in ((vs[0], True), (vs[-1], False)):
            c = bm.verts.new(sum((v.co for v in r), Vector()) / len(r))
            for i in range(N):
                j = (i + 1) % N
                f = (r[i], r[j], c) if not flip else (r[j], r[i], c)
                bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me


def loft_y(sections, name, n=3.2, N=48):
    """Sections le long de Y : (y, largeur, hauteur, z centre[, n])."""
    rings = []
    for s in sections:
        y, w, h, zc = s[:4]
        nn = s[4] if len(s) > 4 else n
        rings.append([Vector((x, y, zc + z)) for x, z in superellipse(w / 2, h / 2, nn, N)])
    return loft(rings, name)


def loft_path(p0, p1, sections, name, n=3.0, N=24, up=Vector((0, 0, 1))):
    """Sections le long du segment p0→p1 : (t, largeur, hauteur)."""
    p0, p1 = Vector(p0), Vector(p1)
    d = (p1 - p0).normalized()
    u = d.cross(up).normalized()
    v = u.cross(d).normalized()
    rings = []
    for t, w, h in sections:
        c = p0.lerp(p1, t)
        rings.append([c + u * x + v * z for x, z in superellipse(w / 2, h / 2, n, N)])
    return loft(rings, name)


def cylinder(name, r, h, mat, loc, rot=(0, 0, 0), parent=None, seg=40, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r2 if r2 is not None else r, depth=h)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = obj(name, me, mat, parent)
    o.location = loc
    o.rotation_euler = rot
    bev = o.modifiers.new('bev', 'BEVEL')
    bev.width = min(r, h) * 0.12
    bev.segments = 2
    bev.limit_method = 'ANGLE'
    o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    return o


def rbox(name, size, mat, loc, parent=None, bevel=0.03, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = obj(name, me, mat, parent)
    o.location = loc
    o.rotation_euler = rot
    b = o.modifiers.new('bev', 'BEVEL')
    b.width = bevel
    b.segments = 3
    o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    return o


# ---------------------------------------------------------------- drone
root = empty('Drone', (0, 0, 0))

# Fuselage : sections (y, largeur, hauteur, z)
body = obj('Fuselage', loft_y([
    (-1.16, 0.24, 0.14, 0.04, 2.6),
    (-1.12, 0.56, 0.36, 0.03, 3.0),
    (-1.02, 0.80, 0.50, 0.02, 3.6),
    (-0.80, 0.94, 0.58, 0.01, 4.0),
    (-0.40, 1.00, 0.60, 0.00, 4.2),
    (0.10, 1.00, 0.60, 0.00, 4.2),
    (0.50, 0.94, 0.54, -0.02, 4.0),
    (0.80, 0.84, 0.46, -0.04, 3.8),
    (1.00, 0.72, 0.38, -0.06, 3.4),
    (1.12, 0.56, 0.28, -0.07, 3.0),
    (1.18, 0.30, 0.14, -0.07, 2.6),
], 'Fuselage'), M['body'], root)
sub = body.modifiers.new('sub', 'SUBSURF')
sub.levels = 1
sub.render_levels = 1

# Batterie sur le dessus (coque arrière avec stries de préhension)
bat = obj('Batterie', loft_y([
    (-1.10, 0.44, 0.08, 0.26, 2.6),
    (-1.04, 0.82, 0.13, 0.275),
    (-0.80, 0.95, 0.15, 0.29),
    (-0.20, 0.99, 0.15, 0.295),
    (0.30, 0.97, 0.13, 0.29),
    (0.42, 0.84, 0.08, 0.28, 2.6),
], 'Batterie', n=4), M['battery'], root)
for k in range(5):
    rbox(f'Strie{k}', (0.9, 0.022, 0.012), M['dark'], (0, -0.62 + k * 0.07, 0.371), root, 0.005)
# Boutons de verrouillage de la batterie
for s in (-1, 1):
    rbox(f'Clip{s}', (0.04, 0.26, 0.1), M['dark'], (s * 0.5, -0.35, 0.26), root, 0.015)

# Ventilation sous le nez
for k in range(6):
    rbox(f'Grille{k}', (0.5, 0.03, 0.02), M['grille'], (0, 0.55 + k * 0.06, -0.335), root, 0.008)

# ---------------------------------------------------------------- bras, moteurs, pieds
MOTORS = {
    'FL': Vector((-1.48, 1.02, 0.16)),
    'FR': Vector((1.48, 1.02, 0.16)),
    'RL': Vector((-1.34, -1.28, 0.02)),
    'RR': Vector((1.34, -1.28, 0.02)),
}
for key, m in MOTORS.items():
    front = key[0] == 'F'
    sx = math.copysign(1, m.x)
    start = Vector((sx * 0.40, 0.52, 0.16)) if front else Vector((sx * 0.38, -0.58, -0.16))
    end = m - Vector((0, 0, 0.06))
    arm = obj(f'Bras_{key}', loft_path(start, end, [
        (0.0, 0.26, 0.20),
        (0.15, 0.22, 0.17),
        (0.6, 0.15, 0.12),
        (0.92, 0.16, 0.12),
        (1.0, 0.26, 0.15),
    ], f'Bras_{key}', n=3.4), M['body'], root)
    # Moteur : base, cloche, chapeau
    cylinder(f'Base_{key}', 0.17, 0.08, M['body'], m + Vector((0, 0, 0.0)), parent=root)
    cylinder(f'Cloche_{key}', 0.16, 0.16, M['motor'], m + Vector((0, 0, 0.12)), parent=root, r2=0.14)
    cylinder(f'Axe_{key}', 0.05, 0.06, M['rim'], m + Vector((0, 0, 0.22)), parent=root)
    # Pied (les antennes sont dans les pieds avant)
    if front:
        leg = obj(f'Pied_{key}', loft_path(m + Vector((0, 0.02, -0.04)), m + Vector((0, 0.06, -0.52)), [
            (0.0, 0.16, 0.12), (0.5, 0.10, 0.08), (1.0, 0.07, 0.06)], f'Pied_{key}', up=Vector((0, 1, 0))), M['body'], root)
        rbox(f'Patin_{key}', (0.1, 0.14, 0.04), M['dark'], m + Vector((0, 0.06, -0.54)), root, 0.015)
        rbox(f'LED_{key}', (0.08, 0.02, 0.05), M['red'], m + Vector((0, 0.17, -0.06)), root, 0.01)
    else:
        rbox(f'Patin_{key}', (0.12, 0.2, 0.05), M['dark'], m + Vector((0, 0.05, -0.12)), root, 0.02)
        rbox(f'LED_{key}', (0.06, 0.02, 0.04), M['green'], m + Vector((0, -0.18, -0.03)), root, 0.01)

# ---------------------------------------------------------------- hélices (2 pales vrillées)
def blade(name, direction):
    rings = []
    for k in range(14):
        t = k / 13
        r = 0.1 + t * 1.08
        chord = 0.08 + 0.2 * math.sin(min(1, t * 1.6) * math.pi / 2) * (1 - 0.5 * t ** 1.8)
        thick = 0.022 * (1 - 0.6 * t)
        pitch = math.radians(24 - 15 * t) * direction
        sweep = 0.05 * t * t
        ring = []
        for x, z in superellipse(chord / 2, thick / 2, 2.0, 14):
            cx = x * math.cos(pitch) - z * math.sin(pitch)
            cz = x * math.sin(pitch) + z * math.cos(pitch)
            ring.append(Vector((r, -cx * direction - sweep, cz)))
        rings.append(ring)
    return loft(rings, name)


for key, m in MOTORS.items():
    d = 1 if key in ('FL', 'RR') else -1
    hub = empty(f'Helice_{key}', m + Vector((0, 0, 0.26)), root)
    for b in range(2):
        o = obj(f'Pale_{key}_{b}', blade(f'Pale_{key}_{b}', d), M['prop'], hub)
        o.rotation_euler = (0, 0, b * math.pi)
    cylinder(f'Moyeu_{key}', 0.07, 0.05, M['prop'], (0, 0, 0), parent=hub)

# ---------------------------------------------------------------- nacelle triple caméra
yaw = empty('Nacelle', (0, 1.02, -0.30), root)
cylinder('Moteur_lacet', 0.12, 0.1, M['dark'], (0, 0, 0), parent=yaw)
rbox('Bras_roulis', (0.06, 0.16, 0.34), M['dark'], (-0.31, 0.12, -0.17), yaw, 0.02)
rbox('Bras_haut', (0.32, 0.16, 0.06), M['dark'], (-0.17, 0.06, -0.03), yaw, 0.02)
cylinder('Moteur_roulis', 0.08, 0.06, M['dark'], (-0.31, 0.14, -0.30), (0, math.pi / 2, 0), parent=yaw)
pitch = empty('Camera', (0, 0.16, -0.30), yaw)
head = obj('Tete', loft_y([
    (-0.20, 0.30, 0.26, 0, 2.6),
    (-0.17, 0.50, 0.42, 0),
    (0.12, 0.52, 0.44, 0),
    (0.18, 0.48, 0.40, 0, 3.0),
    (0.20, 0.40, 0.32, 0, 2.6),
], 'Tete', n=4.0), M['body'], pitch)
face = rbox('Facade', (0.44, 0.02, 0.36), M['grille'], (0, 0.195, 0), pitch, 0.04)


def lens(name, r, x, z, square=False):
    rim = cylinder(f'{name}_bague', r + 0.025, 0.06, M['dark'], (x, 0.205, z), (math.pi / 2, 0, 0), parent=pitch, seg=48)
    cylinder(f'{name}_liseré', r + 0.008, 0.012, M['rim'], (x, 0.236, z), (math.pi / 2, 0, 0), parent=pitch, seg=48)
    cylinder(f'{name}_verre', r, 0.012, M['lens'], (x, 0.238, z), (math.pi / 2, 0, 0), parent=pitch, seg=48)


lens('Principale', 0.105, 0.07, 0.0)
lens('Tele70', 0.05, -0.14, 0.085)
lens('Tele166', 0.045, -0.14, -0.09)

# ---------------------------------------------------------------- capteurs de vision
def sensor(name, loc, rot, r=0.055):
    cylinder(f'{name}_cadre', r + 0.018, 0.03, M['dark'], loc, rot, parent=root, seg=32)
    o = cylinder(f'{name}_verre', r, 0.035, M['glass'], loc, rot, parent=root, seg=32)
    return o


bande = obj('Bandeau', loft_y([
    (0.90, 0.86, 0.10, 0.05, 4.0),
    (1.00, 0.76, 0.12, 0.035, 4.0),
    (1.10, 0.62, 0.12, 0.01, 3.6),
    (1.17, 0.44, 0.10, -0.01, 3.0),
    (1.205, 0.22, 0.05, -0.02, 2.6),
], 'Bandeau', n=4.0), M['glass'], root)
for s in (-1, 1):
    sensor(f'Avant{s}', (s * 0.2, 1.1, 0.03), (math.radians(-80), 0, math.radians(s * 25)), 0.05)
    sensor(f'Arriere{s}', (s * 0.16, -1.13, 0.06), (math.radians(80), 0, 0), 0.045)
    sensor(f'Cote{s}', (s * 0.49, 0.25, 0.04), (0, math.pi / 2, 0), 0.04)
    sensor(f'Dessous{s}', (s * 0.16, -0.25, -0.33), (0, 0, 0), 0.045)
sensor('Dessus', (0, 0.62, 0.30), (math.radians(-12), 0, 0), 0.04)
rbox('Feu_arriere', (0.16, 0.02, 0.04), M['green'], (0, -1.165, -0.08), root, 0.01)

# ---------------------------------------------------------------- export
for o in scene.objects:
    if o.type == 'MESH':
        o.data.validate()

bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format='GLB',
    export_apply=True,
    export_yup=True,
    export_texcoords=False,
    export_normals=True,
    export_materials='EXPORT',
)
print('GLB OK', OUT)

# ---------------------------------------------------------------- rendu de contrôle
if RENDER:
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
    scene.collection.objects.link(cam)
    cam.data.lens = 60
    cam.location = (float(sys.argv[-3]) if len(sys.argv) > 3 and sys.argv[-3].lstrip('-').replace('.', '').isdigit() else -3.2, 5.4, 2.0)
    d = Vector((0, 0.1, -0.05)) - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam
    for loc, e, size in (((3, 3, 5), 900, 4), ((-4, 1, 3), 400, 5), ((0, -4, 2), 300, 3)):
        l = bpy.data.objects.new('L', bpy.data.lights.new('L', 'AREA'))
        l.data.energy = e
        l.data.size = size
        l.location = loc
        l.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        scene.collection.objects.link(l)
    world = bpy.data.worlds.new('W')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.86, 0.87, 0.88, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
    scene.world = world
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 48
    scene.render.resolution_x = 1400
    scene.render.resolution_y = 900
    scene.render.filepath = RENDER
    bpy.ops.render.render(write_still=True)
    print('RENDER OK', RENDER)
