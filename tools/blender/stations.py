"""
Les maquettes des étapes du jeu + la végétation, modélisées en script Blender.
Chaque étape est un nœud « Station_i » (posé au sol à z = 0, devant tourné vers -Y = vers la route).
Nœuds animés (lus par src/scripts/game/stations.ts) :
  Station_0  Repere
  Station_1  Route (s'allonge), Lampe
  Station_2  Alidade (pivote), Visee, Piquet_0..5
  Station_3  Vol (point d'attache du drone), Couvercle
  Station_4  Fleche (pivote), Chariot
  Station_5  Jet
  Station_6  Ecran_0..2 (reçoivent les logos), Totem_0..2
  Station_7  Voussoir_00..   (dans l'ordre de construction)
Végétation : Sapin, Feuillu, Vigne (utilisés en instances).

    python tools/blender/stations.py public/models/stations.glb
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import kit  # noqa: E402
from kit import Builder, empty, material, noisy_ring, plane  # noqa: E402

OUT = sys.argv[-1]
kit.reset()

MAT = {
    'white': material('Maquette', '#f7f6f2', 0.9),
    'cream': material('Carton', '#e8e4d8', 0.95),
    'path': material('Chemin', '#d9d6ce', 1.0),
    'stone': material('Pierre', '#dcd6c8', 0.95),
    'roof': material('Toiture', '#c9c3b6', 0.85),
    'balsa': material('Balsa', '#dcc59a', 0.9),
    'wood': material('Bois', '#b48a58', 0.75),
    'ink': material('Encre', '#1d1d1c', 0.6),
    'blue': material('Bleu', '#1f4fd8', 0.45),
    'steel': material('Acier', '#a3a8ae', 0.35, 0.8),
    'glass': material('Vitrage', '#a8bdd8', 0.12, 0.3),
    'water': material('Eau', '#6fa6dc', 0.15),
    'green': material('Vert', '#9fae8e', 0.95),
    'dgreen': material('Vert sombre', '#7f8f76', 0.95),
    'concrete': material('Béton', '#cfcbc2', 0.95),
    'asphalt': material('Enrobé', '#3a3a3a', 0.9),
    'red': material('Rouge', '#e2412b', 0.5),
    'yellow': material('Jaune', '#f2c230', 0.5),
    'screen': material('Écran', '#0f1730', 0.3, emit='#16285a'),
    'logo': material('Logo', '#ffffff', 0.6),
    'paper': material('Papier', '#ffffff', 1.0),
    'laser': material('Laser', '#ff2a1a', 0.3, emit='#ff2a1a'),
    'foam': material('Mousse', '#2a2b2d', 1.0),
}


def plinth(root, r=6.6):
    """Parcelle posée à fleur de terrain (pas de socle) + allée jusqu'à la route, devant (-Y)."""
    pts = noisy_ring(0, 0, r, 1.0, 72, 0.92, r)
    Builder().poly(pts, 0.0, 0.04).build('Parcelle', MAT['cream'], root)
    Builder().poly([(x * 0.985, y * 0.985) for (x, y) in pts], 0.04, 0.008).build('Parcelle_dessus', MAT['white'], root)
    # Allée : du bord de la parcelle jusqu'au bord de la route (route à 8.2 du centre, demi-largeur 1.05)
    y0, y1 = -r * 0.85, -(8.2 - 0.9)
    Builder().box((1.3, y0 - y1, 0.03), (0, (y0 + y1) / 2, 0.02)).build('Allee', MAT['path'], root)


def house(b, roof, x, y, w, d, h, rz):
    b.box((w, d, h), (x, y, h / 2), (0, 0, rz))
    roof.gable(w + 0.08, d + 0.08, h * 0.55, (x, y, h), rz)


# =============================================================== 0 · Sion
def station_sion():
    root = empty('Station_0')
    plinth(root, 6.9)
    layers = Builder()
    tint = Builder()
    for (cx, cy, r, n, seed) in ((-1.9, 0.9, 2.7, 7, 0.0), (1.7, 0.2, 2.3, 9, 1.7)):
        for i in range(n):
            k = 1 - i / n
            (tint if i % 2 else layers).poly(noisy_ring(cx, cy, r, k, 48, 0.78, seed), i * 0.26, 0.26)
    layers.build('Courbes', MAT['white'], root)
    tint.build('Courbes_b', MAT['cream'], root)
    # Valère : basilique, tour, enceinte
    v = Builder()
    v.box((1.1, 0.42, 0.42), (-1.9, 0.9, 1.82 + 0.21))
    v.box((0.28, 0.28, 0.9), (-1.45, 0.9, 1.82 + 0.45))
    for i in range(18):
        a = 2 * math.pi * i / 18
        v.box((0.32, 0.06, 0.18), (-1.9 + math.cos(a) * 0.95, 0.9 + math.sin(a) * 0.68, 1.82 + 0.09), (0, 0, a + math.pi / 2))
    v.build('Valere', MAT['stone'], root)
    vr = Builder()
    vr.gable(1.16, 0.48, 0.26, (-1.9, 0.9, 2.24))
    vr.pyramid(0.32, 0.32, 0.36, (-1.45, 0.9, 2.72))
    vr.build('Valere_toits', MAT['roof'], root)
    # Tourbillon : enceinte crénelée et donjon
    t = Builder()
    top = 9 * 0.26
    poly = [(1.7 + math.cos(a) * 0.95, 0.2 + math.sin(a) * 0.62) for a in [2 * math.pi * i / 10 for i in range(10)]]
    for i in range(10):
        p0, p1 = poly[i], poly[(i + 1) % 10]
        mx, my = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
        L = math.dist(p0, p1)
        a = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
        t.box((L, 0.08, 0.28), (mx, my, top + 0.14), (0, 0, a))
        for k in range(3):
            f = (k + 0.5) / 3
            t.box((0.07, 0.09, 0.08), (p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f, top + 0.32), (0, 0, a))
    t.box((0.42, 0.42, 0.85), (1.95, 0.35, top + 0.42))
    for dx in (-0.16, 0, 0.16):
        for dy in (-0.16, 0.16):
            t.box((0.08, 0.08, 0.1), (1.95 + dx, 0.35 + dy, top + 0.9))
    t.box((0.5, 0.3, 0.3), (1.45, 0.05, top + 0.15))
    t.build('Tourbillon', MAT['stone'], root)
    # Vieille ville au pied des collines
    h = Builder()
    roofs = Builder()
    import random
    rnd = random.Random(4)
    placed = 0
    for i in range(400):
        x = rnd.uniform(-6, 6)
        y = rnd.uniform(-6, -1.2)
        if math.hypot(x, y) > 6.1 or (abs(x) < 0.6 and y < -4):
            continue
        if any(math.hypot(x - cx, (y - cy) / 0.78) < r + 0.25 for cx, cy, r in ((-1.9, 0.9, 2.7), (1.7, 0.2, 2.3))):
            continue
        w, d = rnd.uniform(0.35, 0.6), rnd.uniform(0.35, 0.55)
        house(h, roofs, x, y, w, d, rnd.uniform(0.3, 0.75), rnd.choice((0, math.pi / 2)) + rnd.uniform(-0.08, 0.08))
        placed += 1
        if placed > 46:
            break
    h.build('Maisons', MAT['white'], root)
    roofs.build('Toits', MAT['roof'], root)
    # Rue principale, Rhône et pont
    Builder().box((0.7, 4.6, 0.02), (0, -2.6, 0.01)).build('Rue', MAT['cream'], root)
    w = Builder()
    xs = [-5.3 + i * 0.25 for i in range(43)]
    top = [(x, -4.25 + math.sin(x * 0.7) * 0.3 + 0.42) for x in xs]
    bot = [(x, -4.25 + math.sin(x * 0.7) * 0.3 - 0.42) for x in reversed(xs)]
    w.poly(top + bot, 0.0, 0.035)
    w.build('Rhone', MAT['water'], root)
    Builder().box((0.8, 1.5, 0.1), (0, -4.25, 0.14)).build('Pont_Rhone', MAT['white'], root)
    # Repère « je suis ici »
    rep = empty('Repere', (3.9, -2.6, 0), root)
    Builder().cyl(0.035, 2.2, (0, 0, 1.1), seg=8).build('Repere_mat', MAT['ink'], rep)
    Builder().uvsphere(0.24, (0, 0, 2.3), 20, 12).build('Repere_tete', MAT['blue'], rep, smooth=True)
    return root


# =============================================================== 1 · Apprentissage (bureau)
def station_dessin():
    root = empty('Station_1')
    plinth(root)
    # Parquet
    Builder().box((5.0, 4.0, 0.02), (-0.6, 1.2, 0.012)).build('Sol_bureau', MAT['balsa'], root)
    # Table à dessin
    tbl = empty('Table', (-1.9, 1.6, 0), root, (0, 0, 0.25))
    legs = Builder()
    for sx in (-1, 1):
        legs.bar((sx * 1.3, -0.5, 0), (sx * 1.3, 0.3, 1.9), 0.04)
        legs.bar((sx * 1.3, 0.5, 0), (sx * 1.3, -0.1, 1.9), 0.04)
        legs.bar((sx * 1.3, -0.6, 0.02), (sx * 1.3, 0.6, 0.02), 0.05)
    legs.bar((-1.3, 0, 0.6), (1.3, 0, 0.6), 0.03)
    legs.build('Table_pieds', MAT['steel'], tbl, smooth=True)
    board = empty('Plateau', (0, 0.1, 2.0), tbl, (-0.42, 0, 0))
    Builder().box((3.0, 2.0, 0.06)).build('Planche', MAT['white'], board)
    Builder().box((2.7, 1.7, 0.01), (0, 0, 0.035)).build('Feuille', MAT['paper'], board)
    pl = Builder()
    # Plan : profil en travers et axe
    for (x0, y0, x1, y1) in ((-1.1, -0.2, -0.55, 0.05), (-0.55, 0.05, 0.55, 0.05), (0.55, 0.05, 1.1, -0.2), (-1.1, -0.35, 1.1, -0.35), (0, -0.75, 0, 0.6)):
        pl.bar((x0, y0, 0.045), (x1, y1, 0.045), 0.008, 4, square=True)
    for i in range(7):
        pl.bar((-1.2 + i * 0.4, 0.55, 0.045), (-1.2 + i * 0.4, 0.75, 0.045), 0.005, 4, square=True)
    pl.box((0.5, 0.3, 0.004), (1.05, -0.62, 0.042))
    pl.build('Plan_traits', MAT['ink'], board)
    Builder().box((3.1, 0.07, 0.04), (0, -0.25, 0.06)).build('Regle', MAT['blue'], board)
    Builder().cyl(0.025, 0.7, (0.3, 0.3, 0.07), (0, math.pi / 2, 0.4), seg=6).build('Crayon', MAT['yellow'], board)
    esc = Builder()
    esc.cyl(0.07, 0.9, (-0.6, 0.45, 0.09), (0, math.pi / 2, 0), seg=3)
    esc.build('Escalimetre', MAT['white'], board)
    # Lampe articulée
    lamp = empty('Lampe', (1.3, 0.9, 2.2), tbl)
    la = Builder()
    la.cyl(0.08, 0.1, (0, 0, 0)).bar((0, 0, 0), (-0.2, -0.3, 0.8), 0.02).bar((-0.2, -0.3, 0.8), (-0.7, -0.7, 0.9), 0.02)
    la.build('Lampe_bras', MAT['ink'], lamp, smooth=True)
    Builder().cyl(0.22, 0.25, (-0.75, -0.75, 0.82), seg=20, r2=0.06).build('Lampe_abat', MAT['blue'], lamp, smooth=True)
    # Bureau + ordinateur (DAO)
    desk = empty('Bureau', (1.6, 2.0, 0), root, (0, 0, -0.3))
    d = Builder()
    d.box((2.4, 1.1, 0.06), (0, 0, 1.3))
    for sx in (-1, 1):
        d.box((0.06, 1.0, 1.27), (sx * 1.15, 0, 0.635))
    d.build('Bureau_plateau', MAT['white'], desk)
    mon = Builder()
    mon.box((1.5, 0.06, 0.88), (0, 0.25, 2.0)).box((0.08, 0.08, 0.4), (0, 0.32, 1.5)).box((0.4, 0.3, 0.03), (0, 0.32, 1.34))
    mon.box((0.9, 0.3, 0.03), (0, -0.2, 1.345)).box((0.1, 0.16, 0.03), (0.65, -0.2, 1.345))
    mon.build('Ecran_PC', MAT['ink'], desk)
    scr = Builder()
    scr.box((1.38, 0.01, 0.76), (0, 0.215, 2.0))
    scr.build('Ecran_PC_dalle', MAT['screen'], desk)
    cad = Builder()
    for (x0, z0, x1, z1) in ((-0.6, 1.8, -0.2, 2.0), (-0.2, 2.0, 0.3, 2.0), (0.3, 2.0, 0.6, 1.8), (-0.6, 1.75, 0.6, 1.75), (0.0, 1.65, 0.0, 2.3), (-0.55, 2.2, 0.55, 2.2)):
        cad.bar((x0, 0.205, z0), (x1, 0.205, z1), 0.008, 4, square=True)
    cad.build('Ecran_PC_dessin', MAT['blue'], desk)
    # Chaise
    ch = Builder()
    ch.cyl(0.04, 0.7, (0, -0.95, 0.4)).box((0.7, 0.65, 0.08), (0, -0.95, 0.8)).box((0.65, 0.08, 0.7), (0, -1.28, 1.2))
    for i in range(5):
        a = 2 * math.pi * i / 5
        ch.bar((0, -0.95, 0.06), (math.cos(a) * 0.4, -0.95 + math.sin(a) * 0.4, 0.04), 0.03)
    ch.build('Chaise', MAT['ink'], desk, smooth=False)
    Builder().cyl(0.09, 0.2, (-0.8, 0.0, 1.43), seg=16).build('Tasse', MAT['blue'], desk, smooth=True)
    # Route en coupe, extrudée depuis le profil (s'allonge à l'approche)
    route = empty('Route', (0.4, -1.4, 0), root, (0, 0, math.radians(-90)))
    layers = (
        ('Route_fondation', MAT['concrete'], [(-2.2, 0), (2.2, 0), (2.0, 0.35), (-2.0, 0.35)]),
        ('Route_grave', MAT['stone'], [(-1.9, 0.35), (1.9, 0.35), (1.8, 0.6), (-1.8, 0.6)]),
        ('Route_enrobe', MAT['asphalt'], [(-1.6, 0.6), (1.6, 0.6), (1.6, 0.72), (-1.6, 0.72)]),
    )
    for name, m, pts in layers:
        b = Builder()
        # profil dans le plan (x, z), extrudé le long de y (0 → 1, mis à l'échelle en jeu)
        vs = [b.bm.verts.new((x, 0, z)) for x, z in pts]
        f = b.bm.faces.new(vs)
        import bmesh
        r = bmesh.ops.extrude_face_region(b.bm, geom=[f])
        for e in r['geom']:
            if isinstance(e, bmesh.types.BMVert):
                e.co.y += 4.2
        b.build(name, m, route)
    curbs = Builder()
    for sx in (-1, 1):
        curbs.box((0.16, 4.2, 0.22), (sx * 1.68, 2.1, 0.75))
    for i in range(5):
        curbs.box((0.08, 0.45, 0.01), (0, 0.4 + i * 0.85, 0.725))
    curbs.build('Route_bordures', MAT['white'], route)
    return root


# =============================================================== 2 · Terrain (station totale)
def station_terrain():
    root = empty('Station_2')
    plinth(root)
    Builder().poly(noisy_ring(1.0, 1.2, 3.2, 1.0, 40, 0.8, 2.0), 0.0, 0.05).build('Terre', MAT['balsa'], root)
    # Trépied
    tri = empty('Trepied', (-2.4, -0.6, 0), root)
    legs = Builder()
    feet = Builder()
    for i in range(3):
        a = 2 * math.pi * i / 3 + 0.3
        foot = (math.cos(a) * 0.85, math.sin(a) * 0.85, 0)
        mid = (math.cos(a) * 0.45, math.sin(a) * 0.45, 0.95)
        legs.bar(foot, mid, 0.035, 6).bar(mid, (math.cos(a) * 0.1, math.sin(a) * 0.1, 1.75), 0.055, 6)
        feet.bar(foot, (foot[0], foot[1], 0.15), 0.02, 4).box((0.1, 0.1, 0.05), (mid[0], mid[1], mid[2]), (0, 0, a))
    legs.build('Trepied_pieds', MAT['wood'], tri, smooth=True)
    feet.build('Trepied_ferrures', MAT['steel'], tri)
    Builder().cyl(0.26, 0.08, (0, 0, 1.79), seg=24).cyl(0.2, 0.12, (0, 0, 1.88), seg=24).build('Embase', MAT['ink'], tri, smooth=True)
    # L'alidade vise le prisme (local +Y → prisme)
    ali = empty('Alidade', (0, 0, 1.94), tri, (0, 0, -math.atan2(5.0, 2.2)))
    a = Builder()
    a.cyl(0.22, 0.12, (0, 0, 0.06), seg=24)
    for sx in (-1, 1):
        a.box((0.08, 0.3, 0.55), (sx * 0.24, 0, 0.38))
    a.box((0.32, 0.08, 0.14), (0, 0, 0.72))  # poignée
    a.build('Alidade_corps', MAT['yellow'], ali, smooth=False)
    k = Builder()
    k.box((0.36, 0.1, 0.26), (0, -0.2, 0.25)).box((0.36, 0.1, 0.26), (0, 0.2, 0.25))
    k.build('Clavier', MAT['ink'], ali)
    lun = Builder()
    lun.cyl(0.11, 0.6, (0, 0, 0.42), (math.pi / 2, 0, 0), seg=20).cyl(0.13, 0.08, (0, 0.3, 0.42), (math.pi / 2, 0, 0), seg=20)
    lun.build('Lunette', MAT['ink'], ali, smooth=True)
    # Visée laser vers le prisme (en jeu : opacité pulsée)
    vis = Builder().bar((0, 0.36, 0.42), (0, math.hypot(5.0, 2.2) - 0.1, 0.46), 0.012, 6)
    vis.build('Visee', MAT['laser'], ali)
    # Canne à prisme + bipied
    pole = Builder()
    pole.cyl(0.03, 2.3, (2.6, 1.6, 1.15), seg=8)
    for i in range(2):
        aa = 0.8 + i * 1.4
        pole.bar((2.6, 1.6, 1.5), (2.6 + math.cos(aa) * 0.8, 1.6 + math.sin(aa) * 0.8, 0), 0.02)
    pole.build('Canne', MAT['white'], root, smooth=True)
    st = Builder()
    for i in range(5):
        st.cyl(0.032, 0.2, (2.6, 1.6, 0.2 + i * 0.45), seg=8)
    st.build('Canne_bandes', MAT['red'], root, smooth=True)
    pr = Builder()
    pr.cyl(0.16, 0.12, (2.6, 1.6, 2.4), (math.pi / 2, 0, 0), seg=20)
    pr.build('Prisme_cadre', MAT['yellow'], root, smooth=True)
    Builder().cyl(0.11, 0.13, (2.6, 1.58, 2.4), (math.pi / 2, 0, 0), seg=20).build('Prisme', MAT['glass'], root, smooth=True)
    # Piquets d'implantation, cordeau et rubalise
    pts = [(-0.4, 2.2), (1.6, 2.4), (1.8, 0.2), (-0.2, 0.0), (0.7, 3.4), (2.9, -0.6)]
    for i, (x, y) in enumerate(pts):
        pk = empty(f'Piquet_{i}', (x, y, 0), root)
        Builder().box((0.09, 0.09, 0.75), (0, 0, 0.37)).pyramid(0.09, 0.09, 0.08, (0, 0, 0.75)).build(f'Piquet_{i}_bois', MAT['balsa'], pk)
        Builder().box((0.1, 0.1, 0.12), (0, 0, 0.6)).build(f'Piquet_{i}_ruban', MAT['blue'], pk)
    c = Builder()
    for i in range(4):
        p0, p1 = pts[i], pts[(i + 1) % 4]
        c.bar((p0[0], p0[1], 0.45), (p1[0], p1[1], 0.45), 0.008, 4)
    c.build('Cordeau', MAT['ink'], root)
    # Coffre de l'instrument
    Builder().box((0.7, 0.4, 0.45), (-3.6, 1.2, 0.22)).box((0.3, 0.06, 0.06), (-3.6, 1.2, 0.48)).build('Coffre', MAT['yellow'], root)
    return root


# =============================================================== 3 · Drone (aire de décollage)
def station_drone():
    root = empty('Station_3')
    plinth(root)
    Builder().cyl(2.0, 0.06, (0.4, 0.4, 0.03), seg=64).build('Aire', MAT['blue'], root, smooth=True)
    hb = Builder()
    hb.box((0.18, 1.3, 0.02), (0.0, 0.4, 0.07)).box((0.18, 1.3, 0.02), (0.8, 0.4, 0.07)).box((0.8, 0.18, 0.02), (0.4, 0.4, 0.07))
    hb.cyl(1.75, 0.01, (0.4, 0.4, 0.062), seg=64)
    hb.build('Aire_H', MAT['white'], root)
    Builder().cyl(1.62, 0.015, (0.4, 0.4, 0.066), seg=64).build('Aire_fond', MAT['blue'], root)
    # Valise ouverte
    case = empty('Valise', (-3.0, -1.0, 0), root, (0, 0, 0.35))
    Builder().box((1.6, 1.1, 0.5), (0, 0, 0.25)).build('Valise_bas', MAT['ink'], case)
    Builder().box((1.5, 1.0, 0.1), (0, 0, 0.47)).build('Valise_mousse', MAT['foam'], case)
    lid = empty('Couvercle', (0, 0.55, 0.5), case, (math.radians(-100), 0, 0))
    Builder().box((1.6, 1.1, 0.3), (0, -0.55, 0.15)).build('Couvercle_coque', MAT['ink'], lid)
    rc = Builder()
    rc.box((0.6, 0.25, 0.08), (0.2, -0.1, 0.56)).cyl(0.03, 0.1, (0.05, -0.1, 0.63)).cyl(0.03, 0.1, (0.35, -0.1, 0.63))
    rc.build('Radiocommande', MAT['white'], case)
    Builder().box((0.36, 0.02, 0.24), (0.2, -0.22, 0.75), (math.radians(-20), 0, 0)).build('Radiocommande_ecran', MAT['screen'], case)
    bt = Builder()
    for i in range(3):
        bt.box((0.32, 0.18, 0.1), (-0.45, -0.25 + i * 0.22, 0.58))
    bt.build('Batteries', MAT['concrete'], case)
    # Petites montagnes à filmer
    m = Builder()
    for i, (x, y, r, h) in enumerate(((2.8, 2.6, 1.4, 2.6), (1.2, 3.6, 1.1, 1.9), (3.7, 0.9, 0.9, 1.5), (-1.2, 3.4, 1.0, 1.6))):
        m.cyl(r, h, (x, y, h / 2), seg=6, r2=0.0)
    m.build('Sommets', MAT['white'], root)
    sn = Builder()
    for (x, y, r, h) in ((2.8, 2.6, 1.4, 2.6), (1.2, 3.6, 1.1, 1.9)):
        sn.cyl(r * 0.33, h * 0.33, (x, y, h * 0.835 + 0.001), seg=6, r2=0.0)
    sn.build('Sommets_neige', MAT['paper'], root)
    empty('Vol', (0.4, 0.4, 3.6), root)
    # Mât de manche à air
    Builder().cyl(0.03, 2.4, (-3.6, 2.0, 1.2), seg=8).build('Mat', MAT['steel'], root, smooth=True)
    Builder().cyl(0.14, 0.7, (-3.6, 2.35, 2.3), (math.radians(90), 0, 0), seg=12, r2=0.06).build('Manche_a_air', MAT['red'], root, smooth=True)
    return root


# =============================================================== 4 · Chantier + grue à tour
def lattice(b, p0, p1, w, n, r=0.025):
    """Treillis à section carrée de p0 à p1 (verticale ou horizontale)."""
    from mathutils import Vector
    p0, p1 = Vector(p0), Vector(p1)
    d = (p1 - p0)
    L = d.length
    u = d.normalized()
    a = Vector((1, 0, 0)) if abs(u.x) < 0.9 else Vector((0, 1, 0))
    s = u.cross(a).normalized() * (w / 2)
    t = u.cross(s).normalized() * (w / 2)
    corners = [s + t, s - t, -s - t, -s + t]
    for c in corners:
        b.bar(p0 + c, p1 + c, r, 4, square=True)
    for k in range(n):
        q0 = p0 + u * (L * k / n)
        q1 = p0 + u * (L * (k + 1) / n)
        for i in range(4):
            c0, c1 = corners[i], corners[(i + 1) % 4]
            b.bar(q0 + c0, q1 + c1, r * 0.6, 4, square=True)
            b.bar(q1 + c0, q1 + c1, r * 0.6, 4, square=True)


def station_chantier():
    root = empty('Station_4')
    plinth(root)
    # Bâtiment en cours : dalles, poteaux, noyau, coffrages
    s = Builder()
    co = Builder()
    for i in range(4):
        z = i * 0.95
        s.box((3.4, 2.4, 0.14), (-1.3, 0.9, z + 0.07))
        if i < 3:
            for x in (-2.8, -1.8, -0.8, 0.2):
                for y in (-0.1, 1.9):
                    s.box((0.14, 0.14, 0.81), (x + 0.1, y, z + 0.55))
    s.box((0.8, 0.8, 3.3), (-2.4, 1.6, 1.65))  # noyau
    s.build('Batiment', MAT['concrete'], root)
    for x in (-2.8, -1.8, -0.8, 0.2):
        co.box((0.2, 0.2, 0.8), (x + 0.1, -0.1, 3.4))
    co.box((3.5, 0.06, 0.2), (-1.3, -0.33, 2.99))
    co.build('Coffrages', MAT['wood'], root)
    sc = Builder()
    for x in [-3.0 + i * 0.6 for i in range(7)]:
        sc.bar((x, -0.55, 0), (x, -0.55, 3.2), 0.02, 4)
    for z in (0.95, 1.9, 2.85):
        sc.bar((-3.0, -0.55, z), (0.6, -0.55, z), 0.02, 4)
        sc.box((3.6, 0.4, 0.03), (-1.2, -0.72, z))
    sc.build('Echafaudage', MAT['steel'], root)
    # Grue à tour
    crane = empty('Grue', (2.6, 1.8, 0), root)
    b = Builder()
    b.box((1.0, 1.0, 0.3), (0, 0, 0.15))
    lattice(b, (0, 0, 0.3), (0, 0, 6.2), 0.5, 12)
    b.build('Grue_mat', MAT['yellow'], crane)
    jib = empty('Fleche', (0, 0, 6.3), crane, (0, 0, 0.6))
    j = Builder()
    j.cyl(0.32, 0.2, (0, 0, 0), seg=16)
    lattice(j, (0.3, 0, 0.25), (6.2, 0, 0.25), 0.38, 14, 0.02)
    lattice(j, (-0.3, 0, 0.25), (-2.4, 0, 0.25), 0.36, 5, 0.02)
    j.bar((0, 0, 0.2), (0, 0, 1.4), 0.05, 4, square=True)
    j.bar((0, 0, 1.4), (4.0, 0, 0.45), 0.015)
    j.bar((0, 0, 1.4), (-2.2, 0, 0.45), 0.015)
    j.build('Fleche_treillis', MAT['yellow'], jib)
    cw = Builder()
    for i in range(3):
        cw.box((0.28, 0.5, 0.6), (-1.6 - i * 0.3, 0, 0.0))
    cw.build('Contrepoids', MAT['concrete'], jib)
    Builder().box((0.5, 0.45, 0.45), (0.35, 0.42, -0.05)).build('Cabine', MAT['white'], jib)
    Builder().box((0.4, 0.02, 0.3), (0.35, 0.645, 0.0)).build('Cabine_vitre', MAT['glass'], jib)
    tro = empty('Chariot', (3.8, 0, 0.0), jib)
    tr = Builder()
    tr.box((0.3, 0.3, 0.12), (0, 0, 0)).bar((0, 0, 0), (0, 0, -3.3), 0.01).box((0.12, 0.12, 0.18), (0, 0, -3.35))
    tr.build('Chariot_cable', MAT['ink'], tro)
    Builder().box((0.9, 0.5, 0.25), (0, 0, -3.6)).build('Charge', MAT['wood'], tro)
    # Bungalows de chantier, barrières, tas de matériaux
    bg = Builder()
    bg.box((1.6, 0.7, 0.6), (1.5, -3.0, 0.3)).box((1.6, 0.7, 0.6), (1.5, -3.0, 0.9))
    bg.build('Bungalows', MAT['white'], root)
    Builder().box((1.6, 0.02, 0.25), (1.5, -3.36, 0.35)).box((1.6, 0.02, 0.25), (1.5, -3.36, 0.95)).build('Bungalows_vitres', MAT['glass'], root)
    f = Builder()
    for i in range(16):
        a = math.radians(-160 + i * 9)
        x, y = math.cos(a) * 5.6, math.sin(a) * 5.6 + 0.4
        f.box((0.04, 0.04, 0.6), (x, y, 0.3))
        f.box((0.62, 0.015, 0.45), (x, y, 0.32), (0, 0, a + math.pi / 2))
    f.build('Barrieres', MAT['steel'], root)
    pile = Builder()
    for i in range(4):
        for k in range(3 - i // 2):
            pile.cyl(0.07, 1.6, (-3.6 + k * 0.16, -1.6, 0.07 + i * 0.13), (0, math.pi / 2, 0.8), seg=8)
    pile.build('Tas_tubes', MAT['concrete'], root)
    return root


# =============================================================== 5 · HEPIA, Genève
def station_hepia():
    root = empty('Station_5')
    plinth(root)
    b = Builder()
    b.box((6.0, 2.4, 0.5), (0.4, 1.0, 0.25))       # socle vitré (rez)
    b.box((6.2, 2.6, 1.9), (0.4, 1.0, 1.45))       # étages
    b.box((6.4, 2.8, 0.12), (0.4, 1.0, 2.46))      # acrotère
    b.box((2.2, 2.2, 3.4), (-2.6, -0.6, 1.7))      # aile
    b.box((2.4, 2.4, 0.12), (-2.6, -0.6, 3.46))
    b.build('HEPIA_volumes', MAT['white'], root)
    g = Builder()
    g.box((5.9, 2.42, 0.42), (0.4, 1.0, 0.25))
    g.box((2.22, 2.0, 0.42), (-2.6, -0.6, 0.25))
    g.build('HEPIA_rez_vitre', MAT['glass'], root)
    fins = Builder()
    for i in range(30):
        x = -2.6 + i * 0.205
        fins.box((0.05, 0.16, 1.85), (x + 0.4 - 0.2, -0.38, 1.45))
    for i in range(9):
        y = -1.6 + i * 0.24
        fins.box((0.16, 0.05, 3.2), (-1.42, y + 0.1, 1.8))
    fins.build('HEPIA_brise_soleil', MAT['cream'], root)
    win = Builder()
    for f in range(3):
        win.box((6.0, 0.02, 0.42), (0.4, -0.31, 0.8 + f * 0.6))
    win.build('HEPIA_vitres', MAT['glass'], root)
    tech = Builder()
    tech.box((0.8, 0.6, 0.35), (1.6, 1.4, 2.7)).box((0.5, 0.5, 0.3), (-0.4, 1.6, 2.67))
    tech.build('HEPIA_technique', MAT['concrete'], root)
    Builder().box((1.6, 0.8, 0.06), (1.2, -0.75, 0.62)).build('Marquise', MAT['ink'], root)
    # Parvis, vélos, bancs
    Builder().box((4.0, 2.0, 0.02), (1.0, -2.2, 0.01)).build('Parvis', MAT['stone'], root)
    v = Builder()
    for i in range(6):
        v.cyl(0.16, 0.02, (2.6 + i * 0.28, -2.6, 0.2), (0, math.pi / 2, 0), seg=12)
    v.build('Velos', MAT['ink'], root)
    # Le Léman et son jet d'eau
    Builder().poly(noisy_ring(-2.4, -3.6, 2.2, 1.0, 36, 0.6, 1.0), 0.0, 0.04).build('Leman', MAT['water'], root)
    jet = empty('Jet', (-2.7, -3.7, 0.04), root)
    Builder().cyl(0.09, 3.6, (0, 0, 1.8), seg=12, r2=0.02).build('Jet_eau', MAT['paper'], jet, smooth=True)
    Builder().sphere(0.35, (0.15, 0, 3.4), 1, (1, 0.8, 0.9)).build('Jet_panache', MAT['paper'], jet, smooth=True)
    return root


# =============================================================== 6 · Projets (totems)
def station_projets():
    root = empty('Station_6')
    plinth(root)
    Builder().cyl(4.2, 0.12, (0, 0.6, 0.06), seg=64).build('Estrade', MAT['white'], root, smooth=True)
    for i in range(3):
        x = -2.9 + i * 2.9
        y = 0.6 + abs(i - 1) * 0.7
        tot = empty(f'Totem_{i}', (x, y, 0.12), root, (0, 0, (i - 1) * -0.3))
        t = Builder()
        t.box((2.0, 0.24, 2.6), (0, 0, 1.6)).box((0.9, 0.6, 0.3), (0, 0, 0.15)).box((0.3, 0.2, 0.4), (0, 0, 0.45))
        t.build(f'Totem_{i}_corps', MAT['ink'], tot)
        plane(f'Ecran_{i}', 1.7, 1.7, MAT['logo'], (0, -0.125, 1.75), (math.pi / 2, 0, 0), tot)
        Builder().box((2.0, 0.26, 0.08), (0, 0, 0.36)).build(f'Totem_{i}_led', MAT['blue'], tot)
    # Table avec ordinateur portable et plante
    d = Builder()
    d.box((1.8, 0.8, 0.05), (0.0, -2.6, 1.0)).box((0.05, 0.05, 0.98), (-0.85, -2.95, 0.49)).box((0.05, 0.05, 0.98), (0.85, -2.95, 0.49))
    d.box((0.05, 0.05, 0.98), (-0.85, -2.25, 0.49)).box((0.05, 0.05, 0.98), (0.85, -2.25, 0.49))
    d.build('Table_projets', MAT['white'], root)
    lp = Builder()
    lp.box((0.7, 0.45, 0.03), (0.1, -2.6, 1.04)).box((0.7, 0.03, 0.45), (0.1, -2.38, 1.27), (math.radians(-12), 0, 0))
    lp.build('Portable', MAT['steel'], root)
    Builder().box((0.64, 0.01, 0.38), (0.1, -2.4, 1.27), (math.radians(-12), 0, 0)).build('Portable_ecran', MAT['screen'], root)
    Builder().cyl(0.14, 0.24, (-0.6, -2.6, 1.15), seg=12, r2=0.11).build('Pot', MAT['cream'], root, smooth=True)
    pl = Builder()
    for k in range(6):
        a = k * 1.05
        pl.sphere(0.14, (-0.6 + math.cos(a) * 0.1, -2.6 + math.sin(a) * 0.1, 1.38 + (k % 2) * 0.1), 1)
    pl.build('Plante', MAT['green'], root)
    return root


# =============================================================== 7 · Pont (encorbellement)
def station_pont():
    root = empty('Station_7')
    plinth(root, 6.9)
    v = Builder()
    v.poly([(-6.6, -1.8), (-4.2, -1.8), (-4.2, 1.8), (-6.6, 1.8)], 0, 2.2)
    v.poly([(4.2, -1.8), (6.6, -1.8), (6.6, 1.8), (4.2, 1.8)], 0, 2.2)
    v.build('Rives', MAT['cream'], root)
    sl = Builder()
    for sx in (-1, 1):
        for i in range(5):
            x0 = sx * (4.2 - i * 0.5)
            sl.box((0.5, 3.6, 2.2 - i * 0.42), (x0 - sx * 0.25, 0, (2.2 - i * 0.42) / 2))
    sl.build('Talus', MAT['stone'], root)
    Builder().box((5.8, 2.6, 0.05), (0, 0, 0.03)).build('Riviere', MAT['water'], root)
    p = Builder()
    for sx in (-1, 1):
        p.box((0.5, 1.2, 2.25), (sx * 1.7, 0, 1.125)).box((0.9, 1.5, 0.25), (sx * 1.7, 0, 2.38))
    p.build('Piles', MAT['concrete'], root)
    # Voussoirs : depuis chaque pile, de part et d'autre, jusqu'au clavage
    xs = []
    seg = 0.42
    for sx in (-1, 1):
        for k in range(6):
            for side in (-1, 1):
                inner = side == -sx
                if inner and k >= 4:
                    continue
                x = sx * 1.7 + side * (seg / 2 + k * seg)
                xs.append((k, abs(x), x))
    xs.sort(key=lambda t: (t[0], t[1]))
    idx = 0
    seen = set()
    for k, _, x in xs:
        key = round(x, 3)
        if key in seen:
            continue
        seen.add(key)
        vo = empty(f'Voussoir_{idx:02d}', (x, 0, 2.62), root)
        h = 0.5 - 0.22 * min(1, abs(abs(x) - 1.7) / 1.7)
        Builder().box((seg - 0.02, 1.7, 0.12), (0, 0, 0.0)).box((seg - 0.02, 0.9, h), (0, 0, -h / 2)).build(f'Voussoir_{idx:02d}_m', MAT['white'], vo)
        Builder().box((seg - 0.02, 0.04, 0.16), (0, -0.83, 0.14)).box((seg - 0.02, 0.04, 0.16), (0, 0.83, 0.14)).build(f'Voussoir_{idx:02d}_gc', MAT['ink'], vo)
        idx += 1
    # Culées et clavage central
    Builder().box((0.6, 1.7, 0.4), (-4.2, 0, 2.4)).box((0.6, 1.7, 0.4), (4.2, 0, 2.4)).build('Culees', MAT['concrete'], root)
    return root


# =============================================================== végétation (instances)
def vegetation():
    root = empty('Vegetation', (0, 0, -50))
    sap = empty('Sapin', (0, 0, 0), root)
    Builder().cyl(0.08, 0.5, (0, 0, 0.25), seg=6).build('Sapin_tronc', MAT['wood'], sap)
    s = Builder()
    for i, (r, z) in enumerate(((0.75, 0.4), (0.6, 0.95), (0.42, 1.45))):
        s.cyl(r, 0.9, (0, 0, z + 0.45), seg=7, r2=0.0)
    s.build('Sapin_feuillage', MAT['dgreen'], sap)
    feu = empty('Feuillu', (0, 0, 0), root)
    Builder().cyl(0.06, 0.8, (0, 0, 0.4), seg=6).build('Feuillu_tronc', MAT['wood'], feu)
    f = Builder()
    for (x, y, z, r) in ((0, 0, 1.15, 0.5), (0.28, 0.1, 0.95, 0.36), (-0.25, -0.12, 1.0, 0.38), (0.05, -0.22, 1.42, 0.32)):
        f.sphere(r, (x, y, z), 1)
    f.build('Feuillu_feuillage', MAT['green'], feu)
    vig = empty('Vigne', (0, 0, 0), root)
    Builder().box((0.05, 0.05, 0.45), (0, -0.7, 0.22)).box((0.05, 0.05, 0.45), (0, 0.7, 0.22)).build('Vigne_echalas', MAT['wood'], vig)
    vv = Builder()
    for k in range(5):
        vv.sphere(0.15, (0, -0.6 + k * 0.3, 0.3), 1, (0.8, 1.4, 1.0))
    vv.build('Vigne_ceps', MAT['green'], vig)


for fn in (station_sion, station_dessin, station_terrain, station_drone, station_chantier, station_hepia, station_projets, station_pont):
    fn()
vegetation()

import bpy  # noqa: E402
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        o.data.validate()
kit.export(OUT, uv=True)
print('GLB OK', OUT)
