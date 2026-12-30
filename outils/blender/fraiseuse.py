# Fraiseuse universelle H. Ernault-Somua Z1C -> public/modeles/fraiseuse.glb
# blender -b -t 2 -P outils/blender/fraiseuse.py
# All coordinates below are glTF world coordinates (x right, y up, z towards the operator), metres.
# g2b() converts to Blender (z up). Every node keeps identity rotation at rest.
import time; T0_ = time.time()
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'modeles', 'fraiseuse.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
pi, cos, sin = math.pi, math.cos, math.sin

# ---------------------------------------------------------------- materials
MATS = {  # linear rgb, metallic, roughness
    'peinture':   ((0.092, 0.178, 0.078), 0.0, 0.40),
    'peinture_2': ((0.056, 0.112, 0.050), 0.0, 0.50),
    'acier':      ((0.60, 0.60, 0.59), 1.0, 0.28),
    'acier_brut': ((0.50, 0.50, 0.49), 1.0, 0.42),
    'fonte':      ((0.20, 0.195, 0.185), 0.85, 0.42),
    'noir':       ((0.012, 0.012, 0.013), 0.0, 0.38),
    'laiton':     ((0.72, 0.50, 0.20), 1.0, 0.32),
    'rouge':      ((0.55, 0.018, 0.015), 0.0, 0.35),
    'plaque':     ((0.78, 0.56, 0.10), 0.0, 0.45),
}
mats = {}
for n, (c, m, r) in MATS.items():
    k = bpy.data.materials.new(n); k.use_nodes = True
    b = k.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Metallic'].default_value = m
    b.inputs['Roughness'].default_value = r
    mats[n] = k
MI = {n: i for i, n in enumerate(MATS)}

def g2b(v): return Vector((v[0], -v[2], v[1]))

# ---------------------------------------------------------------- nodes: name -> (parent, world origin, extras)
AX, AY, AZ = 0.0, 1.37, -0.115        # tete_a: axis Z, joint face against the head slide
BX = 0.03                             # tete_b: axis X, joint ring plane
SX, NY = 0.095, 1.185                 # spindle axis x, spindle nose y
NODES = {
    'bati': (None, (0, 0, 0), {}),
    'console': (None, (0, 0.64, 0), {'mouvement': 'fixe'}),
    'transversal': ('console', (0, 0.66, 0), {'mouvement': 'fixe'}),
    'colonne_mobile': ('bati', (0, 0.80, 0), {'mouvement': 'translation', 'axe': 'z', 'min': -0.19, 'max': 0.06}),
    'table': ('transversal', (0, 0.95, 0), {'mouvement': 'translation', 'axe': 'x', 'min': -0.30, 'max': 0.30}),
    'volant_table': ('transversal', (0.43, 0.79, 0.44), {'mouvement': 'rotation', 'axe': 'z'}),
    'volant_console': ('transversal', (-0.05, 0.50, 0.60), {'mouvement': 'rotation', 'axe': 'z'}),
    'volant_transversal': ('transversal', (0.115, 0.635, 0.56), {'mouvement': 'rotation', 'axe': 'z'}),
    'coulisseau': ('colonne_mobile', (0, AY, -0.24), {'mouvement': 'translation', 'axe': 'y', 'min': -0.12, 'max': 0.03}),
    'tete_a': ('coulisseau', (AX, AY, AZ), {'mouvement': 'rotation', 'axe': 'z', 'min': -90, 'max': 90}),
    'tete_b': ('tete_a', (BX, AY, 0), {'mouvement': 'rotation', 'axe': 'x', 'min': -90, 'max': 45}),
    'broche': ('tete_b', (SX, AY, 0), {'mouvement': 'rotation', 'axe': 'y'}),
}
# Separable parts: name -> (parent, eclate [dx, dy, dz] in metres relative to the parent, ordre 0..1, nom).
# A part has the same origin as its parent: at rest its position is (0, 0, 0), dismantled it is `eclate`.
# `boite_vitesses` is itself a separable group: it leaves the column first, then its gears spread along their shafts.
UP, HZ, TZ = .15, .32, .58      # column group lift, head offset, saddle group offset
P = {}
def part(name, parent, e, k, nom, inner=False): P[name] = (parent, e, k, nom, inner)
part('socle', 'bati', (0, 0, 0), 0, 'Socle')
part('plaque_constructeur', 'bati', (-.22, 0, .30), .02, 'Plaque constructeur')
part('trappe', 'bati', (.10, 0, .30), .04, "Trappe d'accès")
part('colonne', 'colonne_mobile', (0, UP, 0), .62, 'Colonne')
part('trappe_colonne', 'colonne_mobile', (.16, UP, 0), .10, 'Couvercle de visite')
part('coffret', 'bati', (.40, 0, 0), .10, 'Coffret électrique')
part('porte_coffret', 'bati', (.62, 0, 0), .04, 'Porte du coffret')
part('pupitre', 'bati', (.55, .10, .12), .03, 'Pupitre de commande')
part('potence', 'bati', (-.40, 0, -.60), 0, 'Potence')
part('lampe', 'colonne_mobile', (0, UP + .14, 0), 0, "Lampe d'atelier")
part('carter_gauche', 'colonne_mobile', (-1.05, UP, 0), .22, 'Carter de boîte de vitesses')
part('tuyau_arrosage', 'colonne_mobile', (-1.05, UP + .22, 0), .06, "Tuyau d'arrosage")
for i, dz in enumerate((.0, .0, .0)): part('levier_vitesse_%d' % (i + 1), 'colonne_mobile', (-1.22, UP, 0), .10 + .02 * i, 'Levier de vitesses %d' % (i + 1))
part('capot_ventilateur', 'colonne_mobile', (0, UP, -.98), .10, 'Capot du ventilateur')
part('ventilateur', 'colonne_mobile', (0, UP, -.86), .16, 'Ventilateur', True)
part('rotor', 'colonne_mobile', (0, UP, -.62), .22, 'Rotor et arbre moteur', True)
part('moteur', 'colonne_mobile', (0, UP, -.26), .30, 'Carcasse du moteur')
part('boite_vitesses', 'colonne_mobile', (-.52, UP, 0), .46, 'Boîte de vitesses')
part('vis_verticale', 'colonne_mobile', (0, UP + .60, 0), .66, 'Vis de montée de la tête', True)
part('ecrou_vertical', 'colonne_mobile', (0, UP + .60, 0), .66, 'Écrou de la vis de montée', True)
part('roulement_vertical', 'colonne_mobile', (0, UP + .72, 0), .56, 'Roulement de la vis de montée', True)
part('glissieres', 'console', (0, .08, 0), .62, 'Glissières de la colonne')
part('semelle', 'transversal', (0, .03, 0), .66, 'Banc supérieur')
part('vis_transversale', 'transversal', (0, .05, -.66), .72, 'Vis transversale', True)
part('ecrou_transversal', 'transversal', (0, .05, -.58), .72, 'Écrou de la vis transversale', True)
part('roulement_transversal', 'transversal', (0, .05, -.50), .72, 'Roulement de la vis transversale', True)
part('tablier', 'transversal', (0, .03, .30), .28, 'Tablier des volants')
part('selecteur', 'transversal', (0, .03, .58), .16, "Sélecteur d'avance")
part('boite_avances', 'transversal', (-.32, .03, 0), .32, "Boîte d'avances")
part('couvercle_avances', 'transversal', (-.32, .03, .18), .20, "Couvercle de la boîte d'avances")
for i in (1, 2): part('levier_avance_%d' % i, 'transversal', (-.32, .03, .34), .08 + .06 * i, "Levier d'avance %d" % i)
part('carter_table', 'transversal', (-.75, .03, 0), .16, 'Carter de commande de table')
part('flexibles', 'transversal', (-.32, -.10, .12), .14, 'Gaines et câbles')
part('plateau', 'table', (0, .20, TZ), .30, 'Table à rainures en T')
part('butees', 'table', (0, .20, TZ + .10), .12, 'Butées de table')
part('vis_table', 'table', (0, .09, TZ), .42, 'Vis de table', True)
part('ecrou', 'table', (.22, .09, TZ), .48, 'Écrou de la vis de table', True)
part('palier_gauche', 'table', (-.34, .20, TZ), .20, 'Palier gauche et bac'); part('palier_droit', 'table', (.34, .20, TZ), .20, 'Palier droit et bac')
part('roulement_table_gauche', 'table', (-.16, .09, TZ), .30, 'Roulement gauche de la vis de table', True); part('roulement_table_droit', 'table', (.16, .09, TZ), .30, 'Roulement droit de la vis de table', True)
for w, a, b, n in (('volant_table', .20, .42, 'de table'), ('volant_console', .50, .72, 'de montée'), ('volant_transversal', .50, .72, 'transversal')):
    part(w + '_roue', w, (0, .03, b), .04, 'Volant ' + n); part(w + '_vernier', w, (0, .03, a), .12, 'Vernier du volant ' + n)
part('chariot_tete', 'coulisseau', (0, UP, .12), .60, 'Chariot vertical de tête')
part('boite_graissage', 'coulisseau', (0, UP + .16, .12), .20, 'Boîte de graissage')
part('bride_tete', 'coulisseau', (0, UP, .19), .56, 'Bride graduée du chariot')
part('corps_tete', 'tete_a', (0, UP, .26), .52, 'Corps de tête')
part('arbre_renvoi', 'tete_a', (0, UP, .19), .48, 'Arbre de renvoi', True)
part('roulement_renvoi', 'tete_a', (0, UP, .34), .46, "Roulement de l'arbre de renvoi", True)
part('pignon_conique_1', 'tete_a', (0, UP, HZ - .01), .46, 'Pignon conique de renvoi', True)
part('pignon_conique_2', 'tete_a', (-.05, UP, HZ + .02), .46, 'Pignon conique horizontal', True)
part('cloche', 'tete_a', (-.34, UP, HZ), .34, 'Cloche'); part('couvercle_cloche', 'tete_a', (-.50, UP, HZ), .18, 'Couvercle de la cloche')
part('bride_graduee', 'tete_a', (-.13, UP, HZ), .42, "Bride graduée d'inclinaison")
part('bloc_broche', 'tete_b', (.38, UP, HZ), .46, 'Bloc de broche')
part('couple_conique', 'tete_b', (.02, UP, HZ), .46, "Pignon conique d'attaque", True)
part('roue_conique', 'tete_b', (.02, UP + .05, HZ), .46, 'Roue conique de broche', True)
part('ecrou_roulement', 'tete_b', (0, UP + .26, HZ), .26, 'Écrou de serrage des roulements', True)
part('roulement_haut', 'tete_b', (0, UP + .19, HZ), .30, 'Roulement haut de broche', True)
part('roulement_bas_1', 'tete_b', (0, UP - .13, HZ), .34, 'Roulement bas de broche 1', True); part('roulement_bas_2', 'tete_b', (0, UP - .17, HZ), .32, 'Roulement bas de broche 2', True)
part('arbre_broche', 'broche', (0, UP - .29, HZ), .28, 'Arbre de broche', True)
part('ecrou_tirant', 'broche', (0, UP + .34, HZ), .20, 'Écrou du tirant', True); part('tirant', 'broche', (0, UP + .44, HZ), .14, 'Tirant de broche', True)
part('mandrin', 'broche', (0, UP - .40, HZ), .20, 'Mandrin porte-pince', True); part('ecrou_pince', 'broche', (0, UP - .45, HZ), .16, 'Écrou de pince', True); part('fraise', 'broche', (0, UP - .49, HZ), .10, 'Fraise deux tailles', True)
# inside of the gearbox: shaft index, x, y and the parts threaded on each shaft
MX, MY = -.045, 1.10
q = math.radians(38); G1 = (MX, MY); G2 = (MX - .012, MY - math.sqrt(.075 ** 2 - .012 ** 2)); G3 = (G2[0] + .0875 * cos(q), G2[1] + .0875 * sin(q))
SHAFTS = [('entree', "d'entrée", G1, .0110, .15, 0), ('intermediaire', 'intermédiaire', G2, .0120, -.13, -.05), ('sortie', 'de sortie', G3, .0130, .01, .17)]
GEARS = [(0, 20, -.525, .018), (0, 26, -.485, .018), (0, 32, -.445, .018), (1, 40, -.524, .016), (1, 34, -.484, .016), (1, 28, -.444, .016), (1, 24, -.395, .022), (2, 46, -.394, .020)]
for i, (a, nom, c, r, dy, dx) in enumerate(SHAFTS):
    part('arbre_' + a, 'boite_vitesses', (dx, dy, 0), .60, 'Arbre ' + nom, True); g = [k for k in GEARS if k[0] == i]
    for k, (_, z, z0, w) in enumerate(g): part('pignon_%s_%d' % (a, z), 'boite_vitesses', (dx, dy, .20 + .075 * (k + 1) - .02 * (3 - len(g)) * 0), .70 - .03 * k, 'Pignon de %d dents, arbre %s' % (z, nom), True)
    part('roulement_%s_av' % a, 'boite_vitesses', (dx, dy, .20 + .075 * (len(g) + 1) - .06), .56, 'Roulement avant, arbre ' + nom, True)
    part('roulement_%s_ar' % a, 'boite_vitesses', (dx, dy, -.06), .56, 'Roulement arrière, arbre ' + nom, True)
part('fourchette_1', 'boite_vitesses', (-.14, .26, 0), .54, 'Fourchette de baladeur 1', True); part('fourchette_2', 'boite_vitesses', (-.20, .10, 0), .54, 'Fourchette de baladeur 2', True)
GROUPS = set(NODES) | {'boite_vitesses'}; PARTS = P
for n, (q_, e, k, nom, inn) in P.items(): NODES[n] = (q_, NODES[q_][1], {'eclate': [round(v, 3) for v in e], 'ordre': round(k, 3), 'nom': nom})
INNER = {n: [n] for n in P if P[n][4] and n not in GROUPS}     # hidden or rotating parts: own occlusion only
BM = {n: bmesh.new() for n in NODES}

# ---------------------------------------------------------------- primitives
STEP = 0.074
def add(node, mat, bm, bevel=0, seg=2, ang=30, recalc=True, grid=True, hook=None):
    if recalc: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        ed = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(ang)]
        bmesh.ops.bevel(bm, geom=ed, offset=bevel, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    if hook: hook(bm)
    if grid:    # slice large primitives on a regular grid so the per-vertex occlusion has a gradient
        for a in range(3):
            lo = min(v.co[a] for v in bm.verts); hi = max(v.co[a] for v in bm.verts); k = int((hi - lo) / STEP)
            no = Vector((0, 0, 0)); no[a] = 1
            for i in range(1, k + 1) if hi - lo > .10 else ():
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=no * (lo + (hi - lo) * i / (k + 1)), plane_no=no)
    me = bpy.data.meshes.new('t'); 
    for f in bm.faces: f.material_index = MI[mat]; f.smooth = True
    for v in bm.verts: v.co = g2b(v.co)
    bm.to_mesh(me); bm.free()
    BM[node].from_mesh(me); bpy.data.meshes.remove(me)

def tick(node, c, long, nrm, ln, w=.0009, mat='noir'):
    """Engraved graduation: one quad centred on c, lifted along its normal."""
    a = Vector(long).normalized(); n = Vector(nrm).normalized(); b = n.cross(a); c = Vector(c) + n * .0002; bm = bmesh.new()
    bm.faces.new([bm.verts.new(c + a * i * ln / 2 + b * j * w / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    add(node, mat, bm, recalc=False, grid=False)

def frame(axis):
    w = Vector(axis).normalized()
    u = Vector((1, 0, 0)) if abs(w.x) < 0.9 else Vector((0, 0, 1))
    u = (u - w * u.dot(w)).normalized()
    return u, w.cross(u), w

def box(node, mat, x0, x1, y0, y1, z0, z1, b=0.003, seg=2, rot=None, grid=True, hook=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    s = Vector((x1 - x0, y1 - y0, z1 - z0)); c = Vector((x0 + x1, y0 + y1, z0 + z1)) / 2
    for v in bm.verts:
        p = Vector((v.co.x * s.x, v.co.y * s.y, v.co.z * s.z))
        v.co = (rot @ p if rot else p) + c
    add(node, mat, bm, min(b, min(abs(s.x), abs(s.y), abs(s.z)) * 0.3), seg, grid=grid, hook=hook)

def prism(node, mat, pts, axis, a, b, bev=0.003, seg=2, hook=None):
    """Extrude a 2D polygon. axis 'x': pts=(z,y); 'y': pts=(x,z); 'z': pts=(x,y)."""
    f = {'x': lambda p, t: (t, p[1], p[0]), 'y': lambda p, t: (p[0], t, p[1]), 'z': lambda p, t: (p[0], p[1], t)}[axis]
    bm = bmesh.new()
    A = [bm.verts.new(f(p, a)) for p in pts]; B = [bm.verts.new(f(p, b)) for p in pts]
    bm.faces.new(A); bm.faces.new(B[::-1]); n = len(pts)
    for i in range(n): bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
    add(node, mat, bm, bev, seg, hook=hook)

def lathe(node, mat, o, axis, prof, n=32, mod=None, grid=False):
    """Revolve prof=[(r,h)] around axis from origin o. mod(theta,k)->radius factor."""
    u, v, w = frame(axis); o = Vector(o); bm = bmesh.new(); rings = []
    for k, (r, h) in enumerate(prof):
        if r < 1e-6: rings.append([bm.verts.new(o + w * h)]); continue
        rings.append([bm.verts.new(o + w * h + (u * cos(2 * pi * i / n) + v * sin(2 * pi * i / n)) * r * (mod(2 * pi * i / n, k) if mod else 1)) for i in range(n)])
    for A, B in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            if len(A) == 1 and len(B) == 1: break
            if len(A) == 1: bm.faces.new((A[0], B[i], B[j]))
            elif len(B) == 1: bm.faces.new((A[i], A[j], B[0]))
            else: bm.faces.new((A[i], A[j], B[j], B[i]))
    add(node, mat, bm, grid=grid or (len(prof) < 9 and max(r for r, h in prof) > .025))

def cyl(node, mat, o, axis, r, h, n=24, c=0.0015, r2=None):
    r2 = r if r2 is None else r2; c = min(c, r * .4, r2 * .4, abs(h) * .3)
    lathe(node, mat, o, axis, [(0, 0), (r - c, 0), (r, c), (r2, h - c), (r2 - c, h), (0, h)], n)

def ball(node, mat, o, r, n=16, sy=1):
    m = n // 2
    lathe(node, mat, o, (0, 1, 0), [(r * sin(pi * i / m), -r * sy * cos(pi * i / m)) for i in range(m + 1)], n)

def spline(pts, k=6):
    P = [Vector(p) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for s in range(k):
            t = s / k
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-2]]

def tube(node, mat, pts, r, n=8, smooth=True, k=6, rib=0):
    P = spline(pts, k) if smooth else [Vector(p) for p in pts]
    bm = bmesh.new(); rings = []; T = (P[1] - P[0]).normalized(); u, v, _ = frame(T)
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        u = (u - t * u.dot(t)).normalized(); v = t.cross(u)
        q = r * (1 + (rib if i % 2 else 0))
        rings.append([bm.verts.new(p + (u * cos(2 * pi * j / n) + v * sin(2 * pi * j / n)) * q) for j in range(n)])
    for A, B in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    add(node, mat, bm, grid=not smooth)

def chc(node, o, axis, r=0.006, h=None, mat='noir'):
    """Socket head cap screw."""
    h = h or r * 1.0
    lathe(node, mat, o, axis, [(r, 0), (r, h * .8), (r * .82, h), (r * .52, h), (r * .48, h * .25), (0, h * .25)], 10)

def hexb(node, o, axis, r=0.012, h=None, mat='fonte', washer=True):
    h = h or r * 1.1; a = Vector(axis).normalized()
    if washer: cyl(node, mat, o, axis, r * 1.35, r * .22, 20, .0006)
    lathe(node, mat, Vector(o) + a * r * .2, axis, [(r, 0), (r, h * .85), (r * .84, h), (0, h)], 6)

def flare(node, mat, o, axis, r, e=.012, n=40):
    """Casting fillet at the root of a round boss."""
    lathe(node, mat, o, axis, [(0, 0), (r + e, 0)] + [(r + e * (1 - sin(t)), e * (1 - cos(t))) for t in [i * pi / 10 for i in range(1, 6)]] + [(0, e)], n)

def fillet(node, mat, p0, p1, n1, n2, r=.014):
    """Concave casting fillet along the edge p0-p1 between two faces of normals n1 and n2."""
    p0, p1, n1, n2 = map(Vector, (p0, p1, n1, n2)); bm = bmesh.new(); sec = [-(n1 + n2) * .001, n1 * r - n2 * .001]
    sec += [n1 * r * (1 - sin(t)) + n2 * r * (1 - cos(t)) for t in [i * pi / 12 for i in range(0, 7)]] + [n2 * r - n1 * .001]
    A = [bm.verts.new(p0 + q) for q in sec]; B = [bm.verts.new(p1 + q) for q in sec]; n = len(sec)
    bm.faces.new(A); bm.faces.new(B[::-1])
    for i in range(n): bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
    add(node, mat, bm)

def pocket(axis, side, lo, hi, depth):
    """Rectangular recess in the face of a part whose outward normal is side*axis; lo and hi bound the window."""
    def cut(bm):
        for a in range(3):
            if a == axis: continue
            no = Vector((0, 0, 0)); no[a] = 1
            for c in (lo[a], hi[a]): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6, plane_co=no * c, plane_no=no)
        bm.normal_update()
        fs = [f for f in bm.faces if f.normal[axis] * side > .99 and all(lo[a] < f.calc_center_median()[a] < hi[a] for a in range(3) if a != axis)]
        ex = bmesh.ops.extrude_face_region(bm, geom=fs); v = Vector((0, 0, 0)); v[axis] = -side * depth
        bmesh.ops.translate(bm, verts=[g for g in ex['geom'] if isinstance(g, bmesh.types.BMVert)], vec=v)
        bmesh.ops.delete(bm, geom=[f for f in fs if f.is_valid], context='FACES'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return cut

def loft(node, mat, rings, cap=True):
    bm = bmesh.new(); RR = [[bm.verts.new(p) for p in r] for r in rings]; n = len(rings[0])
    for A, B in zip(RR, RR[1:]):
        for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    if cap:
        for r, e in ((RR[0], 0), (RR[-1], 1)):
            c = bm.verts.new(sum((v.co for v in r), Vector()) / n)
            for i in range(n): bm.faces.new((r[i], r[(i + 1) % n], c))
    add(node, mat, bm, grid=False)

def teeth(z, m, r):   # (angle, radial offset from the pitch circle) of one gear outline
    out = []
    for k in range(z):
        for f, d in ((-.32, -1.2), (-.225, -.1), (-.10, 1.0), (.10, 1.0), (.225, -.1), (.32, -1.2)): out.append(((k + f) * 2 * pi / z, d * m))
    return out

def spur(node, x, y, z0, z1, z, m, ph=0, hub=.018, mat='acier'):
    """Spur gear on an axis parallel to z."""
    r = m * z / 2; T = teeth(z, m, r); c = m * .35
    ring = lambda h, k: [Vector((x + (r + d - k * (d > 0)) * cos(a + ph), y + (r + d - k * (d > 0)) * sin(a + ph), h)) for a, d in T]
    loft(node, mat, [ring(z0, c), ring(z0 + c, 0), ring(z1 - c, 0), ring(z1, c)])
    lathe(node, mat, (x, y, z0 - .004), (0, 0, 1), [(0, 0), (hub - .001, 0), (hub, .001), (hub, z1 - z0 + .007), (hub - .001, z1 - z0 + .008), (0, z1 - z0 + .008)], 28)

def bevelgear(node, apex, axis, r, z, ph=0, back=.010, mat='acier'):
    """45 degree bevel gear; axis points from the cone apex to the gear."""
    u, v, w = frame(axis); apex = Vector(apex); m = 2 * r / z; T = teeth(z, m, r)
    ring = lambda k: [apex + ((u * cos(a + ph) + v * sin(a + ph)) * (r + d * .71) + w * (r - d * .71)) * k for a, d in T]
    loft(node, mat, [ring(.66), ring(1)])
    lathe(node, mat, apex + w * (r - .001), axis, [(0, 0), (r * .93, 0), (r * .93, .002), (r * .72, back * .6), (r * .60, back), (0, back)], 36)

def bearing(node, o, axis, ri, re, w, n=11, k=30):
    """Open ball bearing centred on o."""
    a = Vector(axis).normalized(); o = Vector(o) - a * w / 2; g = (re - ri); rb = g * .26; rm = (ri + re) / 2; u, v, _ = frame(axis); c = .0008
    for r0, r1 in ((ri, ri + g * .30), (re - g * .30, re)):
        rings = [(r0, c), (r0 + c, 0), (r1 - c, 0), (r1, c), (r1, w - c), (r1 - c, w), (r0 + c, w), (r0, w - c), (r0, c)]
        lathe(node, 'acier', o, axis, rings, k)
    lathe(node, 'laiton', o, axis, [(rm - .0012, w * .30), (rm + .0012, w * .30), (rm + .0012, w * .70), (rm - .0012, w * .70), (rm - .0012, w * .30)], k)
    for i in range(n): t = 2 * pi * i / n; ball(node, 'acier', o + a * w / 2 + (u * cos(t) + v * sin(t)) * rm, rb, 8)

def screw(node, mat, o, axis, r, L, pitch, n=12):
    """Trapezoidal lead screw, true helix."""
    u, v, w = frame(axis); o = Vector(o); d = pitch * .28; rings = []; cs = [(cos(2 * pi * i / n), sin(2 * pi * i / n)) for i in range(n)]
    for k in range(int(L / pitch)):
        for f, q in ((0, r), (.36, r), (.5, r - d), (.86, r - d)):
            rings.append([o + (u * cs[i % n][0] + v * cs[i % n][1]) * q + w * (min((k + f + i / n) * pitch, L)) for i in range(n + 1)])
    bm = bmesh.new(); RR = [[bm.verts.new(p) for p in q] for q in rings]
    for A, B in zip(RR, RR[1:]):
        for i in range(n): bm.faces.new((A[i], A[i + 1], B[i + 1], B[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    add(node, mat, bm, grid=False)
    cyl(node, mat, o - w * .02, axis, r * .82, .021 + pitch, 20, .001); cyl(node, mat, o + w * (L - pitch), axis, r * .82, .02 + pitch, 20, .001)

def seam(node, x0, x1, y0, y1, z0, z1): box(node, 'noir', x0, x1, y0, y1, z0, z1, 0)

def text(node, mat, s, o, size, normal='z', depth=0.0012, res=2, align='CENTER', wide=1.0, up=None, shear=0):
    """normal: 'x', '-x', 'z', or a vector (then up is the reading direction 'up')."""
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = s; cu.size = size; cu.extrude = depth; cu.resolution_u = res; cu.shear = shear
    cu.align_x = align; cu.align_y = 'CENTER';
    ob = bpy.data.objects.new('txt', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    o = Vector(o)
    for v in bm.verts:
        x, y, z = v.co.x * wide, v.co.y, v.co.z
        if up is not None: n = Vector(normal); v.co = o + Vector(up).cross(n) * x + Vector(up) * y + n * z; continue
        v.co = o + {'z': Vector((x, y, z)), 'x': Vector((z, y, -x)), '-x': Vector((-z, y, x))}[normal]
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    add(node, mat, bm, recalc=False, grid=False)

def rrect(x0, x1, y0, y1, r, n=4):
    out = []
    for cx, cy, a in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180), (x1 - r, y0 + r, 270)):
        for i in range(n + 1):
            t = math.radians(a + 90 * i / n); out.append((cx + r * cos(t), cy + r * sin(t)))
    return out

def corners(x0, x1, y0, y1, d): return [(x0 + d, y0 + d), (x1 - d, y0 + d), (x1 - d, y1 - d), (x0 + d, y1 - d)]

# ================================================================ BATI: base, column, motor, cabinet
N = 'socle'
# base block, with the two front pockets for the holding-down bolts
box(N, 'peinture', -.33, .33, .13, .605, -.80, .30, .012, 3)
box(N, 'peinture', -.33, .33, .035, .14, -.80, .235, .008)
box(N, 'peinture', -.20, .20, .035, .14, .20, .2995, .006)
for s in (-1, 1):
    a, b = sorted((s * .33, s * .312)); box(N, 'peinture', a, b, .035, .14, .20, .2995, .004)
    a, b = sorted((s * .325, s * .195)); box(N, 'peinture', a, b, .035, .05, .20, .2995, .004)
    cyl(N, 'acier', (s * .255, .002, .262), (0, 1, 0), .042, .016, 32, .003)
    cyl(N, 'fonte', (s * .255, .05, .262), (0, 1, 0), .010, .062, 12)
    hexb(N, (s * .255, .062, .262), (0, 1, 0), .018, .018)
    cyl(N, 'acier', (s * .255, .002, -.72), (0, 1, 0), .042, .016, 32, .003)
    cyl(N, 'acier', (s * .255, .01, -.72), (0, 1, 0), .012, .03, 12)
# plinth lip under the saddle ways
box(N, 'peinture', -.30, .30, .60, .625, -.78, .27, .006)
N = 'trappe'
# front access door with its black knob
prism(N, 'peinture', rrect(-.18, .19, .175, .335, .018), 'z', .299, .3035, .0012)
lathe(N, 'noir', (.01, .275, .303), (0, 0, 1), [(.008, 0), (.008, .012), (.013, .016), (.013, .024), (.010, .028), (0, .028)], 20)
box(N, 'noir', -.022, .042, .267, .283, .319, .331, .005, 3)
N = 'socle'
# maker's plate
N = 'plaque_constructeur'
prism(N, 'noir', rrect(-.182, .182, .357, .411, .003), 'z', .2995, .3022, .0006)
prism(N, 'plaque', rrect(-.179, .179, .360, .408, .003), 'z', .3015, .3030, .0004)
text(N, 'noir', 'H. ERNAULT-SOMUA', (0, .3885, .3030), .0315, res=3, shear=.2)
text(N, 'noir', 'FRAISEUSE UNIVERSELLE   Z1C', (0, .3675, .3030), .0095, res=1)
for x in (-.172, .172): cyl(N, 'acier', (x, .384, .3025), (0, 0, 1), .003, .0015, 10, .0005)
N = 'socle'
# side covers on the base
for s in (-1, 1):
    prism(N, 'peinture', rrect(-.55, -.15, .22, .50, .02), 'x', s * .329, s * .334, .0012)
    for z, y in corners(-.55, -.15, .22, .50, .02): chc(N, (s * .334, y, z), (s, 0, 0), .0055)

N = 'colonne'
# column, slightly tapered foot, steel ways in front
prism(N, 'peinture', [(-.60, .83), (-.60, 1.58), (-.575, 1.605), (-.29, 1.605), (-.285, 1.60), (-.285, .83)], 'x', -.115, .115, .012, 3, pocket(0, -1, (0, .905, -.555), (0, 1.275, -.335), .20))
prism(N, 'peinture', [(-.645, .830), (-.645, .862), (-.635, .872), (-.262, .872), (-.252, .862), (-.252, .830)], 'x', -.318, .318, .006, 3)
for s in (-1, 1):
    for z in (-.60, -.45, -.30): hexb(N, (s * .285, .872, z), (0, 1, 0), .011)
    box(N, 'fonte', *sorted((s * .322, s * .300)), .803, .834, -.640, -.257, .003)
box(N, 'fonte', -.128, .128, .85, 1.585, -.288, -.24, .004)          # hardened slide
prism(N, 'fonte', [(-.128, -.240), (-.075, -.232), (.075, -.232), (.128, -.240)], 'y', .85, 1.583, .001, 1)
for y in (.99, 1.10): 
    cyl(N, 'fonte', (0, y, -.233), (0, 0, 1), .021, .0016, 32, .0005)
    cyl(N, 'noir', (0, y, -.2318), (0, 0, 1), .004, .0010, 12, .0003)
box(N, 'fonte', -.112, .112, .875, 1.57, -.624, -.598, .003)           # rear steel ways
for y in (.95, 1.12, 1.30, 1.48):
    for s in (-1, 1): chc(N, (s * .112, y, -.611), (s, 0, 0), .0055)
# wiper box at the foot of the slide, with copper oil pipes
box(N, 'peinture', -.140, .140, .835, .905, -.30, -.214, .006)
box(N, 'noir', -.134, .134, .904, .910, -.296, -.222, .001)
for i, x in enumerate((-.10, -.06, .06, .10)): chc(N, (x, .893, -.214), (0, 0, 1), .0045)
tube(N, 'laiton', [(-.142, .915, -.25), (-.146, .895, -.214), (-.13, .872, -.210), (-.05, .868, -.210), (0, .880, -.211)], .0028, 6)
tube(N, 'laiton', [(-.142, .915, -.27), (-.152, .880, -.222), (-.146, .855, -.210), (-.08, .850, -.210), (-.02, .856, -.211)], .0028, 6)
# right side of the column: round cover, cast Z1C plate, clamping lever
N = 'trappe_colonne'
cyl(N, 'peinture', (.114, 1.17, -.43), (1, 0, 0), .078, .008, 48, .002)
for i in range(6):
    t = i * pi / 3 + .3; chc(N, (.121, 1.17 + .066 * sin(t), -.43 + .066 * cos(t)), (1, 0, 0), .005)
N = 'colonne'
prism(N, 'peinture', rrect(-.49, -.37, .985, 1.05, .006), 'x', .114, .1185, .001)
prism(N, 'peinture_2', rrect(-.484, -.376, .991, 1.044, .004), 'x', .118, .119, .0003)
text(N, 'peinture', 'Z1C', (.1187, 1.0175, -.43), .050, 'x', .0028, res=3, wide=1.1)
for z, y in corners(-.49, -.37, .985, 1.05, .006): cyl(N, 'acier', (.1185, y, z), (1, 0, 0), .0025, .0015, 8, .0004)
cyl(N, 'acier', (.114, .93, -.33), (1, 0, 0), .012, .022, 20)
tube(N, 'acier', [(.13, .93, -.33), (.135, 1.00, -.322), (.14, 1.07, -.312)], .0065, 10)
ball(N, 'acier', (.14, 1.072, -.312), .009, 12)
# top of the column
cyl(N, 'peinture', (0, 1.603, -.47), (0, 1, 0), .062, .010, 40, .002)
N = 'carter_gauche'
# left side: speed gearbox with three levers, sight glasses
box(N, 'peinture', -.205, -.1165, .88, 1.30, -.60, -.31, .010, 3)
box(N, 'peinture', -.213, -.20, .96, 1.285, -.585, -.325, .004)
for z, y in corners(-.585, -.325, .96, 1.285, .016) + [(-.455, .976), (-.455, 1.269)]: chc(N, (-.213, y, z), (-1, 0, 0), .006)
for (z, y, dz, dy) in ((-.375, 1.20, .10, .10), (-.485, 1.22, .06, .13), (-.42, 1.10, -.09, .10)):
    N = 'levier_vitesse_%d' % (1 + (y < 1.21) + (y < 1.15))
    lathe(N, 'acier', (-.212, y, z), (-1, 0, 0), [(0, 0), (.031, 0), (.031, .010), (.020, .034), (.018, .038), (0, .038)], 32)
    chc(N, (-.249, y, z), (-1, 0, 0), .006)
    tube(N, 'acier', [(-.235, y, z), (-.262, y + dy * .45, z + dz * .45), (-.275, y + dy, z + dz)], .0058, 10)
    ball(N, 'noir', (-.277, y + dy + .008, z + dz + .006), .0165, 18, 1.25)
N = 'carter_gauche'
for z, r in ((-.37, .017), (-.44, .017), (-.52, .013)):
    cyl(N, 'fonte', (-.204, .925, z), (-1, 0, 0), r, .010, 24, .002); cyl(N, 'laiton', (-.2135, .925, z), (-1, 0, 0), r * .6, .0015, 20, .0004)
N = 'moteur'
# motor behind, axis along z
cyl(N, 'peinture', (MX, MY, -.59), (0, 0, -1), .135, .025, 48, .003)
lathe(N, 'peinture', (MX, MY, -.61), (0, 0, -1), [(.0125, 0), (.105, 0), (.105, .20), (.088, .20), (.088, .010), (.0125, .010), (.0125, 0)], 40)
cyl('rotor', 'fonte', (MX, MY, -.635), (0, 0, -1), .080, .150, 48, .002); lathe('rotor', 'laiton', (MX, MY, -.628), (0, 0, -1), [(.062, 0), (.076, 0), (.076, .164), (.062, .164), (.062, 0)], 48)
cyl('rotor', 'acier', (MX, MY, -.575), (0, 0, -1), .011, .285, 24)
for z in (-.618, -.798): bearing('rotor', (MX, MY, z), (0, 0, 1), .011, .026, .012, 9, 24)
for i in range(40):
    t = 2 * pi * i / 40
    R = Matrix.Rotation(t, 3, 'Z'); c = R @ Vector((.111, 0, 0))
    box(N, 'peinture', MX + c.x - .011, MX + c.x + .011, MY + c.y - .0018, MY + c.y + .0018, -.80, -.62, 0.0005, 1, R, False)
N = 'capot_ventilateur'
lathe(N, 'peinture', (MX, MY, -.79), (0, 0, -1), [(.112, 0), (.128, .002), (.130, .05), (.128, .085), (.112, .112), (.07, .122), (0, .122), (0, .117), (.068, .117), (.108, .108), (.123, .083), (.125, .05), (.123, .004), (.112, 0)], 48)
for i in range(9):
    h = (i - 4) * .020; w = math.sqrt(max(.085 ** 2 - h * h, 0)); box(N, 'noir', MX - w, MX + w, MY + h - .004, MY + h + .004, -.914, -.9095, .0008, 1)
N = 'moteur'
cyl('ventilateur', 'noir', (MX, MY, -.818), (0, 0, -1), .024, .036, 28)
for i in range(7):
    t = 2 * pi * i / 7; box('ventilateur', 'noir', MX + .055 * cos(t) - .034, MX + .055 * cos(t) + .034, MY + .055 * sin(t) - .002, MY + .055 * sin(t) + .002, -.852, -.822, .001, 1, Matrix.Rotation(t, 3, 'Z'), False)
box(N, 'peinture', MX - .19, MX - .10, MY - .045, MY + .055, -.75, -.66, .006)
tube(N, 'noir', [(MX - .16, MY - .04, -.70), (MX - .18, 1.00, -.705), (MX - .19, .93, -.69), (MX - .18, .885, -.66), (MX - .17, .872, -.62)], .008, 8)

# steel ways of the bed, on both sides of the column (see photo from the right side)
N = 'socle'
# assembly joints and casting fillets
seam(N, -.331, .331, .1365, .1385, -.801, .2355)
seam('carter_gauche', -.1185, -.1150, .8792, 1.3008, -.6008, -.3092)
N = 'colonne'
for s in (-1, 1): fillet(N, 'peinture', (s * .115, .872, -.60), (s * .115, .872, -.285), (s, 0, 0), (0, 1, 0), .020)
fillet(N, 'peinture', (.115, .872, -.60), (-.115, .872, -.60), (0, 0, -1), (0, 1, 0), .020)
N = 'carter_gauche'
N = 'socle'
for z in (-.50, -.18):    # lifting bosses on both sides of the base
    for s in (-1, 1): flare(N, 'peinture', (s * .329, .565, z), (s, 0, 0), .020, .008, 28); cyl(N, 'peinture', (s * .329, .565, z), (s, 0, 0), .020, .014, 28, .003); cyl(N, 'noir', (s * .3425, .565, z), (s, 0, 0), .011, .001, 20)
N = 'colonne'
for y in (.90, 1.35, 1.45): cyl(N, 'laiton', (.114, y, -.52), (1, 0, 0), .0055, .008, 6, .001); ball(N, 'laiton', (.123, y, -.52), .003, 8)
N = 'coffret'
# electric cabinet, right
box(N, 'peinture', .325, .60, .045, .415, -.55, .20, .006)
box(N, 'peinture', .322, .606, .413, .425, -.555, .206, .003)
N = 'porte_coffret'
box(N, 'peinture', .598, .604, .065, .40, -.53, .185, .002)
N = 'coffret'
box(N, 'peinture', .345, .585, .065, .40, .198, .203, .002)
box(N, 'plaque', .44, .515, .245, .325, .202, .205, .001); box(N, 'noir', .447, .508, .252, .318, .204, .207, .001)
cyl(N, 'acier', (.4775, .285, .206), (0, 0, 1), .017, .012, 24); box(N, 'acier', .468, .487, .262, .308, .216, .228, .003)
N = 'porte_coffret'
cyl(N, 'acier', (.603, .25, .12), (1, 0, 0), .013, .012, 20); box(N, 'acier', .612, .622, .17, .262, .110, .130, .003)
prism(N, 'plaque', [(.02, .29), (.06, .29), (.04, .325)], 'x', .604, .6052, 0)
for y in (.10, .36): cyl(N, 'fonte', (.606, y, -.51), (0, 1, 0), .006, .05, 12)
N = 'pupitre'
# control pendant on its arm
cyl(N, 'peinture', (.50, .424, .08), (0, 1, 0), .062, .012, 40, .002)
for i in range(4): t = i * pi / 2 + .7; chc(N, (.50 + .05 * cos(t), .435, .08 + .05 * sin(t)), (0, 1, 0), .005)
cyl(N, 'peinture', (.50, .434, .08), (0, 1, 0), .036, .05, 32, .004); flare(N, 'peinture', (.50, .4355, .08), (0, 1, 0), .036, .010)
seam('coffret', .3235, .6045, .4115, .4135, -.5535, .2045)
tube(N, 'noir', [(.70, .52, .22), (.68, .47, .24), (.63, .43, .19), (.605, .38, .12), (.60, .35, .06)], .0065, 8, k=8)
cyl(N, 'noir', (.602, .35, .06), (1, 0, 0), .012, .014, 6, .002)
tube(N, 'peinture', [(.50, .465, .08), (.58, .475, .13), (.72, .56, .27)], .021, 16)
def pend(p):  # pendant local (x right, y up along the tilted face, z out of the face) -> world
    R = Matrix.Rotation(math.radians(14), 3, 'Y') @ Matrix.Rotation(math.radians(-16), 3, 'X')
    return R @ Vector(p) + Vector((.76, .62, .33)), R
def pbox(mat, x0, x1, y0, y1, z0, z1, b=.002):
    c, R = pend(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); a, d, e = (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2
    box(N, mat, c.x - a, c.x + a, c.y - d, c.y + d, c.z - e, c.z + e, b, 2, R)
def pcyl(mat, x, y, z, r, h, **k): c, R = pend((x, y, z)); cyl(N, mat, c, R @ Vector((0, 0, 1)), r, h, **k)
pbox('peinture', -.115, .115, -.115, .115, -.12, 0, .008)
pbox('noir', -.102, .102, -.102, .102, -.004, .0025, .001)
for x, y in corners(-.102, .102, -.102, .102, .008): pcyl('acier', x, y, .002, .0035, .002, n=10)
for x, y, m, r, h in ((-.05, .068, 'acier', .016, .010), (.045, .068, 'laiton', .015, .014), (-.055, .005, 'acier', .017, .008),
                      (.045, .005, 'acier', .017, .012), (-.055, -.062, 'rouge', .024, .022), (.045, -.062, 'acier', .017, .010)):
    pcyl('noir' if m != 'acier' else 'fonte', x, y, .002, r * .85, .008); pcyl(m, x, y, .008, r, h, c=.003)
pbox('noir', -.0615, -.0485, -.014, .024, .014, .024); pbox('noir', .0385, .0515, .05, .086, .02, .021, .0005); pbox('noir', .039, .051, -.080, -.044, .016, .026)
for x in (-.108, .108):
    pts = [pend(q)[0] for q in ((x, -.085, 0), (x, -.085, .045), (x, 0, .055), (x, .085, .045), (x, .085, 0))]; tube(N, 'fonte', pts, .004, 8, k=4)

N = 'potence'
# coolant / support post at the left, with its overhead arm
box(N, 'peinture', -.43, -.27, .55, .74, -.50, -.34, .010, 3)
cyl(N, 'peinture', (-.35, .738, -.42), (0, 1, 0), .062, .028, 40, .003)
for i in range(6): t = i * pi / 3; chc(N, (-.35 + .050 * cos(t), .765, -.42 + .050 * sin(t)), (0, 1, 0), .006)
cyl(N, 'peinture', (-.35, .75, -.42), (0, 1, 0), .030, .98, 32, .003)
box(N, 'peinture', -.355, -.345, 1.64, 1.755, -.45, .15, .002); box(N, 'peinture', -.380, -.320, 1.748, 1.757, -.455, .190, .002)
prism(N, 'peinture', [(-.42, 1.52), (-.42, 1.65), (-.24, 1.65)], 'x', -.354, -.346, .0015)
box(N, 'noir', -.375, -.325, 1.665, 1.735, .13, .185, .004); box(N, 'noir', -.368, -.332, 1.60, 1.67, .14, .178, .004)
hexb(N, (-.325, 1.70, .157), (1, 0, 0), .009); hexb(N, (-.35, 1.60, .158), (0, -1, 0), .010)
N = 'lampe'
# articulated workshop lamp on top of the column
LB = Vector((.02, 1.612, -.47))
lathe(N, 'peinture', LB, (0, 1, 0), [(0, 0), (.055, 0), (.055, .008), (.042, .012), (.036, .045), (.030, .060), (.0305, .062), (.026, .078), (.012, .087), (0, .088)], 32)
hexb(N, LB + Vector((0, .087, 0)), (0, 1, 0), .006)
j0, j1, j2 = LB + Vector((.036, .098, .02)), Vector((.24, 2.06, -.30)), Vector((.42, 1.72, -.16)); lp = Vector((.465, 1.63, -.11))
for j in (j0, j1, j2):
    ball(N, 'peinture', j, .023, 20); cyl(N, 'fonte', j + Vector((.013, 0, .013)), (1, 0, 1), .010, .008, 6, .001)
tube(N, 'peinture', [LB + Vector((.01, .06, .005)), j0], .010, 10, False)
for a, b in ((j0, j1), (j1, j2)):
    d = (b - a).normalized(); tube(N, 'peinture', [a, b], .0085, 12, False); tube(N, 'peinture', [a + d * .015, a + d * .06], .0125, 12, False); tube(N, 'peinture', [b - d * .06, b - d * .015], .0125, 12, False)
ld = Vector((-.55, -.75, .35)).normalized(); tube(N, 'peinture', [j2, lp - ld * .03], .012, 12, False)
lathe(N, 'peinture', lp - ld * .045, ld, [(0, 0), (.020, 0), (.022, .003), (.022, .035), (.030, .042), (.052, .058), (.066, .080), (.074, .110), (.076, .135), (.078, .137), (.0755, .138), (.073, .110), (.064, .082), (.050, .062), (0, .050)], 40)
ball(N, 'plaque', lp + ld * .045, .024, 16)
N = 'carter_gauche'
# articulated coolant hose, clear of the head at any angle
N = 'tuyau_arrosage'
hp = spline([(-.16, 1.29, -.36), (-.20, 1.40, -.30), (-.29, 1.42, -.22), (-.33, 1.30, -.15), (-.31, 1.16, -.11), (-.24, 1.09, -.07), (-.17, 1.075, -.04)], 5)
cyl(N, 'laiton', (-.16, 1.295, -.36), (0, 1, 0), .013, .018, 6, .002)
tube(N, 'noir', hp, .0072, 8, False)
for a, b in zip(hp, hp[1:]): lathe(N, 'noir', a, b - a, [(0, 0), (.0075, 0), (.0115, .004), (.0125, .010), (.0110, .016), (.0085, .020), (0, .020)], 12)
lathe(N, 'laiton', hp[-1], hp[-1] - hp[-2], [(0, 0), (.0105, .001), (.0105, .010), (.0055, .034), (.004, .034), (.004, .028), (0, .028)], 20)
N = 'flexibles'
# conduits under the feed box
tube(N, 'laiton', [(-.62, .55, .05), (-.60, .42, .08), (-.52, .30, .10), (-.42, .27, .06), (-.33, .28, .02)], .015, 10, k=16, rib=.22)
tube(N, 'noir', [(-.52, .56, .12), (-.52, .40, .14), (-.44, .20, .16), (-.36, .20, .10), (-.33, .28, .08)], .006, 8, k=10)
for i in (0, 1): tube(N, 'peinture_2', [(-.50 + i * .05, .56, .16), (-.48 + i * .05, .47, .17), (-.40, .43 + i * .03, .16), (-.33, .45 + i * .03, .14)], .008, 8, k=10)

# ================================================================ CONSOLE: fixed slideways of the bed
N = 'glissieres'
for s in (-1, 1):
    x = lambda *v: sorted(s * q_ for q_ in v)
    box(N, 'fonte', *x(.165, .296), .797, .830, -.795, -.185, .003); box(N, 'fonte', *x(.180, .280), .790, .800, -.795, -.185, 0)
    for k in range(5): chc(N, (s * .305, .8005, -.76 + k * .13), (0, 1, 0), .006)
screw('vis_transversale', 'acier', (0, .816, -.75), (0, 0, 1), .0115, .53, .014); lathe('ecrou_transversal', 'laiton', (0, .816, -.45), (0, 0, 1), [(.0118, 0), (.024, 0), (.024, .008), (.018, .009), (.018, .045), (.0118, .045), (.0118, 0)], 32)
bearing('roulement_transversal', (0, .816, -.215), (0, 0, 1), .0095, .022, .012, 9)

# ================================================================ TRANSVERSAL: saddle, feed box, front apron
N = 'semelle'
box(N, 'peinture', -.36, .36, .608, .858, -.185, .235, .010, 3)
box(N, 'peinture', -.345, .345, .608, .800, -.80, -.16, .010, 3)
seam(N, -.3315, .3315, .604, .609, -.7985, .2362)
for z in (-.70, -.52, -.36):
    for s in (-1, 1): cyl(N, 'fonte', (s * .344, .70, z), (s, 0, 0), .013, .012, 20, .002); chc(N, (s * .356, .70, z), (s, 0, 0), .008)
for s in (-1, 1): fillet(N, 'peinture', (s * .345, .640, -.186), (s * .345, .795, -.186), (s, 0, 0), (0, 0, -1), .012)
box(N, 'fonte', -.55, .55, .852, .876, -.135, .165, .003)
box(N, 'peinture', .34, .545, .725, .853, -.13, .20, .010, 3)
box(N, 'peinture', -.345, -.17, .69, .845, .225, .262, .005)
prism(N, 'peinture', rrect(-.335, -.18, .70, .835, .010), 'z', .260, .266, .001)
for x, y in corners(-.335, -.18, .70, .835, .012): chc(N, (x, y, .266), (0, 0, 1), .005)
N = 'semelle'
# joints between the castings
seam(N, -.3565, -.3545, .654, .851, -.1712, .2462)
seam(N, .3405, .3425, .724, .854, -.1312, .2012)
prism('tablier', 'noir', [(-.161, .464), (-.181, .4845), (-.181, .6655), (-.1205, .716), (.2355, .716), (.251, .7005), (.251, .5845), (.2255, .559), (.0855, .539), (.0305, .474), (.0155, .464)], 'z', .2345, .2365, 0)
prism(N, 'noir', rrect(-.336, -.179, .699, .836, .0105), 'z', .2612, .2622, 0)
prism('couvercle_avances', 'noir', rrect(-.593, -.362, .594, .843, .0105), 'z', .2447, .2460, 0)
seam('carter_table', -.5985, -.5970, .602, .838, -.094, .236)
fillet('tablier', 'peinture', (-.12, .7150, .236), (.235, .7150, .236), (0, 0, 1), (0, 1, 0), .012)
for x, y in ((-.27, .855), (.27, .855), (.46, .8455)): cyl(N, 'laiton', (x, y, .20), (0, 1, 0), .0055, .007, 6, .001); ball(N, 'laiton', (x, y + .008, .20), .003, 8)
N = 'boite_avances'
# feed gearbox
box(N, 'peinture', -.60, -.355, .585, .85, -.10, .245, .008)
N = 'couvercle_avances'
prism(N, 'peinture', rrect(-.592, -.363, .595, .842, .010), 'z', .244, .256, .002)
for x, y in corners(-.592, -.363, .595, .842, .014) + [(-.478, .609), (-.478, .828)]: chc(N, (x, y, .256), (0, 0, 1), .0055)
for y, x, a in ((.785, -.425, 2.8), (.665, -.455, 1.9)):
    N = 'levier_avance_1' if y > .7 else 'levier_avance_2'
    lathe(N, 'acier', (x, y, .255), (0, 0, 1), [(0, 0), (.030, 0), (.030, .030), (.020, .054), (.018, .058), (0, .058)], 36)
    chc(N, (x, y, .3125), (0, 0, 1), .006)
    p = Vector((x + .075 * cos(a), y + .075 * sin(a), .335)); tube(N, 'acier', [(x, y, .295), (x + .035 * cos(a), y + .035 * sin(a), .312), p], .0052, 10)
    lathe(N, 'noir', p - Vector((cos(a), sin(a), .3)) * .004, (cos(a), sin(a), .3), [(0, 0), (.007, .001), (.013, .014), (.0135, .022), (.010, .031), (0, .035)], 18)
N = 'couvercle_avances'
for x, y, s in ((-.535, .80, 'L A E'), (-.545, .715, 'T S M')):
    box(N, 'noir', x - .032, x + .032, y - .010, y + .010, .2555, .2575, .0005, 1); text(N, 'acier', s, (x, y, .2575), .013, depth=.0004)
N = 'boite_avances'
cyl(N, 'peinture', (-.44, .56, .19), (0, 1, 0), .020, .03, 20); cyl(N, 'peinture', (-.53, .565, .14), (0, 1, 0), .028, .03, 24)
N = 'carter_table'
# sheet-metal guard of the feed drive
prism(N, 'peinture', [(-.598, .595), (-.598, .845), (-.70, .845), (-1.085, .775), (-1.10, .768), (-1.19, .690), (-1.195, .680), (-1.195, .565), (-1.185, .555)], 'z', -.10, .243, .008, 3)
box(N, 'acier_brut', -.725, -.665, .70, .80, .2425, .2440, .0004, 1)
for i in range(9): box(N, 'noir', -.720, -.670, .706 + i * .0102, .7125 + i * .0102, .2437, .2446, 0)
for i in range(3): box(N, 'acier', -.7075 + i * .0125, -.7065 + i * .0125, .703, .797, .2440, .2450, 0)
box(N, 'noir', -.727, -.663, .660, .682, .2425, .2445, .0004, 1); text(N, 'acier', 'Z1C', (-.695, .671, .2445), .013, depth=.0004)
N = 'tablier'
# front apron carrying the two handwheels
prism(N, 'peinture', [(-.16, .465), (-.18, .485), (-.18, .665), (-.12, .715), (.235, .715), (.25, .70), (.25, .585), (.225, .56), (.085, .54), (.03, .475), (.015, .465)], 'z', .23, .425, .012, 3)
prism(N, 'peinture', [(-.13, .575), (-.14, .585), (-.14, .67), (-.10, .70), (.205, .70), (.215, .69), (.215, .59), (.20, .575)], 'z', .42, .432, .004)
for x, y in ((-.165, .645), (-.165, .505), (.232, .60), (.232, .695), (.02, .706), (-.13, .478), (.015, .488)): chc(N, (x, y, .425), (0, 0, 1), .006)
cyl(N, 'peinture', (-.05, .50, .42), (0, 0, 1), .047, .10, 40, .004); cyl(N, 'peinture', (.115, .635, .42), (0, 0, 1), .050, .06, 40, .004); flare(N, 'peinture', (-.05, .50, .4245), (0, 0, 1), .047, .014, 48); flare(N, 'peinture', (.115, .635, .4315), (0, 0, 1), .050, .012, 48)
N = 'selecteur'
# selector box on top, with its guard
prism(N, 'peinture', [(-.045, .715), (-.045, .82), (-.035, .83), (.115, .83), (.125, .82), (.125, .715)], 'z', .24, .385, .005)
prism(N, 'peinture', [(-.06, .24), (.14, .24), (.10, .17), (-.02, .17)], 'y', .80, .872, .004)
prism(N, 'fonte', [(-.030, .375), (.110, .375), (.118, .26), (.085, .19), (-.005, .19), (-.038, .26)], 'y', .829, .834, .001)
for x, z in ((-.018, .36), (.098, .36), (.09, .24), (-.01, .24)): chc(N, (x, .834, z), (0, 1, 0), .006)
box(N, 'acier_brut', .005, .085, .745, .812, .384, .387, .001); cyl(N, 'noir', (.045, .778, .386), (0, 0, 1), .017, .012, 24); box(N, 'noir', .039, .051, .757, .800, .396, .410, .003)
for x in (-.022, .112): tube(N, 'fonte', [(x, .80, .384), (x, .80, .43), (x, .775, .445), (x, .735, .44)], .0042, 8)
tube(N, 'fonte', [(-.022, .735, .44), (.112, .735, .44)], .0042, 8, False)
N = 'semelle'
# clamping handles of the table slide and small nuts
for x in (-.20, .19, .29):
    cyl(N, 'fonte', (x, .835, .232), (0, 0, 1), .011, .020, 16); tube(N, 'fonte', [(x, .838, .247), (x + .010, .815, .262), (x + .022, .765, .285)], .0055, 8)
for x, y in ((-.10, .80), (.21, .78), (.31, .74), (.325, .80)): cyl(N, 'noir', (x, y, .234), (0, 0, 1), .010, .004, 20)
prism(N, 'peinture', [(.145, .70), (.145, .80), (.30, .80), (.325, .76), (.325, .70), (.28, .665), (.19, .665)], 'z', .23, .262, .006)
for x, y in ((.165, .785), (.29, .785), (.305, .70), (.20, .682)): chc(N, (x, y, .262), (0, 0, 1), .0055)
# right-hand bracket of the table handwheel
box(N, 'peinture', .375, .485, .735, .846, .16, .285, .012, 3); cyl(N, 'peinture', (.43, .79, .28), (0, 0, 1), .051, .085, 40, .005)
for x, y in ((.388, .748), (.472, .748)): chc(N, (x, y, .285), (0, 0, 1), .005)
cyl(N, 'acier', (.36, .70, .17), (0, 0, 1), .009, .085, 14)
tube(N, 'acier', [(.36, .70, .25), (.35, .62, .30), (.325, .53, .335)], .0062, 10); lathe(N, 'noir', (.327, .535, .333), (-.25, -.9, .35), [(0, 0), (.008, .001), (.014, .016), (.014, .026), (.010, .036), (0, .040)], 18)
for y, z in ((.77, .02), (.77, -.05)): cyl(N, 'noir', (.544, y, z), (1, 0, 0), .014, .018, 20, .003)

# ================================================================ TABLE with T-slots
N = 'plateau'
L, T0, T1 = .60, .876, .950
prism(N, 'fonte', [(-.152, T0), (-.152, T0 + .014), (-.16, T0 + .020), (-.16, .918), (.16, .918), (.16, .915), (.150, .910), (.150, .896), (.16, .891), (.16, T0 + .012), (.152, T0)], 'x', -L, L, .0015, 1)
for s in (-1, 1): box(N, 'fonte', -L, L, .914, T1, *sorted((s * .16, s * .117)), .002)
rw = .0365; gap = (.234 - 4 * rw) / 5
for i in range(4):
    z0 = -.117 + gap + i * (rw + gap); z1 = z0 + rw; e = .0065
    prism(N, 'fonte', [(z0 + e, .914), (z0 + e, .928), (z0, .930), (z0, T1), (z1, T1), (z1, .930), (z1 - e, .928), (z1 - e, .914)], 'x', -L + .11, L - .10, .0012, 1)
for s in (-1, 1):   # end walls cut by the three drain notches, rounded inner corners
    zs = [-.118, -.060, -.012, .012, .060, .118]
    for a, b in ((-.118, -.064), (-.050, -.007), (.007, .050), (.064, .118)): box(N, 'fonte', *sorted((s * L, s * (L - .045))), .914, T1 - .0004, a, b, .002)
    for k in (-1, 1):
        cx, cz = s * (L - .045), k * .117; r = .022
        pts = [(cx, cz)] + [(cx - s * r + s * r * cos(t), cz - k * r + k * r * sin(t)) for t in [i * pi / 12 for i in range(7)]]
        prism(N, 'fonte', pts, 'y', .914, T1 - .0006, 0)
N = 'butees'
for x in (-.34, -.05, .27):     # trip dogs in the front groove
    box(N, 'fonte', x - .022, x + .022, .884, .922, .158, .176, .003); chc(N, (x, .903, .176), (0, 0, 1), .0065)
    prism(N, 'fonte', [(x - .012, .886), (x + .012, .886), (x + .004, .862), (x - .004, .862)], 'z', .160, .174, .0015)
N = 'plateau'
box(N, 'acier_brut', -.30, .59, .9235, .9455, .1595, .1615, .0005, 1)   # engraved rule
for i in range(88): tick(N, (-.29 + i * .01, .9295 if i % 5 else .932, .1616), (0, 1, 0), (0, 0, 1), .010 if i % 5 else .015)
# end brackets and chip trays
for s in (-1, 1):
    N = 'palier_droit' if s > 0 else 'palier_gauche'
    cyl(N, 'fonte', (s * (L + .001), .867, 0), (s, 0, 0), .0175, .030, 28, .002); bearing('roulement_table_droit' if s > 0 else 'roulement_table_gauche', (s * (L - .006), .867, 0), (1, 0, 0), .0075, .0165, .010, 8)
    a, b = sorted((s * L, s * (L + .022))); box(N, 'peinture', a, b, .858, .945, -.165, .165, .005)
    for z in (-.14, 0, .14): chc(N, (s * (L + .022), .922, z), (s, 0, 0), .0065)
    e = L + .022
    prism(N, 'peinture', [(s * (e - .004), .868), (s * (e - .004), .882), (s * (e + .195), .866), (s * (e + .20), .862), (s * (e + .20), .846), (s * (e + .194), .846), (s * (e + .194), .858)], 'z', -.17, .17, .002)
    if s < 0: box(N, 'peinture', *sorted((s * (e - .002), s * (e + .195))), .868, .915, -.172, -.160, .003)
screw('vis_table', 'acier', (-.575, .866, 0), (1, 0, 0), .0095, 1.15, .015, 10)
lathe('ecrou', 'laiton', (-.03, .866, 0), (1, 0, 0), [(.010, 0), (.0225, 0), (.0225, .008), (.0165, .009), (.0165, .058), (.0155, .060), (.010, .060), (.010, 0)], 36)
for i in range(4): t = pi / 4 + i * pi / 2; chc('ecrou', (-.030, .866 + .0195 * sin(t), .0195 * cos(t)), (-1, 0, 0), .0022)

# ================================================================ HANDWHEELS (axis z, node origin at the wheel centre)
def handwheel(N, c, r, dl):
    x, y, z = c; k = 10; V = N + '_vernier'; N += '_roue'
    cyl(N, 'fonte', (x, y, z - .10), (0, 0, 1), .0125, .10, 24, .002); box(N, 'fonte', x - .002, x + .002, y + .010, y + .0148, z - .07, z - .035, .0008, 1)
    # black moulded wheel: smooth round outside, finger scallops along the inner edge of the rim
    prof = [(0, -.010), (r * .66, -.010), (r * .82, -.016), (r * .93, -.016), (r * .98, -.010), (r, 0), (r * .985, .010), (r * .94, .017),
            (r * .87, .020), (r * .80, .0195), (r * .775, .017), (r * .755, .002), (r * .46, .000), (r * .42, .006), (0, .006)]
    amp = {8: .02, 9: .085, 10: .095, 11: .100}
    lathe(N, 'noir', (x, y, z), (0, 0, 1), prof, 100, lambda t, i: 1 + amp.get(i, 0) * (abs(sin(k * t / 2)) ** .8 - .75))
    lathe(N, 'acier', (x, y, z), (0, 0, 1), [(0, .005), (r * .40, .005), (r * .40, .0085), (r * .38, .010), (0, .010)], 48)
    lathe(N, 'fonte', (x, y, z), (0, 0, 1), [(0, .009), (.024, .009), (.024, .018), (.021, .020), (0, .020)], 32)
    lathe(N, 'acier', (x, y, z), (0, 0, 1), [(0, .019), (.0205, .019), (.0205, .040), (.0185, .043), (.007, .043), (.005, .038), (0, .038)], 48, lambda t, i: 1 + (.02 * (int(t / (2 * pi) * 48 + .5) % 2) if i in (1, 2) else 0))
    # bellows ring then graduated drum behind the wheel
    lathe(V, 'noir', (x, y, z), (0, 0, 1), [(0, -.030), (.040, -.030), (.040, -.024), (.034, -.022), (.034, -.018), (.040, -.016), (.040, -.010), (.030, -.008), (0, -.008)], 40)
    R = .049
    lathe(V, 'acier_brut', (x, y, z), (0, 0, 1), [(0, -dl), (R - .001, -dl), (R, -dl + .001), (R, -.052), (R - .001, -.051), (R - .001, -.049), (R, -.048), (R - .006, -.030), (0, -.030)], 64)
    for i in range(50):
        t = 2 * pi * i / 50; ln = .012 if i % 5 == 0 else .007
        p = Vector((x + R * cos(t), y + R * sin(t), z - .054 - ln / 2)); tick(V, p, (0, 0, 1), (cos(t), sin(t), 0), ln)
        if i % 5 == 0: text(V, 'noir', str(i), (x + R * cos(t), y + R * sin(t), z - .0715), .0062, (cos(t), sin(t), 0), .0001, 1, up=(0, 0, -1))
handwheel('volant_table', (.43, .79, .44), .105, .078)
handwheel('volant_console', (-.05, .50, .60), .107, .084)
handwheel('volant_transversal', (.115, .635, .56), .103, .083)

# ================================================================ COULISSEAU: head slide on the column ways
N = 'chariot_tete'
prism(N, 'peinture', [(-.125, 1.19), (-.137, 1.20), (-.137, 1.535), (-.125, 1.547), (.125, 1.547), (.137, 1.535), (.137, 1.20), (.125, 1.19)], 'z', -.230, -.165, .008, 3)
for s in (-1, 1):
    box(N, 'peinture', *sorted((s * .137, s * .1295)), 1.20, 1.54, -.283, -.20, .004)
    box(N, 'fonte', *sorted((s * .137, s * .118)), 1.205, 1.535, -.300, -.282, .003)
    for y in (1.23, 1.32, 1.42, 1.51): chc(N, (s * .137, y, -.262), (s, 0, 0), .0055)
prism(N, 'peinture', [(-.105, 1.235), (-.125, 1.30), (-.125, 1.44), (-.09, 1.50), (.09, 1.50), (.125, 1.44), (.125, 1.30), (.105, 1.235)], 'z', -.17, -.142, .008, 3)
lathe(N, 'peinture', (0, AY, -.170), (0, 0, 1), [(0, 0), (.133, 0), (.133, .036), (.130, .040), (0, .040)], 72)
N = 'bride_tete'
lathe(N, 'acier_brut', (0, AY, -.1315), (0, 0, 1), [(0, 0), (.1300, 0), (.1300, .0145), (.1290, .0155), (0, .0155)], 72)     # graduated ring, joint A
for i in range(-45, 46):
    if i % 1: continue
    t = pi / 2 + math.radians(i * 2); ln = .010 if i % 5 == 0 else .006
    p = Vector((.1301 * cos(t), AY + .1301 * sin(t), -.1175 - ln / 2)); tick(N, p, (0, 0, 1), (cos(t), sin(t), 0), ln)
N = 'chariot_tete'
for s in (-1, 1):
    hexb(N, (s * .102, 1.213, -.165), (0, 0, 1), .0145); hexb(N, (s * .108, 1.522, -.165), (0, 0, 1), .0125)
    hexb(N, (s * .137, 1.47, -.205), (s, 0, 0), .011)
seam('boite_graissage', -.1165, .0215, 1.546, 1.548, -.2635, -.1635)
tube('boite_graissage', 'laiton', [(.02, 1.575, -.20), (.035, 1.60, -.19), (.055, 1.598, -.19), (.062, 1.58, -.20)], .003, 6)
N = 'boite_graissage'
# lubrication box on top with its sight glass
box(N, 'peinture', -.115, .02, 1.543, 1.615, -.262, -.165, .006, 3)
cyl(N, 'fonte', (-.114, 1.580, -.213), (-1, 0, 0), .020, .004, 32); lathe(N, 'acier', (-.1175, 1.580, -.213), (-1, 0, 0), [(.018, 0), (.018, .006), (.013, .008), (.012, .003), (0, .003)], 6 * 4)
cyl(N, 'laiton', (-.1195, 1.580, -.213), (-1, 0, 0), .009, .002, 5, .0002)
box(N, 'peinture', .04, .115, 1.543, 1.585, -.235, -.168, .005); chc(N, (.060, 1.585, -.20), (0, 1, 0), .006); chc(N, (.095, 1.585, -.20), (0, 1, 0), .006)
for x in (-.095, 0): chc(N, (x, 1.615, -.245), (0, 1, 0), .005); chc(N, (x, 1.615, -.18), (0, 1, 0), .005)
cyl(N, 'noir', (-.06, 1.58, -.166), (0, 0, 1), .009, .014, 14)

# ================================================================ TETE_A: round body and motor-like bell, turns about z
N = 'corps_tete'
lathe(N, 'peinture', (0, AY, -.1155), (0, 0, 1), [(0, 0), (.127, 0), (.129, .002), (.129, .020), (.122, .034), (.108, .048), (.050, .050), (.050, .075), (0, .075)], 72)
RB = .114; N = 'cloche'
lathe(N, 'peinture', (BX, AY, 0), (-1, 0, 0), [(0, .216), (.050, .214)] + [(.050 + (RB - .062) * cos(t), .148 + .054 * sin(t)) for t in [i * pi / 10 for i in range(4, -1, -1)]] + [(RB - .012, .015), (RB - .012, .0205), (RB, .0205), (RB, .085), (RB, .150)] + [(.058 + (RB - .058) * cos(t), .150 + .062 * sin(t)) for t in [i * pi / 18 for i in range(1, 10)]] + [(.057, .226), (.055, .228), (0, .228)], 72)
N = 'couvercle_cloche'
lathe(N, 'acier', (BX, AY, 0), (-1, 0, 0), [(0, .226), (.050, .226), (.050, .234), (.047, .237), (0, .237)], 48)
for i in range(3): t = i * 2 * pi / 3 + .5; chc(N, (BX - .237, AY + .034 * sin(t), .034 * cos(t)), (-1, 0, 0), .004)
N = 'bride_graduee'
lathe(N, 'acier_brut', (BX, AY, 0), (-1, 0, 0), [(RB - .026, 0), (RB + .0015, 0), (RB + .003, .001), (RB + .003, .019), (RB + .0015, .020), (RB - .026, .020), (RB - .026, 0)], 90)
for i in range(8): t = 2 * pi * i / 8 + .2; chc(N, (BX - .016, AY + (RB - .018) * sin(t), (RB - .018) * cos(t)), (-1, 0, 0), .005)    # graduated ring, joint B
for i in range(90):
    t = 2 * pi * i / 90; ln = .0085 if i % 5 == 0 else .005; r = RB + .003
    c = Vector((BX - .001 - ln / 2, AY + r * sin(t), r * cos(t))); tick(N, c, (1, 0, 0), (0, sin(t), cos(t)), ln)
    if i % 5 == 0: text(N, 'noir', str(min(i * 4, 360 - i * 4)), (BX - .0145, AY + r * sin(t), r * cos(t)), .0062, (0, sin(t), cos(t)), .0001, 1, up=(1, 0, 0))
N = 'corps_tete'
for t in (.7, pi - .7, pi + .7, -.7): hexb(N, (.112 * cos(t), AY + .112 * sin(t), -.0965), (0, 0, 1), .010)
N = 'couvercle_cloche'
tube(N, 'noir', [(BX - .236, AY + .005, .006), (BX - .262, AY + .004, .010), (BX - .285, AY - .035, .015), (BX - .265, AY - .095, .010), (BX - .19, AY - .135, -.02), (BX - .13, AY - .13, -.05), (BX - .10, AY - .10, -.07)], .0065, 10, k=8)
cyl(N, 'noir', (BX - .236, AY + .005, .006), (-1, 0, 0), .011, .016, 6, .002)
N = 'cloche'
box(N, 'peinture', -.105, -.065, AY + .100, AY + .130, -.03, .01, .004); chc(N, (-.085, AY + .13, -.01), (0, 1, 0), .006)

# ================================================================ TETE_B: spindle housing, turns about x
N = 'bloc_broche'
lathe(N, 'peinture', (BX + .0005, AY, 0), (1, 0, 0), [(0, .066), (.082, .066), (.082, .004), (.086, 0), (RB + .001, 0), (RB + .003, .002), (RB + .003, .012), (RB, .016), (RB * .97, .030), (.095, .050), (.085, .072), (0, .076)], 72)
def oct_(a, b, c): return [(-a + c, -b), (-a, -b + c), (-a, b - c), (-a + c, b), (a - c, b), (a, b - c), (a, -b + c), (a - c, -b)]
prism(N, 'peinture', [(SX + p[0], p[1]) for p in oct_(.056, .060, .018)], 'y', AY - .158, AY + .132, .007, 3, pocket(0, -1, (0, AY - .078, -.044), (0, AY + .078, .044), .085))
box(N, 'peinture', .040, .105, AY - .085, AY + .085, -.103, .103, .020, 4, hook=pocket(0, -1, (0, AY - .070, -.066), (0, AY + .070, .066), .060))
prism(N, 'peinture', [(SX + p[0], p[1]) for p in oct_(.050, .072, .018)], 'y', AY - .150, AY - .105, .006, 3)
cyl(N, 'peinture', (SX, AY + .130, 0), (0, 1, 0), .046, .014, 40, .003); cyl(N, 'fonte', (SX, AY + .143, 0), (0, 1, 0), .030, .010, 32)
for s in (-1, 1):
    for k in (-1, 1):
        cyl(N, 'peinture', (.080, AY + k * .070, s * .082), (1, 0, 0), .021, .034, 28, .004); flare(N, 'peinture', (.104, AY + k * .070, s * .082), (1, 0, 0), .0205, .006, 28); hexb(N, (.113, AY + k * .070, s * .082), (1, 0, 0), .0115)
chc(N, (.112, AY, .082), (1, 0, 0), .008); cyl(N, 'laiton', (SX + .055, AY + .05, 0), (1, 0, 0), .007, .004, 6)
cyl(N, 'fonte', (SX + .055, AY - .06, 0), (1, 0, 0), .013, .004, 24)
lathe(N, 'fonte', (SX, AY - .157, 0), (0, -1, 0), [(0, 0), (.052, 0), (.052, .008), (.049, .011), (0, .011)], 48)
for i in range(6): t = i * pi / 3; chc(N, (SX + .044 * cos(t), AY - .168, .044 * sin(t)), (0, -1, 0), .0045, .004)

# ================================================================ BROCHE: spindle, drawbar, collet chuck, two-flute end mill
N = 'arbre_broche'
lathe(N, 'acier', (SX, AY - .160, 0), (0, -1, 0), [(0, 0), (.0365, 0), (.0365, .023), (.0350, .025), (.020, .025), (.0135, -.030), (0, -.030)], 48)
lathe(N, 'acier', (SX, AY - .162, 0), (0, 1, 0), [(0, 0), (.030, 0), (.030, .024), (.0225, .025), (.0225, .072), (.0215, .073), (.0185, .073), (.0185, .150), (.0165, .151), (.0165, .270), (.0155, .272), (.0085, .272), (.0085, .262), (0, .262)], 40)
for t in (0, pi): box(N, 'fonte', SX + .0185 * cos(t) - .002, SX + .0185 * cos(t) + .002, AY + .010, AY + .040, -.003, .003, .0008, 1)
lathe('ecrou_roulement', 'fonte', (SX, AY + .096, 0), (0, 1, 0), [(.0165, 0), (.0245, 0), (.0245, .009), (.0165, .009), (.0165, 0)], 24, lambda t, i: .90 if i in (1, 2) and (4 * t / (2 * pi)) % 1 < .17 else 1)
for s in (-1, 1): box(N, 'fonte', SX + s * .029 - .0065, SX + s * .029 + .0065, NY - .008, NY + .002, -.008, .008, .0015)
for k in (0, 1): bearing('roulement_bas_%d' % (2 - k), (SX, AY - .1265 + k * .0205, 0), (0, 1, 0), .0225, .044, .019, 13)
bearing('roulement_haut', (SX, AY + .085, 0), (0, 1, 0), .0165, .036, .016, 11)
# bevel gears: column shaft (z) -> head shaft (x) -> spindle (y)
Z1 = 24
N = 'couple_conique'
bevelgear(N, (SX, AY, 0), (-1, 0, 0), .031, Z1, 0, .008); bevelgear('roue_conique', (SX, AY, 0), (0, 1, 0), .031, Z1, pi / Z1, .012)
lathe(N, 'acier', (SX - .030, AY, 0), (-1, 0, 0), [(0, 0), (.0125, 0), (.0125, .016), (0, .016)], 28)
bevelgear('pignon_conique_2', (0, AY, 0), (1, 0, 0), .034, 26, 0, .008); bevelgear('pignon_conique_1', (0, AY, 0), (0, 0, -1), .034, 26, pi / 26, .012)
N = 'arbre_renvoi'
cyl(N, 'acier', (0, AY, -.045), (0, 0, -1), .013, .105, 32); bearing('roulement_renvoi', (0, AY, -.085), (0, 0, 1), .0135, .032, .014, 10)
for i in range(6): t = i * pi / 3; box(N, 'acier', .013 * cos(t) - .002, .013 * cos(t) + .002, AY + .013 * sin(t) - .002, AY + .013 * sin(t) + .002, -.150, -.105, .0006, 1, Matrix.Rotation(t, 3, 'Z'))
N = 'mandrin'
lathe(N, 'acier', (SX, NY - .001, 0), (0, 1, 0), [(0, 0), (.0195, 0), (.0135, .052), (.0085, .053), (.0085, .072), (0, .072)], 36)
lathe(N, 'fonte', (SX, NY, 0), (0, -1, 0), [(0, 0), (.0245, 0), (.0245, .003), (.0215, .005), (.0215, .009), (.0245, .011), (.0245, .016), (.018, .020), (.0175, .034), (0, .034)], 40)
N = 'ecrou_pince'
lathe(N, 'acier', (SX, NY - .033, 0), (0, -1, 0), [(0, 0), (.0195, 0), (.0205, .001), (.0205, .018), (.0145, .026), (.009, .026), (0, .026)], 48, lambda t, i: 1 - (.09 * (math.cos(6 * t) > .55) if i in (2, 3) else 0))
TIP = NY - .115
def mill(r, top, flute, tip, turns):
    bm = bmesh.new(); n, m = 40, 44; rings = []
    for j in range(m + 1):
        y = flute + (tip - flute) * j / m; ph = 2 * pi * turns * j / m; ring = []
        for i in range(n):
            t = 2 * pi * i / n; a = (t % pi) / pi            # two flutes: land, sharp edge, gullet, heel
            q = 1.0 if a < .16 else (.40 + .58 * ((a - .30) / .70) ** 1.25 if a > .30 else 1 - (a - .16) / .14 * .60)
            k = min(j / 5, 1); q = 1 + (q - 1) * k
            ring.append(bm.verts.new((SX + r * q * cos(t - ph), y, r * q * sin(t - ph))))
        rings.append(ring)
    for A, B in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    c = bm.verts.new((SX, tip + r * .10, 0)); 
    for i in range(n): bm.faces.new((rings[-1][i], rings[-1][(i + 1) % n], c))
    bm.faces.new(rings[0]); add(N, 'acier', bm)
N = 'fraise'
cyl(N, 'acier', (SX, NY - .055, 0), (0, -1, 0), .008, .020, 28, .0005)
mill(.008, NY - .060, NY - .072, TIP, .62)
N = 'tirant'
cyl(N, 'acier', (SX, AY + .152, 0), (0, -1, 0), .0062, .262, 20)
lathe(N, 'fonte', (SX, AY + .150, 0), (0, 1, 0), [(0, 0), (.0095, 0)] + [(.0078 if i % 2 else .0095, .0022 * i) for i in range(1, 26)] + [(0, .057)], 16)
hexb(N, (SX, AY + .205, 0), (0, 1, 0), .0145, .016)
hexb('ecrou_tirant', (SX, AY + .152, 0), (0, 1, 0), .0155, .010)

# ================================================================ inside of the column (reconstruction of principle)
M = .0025; t12 = math.atan2(G2[1] - G1[1], G2[0] - G1[0]); t23 = math.atan2(G3[1] - G2[1], G3[0] - G2[0])
for k, z, z0, w in GEARS:
    ph = t12 if k == 0 else (t12 + pi + pi / z if z != 24 else t23) if k == 1 else t23 + pi + pi / z      # teeth in mesh at rest
    spur('pignon_%s_%d' % (SHAFTS[k][0], z), *SHAFTS[k][2], z0, z0 + w, z, M, ph)
for a, _, (x, y), r, _, _ in SHAFTS:
    N = 'arbre_' + a; cyl(N, 'acier', (x, y, -.548), (0, 0, 1), r, .206, 28, .0012)
    for i in range(6): t = i * pi / 3; box(N, 'acier', x + r * cos(t) - .0016, x + r * cos(t) + .0016, y + r * sin(t) - .0016, y + r * sin(t) + .0016, -.528, -.365, .0005, 1, Matrix.Rotation(t, 3, 'Z'), False)
    for z, e in ((-.541, 'ar'), (-.350, 'av')): bearing('roulement_%s_%s' % (a, e), (x, y, z), (0, 0, 1), r, r + .0165, .011, 9, 24)
for i, ((x, y), z) in enumerate((((MX - .045, MY + .052), -.4705), ((MX - .055, MY - .015), -.4235))):
    N = 'fourchette_%d' % (i + 1)
    cyl(N, 'acier', (x, y, -.548), (0, 0, 1), .0055, .206, 16); cyl(N, 'laiton', (x, y, z - .011), (0, 0, 1), .0125, .022, 20)
    arc = [(cos(t) , sin(t)) for t in [math.radians(a) for a in range(100, 261, 16)]]
    prism(N, 'laiton', [(x + .030 + .034 * c, y - .012 + .034 * d) for c, d in arc] + [(x + .030 + .025 * c, y - .012 + .025 * d) for c, d in arc[::-1]], 'z', z - .003, z + .003, .0008, 1)
N = 'vis_verticale'
screw(N, 'acier', (0, .80, -.262), (0, 1, 0), .0125, .72, .016, 10); lathe('ecrou_vertical', 'laiton', (0, 1.28, -.262), (0, 1, 0), [(.013, 0), (.021, 0), (.021, .055), (.013, .055), (.013, 0)], 32)
bearing('roulement_vertical', (0, 1.533, -.262), (0, 1, 0), .0105, .0215, .012, 9)

# ================================================================ ambient occlusion per vertex
from mathutils.bvhtree import BVHTree
RANGE, NDIR = .35, 64
DIRS = [Vector((math.sqrt(1 - z * z) * cos(a), math.sqrt(1 - z * z) * sin(a), z)) for z, a in ((1 - (2 * i + 1) / NDIR, i * pi * (3 - math.sqrt(5))) for i in range(NDIR))]
def tree(names, ground):
    V, F = [], []
    for n in names:
        k = len(V); BM[n].verts.ensure_lookup_table(); BM[n].verts.index_update()
        V += [v.co.copy() for v in BM[n].verts]; F += [[k + v.index for v in f.verts] for f in BM[n].faces]
    if ground: k = len(V); V += [Vector((x, y, 0)) for x, y in ((-5, -5), (5, -5), (5, 5), (-5, 5))]; F.append([k, k + 1, k + 2, k + 3])
    return BVHTree.FromPolygons(V, F)
def occlusion(me, shift, bvh, own):
    """Fixed set of directions (no noise), cosine weighted, linear falloff over RANGE. A vertex buried in, or flush against,
    another part falls back to the occlusion of its own part, so no black halo appears and exploded parts stay clean."""
    memo = {}; out = []; nor = me.corner_normals; bad = {}
    def shoot(tr, o, n):
        w = h = back = 0; cast = tr.ray_cast
        for d in DIRS:
            c = n.dot(d)
            if c > .04:
                w += c; _, m, _, t = cast(o, d, RANGE)
                if t is not None:
                    h += c * (1 - t / RANGE)
                    if m.dot(d) > 0: back += c
        return 1 - 1.05 * h / w, back / w
    keys = []
    for i, l in enumerate(me.loops):
        n = nor[i].vector; key = (l.vertex_index, round(n.x, 1), round(n.y, 1), round(n.z, 1)); keys.append(key)
        if key not in memo:
            o = me.vertices[l.vertex_index].co + shift + n * .0012; g, b = shoot(bvh, o, n)
            if b > .3 or g < .16:
                g2, b2 = shoot(own, o, n) if own is not bvh else (g, b); g = max(g, .9 * g2)
                if b2 > .3: bad[key] = 1
            memo[key] = max(g, .06)
    # vertices buried in their own part take the mean of their clean neighbours
    near = {}
    if bad:
        val = {}
        for k, g in memo.items():
            if k not in bad: val.setdefault(k[0], []).append(g)
        for e in me.edges: a, b = e.vertices; near.setdefault(a, []).append(b); near.setdefault(b, []).append(a)
        for k in bad:
            q = [x for v in near.get(k[0], ()) for x in val.get(v, ())]; memo[k] = .85 * sum(q) / len(q) if q else .35
    for k in keys: g = memo[k]; out += (g, g, g, 1)
    return out

# ================================================================ objects, hierarchy, export
ALL = tree([n for n in NODES if n not in INNER], True); OWN = {n: tree([n], False) for n in PARTS if n not in GROUPS}; EMPTY = [n for n in PARTS if n not in GROUPS and not BM[n].verts]; assert not EMPTY, EMPTY
objs = {}; BAKE = 'sans-ao' not in __import__('sys').argv
for name, (par, o, ex) in NODES.items():
    if name in GROUPS:
        ob = bpy.data.objects.new(name, None); ob.empty_display_size = .02; bpy.context.scene.collection.objects.link(ob); objs[name] = ob
        for k, v in ex.items(): ob[k] = v
        assert not BM[name].verts, name
        continue
    me = bpy.data.meshes.new(name)
    for m in MATS: me.materials.append(mats[m])
    bm = BM[name]; bmesh.ops.translate(bm, verts=bm.verts, vec=-g2b(o)); bm.to_mesh(me); bm.free()
    used = sorted({p.material_index for p in me.polygons}); names = list(MATS)
    remap = {u: i for i, u in enumerate(used)}; idx = [remap[p.material_index] for p in me.polygons]
    me.materials.clear()
    for u in used: me.materials.append(mats[names[u]])
    me.polygons.foreach_set('material_index', idx)
    me.set_sharp_from_angle(angle=math.radians(38))
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); objs[name] = ob
    wn = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); wn.keep_sharp = True; wn.weight = 60
    ev = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = ev; ev.name = name
    if BAKE:
        ca = ev.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); ca.data.foreach_set('color', occlusion(ev, g2b(o), OWN[name] if name in INNER else ALL, OWN[name]))
        ev.color_attributes.active_color = ca
    for k, v in ex.items(): ob[k] = v
def place(ob, par, o):
    po = NODES[par][1] if par else (0, 0, 0)
    ob.parent = objs.get(par); ob.location = g2b(Vector(o) - Vector(po))
for name, (par, o, ex) in NODES.items(): place(objs[name], par, o)
for name, o in (('nez_broche', (SX, NY, 0)), ('pointe_fraise', (SX, TIP, 0))):
    e = bpy.data.objects.new(name, None); e.empty_display_size = .02; bpy.context.scene.collection.objects.link(e); place(e, 'broche', o)

tot = 0; TMP = OUT.replace('fraiseuse.glb', '.fraiseuse-tmp.glb')
for n, ob in objs.items():
    if not ob.data: continue
    ob.data.calc_loop_triangles(); k = len(ob.data.loop_triangles); tot += k; print('TRI', n, k)
bpy.ops.export_scene.gltf(filepath=TMP, export_format='GLB', export_yup=True, export_apply=True, export_extras=True,
                          export_texcoords=False, export_tangents=False, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_cameras=False, export_lights=False)
# COLOR_0 to 8 bits: a third of the weight of the attribute, no visible loss
import struct, json, array
raw = open(TMP, 'rb').read(); nj = struct.unpack('<I', raw[12:16])[0]; js = json.loads(raw[20:20 + nj]); bn = raw[28 + nj:]; col = {p['attributes'].get('COLOR_0') for m in js['meshes'] for p in m['primitives']}
views, blob = [], bytearray()
use = {a['bufferView']: i for i, a in enumerate(js['accessors'])}
for i, v in enumerate(js['bufferViews']):
    d = bn[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]; a = js['accessors'][use[i]]
    if use[i] in col and a['componentType'] == 5123: d = bytes((x + 128) // 257 for x in array.array('H', d)); a['componentType'] = 5121; a['normalized'] = True
    v['byteOffset'] = len(blob); v['byteLength'] = len(d); blob += d + b'\0' * (-len(d) % 4)
js['buffers'] = [{'byteLength': len(blob)}]; h = json.dumps(js, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(TMP, 'wb').write(struct.pack('<4sIII4s', b'glTF', 2, 28 + len(h) + len(blob), len(h), b'JSON') + h + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
os.replace(TMP, OUT)     # atomic: the page never reads a half-written file
print('PARTS', len(PARTS)); print('SECONDS', round(time.time() - T0_, 1)); print('TOTAL', tot, 'triangles', os.path.getsize(OUT), 'octets')
