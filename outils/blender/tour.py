"""Tour parallele H. Ernault-Somua Cholet 435 -> public/modeles/tour.glb
Usage : blender -b -t 2 -P outils/blender/tour.py
Toute la geometrie est ecrite dans le repere du site (metres, Y en haut, operateur vers +Z),
puis convertie pour Blender. Un maillage par couple (noeud, materiau).
Cotes relevees a l'oeil sur photos, calees sur la hauteur d'axe 1.10 m et l'entre-pointes 1 m."""
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

RACINE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
FINAL = os.path.join(RACINE, 'public', 'modeles', 'tour.glb'); SORTIE = FINAL[:-4] + '.tmp.glb'      # ecrit a cote, puis renomme
AXE = 1.10
bpy.ops.wm.read_factory_settings(use_empty=True)

def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]

MATS = {  # couleur, metal, rugosite
    'peinture': ('527a69', 0, .42), 'peinture_2': ('37524a', 0, .55), 'acier': ('c9ccce', 1, .28), 'acier_brut': ('a9acac', 1, .42),
    'fonte': ('6d6a66', .85, .48), 'noir': ('1d1f20', 0, .5), 'laiton': ('b8924a', 1, .32),
    'rouge': ('b3261e', 0, .4), 'plaque': ('d8c67c', 0, .5)}
for n, (h, m, r) in MATS.items():
    mt = bpy.data.materials.new(n); mt.use_nodes = True
    b = mt.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(h)
    b.inputs['Metallic'].default_value = m; b.inputs['Roughness'].default_value = r
    mt.use_backface_culling = True

# ---------------------------------------------------------------- noeuds : parent, origine absolue
OX = .30                       # position neutre de l'outil
YV, YB, YC, ZV = .792, .728, .672, .192   # vis-mere, barre de chariotage, barre de commande
NOEUDS = {
    'bati': (None, (0, 0, 0)), 'broche': (None, (0, AXE, 0)),
    'chariot': (None, (OX, AXE, 0)), 'transversal': ('chariot', (OX, AXE, .06)),
    'volant_chariot': ('chariot', (OX + .135, .775, .40)),
    'volant_transversal': ('chariot', (OX + .05, .905, .40)),
    'pointe_outil': ('transversal', (OX, AXE, .06)),
    'contre_pointe': (None, (1.0, AXE, 0)), 'vis_mere': (None, (0, YV, ZV)),
    'barre_chariotage': (None, (0, YB, ZV)), 'leviers': (None, (-.672, .945, .25))}
SOUS = {'bati': 'socle_g socle_d plaque_435 levier_marche bac frein banc butee cremaillere palier_barres barre_commande poupee poupee_capot poupee_facade poupee_porte palier_av boite_avances boite harnais fourchette_volee graissage courroies moteur dosseret armoire protecteur grille_g grille_d grille_moteur',
        'poupee_capot': 'bouton_capot', 'boite_avances': 'bouton_1 bouton_2 bouton_3 bouton_4 bouton_5',
        'boite': 'poulie_boite flasque_g flasque_d arbre_1 arbre_2 arbre_3 baladeur_double baladeur_triple roue_37 roue_32 roue_41 fourchette_double fourchette_triple accouplement',
        'harnais': 'arbre_harnais roue_112 roue_43 roulement_hg roulement_hd',
        'broche': 'mandrin mors_1 mors_2 mors_3 arbre_broche ecrou_broche poupee_poulie pignon_41 clabot roue_63 roue_82 roulement_av roulement_ar',
        'chariot': 'trainard tablier arrosage pare_copeaux plastron levier_avances leviers_tablier ecrou_vis_haut ecrou_vis_bas',
        'transversal': 'coulisse petit_chariot manivelle tourelle levier_tourelle porte_outil', 'contre_pointe': 'corps_cp fourreau pointe vernier_cp volant_cp levier_fourreau levier_banc'}
for p_, l_ in SOUS.items():
    for n_ in l_.split(): NOEUDS[n_] = (p_, NOEUDS[p_][1])
NOEUDS['leviers'] = ('poupee_facade', NOEUDS['leviers'][1])
for n_ in ('levier_h1', 'levier_h2', 'levier_inverseur'): NOEUDS[n_] = ('leviers', NOEUDS['leviers'][1])
# Vue eclatee : [dx, dy, dz] relatif au parent (les vecteurs s'ajoutent le long de la hierarchie), et depart dans la sequence.
U, V = .22, .84                                                        # montee de tout ce qui repose sur les socles ; montee de la broche
_r = lambda k, r=.11: (.80, r * math.cos(k * 2 * math.pi / 3), r * math.sin(k * 2 * math.pi / 3))
_c = ((0, U, .50), .46)                                                # tablier, barres et boite des avances avancent ensemble
ECLATE = {  # nom : (vecteur, ordre, nom d'atelier)
    'protecteur': ((.42, U + .34, -.42), .00, 'Protège-mandrin'), 'grille_g': ((0, 0, .34), .02, 'Grille du socle gauche'), 'grille_d': ((0, 0, .32), .02, 'Grille du socle droit'),
    'grille_moteur': ((-.60, 0, -.75), .02, 'Grille latérale du socle'), 'poupee_porte': ((-.60, U, -.75), .03, 'Porte latérale de la poupée'), 'plaque_435': ((0, .0, .20), .02, 'Plaque Cholet 435'),
    'levier_marche': ((0, 0, .26), .04, 'Sélecteur de la boîte de vitesses'),
    'poupee_capot': ((0, U + .36, -.80), .04, 'Capot de la poupée'), 'bouton_capot': ((0, .12, 0), .10, 'Bouton du capot'), 'dosseret': ((0, 0, -.60), .06, 'Dosseret'), 'armoire': ((0, 0, -.62), .06, 'Armoire électrique'),
    'courroies': ((-1.40, 0, 0), .08, 'Six courroies trapézoïdales'), 'boite': ((0, 0, 0), .10, 'Boîte à six rapports'),
    'poulie_boite': ((-1.22, 0, 0), .12, 'Poulie de 155 mm'), 'flasque_g': ((-1.13, 0, 0), .14, 'Flasque gauche et roulements'),
    'roue_37': ((-1.10, 0, 0), .16, 'Roue de 37 dents'), 'baladeur_triple': ((-1.05, 0, 0), .16, 'Baladeur triple 46/51/42'), 'fourchette_triple': ((-1.00, 0, .10), .16, 'Fourchette du baladeur triple'), 'fourchette_double': ((-1.00, 0, 0), .16, 'Fourchette du baladeur double'),
    'roue_32': ((-1.08, 0, 0), .17, 'Roue de 32 dents'), 'baladeur_double': ((-1.02, 0, 0), .17, 'Baladeur double 31/21'), 'roue_41': ((-1.02, 0, 0), .18, 'Roue de 41 dents'),
    'arbre_3': ((-.92, 0, 0), .20, 'Arbre de sortie cannelé'), 'arbre_2': ((-.90, 0, 0), .20, 'Arbre intermédiaire cannelé'), 'arbre_1': ((-.88, 0, 0), .20, 'Arbre d’entrée cannelé'),
    'flasque_d': ((-.85, 0, 0), .22, 'Flasque droit et roulements'), 'accouplement': ((-.83, 0, 0), .23, 'Accouplement'), 'moteur': ((-.76, 0, 0), .24, 'Moteur électrique'),
    'contre_pointe': ((.40, U, 0), .20, 'Contre-poupée'), 'pointe': ((-.27, 0, 0), .26, 'Contre-pointe'), 'fourreau': ((-.14, 0, 0), .28, 'Fourreau'), 'volant_cp': ((.26, 0, 0), .26, 'Volant de contre-poupée'), 'vernier_cp': ((.10, 0, 0), .28, 'Tambour gradué du fourreau'),
    'levier_fourreau': ((0, .16, 0), .26, 'Levier de blocage du fourreau'), 'levier_banc': ((0, 0, -.18), .26, 'Levier de blocage sur le banc'), 'corps_cp': ((0, 0, 0), .26, 'Corps de contre-poupée'),
    'chariot': ((.62, U, 0), .24, 'Chariot longitudinal'), 'transversal': ((0, 0, 0), .28, 'Chariot transversal'), 'levier_tourelle': ((0, .66, 0), .26, 'Levier de serrage de la tourelle'), 'porte_outil': ((-.14, .50, 0), .28, 'Outil à charioter'),
    'tourelle': ((0, .50, 0), .28, 'Tourelle carrée'), 'petit_chariot': ((0, .37, 0), .32, 'Petit chariot orientable'), 'manivelle': ((.14, .37, 0), .32, 'Manivelle du petit chariot'), 'coulisse': ((0, .24, 0), .36, 'Coulisse transversale'),
    'arrosage': ((.10, .24, -.16), .30, 'Flexible d’arrosage'), 'trainard': ((0, .12, 0), .40, 'Traînard'),
    'poupee_facade': ((0, U, .80), .40, 'Façade de la poupée'), 'leviers': ((0, 0, .10), .42, 'Moyeu des leviers de harnais'), 'levier_h1': ((.075, .115, .10), .46, 'Levier de gamme'), 'levier_h2': ((-.13, .052, .10), .46, 'Levier volée-harnais'), 'levier_inverseur': ((0, 0, .14), .46, 'Levier inverseur'),
    'volant_chariot': ((0, 0, .72), .42, 'Volant du chariot longitudinal'), 'volant_transversal': ((0, 0, .66), .42, 'Volant du chariot transversal'), 'tablier': ((0, 0, .50), .46, 'Tablier'),
    'plastron': ((0, 0, .58), .44, 'Plaque des avances'), 'levier_avances': ((0, 0, .70), .43, 'Levier des avances'), 'leviers_tablier': ((0, 0, .64), .44, 'Leviers d’embrayage'), 'pare_copeaux': ((-.14, 0, .50), .46, 'Tôle pare-copeaux'),
    'ecrou_vis_haut': ((0, .045, .26), .46, 'Demi-écrou supérieur de vis-mère'), 'ecrou_vis_bas': ((0, -.045, .26), .46, 'Demi-écrou inférieur de vis-mère'),
    'boite_avances': _c + ('Boîte des avances',), 'vis_mere': _c + ('Vis-mère',), 'barre_chariotage': _c + ('Barre de chariotage',), 'barre_commande': _c + ('Barre de commande',), 'palier_barres': _c + ('Palier des barres',),
    **{'bouton_%d' % i: ((0, 0, .13), .44, 'Bouton d’avance et de filetage n° %d' % i) for i in range(1, 6)},
    'frein': ((0, 0, .34), .50, 'Pédale de frein'), 'bac': ((0, 0, .66), .54, 'Bac à copeaux'),
    'poupee': ((0, U, 0), .56, 'Carter de poupée'), 'banc': ((0, U, 0), .56, 'Banc'), 'cremaillere': ((0, U, .24), .56, 'Crémaillère'), 'butee': ((0, U + .14, 0), .56, 'Butée de fin de course'),
    'fourchette_volee': ((0, U + .42, .36), .54, 'Fourchette du clabot'), 'graissage': ((0, U + .30, 0), .56, 'Rampe de graissage'),
    'broche': ((0, U + V, 0), .56, 'Broche'), 'palier_av': ((0, U + V, 0), .56, 'Palier avant de broche'), 'harnais': ((0, U + .40, 0), .60, 'Double harnais'),
    'mors_1': (_r(0), .72, 'Mors n° 1'), 'mors_2': (_r(1), .72, 'Mors n° 2'), 'mors_3': (_r(2), .72, 'Mors n° 3'), 'mandrin': ((.80, 0, 0), .72, 'Mandrin trois mors'),
    'arbre_broche': ((.55, 0, 0), .76, 'Arbre de broche creux'), 'roulement_av': ((0, 0, 0), .76, 'Roulement avant'), 'roue_82': ((.09, 0, 0), .76, 'Roue de 82 dents (harnais 1/16)'), 'roue_63': ((.08, 0, 0), .76, 'Roue de 63 dents (harnais 1/4)'),
    'clabot': ((.04, 0, 0), .76, 'Clabot de volée'), 'pignon_41': ((-.07, 0, 0), .76, 'Pignon de 41 dents et manchon'), 'roulement_ar': ((-.20, 0, 0), .76, 'Roulement arrière'), 'poupee_poulie': ((-.27, 0, 0), .76, 'Poulie de 134 mm'), 'ecrou_broche': ((-.35, 0, 0), .76, 'Écrou arrière de broche'),
    'roulement_hd': ((.46, 0, 0), .80, 'Roulement droit du harnais'), 'arbre_harnais': ((.28, 0, 0), .80, 'Arbre de harnais et pignon de 14'), 'roue_43': ((0, 0, 0), .80, 'Pignon de 43 dents'), 'roue_112': ((-.04, 0, 0), .80, 'Roue de 112 dents'), 'roulement_hg': ((-.16, 0, 0), .80, 'Roulement gauche du harnais'),
    'socle_g': ((0, 0, 0), 0, 'Socle gauche'), 'socle_d': ((0, 0, 0), 0, 'Socle droit')}
def lignee(n):
    out = []
    for m, (pa, _) in NOEUDS.items():
        q = m
        while q and q != n: q = NOEUDS[q][0]
        if q: out.append(m)
    return tuple(out)
SEULS = lignee('boite') + ('arbre_broche', 'pignon_41', 'roue_63', 'roue_82', 'clabot', 'poupee_poulie') + lignee('harnais') + ('fourchette_volee', 'graissage', 'courroies', 'moteur', 'ecrou_vis_haut', 'ecrou_vis_bas')
GEO = {}                       # (noeud, mat) -> [verts, faces]
N = 'bati'

def noeud(n):
    global N; N = n

PAS_AO = .048
FIXES = tuple(SOUS['bati'].split()) + ('vis_mere', 'barre_chariotage')
def decoupe(bm):
    if N in SEULS: return
    for k in range(3):
        c = [v.co[k] for v in bm.verts]; lo, hi = min(c), max(c)
        if hi - lo < .07: continue
        n = int((hi - lo) / (PAS_AO if N not in FIXES else .074) + .5); no = Vector((0, 0, 0)); no[k] = 1
        for i in range(1, n):
            q = lo + (hi - lo) * i / n; F_ = []
            for f in bm.faces:
                e = [v.co[k] for v in f.verts]; a, b = min(e), max(e)
                if a < q - 1e-3 and b > q + 1e-3 and b - a > (.065 if N not in FIXES else .095): F_.append(f)
            if F_:
                g = set(F_)
                for f in F_: g.update(f.edges); g.update(f.verts)
                bmesh.ops.bisect_plane(bm, geom=list(g), dist=1e-5, plane_co=no * q, plane_no=no)

def add(mat, bm, M=None, recalc=True):
    if recalc: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if M is not None: bm.transform(M)
    decoupe(bm)
    v, f = GEO.setdefault((N, mat), ([], [])); o = len(v)
    bm.verts.index_update()
    v.extend(x.co.copy() for x in bm.verts)
    f.extend([o + x.index for x in q.verts] for q in bm.faces)
    bm.free()

def bevel(bm, b, seg):
    if b <= 0: return
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .3], offset=b, offset_type='OFFSET',
                    segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)

def box(mat, x0, x1, y0, y1, z0, z1, b=.004, seg=2, M=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    bevel(bm, min(b, .45 * min(x1 - x0, y1 - y0, z1 - z0)), seg); add(mat, bm, M)

def prism(mat, poly, axe, a0, a1, b=.004, seg=2, M=None):
    """poly : (z,y) si axe x ; (x,z) si axe y ; (x,y) si axe z"""
    f = {'x': lambda p, a: (a, p[1], p[0]), 'y': lambda p, a: (p[0], a, p[1]), 'z': lambda p, a: (p[0], p[1], a)}[axe]
    bm = bmesh.new()
    A = [bm.verts.new(f(p, a0)) for p in poly]; B = [bm.verts.new(f(p, a1)) for p in poly]
    bm.faces.new(A); bm.faces.new(B[::-1]); n = len(poly)
    for i in range(n): bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bevel(bm, b, seg); add(mat, bm, M)

def base(p, d):
    d = Vector(d).normalized(); u = Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0))
    e1 = (u - d * u.dot(d)).normalized(); e2 = d.cross(e1)
    return Matrix(((d.x, e1.x, e2.x, p[0]), (d.y, e1.y, e2.y, p[1]), (d.z, e1.z, e2.z, p[2]), (0, 0, 0, 1)))

def arrondi(pr, r, ferme=False, n=2):
    out = []; L = len(pr)
    for i, p in enumerate(pr):
        if (not ferme and i in (0, L - 1)) or p[1] < 1e-6: out.append(p); continue
        a, c = Vector(pr[i - 1]), Vector(pr[(i + 1) % L]); q = Vector(p)
        da, dc = a - q, c - q
        if da.length < 1e-6 or dc.length < 1e-6 or abs(da.normalized().cross(dc.normalized())) < .25: out.append(p); continue
        k = min(r, .4 * da.length, .4 * dc.length); s, e = q + da.normalized() * k, q + dc.normalized() * k
        for j in range(n + 1):
            t = j / n; out.append(tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * q + t * t * e))
    return out

def tourne(mat, pr, p, d, seg=32, r=.0015, ferme=False, cannelures=0, creux=0, ang=0, n=2):
    """Revolution du profil (abscisse, rayon) autour de l'axe d passant par p."""
    if r <= .0012: n = 1
    pr = arrondi(pr, r, ferme, n) if r else pr
    if cannelures: seg = cannelures * 2
    bm = bmesh.new(); rows = []
    for a, rr in pr:
        if rr < 1e-6: rows.append([bm.verts.new((a, 0, 0))]); continue
        row = []
        for i in range(seg):
            t = ang + 2 * math.pi * i / seg; q = rr - (creux if cannelures and i % 2 else 0)
            row.append(bm.verts.new((a, q * math.cos(t), q * math.sin(t))))
        rows.append(row)
    prs = list(zip(rows, rows[1:])) + ([(rows[-1], rows[0])] if ferme else [])
    for A, B in prs:
        for i in range(seg):
            j = (i + 1) % seg
            f = [A[i]] + ([A[j]] if len(A) > 1 else []) + ([B[j], B[i]] if len(B) > 1 else [B[0]]) if len(A) > 1 else ([A[0], B[j], B[i]] if len(B) > 1 else None)
            if f: bm.faces.new(f)
    add(mat, bm, base(p, d))

def cyl(mat, p, d, L, r, seg=24, b=.0015, **k):
    tourne(mat, [(0, 0), (0, r), (L, r), (L, 0)], p, d, seg, b, **k)

def anneau(mat, p, d, R, r, seg=48, sec=10, ap=1):
    tourne(mat, [(ap * r * math.cos(2 * math.pi * i / sec), R + r * math.sin(2 * math.pi * i / sec)) for i in range(sec)], p, d, seg, 0, True)

def tube(mat, pts, r, seg=10, pas=5, lisse=True):
    P = [Vector(p) for p in pts]
    if lisse and len(P) > 2:
        Q = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []
        for i in range(1, len(Q) - 2):
            a, b, c, d = Q[i - 1:i + 3]
            for j in range(pas):
                t = j / pas; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        P = out + [P[-1]]
    bm = bmesh.new(); rows = []; e = None
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        if e is None: e = Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0))
        e = (e - d * e.dot(d)).normalized(); f = d.cross(e)
        rows.append([bm.verts.new(p + r * (math.cos(2 * math.pi * k / seg) * e + math.sin(2 * math.pi * k / seg) * f)) for k in range(seg)])
    for A, B in zip(rows, rows[1:]):
        for k in range(seg): bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1]); add(mat, bm)

def bande(mat, B, a, u, v):
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new(B @ Vector((a, x, y))) for x, y in ((-u, -v), (u, -v), (u, v), (-u, v))])
    f.normal_update()
    if f.normal.dot(B.to_3x3() @ Vector((1, 0, 0))) < 0: f.normal_flip()
    add(mat, bm, None, False)

def vis(p, d, r=.006, h=.005, mat='acier'):
    """Vis a tete cylindrique six pans creux."""
    d = Vector(d).normalized(); p = Vector(p)
    if r < .0035: tourne(mat, [(0, r), (h * .6, r * .9), (h, r * .5), (h, 0)], p, d, 8, 0); bande('noir', base(p, d), h + .0002, r * .75, r * .16); return
    tourne(mat, [(0, r), (h - r * .2, r), (h, r * .8), (h, 0)], p, d, 12, 0)
    tourne('noir', [(h + .0002, r * .55), (h + .0003, 0)], p, d, 6, 0)

def levier(p, q, r=.005, poignee=.06, rp=.0095, boule=False):
    p, q = Vector(p), Vector(q); d = (q - p).normalized(); L = (q - p).length
    if boule:
        cyl('acier', p, d, L, r, 14); R = rp
        tourne('noir', [(-R * math.cos(math.pi * i / 10), R * math.sin(math.pi * i / 10)) for i in range(11)], q, d, 20, 0)
    else:
        tourne('acier', [(0, 0), (0, r * 1.25), (L - poignee, r), (L - poignee, 0)], p, d, 14)
        tourne('noir', [(0, 0), (0, rp * .8), (poignee * .25, rp * .85), (poignee * .8, rp), (poignee, rp * .8), (poignee, 0)], p + d * (L - poignee), d, 16, .003)

POLICES = ['/usr/share/fonts/google-droid-sans-fonts/DroidSans-Bold.ttf', '/usr/share/fonts/dejavu-sans-fonts/DejaVuSans-Bold.ttf', '/usr/share/fonts/liberation-sans/LiberationSans-Bold.ttf']
def texte(mat, s, x, y, z, h, larg=None, relief=.0012, gras=.0, incl=0, M=None, res=2):
    """Texte en relief, face vers +Z, coin bas gauche en (x, y)."""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = 1; cu.extrude = 0; cu.resolution_u = res; cu.offset = gras; cu.shear = incl
    for p in POLICES:
        if os.path.exists(p): cu.font = bpy.data.fonts.load(p, check_existing=True); break
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bm = bmesh.new(); bm.from_mesh(me); bpy.data.objects.remove(ob)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-4)
    for f in list(bm.faces):                                            # face avant vers +Z, puis chants cousus a la main
        f.normal_update()
        if f.normal.z < 0: f.normal_flip()
    dos = {v: bm.verts.new((v.co.x, v.co.y, 0)) for v in list(bm.verts)}
    for v in dos: v.co.z = 1
    for l in [l for f in bm.faces for l in f.loops if len(l.edge.link_faces) == 1]:
        a, b = l.vert, l.link_loop_next.vert; bm.faces.new((b, a, dos[a], dos[b]))
    x0 = min(v.co.x for v in bm.verts); x1 = max(v.co.x for v in bm.verts); k = h / .73; kx = larg / (x1 - x0) if larg else k
    for v in bm.verts: v.co = Vector((x + (v.co.x - x0) * kx, y + v.co.y * k, z + v.co.z * relief))
    add(mat, bm, M, False)

def plat(mat, x0, x1, y0, y1, z, M=None):
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new(p) for p in ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z))])
    add(mat, bm, M, False)

def lignes(x0, x1, y0, y1, z, n, mat='noir', ep=.0016, trous=()):
    """Fausses lignes de texte grave : petits traits."""
    for i in range(n):
        y = y1 - (i + .5) * (y1 - y0) / n; k = [1, .82, .93, .7, .88][i % 5]
        if i in trous: continue
        plat(mat, x0, x0 + (x1 - x0) * k, y - ep / 2, y + ep / 2, z + .0005)

def cadran(p, R0, R1, n, a0=0, a1=2 * math.pi, l=.35, ep=.0008):
    """Graduations radiales en relief sur une face tournee vers +Z."""
    for i in range(n):
        a = a0 + (a1 - a0) * i / n; m = (R1 - R0) * (1 if i % 5 == 0 else l + .25)
        M = Matrix.Translation(p) @ Matrix.Rotation(a, 4, 'Z')
        plat('noir', R1 - m, R1, -ep / 2, ep / 2, .0005, M)

# ================================================================ BATI
noeud('bati')
HX0, HX1, HY0, HY1, HZ0, HZ1 = -.915, -.195, .50, 1.215, -.30, .25     # poupee fixe
SZ = .345                                                             # face avant des socles

def ouies(x0, x1, y0, y1, z, n, col=1):
    box('noir', x0, x1, y0, y1, z - .004, z + .003, .003)
    w = (x1 - x0 - .03) / col
    for c in range(col):
        for i in range(n):
            y = y0 + .02 + (y1 - y0 - .04) * (i + .5) / n; a = x0 + .015 + c * w + .006
            prism('noir', [(z + .002, y + .007), (z + .010, y - .004), (z + .008, y - .006), (z + .002, y - .002)], 'x', a, a + w - .012, 0)
    for x in (x0 + .008, x1 - .008):
        for y in (y0 + .008, y1 - .008): vis((x, y, z + .003), (0, 0, 1), .004, .002)

# socles
def creuse(mat, e, b, seg, enleve):
    """Boite exterieure e = (x0,x1,y0,y1,z0,z1) chanfreinee, moins des boites ou des alesages d'axe X ('c', x0, x1, y, z, r)."""
    def objet(bm):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(ob); return ob
    def cube(x0, x1, y0, y1, z0, z1, b=0):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
        bevel(bm, b, seg); return objet(bm)
    A = cube(*e, b=b); outils = []
    for c in enleve:
        if c[0] == 'c':
            _, x0, x1, y, z, r = c; bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=56, radius1=r, radius2=r, depth=x1 - x0)
            bm.transform(Matrix.Translation(((x0 + x1) / 2, y, z)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')); o = objet(bm)
        else: o = cube(*c)
        m = A.modifiers.new('m', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = o; outils.append(o)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(A.evaluated_get(dg)); bm = bmesh.new(); bm.from_mesh(me)
    for o in outils + [A]: bpy.data.objects.remove(o)
    assert len(bm.faces) > 6, 'booleen vide'
    add(mat, bm, None, False)

FENTE = (-.893, -.820, -.100, .090)                                     # passage des courroies : x0, x1, z0, z1
for nom, x0, x1 in (('socle_g', -.965, -.155), ('socle_d', .955, 1.465)):
    noeud(nom); g = nom == 'socle_g'
    vides = [(x0 + .008, x1 - .008, .034, .492, -.352, SZ - .008)]
    vides += [(-.835, -.255, .095, .255, .30, .40), (-1.0, -.94, .070, .455, -.285, .255), (FENTE[0], FENTE[1], .48, .52, FENTE[2], FENTE[3])] if g else [(1.07, 1.35, .11, .32, .30, .40)]
    creuse('peinture', (x0, x1, .025, .50, -.36, SZ), .012, 3, vides)
    creuse('peinture_2', (x0 + .02, x1 - .02, .496, .5035, -.33, SZ - .02), .001, 1, [(FENTE[0], FENTE[1], .48, .52, FENTE[2], FENTE[3])] if g else [])
    for x in (x0 + .07, x1 - .07):
        for z in (-.29, .27):
            cyl('noir', (x, 0, z), (0, 1, 0), .012, .032, 20); cyl('acier', (x, .01, z), (0, 1, 0), .03, .011, 12)
noeud('grille_g')
ouies(-.845, -.245, .085, .265, SZ, 8, 2)
noeud('grille_d')
ouies(1.06, 1.36, .10, .33, SZ, 9, 1)
levier((1.12, .215, SZ + .008), (1.17, .235, SZ + .03), .004, .045, .007)
noeud('grille_moteur')
box('noir', -.975, -.9655, .055, .470, -.30, .27, .004)                  # grille laterale du moteur
for i in range(10): box('noir', -.981, -.973, .09 + i * .032, .102 + i * .032, -.26, .23, .002, 1)
noeud('socle_g')
noeud('plaque_435')
# plaque Cholet 435
plat('noir', -.9462, -.6538, .3938, .4762, SZ + .0004)
box('plaque', -.945, -.655, .395, .475, SZ - .002, SZ + .003, .002)
texte('noir', 'Cholet 435', -.928, .418, SZ + .003, .036, .250, .0020, 0, .18, res=3)
for x in (-.938, -.662):
    for y in (.402, .468): vis((x, y, SZ + .003), (0, 0, 1), .003, .0015)

noeud('bac')
# bac a copeaux
prism('peinture', [(-.36, .47), (-.36, .30), (.20, .27), (.352, .285), (.352, .482), (.345, .482), (.345, .293), (.20, .278), (-.352, .308), (-.352, .47)], 'x', -.17, .965, .0025, 1)
box('peinture', -.165, .955, .474, .486, .338, .358, .005)
for x in (-.13, .925): vis((x, .45, .352), (0, 0, 1), .006, .004); vis((x, .33, .352), (0, 0, 1), .006, .004)
def rainure(x0, x1, y0, y1, z, e=.0016):
    for a, b, c, d in ((x0, x1, y0, y0 + e), (x0, x1, y1 - e, y1), (x0, x0 + e, y0, y1), (x1 - e, x1, y0, y1)): plat('noir', a, b, c, d, z + .0004)
noeud('socle_g'); rainure(-.905, -.200, .055, .295, SZ); noeud('socle_d'); rainure(1.025, 1.395, .065, .385, SZ)
for x, y in ((-.893, .067), (-.212, .067), (-.893, .283), (-.212, .283), (1.037, .077), (1.383, .077), (1.037, .373), (1.383, .373)): noeud('socle_g' if x < 0 else 'socle_d'); vis((x, y, SZ), (0, 0, 1), .0048, .003)
noeud('socle_d')
cyl('noir', (1.375, .225, SZ), (0, 0, 1), .006, .013, 24); box('acier', 1.373, 1.377, .216, .234, SZ + .0055, SZ + .0068, 0)
for x0, x1 in ((-.963, -.157), (.957, 1.463)): noeud('socle_g' if x0 < 0 else 'socle_d'); box('noir', x0 + .01, x1 - .01, .012, .027, -.35, SZ - .01, .001, 1)
noeud('poupee'); creuse('noir', (HX0 - .004, HX1 + .004, .5030, .5075, HZ0 - .004, HZ1 + .004), 0, 1, [(HX0 + .012, HX1 - .012, .49, .52, HZ0 + .012, HZ1 - .012)])
noeud('frein')
# frein a pied
for x in (-.12, .90):
    prism('peinture_2', [(-.25, .13), (-.25, .16), (.27, .125), (.315, .125), (.315, .085), (.27, .085)], 'x', x, x + .022, .003)
    cyl('acier', (x - .004, .145, -.22), (1, 0, 0), .03, .012, 16)
cyl('rouge', (-.10, .105, .295), (1, 0, 0), 1.002, .0125, 20)
cyl('peinture_2', (-.10, .13, .10), (1, 0, 0), 1.002, .009, 14)

noeud('banc')
# banc : deux longerons a glissieres prismatiques, entretoises
BX0, BX1 = HX1 - .012, 1.43
YP = .8825
prism('peinture', [(.142, .56), (.142, .80), (.149, .81), (.149, .845), (.048, .845), (.048, .81), (.062, .79), (.062, .56)], 'x', BX0, BX1, .004)
prism('peinture', [(-.142, .56), (-.142, .80), (-.149, .81), (-.149, .845), (-.048, .845), (-.048, .81), (-.062, .79), (-.062, .56)], 'x', BX0, BX1, .004)
for s in (1, -1):
    prism('acier_brut', [(s * .156, .838), (s * .156, .862), (s * .144, .866), (s * .126, YP), (s * .108, .866), (s * .099, .862), (s * .094, .868), (s * .046, .868), (s * .046, .838)], 'x', BX0, BX1 + .004, .0015, 1)
def portee(z0, y0, z1, y1, x0, x1, t0, t1):
    a, b = Vector((0, y0, z0)), Vector((0, y1, z1)); n = Vector((1, 0, 0)).cross(b - a).normalized(); n = n if n.y > 0 else -n
    p, q = a.lerp(b, t0) + n * .00018, a.lerp(b, t1) + n * .00018; bm = bmesh.new()
    f = bm.faces.new([bm.verts.new(v + Vector((x, 0, 0))) for v, x in ((p, x0), (p, x1), (q, x1), (q, x0))]); f.normal_update()
    if f.normal.dot(n) < 0: f.normal_flip()
    add('acier', bm, None, False)
for s in (1, -1):
    portee(s * .144, .866, s * .126, YP, BX0 + .001, BX1, .22, .80); portee(s * .108, .866, s * .126, YP, BX0 + .001, BX1, .22, .80)
    portee(s * .092, .868, s * .048, .868, BX0 + .001, BX1, .30, .92)
for i in range(7): prism('peinture', [(-.08, .56), (-.08, .80), (0, .83), (.08, .80), (.08, .56)], 'x', -.05 + i * .22, -.028 + i * .22, .003)
prism('peinture_2', [(-.075, .74), (.075, .60), (.075, .59), (-.075, .73)], 'x', BX0, BX1, .002, 1)
box('peinture', BX0, -.162, .50, .57, -.142, .142, .004); box('peinture', .985, BX1, .50, .57, -.160, .160, .006)
box('peinture', BX1 - .012, BX1 + .012, .50, .842, -.155, .155, .005)
noeud('cremaillere')
box('acier', .02, BX1 - .13, .822, .834, .147, .155, .001, 1)           # cremaillere
for i in range(64): box('fonte', .03 + i * .0195, .036 + i * .0195, .815, .823, .1475, .1545, 0)
noeud('palier_barres')
# palier de droite des barres
box('peinture', 1.325, 1.436, .50, .858, .140, .262, .007, 3)
for x in (1.348, 1.412): vis((x, .826, .262), (0, 0, 1), .008, .006)
vis((1.38, .826, .262), (0, 0, 1), .004, .003, 'laiton')
for x in (1.348, 1.412): vis((x, .53, .262), (0, 0, 1), .008, .006)
for y, r in ((YV, .024), (YB, .021), (YC, .017)):
    noeud('palier_barres'); cyl('fonte', (1.327, y, ZV), (-1, 0, 0), .016, r); cyl('acier', (1.434, y, ZV), (1, 0, 0), .010, r * .7)
    noeud('boite_avances'); cyl('fonte', (HX1 - .004, y, ZV), (1, 0, 0), .022, r * 1.15); cyl('acier', (HX1 + .018, y, ZV), (1, 0, 0), .02, r * .95)
noeud('barre_commande')
# barre de commande de la broche (3e barre) et ses bagues
cyl('acier', (HX1, YC, ZV), (1, 0, 0), 1.325 - HX1, .011, 20)
for x in (-.02, 1.20):
    cyl('fonte', (x, YC, ZV), (1, 0, 0), .028, .019, 20); vis((x + .014, YC + .018, ZV), (0, 1, 0), .004, .004)
noeud('butee')
# butee rouge de fin de course sur la glissiere avant
prism('rouge', [(.104, .872), (.162, .872), (.162, .835), (.178, .835), (.178, .888), (.164, .902), (.104, .902)], 'x', 1.262, 1.316, .004)
cyl('acier', (1.262, .888, .150), (-1, 0, 0), .03, .006, 14); vis((1.289, .902, .135), (0, 1, 0), .007, .006); vis((1.289, .862, .178), (0, 0, 1), .006, .005)

# poupee fixe : caisson et capot a pans
noeud('poupee'); YA = HY0 + .465 * (HY1 - HY0); XA = HX0 + .205 * (HX1 - HX0)       # limites facade / boite des avances
creuse('peinture', (HX0, HX1, HY0, HY1, HZ0, .32), .010, 3, [
    (HX0 - .1, HX1 + .1, HY0 - .1, HY1 + .1, .2255, .5),                    # facade
    (-.804, HX1 - .018, .520, 1.4, HZ0 + .018, .4), (HX0 + .018, -.818, .520, 1.4, HZ0 + .018, .4),   # deux chambres
    (HX0 - .05, HX0 + .03, .535, 1.185, -.262, .195),                       # porte laterale
    (XA - .001, HX1 + .1, HY0 - .1, YA + .001, .020, .5),                   # logement de la boite des avances
    (FENTE[0], FENTE[1], .48, .54, FENTE[2], FENTE[3]),
    ('c', -.83, -.79, AXE, 0, .076), (-.83, -.79, AXE, 1.4, -.076, .076),   # cloison : passage du manchon de poulie
    (HX0 - .05, HX0 + .03, AXE, 1.4, -.062, .062),                          # sortie arriere de la broche
    ('c', HX1 - .05, HX1 + .05, AXE, 0, .062), (HX1 - .05, HX1 + .05, AXE, 1.4, -.062, .062)])  # palier avant, a chapeau
noeud('poupee_facade')
prism('peinture', [(HX0, HY0 + .003), (XA - .0008, HY0 + .003), (XA - .0008, YA + .0008), (HX1, YA + .0008), (HX1, HY1), (HX0, HY1)], 'z', .2262, HZ1, .0045, 3)
noeud('boite_avances')
box('peinture', XA + .0008, HX1, HY0 + .003, YA - .0008, .0225, HZ1, .0045, 3)
box('fonte', XA + .03, HX1 - .03, YA - .002, YA + .006, .05, .20, .002)
for x in (XA + .05, HX1 - .05):
    for z in (.07, .18): vis((x, YA + .006, z), (0, 1, 0), .006, .005)
def tronc(mat, y0, y1, d0, d1, x0, x1, z0, z1, b):
    bm = bmesh.new()
    A = [bm.verts.new(p) for p in ((x0 + d0, y0, z0 + d0), (x1 - d0, y0, z0 + d0), (x1 - d0, y0, z1 - d0), (x0 + d0, y0, z1 - d0))]
    B = [bm.verts.new(p) for p in ((x0 + d1, y1, z0 + d1), (x1 - d1, y1, z0 + d1), (x1 - d1, y1, z1 - d1), (x0 + d1, y1, z1 - d1))]
    bm.faces.new(A); bm.faces.new(B)
    for i in range(4): bm.faces.new((A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bevel(bm, b, 3); add(mat, bm)
noeud('poupee_capot')
CR = [(HX0 + .022, HX1 - .022, HY1 - .1, HY1 + .1, HZ0 + .022, .204)]
creuse('noir', (HX0 + .006, HX1 - .006, HY1 + .0005, HY1 + .008, HZ0 + .006, HZ1 - .006), 0, 1, CR)
creuse('peinture', (HX0 - .003, HX1 + .003, HY1 + .004, HY1 + .024, HZ0 - .003, HZ1 + .003), .005, 2, CR)
tronc('peinture', HY1 + .020, HY1 + .068, .001, .048, HX0, HX1, HZ0, HZ1, .006)
box('peinture_2', HX0 + .075, HX1 - .075, HY1 + .066, HY1 + .074, HZ0 + .075, HZ1 - .075, .003)
for x in (HX0 + .10, HX1 - .10):
    for z in (HZ0 + .10, HZ1 - .10): vis((x, HY1 + .074, z), (0, 1, 0), .006, .004)
noeud('bouton_capot'); cyl('noir', (-.50, HY1 + .074, .13), (0, 1, 0), .018, .009, 14)       # bouton etoile
tourne('noir', [(0, 0), (0, .022), (.014, .024), (.014, 0)], (-.50, HY1 + .092, .13), (0, 1, 0), cannelures=6, creux=.009, r=.003)
noeud('poupee_facade')
# joints de tole du carter avant (panneaux rapportes)
def joint(x0, x1, y0, y1): box('noir', x0, x1, y0, y1, HZ1 - .002, HZ1 + .0004, 0)
F = lambda u: HX0 + u * (HX1 - HX0); G = lambda v: HY0 + v * (HY1 - HY0)
joint(F(.205), F(.205) + .0014, YA, HY1 - .008)
noeud('boite_avances'); joint(F(.835), F(.835) + .0014, HY0 + .008, G(.465)); joint(F(.205), F(.835), G(.325), G(.325) + .0009)
for u, v in ((.235, .44), (.275, .44), (.80, .44), (.235, .29), (.80, .30), (.235, .07), (.79, .07), (.735, .07), (.55, .03), (.86, .52), (.965, .52), (.965, .03)):
    noeud('boite_avances' if u > .205 and v < .465 else 'poupee_facade'); vis((F(u), G(v), HZ1), (0, 0, 1), .0058, .0025, 'noir')
noeud('poupee_facade')
for a, b, c, d in ((.012, .985, .768, .985), (.035, .185, .15, .44), (.895, .965, .545, .735)): plat('noir', F(a) - .001, F(b) + .001, G(c) - .001, G(d) + .001, HZ1 + .0004)
# bandeau : H. Ernault-Somua en jaune sur noir, abaques sur fond jaune
Z = HZ1
box('noir', F(.012), F(.985), G(.868), G(.985), Z - .001, Z + .0025, .001, 1)
box('plaque', F(.012), F(.985), G(.768), G(.866), Z - .001, Z + .0025, .001, 1)
box('noir', F(.204), F(.207), G(.768), G(.985), Z, Z + .003, 0)
texte('plaque', 'H. Ernault.Somua', F(.27), G(.893), Z + .0025, .050, .485, .0022, 0, .2, res=3)
for u in (.02, .195, .218, .60, .977):
    for v in (.776, .977): vis((F(u), G(v), Z + .0025), (0, 0, 1), .003, .0015)
for i in range(3):                                                    # pictogrammes de gauche
    u = .03 + i * .057; box('noir', F(u), F(u + .045), G(.845), G(.850), Z + .0025, Z + .003, 0)
    for j in range(2):
        for k in range(2): box('noir', F(u + k * .025), F(u + k * .025 + .018), G(.79 + j * .026), G(.79 + j * .026 + .013), Z + .0025, Z + .0031, 0)
def abaque(x0, x1, y0, y1, nc, nl):
    e = .0007; z0, z1 = Z + .0025, Z + .0030
    for i in range(nl + 1): y = y0 + (y1 - y0) * i / nl; plat('noir', x0, x1, y - e / 2, y + e / 2, z1)
    for i in range(nc + 1): x = x0 + (x1 - x0) * i / nc; plat('noir', x - e / 2, x + e / 2, y0, y1, z1)
    for i in range(nc):
        for j in range(nl):
            if (i * 7 + j * 3) % 5: x = x0 + (x1 - x0) * (i + .5) / nc; y = y0 + (y1 - y0) * (j + .5) / nl; plat('noir', x - .0045, x + .0045, y - .0013, y + .0013, z1)
abaque(F(.235), F(.585), G(.785), G(.852), 14, 5); abaque(F(.62), F(.965), G(.785), G(.852), 14, 5)
# notice de graissage (tole claire) et petite plaque verticale
box('plaque', F(.035), F(.185), G(.15), G(.44), Z - .001, Z + .002, .001, 1)
lignes(F(.05), F(.17), G(.17), G(.41), Z + .002, 22, trous=(1, 8, 10, 16, 18)); plat('noir', F(.075), F(.145), G(.417), G(.424), Z + .0025)
for u in (.042, .178):
    for v in (.16, .43): vis((F(u), G(v), Z + .002), (0, 0, 1), .003, .0012)
box('plaque', F(.895), F(.965), G(.545), G(.735), Z - .001, Z + .002, .001, 1); lignes(F(.908), F(.95), G(.56), G(.72), Z + .002, 9)
noeud('poupee_porte')
# flanc gauche : porte des engrenages, sortie de broche, poignee
box('peinture', HX0 - .010, HX0 - .0005, HY0 + .02, HY1 - .003, HZ0 + .025, HZ1 - .03, .005)
for y in (HY0 + .10, HY1 - .10): cyl('acier', (HX0 - .012, y - .025, HZ0 + .022), (0, 1, 0), .05, .007, 14)
for y in (HY0 + .06, HY1 - .06): vis((HX0 - .010, y, HZ1 - .06), (-1, 0, 0), .010, .008)
tourne('noir', [(0, .046), (0, .064), (.010, .064), (.010, .046)], (HX0 - .008, AXE, 0), (-1, 0, 0), 36, .002, True)
noeud('palier_av')
# nez cote mandrin : palier avant
tourne('peinture', [(.0005, .053), (.0005, .115), (.012, .112), (.016, .10), (.016, .053)], (HX1, AXE, 0), (1, 0, 0), 56, .003, True)
creuse('peinture', (HX1 - .0175, HX1 - .0002, AXE + .001, HY1 - .001, -.0615, .0615), 0, 1, [('c', HX1 - .05, HX1 + .05, AXE, 0, .0535)])       # chapeau
for i in range(6): a = math.pi * (i + .5) / 3; vis((HX1 + .012, AXE + .105 * math.cos(a), .105 * math.sin(a)), (1, 0, 0), .0055, .004)
noeud('boite_avances')
# voyant d'huile
tourne('laiton', [(0, 0), (0, .017), (.005, .017), (.005, .012), (.002, .012), (.002, 0)], (F(.918), G(.30), Z), (0, 0, 1), 24, .001)
noeud('dosseret')
# ecran arriere et tablette
prism('peinture', [(-.372, .44), (-.372, 1.30), (-.30, 1.40), (-.295, 1.396), (-.364, 1.297), (-.364, .44)], 'x', -.235, 1.455, .0015, 1)
box('peinture', -.24, 1.46, 1.392, 1.404, -.44, -.29, .004)
for x in (-.12, .42, .96, 1.40): box('peinture_2', x, x + .03, .10 if x > 1 else .45, 1.39, -.392, -.372, .004)
tube('acier', [(-.17, 1.25, -.335), (1.44, 1.25, -.335)], .010, 14); 
for x in (-.10, .43, .97, 1.41): cyl('noir', (x, 1.25, -.37), (0, 0, 1), .045, .007, 12)
noeud('armoire')
box('peinture', -.86, -.36, .56, 1.12, -.40, -.295, .008, 3); box('noir', -.842, -.378, .578, 1.102, -.402, -.399, 0); box('peinture', -.838, -.382, .582, 1.098, -.408, -.400, .003)
cyl('noir', (-.42, .86, -.408), (0, 0, -1), .012, .018, 24); box('acier', -.424, -.416, .842, .878, -.428, -.419, .003, 1)
cyl('plaque', (-.52, 1.00, -.408), (0, 0, -1), .004, .038, 32); cyl('rouge', (-.52, 1.00, -.411), (0, 0, -1), .018, .022, 28, .004); box('rouge', -.528, -.512, .972, 1.028, -.442, -.426, .004)
for x in (-.80, -.44):
    for y in (.62, 1.06): vis((x, y, -.408), (0, 0, -1), .006, .004)
box('noir', -.80, -.32, .10, .40, -.364, -.357, .003)
for i in range(9): box('peinture_2', -.78, -.34, .125 + i * .030, .140 + i * .030, -.369, -.362, .002, 1)
noeud('dosseret')
box('peinture', -.212, -.200, .47, 1.275, -.372, -.290, .003)
noeud('armoire')
def gaine(pts, r):
    tube('noir', pts, r, 12, 6)
gaine([(-.80, .57, -.35), (-.80, .53, -.365), (-.80, .47, -.385), (-.80, .42, -.380), (-.80, .40, -.35)], .011)
gaine([(-.62, .57, -.36), (-.62, .48, -.40), (-.63, .25, -.405), (-.64, .06, -.42), (-.70, .012, -.50), (-.86, .010, -.58), (-1.05, .010, -.60)], .0095)
gaine([(-.40, 1.115, -.35), (-.40, 1.17, -.35), (-.36, 1.215, -.335), (-.28, 1.225, -.325), (-.215, 1.20, -.325)], .0075)
for x, y, z, d in ((-.62, .562, -.36, (0, -1, 0)), (-.80, .562, -.35, (0, -1, 0)), (-.40, 1.118, -.35, (0, 1, 0))): cyl('noir', (x, y, z), d, .022, .016, 6, .002)
for x, m in ((-.70, 'laiton'), (-.65, 'rouge')):
    cyl('acier', (x, 1.00, -.408), (0, 0, -1), .005, .014, 24); tourne(m, [(0, 0), (0, .010), (.006, .009), (.010, .005), (.011, 0)], (x, 1.00, -.412), (0, 0, -1), 20, .001)
box('acier', -.72, -.63, .945, .965, -.4095, -.4075, .0004, 1); plat('noir', -.71, -.64, .953, .957, -.4098, Matrix.Identity(4))
noeud('protecteur')
# protege-mandrin releve vers l'arriere : tole jaune sur son axe
cyl('acier', (HX1 + .002, 1.305, -.17), (1, 0, 0), .212, .009, 18); cyl('fonte', (HX1 + .001, 1.305, -.17), (1, 0, 0), .021, .020, 24)
prism('peinture', [(-.200, 1.12), (-.192, 1.305), (-.17, 1.327), (-.148, 1.305), (-.140, 1.12)], 'x', HX1 - .002, HX1 + .010, .003)
for y in (1.14, 1.19): vis((HX1 + .010, y, -.17), (1, 0, 0), .007, .005)
Mp = Matrix.Translation((0, 1.305, -.17)) @ Matrix.Rotation(math.radians(12), 4, 'X')
def capot(mat, *a, **k): box(mat, *a, M=Mp, **k)
capot('plaque', -.165, -.158, 0, .22, -.02, .14, b=.003); capot('plaque', .0, .007, 0, .22, -.02, .14, b=.003)
capot('plaque', -.16, .002, .213, .22, -.02, .14, b=.003)
for z in (-.02, .133):
    for a in ((0 if z < 0 else .02, .038), (.19, .215)): capot('plaque', -.16, .002, a[0], a[1], z, z + .007, b=.002)
    for a in ((-.16, -.138), (-.020, .002)): capot('plaque', a[0], a[1], .02, .2, z, z + .007, b=.002)
    for x in (-.149, -.009):
        for y in (.028, .114, .202): vis(Mp @ Vector((x, y, z + (.007 if z > 0 else 0))), Mp.to_3x3() @ Vector((0, 0, 1 if z > 0 else -1)), .0045, .003)
capot('noir', -.11, -.05, .025, .037, .160, .172, b=.004); capot('noir', -.11, -.10, .025, .037, .138, .165, b=.002); capot('noir', -.06, -.05, .025, .037, .138, .165, b=.002)

C = (0, AXE, 0)
# ================================================================ INTERIEUR (principe d'apres la notice : dents et chaine exactes, formes reconstituees, voir tour.md)
MOD = .003                                                              # module 3 mm
def pignon(mat, x, c, z, larg=.022, phase=0., al=.0135, m=MOD, plein=False, ch=.0008):
    """Pignon droit a z dents, axe X, centre c = (y, z), face gauche en x."""
    rp = m * z / 2; rf, ra = rp - 1.2 * m, rp + m; t = 2 * math.pi / z
    ct = [(phase + (i + a) * t, r) for i in range(z) for a, r in (((-.33, rf), (-.235, rp), (-.105, ra), (.105, ra), (.235, rp), (.33, rf)) if z < 26 else ((-.31, rf), (-.12, ra), (.12, ra), (.31, rf)))]
    ri = rf - .006; voile = not plein and ri > al + .014; ri = ri if voile else al
    bm = bmesh.new(); P_ = lambda X_, a, r: bm.verts.new((X_, c[0] + r * math.cos(a), c[1] + r * math.sin(a)))
    rows = [[P_(x, a, ri) for a, r in ct], [P_(x, a, max(rf - .0004, r - ch)) for a, r in ct], [P_(x + ch, a, r) for a, r in ct],
            [P_(x + larg - ch, a, r) for a, r in ct], [P_(x + larg, a, max(rf - .0004, r - ch)) for a, r in ct], [P_(x + larg, a, ri) for a, r in ct]]
    n = len(ct)
    if z >= 60: rows = [rows[0], rows[2], rows[3], rows[5]]
    for A, B in zip(rows, rows[1:] + ([] if voile else rows[:1])):
        for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    add(mat, bm)
    if voile:
        rm = al + .008; e = .006
        tourne(mat, [(0, ri + .0005), (e, ri - .0015), (e, rm + .001), (-.003, rm), (-.003, al), (larg + .003, al), (larg + .003, rm), (larg - e, rm + .001), (larg - e, ri - .0015), (larg, ri + .0005)], (x, c[0], c[1]), (1, 0, 0), 26, .0009, True)
        if ri - rm > .022:                                              # trous d'allegement
            for k in range(6):
                a = k * math.pi / 3; r = (ri + rm) / 2
                for q, d in ((x + e - .0002, -1), (x + larg - e + .0002, 1)): tourne('noir', [(.0001, min(.008, (ri - rm) * .3)), (.0002, 0)], (q, c[0] + r * math.cos(a), c[1] + r * math.sin(a)), (d, 0, 0), 14, 0)
def engrene(z1, p1, c1, z2, c2):
    """Phase du second pignon pour que ses creux recoivent les dents du premier."""
    th = math.atan2(c2[1] - c1[1], c2[0] - c1[0]); f = ((th - p1) * z1 / (2 * math.pi)) % 1
    return th + math.pi - (.5 - f) * 2 * math.pi / z2
def arbre_cannele(x0, x1, c, r=.0125, z=12):
    pignon('acier', x0, c, z, x1 - x0, 0, .0001, 2 * r / (z + 2), True, .0015)
def roulement(x, c, ri, re, w, n=10, rouleaux=False):
    e = (re - ri) * .28; p = (x, c[0], c[1]); d = (1, 0, 0); rm = (ri + re) / 2; rb = (re - ri) / 2 - e * .62
    tourne('acier', [(0, re - e), (0, re), (w, re), (w, re - e)], p, d, 32, .0010, True); tourne('acier', [(0, ri), (0, ri + e), (w, ri + e), (w, ri)], p, d, 28, .0010, True)
    tourne('laiton', [(w * .12, rm - .0012), (w * .12, rm + .0012), (w * .88, rm + .0012), (w * .88, rm - .0012)], p, d, 32, 0, True)
    for k in range(n):
        a = 2 * math.pi * k / n; q = (x + w / 2, c[0] + rm * math.cos(a), c[1] + rm * math.sin(a))
        if rouleaux: cyl('acier', (x + w * .08, q[1], q[2]), d, w * .84, rb, 10, .0008, n=1)
        else: tourne('acier', [(-rb * math.cos(math.pi * i / 5), rb * math.sin(math.pi * i / 5)) for i in range(6)], q, d, 8, 0)
def fourchette(x, c, r, tige, e=.007):
    """Fourchette en bronze a cheval sur la gorge d'un baladeur, et sa tige."""
    a0 = math.atan2(tige[0] - c[0], tige[1] - c[1]); arc = [a0 + math.radians(t) for t in range(-84, 85, 12)]
    poly = [(c[1] + (r + .0125) * math.cos(a), c[0] + (r + .0125) * math.sin(a)) for a in arc] + [(c[1] + (r + .001) * math.cos(a), c[0] + (r + .001) * math.sin(a)) for a in arc[::-1]]
    prism('laiton', poly, 'x', x, x + e, .001, 1)
    A = Vector((0, c[0], c[1])); B = Vector((0, tige[0], tige[1])); u = (B - A).normalized(); v = Vector((0, -u.z, u.y)); p = A + u * (r + .008)
    pts = [p + v * .010, B + v * .008, B - v * .008, p - v * .010]; prism('laiton', [(q.z, q.y) for q in pts], 'x', x, x + e, .001, 1)
    cyl('laiton', (x - .010, tige[0], tige[1]), (1, 0, 0), .028, .0125, 24, .0015); vis((x + .010, tige[0] + .0115, tige[1]), (0, 1, 0), .004, .004)
def baladeur(x, c, r=.030, w=.024):
    tourne('acier', [(0, .0125), (0, r), (w * .3, r), (w * .3, r - .007), (w * .7, r - .007), (w * .7, r), (w, r), (w, .0125)], (x, c[0], c[1]), (1, 0, 0), 40, .0012, True)
S_ = (AXE, 0.); B_ = (.990, -.102)                                       # broche et arbre de harnais, entraxe 150 mm
C_ = math.hypot(S_[0] - B_[0], S_[1] - B_[1]); M1, MH, Mh = 2 * C_ / 153, 2 * C_ / 106, 2 * C_ / 96
def gorges(mat, x, c, r, al, n=6):
    pr = [(-.001, al), (-.001, r)]
    for i in range(n): a = .0012 + i * .0118; pr += [(a, r), (a + .003, r - .009), (a + .0058, r - .009), (a + .0088, r)]
    pr += [(.0725, r), (.0725, al)]; tourne(mat, pr, (x, c[0], c[1]), (1, 0, 0), 56, 0, True)
# double harnais : 41/112, puis 43/63 (1/4) ou 14/82 (1/16), ou clabot de volee
noeud('poupee_poulie'); gorges('fonte', -.8925, S_, .067, .046)
for k in range(6): a = k * math.pi / 3; vis((-.8935, AXE + .054 * math.cos(a), .054 * math.sin(a)), (-1, 0, 0), .0045, .004)
noeud('pignon_41')
pignon('acier_brut', -.790, S_, 41, .026, 0, .033, M1, True); tourne('acier', [(-.892, .033), (-.892, .0455), (-.790, .0455), (-.790, .033)], C, (1, 0, 0), 48, .001, True)
tourne('acier', [(-.764, .033), (-.764, .046), (-.752, .046), (-.752, .033)], C, (1, 0, 0), 48, .001, True)
for k in range(6): box('acier', -.7525, -.744, .034, .0455, -.007, .007, .001, 1, M=Matrix.Translation(C) @ Matrix.Rotation(k * math.pi / 3, 4, 'X'))
noeud('roulement_ar'); roulement(-.8175, S_, .0462, .0750, .0165, 16)
noeud('clabot')
tourne('acier', [(-.722, .033), (-.722, .050), (-.712, .050), (-.712, .043), (-.700, .043), (-.700, .050), (-.690, .050), (-.690, .033)], C, (1, 0, 0), 48, .001, True)
for k in range(6): box('acier', -.730, -.7215, .034, .0455, -.007, .007, .001, 1, M=Matrix.Translation(C) @ Matrix.Rotation((k + .5) * math.pi / 3, 4, 'X'))
p41 = engrene(41, 0., S_, 112, B_)
noeud('roue_112'); pignon('acier_brut', -.788, B_, 112, .022, p41, .0165, M1)
noeud('roue_43'); pignon('acier_brut', -.580, B_, 43, .030, .02, .0165, MH)
noeud('roue_63'); pignon('acier_brut', -.578, S_, 63, .026, engrene(43, .02, B_, 63, S_), .0330, MH)
noeud('arbre_harnais'); arbre_cannele(-.800, -.440, B_, .0155, 16); pignon('acier_brut', -.440, B_, 14, .034, 0, .0001, Mh, True); cyl('acier', (-.406, B_[0], B_[1]), (1, 0, 0), .188, .0150, 28)
noeud('roue_82'); pignon('acier_brut', -.437, S_, 82, .028, engrene(14, 0., B_, 82, S_), .0395, Mh)
noeud('roulement_hg'); roulement(-.8035, B_, .0157, .034, .0140, 10)
noeud('roulement_hd'); roulement(-.2300, B_, .0152, .034, .0160, 10)
noeud('roulement_av'); roulement(-.2420, S_, .0505, .088, .026, 18, True)
noeud('fourchette_volee'); fourchette(-.7105, S_, .0435, (AXE - .010, .112), .009); cyl('acier', (-.800, AXE - .010, .112), (1, 0, 0), .30, .0065, 18)
tourne('laiton', [(0, .0066), (0, .012), (.008, .012), (.008, .0066)], (-.620, AXE - .010, .112), (1, 0, 0), 24, .001, True)
noeud('graissage'); tube('laiton', [(-.79, .60, -.262), (-.79, 1.17, -.262), (-.77, 1.19, -.258), (-.25, 1.19, -.258)], .0035, 8, 5)
for x in (-.775, -.565, -.42, -.24): cyl('laiton', (x, 1.19, -.258), (0, -.5, .8), .020, .0028, 8, .0005)

# boite a six rapports, dans le socle gauche
MB = .0026; A3 = (.365, -.005); A2 = (.290, -.0826); A1 = (.245, -.151)
noeud('poulie_boite'); gorges('fonte', -.8925, A3, .0775, .0128); cyl('acier', (-.8935, A3[0], A3[1]), (-1, 0, 0), .006, .018, 6, .001)
for k in range(5): a = k * 2 * math.pi / 5; vis((-.8935, A3[0] + .045 * math.cos(a), A3[1] + .045 * math.sin(a)), (-1, 0, 0), .0055, .004)
def flasque(x, e):
    P_ = []
    for (y, z), r in ((A3, .058), (A2, .052), (A1, .052)):
        P_ += [(z + r * math.cos(k * math.pi / 10), y + r * math.sin(k * math.pi / 10)) for k in range(20)]
    P_ += [(-.225, .115), (.045, .115)]; P_ = sorted(set((round(a, 5), round(b, 5)) for a, b in P_)); h = []
    for q in (P_, P_[::-1]):
        g = []
        for p in q:
            while len(g) > 1 and (g[-1][0] - g[-2][0]) * (p[1] - g[-2][1]) - (g[-1][1] - g[-2][1]) * (p[0] - g[-2][0]) <= 0: g.pop()
            g.append(p)
        h += g[:-1]
    prism('fonte', h, 'x', x, x + e, .002, 2)
    for c in (A1, A2, A3): roulement(x - .0015, c, .0130, .031, e + .003, 8)
    for y, z in ((.130, -.212), (.130, .030), (.250, .030), (.400, .030)): vis((x, y, z), (-1, 0, 0), .007, .005)
noeud('flasque_g'); flasque(-.812, .012)
noeud('flasque_d'); flasque(-.520, .012)
for y, z in ((.132, -.200), (.132, .022)): cyl('acier', (-.800, y, z), (1, 0, 0), .280, .008, 18)
box('fonte', -.530, -.470, .040, .118, -.215, .035, .005)
noeud('arbre_1'); arbre_cannele(-.818, -.486, A1); tourne('fonte', [(0, 0), (0, .030), (.016, .030), (.016, 0)], (-.500, A1[0], A1[1]), (1, 0, 0), 32, .002)
noeud('arbre_2'); arbre_cannele(-.818, -.505, A2)
noeud('arbre_3'); arbre_cannele(-.890, -.505, A3)
PH = {}
noeud('roue_32'); pignon('acier_brut', -.699, A2, 32, .022, .0, .0130, MB); noeud('roue_37'); pignon('acier_brut', -.771, A2, 37, .022, .0, .0130, MB); noeud('roue_41'); pignon('acier_brut', -.611, A2, 41, .022, .0, .0130, MB)
def gorge(x, c, r0=.0125):
    tourne('acier', [(0, r0), (0, .030), (.004, .030), (.004, .024), (.013, .024), (.013, .030), (.017, .030), (.017, r0)], (x, c[0], c[1]), (1, 0, 0), 36, .0008, True)
noeud('baladeur_double'); pignon('acier_brut', -.699, A1, 31, .022, engrene(32, 0., A2, 31, A1), .0130, MB); pignon('acier_brut', -.672, A1, 21, .022, .1, .0130, MB, True); gorge(-.650, A1)
noeud('baladeur_triple'); pignon('acier_brut', -.771, A3, 46, .022, engrene(37, 0., A2, 46, A3), .0130, MB); pignon('acier_brut', -.746, A3, 51, .022, .05, .0130, MB); pignon('acier_brut', -.796, A3, 42, .022, .1, .0130, MB); gorge(-.724, A3)
noeud('fourchette_double'); T = (.330, -.215); fourchette(-.6455, A1, .0245, T); cyl('acier', (-.798, T[0], T[1]), (1, 0, 0), .275, .0065, 18)
noeud('fourchette_triple'); T = (.285, .062); fourchette(-.7195, A3, .0245, T); cyl('acier', (-.798, T[0], T[1]), (1, 0, 0), .275, .0065, 18)

noeud('moteur')
DX = .325; MO = A1; pm = lambda a: (a, MO[0], MO[1])
tourne('peinture_2', [(-.780, 0), (-.780, .080), (-.560, .080), (-.560, 0)], (DX, MO[0], MO[1]), (1, 0, 0), r=.002, cannelures=30, creux=.0075)
for x, d in ((-.782, -1), (-.558, 1)): tourne('fonte', [(-.004, 0), (-.004, .083), (.014, .083), (.030, .055), (.030, 0)], pm(x + DX), (d, 0, 0), 48, .004)
tourne('noir', [(0, 0), (0, .078), (.040, .078), (.048, .070), (.048, 0)], pm(-.530 + DX), (1, 0, 0), 44, .004)
for i in range(4): tourne('fonte', [(.0478, .018 + i * .014), (.0478, .024 + i * .014), (.0486, .024 + i * .014), (.0486, .018 + i * .014)], pm(-.530 + DX), (1, 0, 0), 36, 0, True)
box('peinture_2', -.735 + DX, -.625 + DX, MO[0] + .072, MO[0] + .118, MO[1] - .035, MO[1] + .035, .005); box('fonte', -.738 + DX, -.622 + DX, MO[0] + .117, MO[0] + .123, MO[1] - .038, MO[1] + .038, .002)
for x in (-.728, -.632):
    for z in (-.028, .028): vis((x + DX, MO[0] + .123, MO[1] + z), (0, 1, 0), .004, .003)
box('acier', -.720 + DX, -.640 + DX, MO[0] - .012, MO[0] + .020, MO[1] + .0795, MO[1] + .0815, .0005, 1); lignes(-.715 + DX, -.645 + DX, MO[0] - .008, MO[0] + .016, MO[1] + .0815, 5)
for z in (-1, 1):
    box('fonte', -.770 + DX, -.570 + DX, MO[0] - .100, MO[0] - .088, MO[1] + z * .068 - .020, MO[1] + z * .068 + .020, .003); box('fonte', -.755 + DX, -.585 + DX, MO[0] - .090, MO[0] - .045, MO[1] + z * .060 - .006, MO[1] + z * .060 + .006, .003)
    for x in (-.745, -.595): cyl('acier', (x + DX, MO[0] - .088, MO[1] + z * .078), (0, 1, 0), .009, .008, 6, .001)
noeud('accouplement'); tourne('laiton', [(0, 0), (0, .031), (.010, .031), (.010, 0)], (-.4835, MO[0], MO[1]), (1, 0, 0), 32, .001)
for k in range(6): a = k * math.pi / 3; cyl('noir', (-.4838, MO[0] + .021 * math.cos(a), MO[1] + .021 * math.sin(a)), (1, 0, 0), .0115, .005, 12, .0008)
noeud('courroies')
for i in range(6):                                                      # six courroies trapezoidales
    x = -.8925 + .0012 + i * .0118; r1, r2 = .0655, .0760; h = S_[0] - A3[0]; al = math.asin((r1 - r2) / h); pts = []
    for k in range(13): a = -al + (math.pi + 2 * al) * k / 12; pts.append((math.cos(a), math.sin(a), S_[0], S_[1], r1))
    for k in range(13): a = math.pi + al + (math.pi - 2 * al) * k / 12; pts.append((math.cos(a), math.sin(a), A3[0], A3[1], r2))
    bm = bmesh.new(); rows = []
    for cz, sy, y0, z0, r in pts: rows.append([bm.verts.new((x + dx, y0 + (r + dr) * sy, z0 + (r + dr) * cz)) for dx, dr in ((.0004, .0018), (.0084, .0018), (.0060, -.0062), (.0028, -.0062))])
    for A, B in zip(rows, rows[1:] + rows[:1]):
        for k in range(4): bm.faces.new((A[k], A[(k + 1) % 4], B[(k + 1) % 4], B[k]))
    add('noir', bm)
# axes des leviers derriere la facade
noeud('poupee_facade')
for x, y, l in ((-.672, .945, .055), (F(.755), G(.625), .045)):
    cyl('acier', (x, y, Z - .023), (0, 0, -1), l, .010, 20); tourne('laiton', [(0, 0), (0, .024), (.008, .024), (.008, 0)], (x, y, Z - .024), (0, 0, -1), 32, .0015)
    cyl('fonte', (x, y, Z - .024 - l + .012), (0, 0, -1), .012, .017, 24); box('fonte', x - .006, x + .006, y - .050, y, Z - .024 - l, Z - .024 - l + .009, .003)
for x in (HX0 + .035, HX1 - .035):
    for y in (YA + .04, HY1 - .04): cyl('acier', (x, y, Z - .023), (0, 0, -1), .016, .005, 14)


# demi-ecrous en bronze de la vis-mere, dans le tablier
for n_, g in (('ecrou_vis_haut', 1), ('ecrou_vis_bas', -1)):
    noeud(n_); po = [(ZV + r * math.cos(a), YV + g * .0006 + g * r * math.sin(a)) for r, l_ in ((.0168, range(13)), (.030, range(12, -1, -1))) for a in [k * math.pi / 12 for k in l_]]
    prism('laiton', po, 'x', OX + .175, OX + .225, .001, 1)

# ================================================================ BROCHE
noeud('broche')
C = (0, AXE, 0); X = (1, 0, 0)
noeud('arbre_broche')
tourne('acier', [(-.180, .034), (-.180, .078), (-.158, .078), (-.158, .098), (-.142, .098), (-.142, .034)], C, X, 56, .002, True)
noeud('mandrin')
tourne('fonte', [(-.142, .034), (-.142, .1245), (-.090, .1245), (-.088, .1225), (-.084, .1225), (-.082, .1245), (-.036, .1245), (-.034, .118), (-.034, .062), (-.038, .058), (-.038, .034)], C, X, 72, .002, True)
for r in (.080, .100): tourne('acier', [(-.0345, r - .0006), (-.0345, r + .0006), (-.0335, r + .0006), (-.0335, r - .0006)], C, X, 64, 0, True)
for k in range(3):
    R = Matrix.Translation(C) @ Matrix.Rotation(k * 2 * math.pi / 3, 4, 'X')
    def m(mat, *a, **kw): box(mat, *a, M=R, **kw)
    noeud('mandrin'); m('noir', -.036, -.0330, .036, .1235, -.0135, .0135, b=0)                           # rainure
    noeud('mors_%d' % (k + 1)); prism('acier', [(-.010, .030), (.010, .030), (.0125, .040), (.0125, .1115), (-.0125, .1115), (-.0125, .040)], 'x', -.040, -.022, .0015, 1, M=R)
    prism('acier', [(-.004, .030), (.004, .030), (.0125, .040), (.0125, .058), (-.0125, .058), (-.0125, .040)], 'x', -.024, 0, .0015, 1, M=R)
    m('acier', -.024, -.012, .056, .088, -.0125, .0125, b=.0015, seg=1)
    for y in (.095, .1045):
        d = R.to_3x3(); vis(R @ Vector((-.022, y, 0)), d @ Vector((1, 0, 0)), .0055, .003)
    noeud('mandrin'); R2 = R @ Matrix.Rotation(math.pi / 3, 4, 'X'); d = (R2.to_3x3() @ Vector((0, 1, 0)))     # carre de serrage
    p = R2 @ Vector((-.063, .1225, 0)); cyl('acier', p, d, .003, .0125, 20, .0008); cyl('noir', p + d * .003, d, .0004, .0072, 4, 0)
    vis(R2 @ Vector((-.034, .090, 0)), X, .007, .0015)
    vis(R2 @ Vector((-.150, .0975, 0)), d, .006, .004)
noeud('arbre_broche')
tourne('acier', [(-.99, .026), (-.99, .0315), (-.520, .0320), (-.519, .0385), (-.300, .0390), (-.298, .050), (-.150, .050), (-.150, .034), (-.170, .026)], C, X, 48, .002, True)       # arbre creux, un seul tenant
noeud('ecrou_broche')
tourne('fonte', [(-.962, .031), (-.962, .0505), (-.940, .0505), (-.940, .031)], C, X, 6, .002, True)

# ================================================================ VIS-MERE, BARRE DE CHARIOTAGE
noeud('vis_mere')
def filetage(mat, x0, x1, p, d, r0, r1, pas, seg):
    bm = bmesh.new(); prof = [(0, r1), (.36, r1), (.5, r0), (.86, r0)]
    nt = int((x1 - x0) / pas); rows = []
    for q in range(nt * seg + 1):
        a = 2 * math.pi * q / seg
        rows.append([bm.verts.new((x0 + pas * (q / seg + f), r * math.cos(a), r * math.sin(a))) for f, r in prof])
    def V(i, k): return rows[i][k] if k < 4 else (rows[i + seg][0] if i + seg < len(rows) else None)
    for i in range(len(rows) - 1):
        for k in range(4):
            f = [V(i, k), V(i + 1, k), V(i + 1, k + 1), V(i, k + 1)]
            if None not in f: bm.faces.new(f)
    add(mat, bm, base(p, d))
filetage('acier', -.10, 1.29, (0, YV, ZV), X, .0125, .0160, 0.0125, 8)
cyl('acier', (HX1, YV, ZV), X, .115, .0155, 24); cyl('acier', (1.27, YV, ZV), X, .055, .0155, 24)
cyl('fonte', (HX1 + .035, YV, ZV), X, .03, .021, 24); vis((HX1 + .05, YV + .020, ZV), (0, 1, 0), .004, .003)
noeud('barre_chariotage')
cyl('acier', (HX1, YB, ZV), X, 1.327 - HX1, .0125, 24)
box('noir', HX1 + .06, 1.30, YB + .0115, YB + .0127, ZV - .003, ZV + .003, 0)                   # rainure de clavette
cyl('fonte', (HX1 + .035, YB, ZV), X, .03, .019, 24); vis((HX1 + .05, YB + .018, ZV), (0, 1, 0), .004, .003)

# ================================================================ LEVIERS
noeud('leviers')
ZF = (0, 0, 1)
def bouton(u, v):
    x, y = F(u), G(v)
    tourne('fonte', [(0, 0), (0, .037), (.004, .037), (.004, 0)], (x, y, Z), ZF, 36, .001)
    tourne('acier', [(.003, 0), (.003, .034), (.007, .034), (.013, .027), (.013, 0)], (x, y, Z), ZF, 36, .001)
    cadran((x, y, Z + .0068), .029, .0338, 12, l=.6, ep=.0012)
    tourne('noir', [(.012, 0), (.012, .0265), (.020, .0255), (.066, .0215), (.070, .0190), (.070, 0)], (x, y, Z), ZF, cannelures=20, creux=.0014, r=.0012, n=1)
    tourne('acier', [(.069, 0), (.069, .0160), (.0715, .0150), (.0715, 0)], (x, y, Z), ZF, 24, .0008); vis((x, y, Z + .0715), ZF, .004, .0012, 'laiton')
    box('rouge', x - .0035, x + .0035, y + .036, y + .046, Z, Z + .007, .0015)
noeud('boite_avances')
for i_, (u, v) in enumerate(((.365, .385), (.515, .392), (.755, .398), (.775, .225), (.645, .115))): noeud('bouton_%d' % (i_ + 1)); bouton(u, v)
noeud('leviers')
# grand moyeu a deux leviers (gammes de vitesses)
bx, by = -.672, .945
tourne('fonte', [(0, 0), (0, .080), (.008, .080), (.008, 0)], (bx, by, Z), ZF, 56, .002)
tourne('acier', [(.007, 0), (.007, .073), (.011, .073), (.011, 0)], (bx, by, Z), ZF, 56, .001); cadran((bx, by, Z + .011), .060, .071, 24, .2, 2.9, .4, .0014)
for i in range(6): t = .35 + i * .48; box('noir', -.004, .004, -.0022, .0022, 0, .0005, 0, M=Matrix.Translation((bx + .057 * math.cos(t), by + .057 * math.sin(t), Z + .011)))
for a in (.5, 1.57, 2.64, 4.2, 5.2): vis((bx + .066 * math.cos(a), by + .066 * math.sin(a), Z + .011), ZF, .0045, .002)
tourne('fonte', [(.010, 0), (.010, .053), (.040, .051), (.040, 0)], (bx, by, Z), ZF, 48, .002)
tourne('acier', [(.041, 0), (.041, .051), (.090, .048), (.095, .044), (.095, 0)], (bx, by, Z), ZF, 48, .003); vis((bx, by, Z + .095), ZF, .007, .003)
def rayon(z0, a, L, inc, r0=.045):
    return (bx + r0 * math.cos(a), by + r0 * math.sin(a), z0), (bx + L * math.cos(a), by + L * math.sin(a), z0 + inc)
noeud('levier_h1'); levier(*rayon(Z + .066, math.radians(57), .165, .045), .0058, .070, .0105); noeud('levier_h2'); levier(*rayon(Z + .028, math.radians(158), .150, .055), .0058, .070, .0105)
noeud('leviers')
# inverseur a rotule
rx, ry = F(.755), G(.625)
tourne('acier', [(0, .021), (0, .042), (.005, .042), (.005, .021)], (rx, ry, Z), ZF, 40, .001, True); cadran((rx, ry, Z + .005), .034, .040, 16, l=.5, ep=.0012)
cyl('noir', (rx, ry, Z), ZF, .0015, .022, 28, 0)
for i in range(3): a = math.pi / 2 + i * 2 * math.pi / 3; vis((rx + .031 * math.cos(a), ry + .031 * math.sin(a), Z + .005), ZF, .0048, .002, 'noir')
tourne('fonte', [(.0, 0), (.0, .015), (.006, .015), (.012, .009), (.014, 0)], (rx, ry, Z), ZF, 24, .002)
noeud('levier_inverseur'); levier((rx, ry, Z + .008), (rx + .048, ry - .105, Z + .075), .0055, .062, .0100)
noeud('levier_marche')
# levier de marche sur le socle
sx, sy = -.350, .325
tourne('fonte', [(0, 0), (0, .058), (.012, .058), (.012, 0)], (sx, sy, SZ), ZF, 48, .002)
tourne('acier', [(.012, 0), (.012, .052), (.055, .050), (.055, .0), ], (sx, sy, SZ), ZF, 48, .002)
tourne('acier', [(.057, 0), (.057, .052), (.112, .049), (.118, .044), (.118, 0)], (sx, sy, SZ), ZF, 48, .003); vis((sx + .02, sy, SZ + .118), ZF, .005, .002, 'noir')
tube('acier', [(sx - .035, sy + .025, SZ + .085), (sx - .09, sy + .055, SZ + .095), (sx - .17, sy + .085, SZ + .098)], .0065, 12)
levier((sx - .168, sy + .0843, SZ + .098), (sx - .275, sy + .120, SZ + .100), .0065, .085, .0110)

# ================================================================ CHARIOT
noeud('trainard')
CX0, CX1 = OX - .130, OX + .290                                         # trainard
prism('fonte', [(CX0, .185), (CX0, .082), (CX0 + .085, .064), (CX0 + .085, -.064), (CX0, -.082), (CX0, -.185), (CX1, -.185), (CX1, -.080), (OX + .160, -.080), (OX + .138, -.055), (OX + .138, .055), (OX + .160, .080), (CX1, .080), (CX1, .185)], 'y', .886, .930, .005)
for s in (1, -1):
    for x in (CX0 - .008, CX1): prism('noir', [(s * .165, .866), (s * .165, .915), (s * .088, .915), (s * .088, .872), (s * .108, .870), (s * .126, .8865), (s * .144, .870)], 'x', x, x + .008, .001, 1); vis((x + (0 if x < OX else .008), .903, s * .150), (-1 if x < OX else 1, 0, 0), .0045, .003)
prism('fonte', [(OX - .007, .928), (OX + .004, .946), (OX + .118, .946), (OX + .130, .928)], 'z', -.195, .275, .002)   # queue d'aronde
for z in (-.135, .135):
    for x in (CX0 + .03, CX1 - .03, CX1 - .115): vis((x, .930, z), (0, 1, 0), .0075, .005)
noeud('tablier')
# tablier
AX0, AX1, AZ = OX - .135, OX + .300, .335
box('peinture', AX0, AX1, .872, .924, .150, AZ, .007, 3)
box('peinture', AX0, AX1 - .135, .605, .880, .212, AZ - .012, .008, 3)
box('peinture', AX1 - .150, AX1, .620, .880, .212, AZ + .012, .008, 3)
box('peinture', AX0 + .01, AX1 - .01, .840, .880, .162, .24, .004)
box('noir', AX0 + .003, AX1 - .136, .744, .7455, AZ - .0125, AZ - .0112, 0)
for x in (AX0 + .02, AX1 - .18):
    for y in (.625, .725, .765, .855): vis((x, y, AZ - .012), ZF, .006, .004)
for x in (AX0 + .03, OX + .17, AX1 - .025): vis((x, .924, .30), (0, 1, 0), .007, .005)
for y in (YV, YB, YC):                                                  # passages des barres
    for x, s in ((AX0, -1), (AX1, 1)): tourne('fonte', [(-.004, .0165), (-.004, .026), (.010, .024), (.010, .0165)], (x, y, ZV + (.0 if 1 else 0)), (s, 0, 0), 28, .0015, True)
box('peinture', AX0 + .004, AX1 - .004, .615, .84, .166, .235, .004)
noeud('pare_copeaux')
# tole pare-copeaux a gauche du tablier
box('fonte', AX0 - .006, AX0 - .002, .60, .85, .212, .340, .0015, 1)
for y in (.63, .82): vis((AX0 - .006, y, .315), (-1, 0, 0), .006, .004)
noeud('tablier')
# plaque constructeur
plat('noir', (AX0 + .015) - .001, (AX0 + .015) + .111, .649, .706, AZ - .0116)
box('noir', AX0 + .015, AX0 + .125, .650, .705, AZ - .0125, AZ - .0095, .001, 1)
texte('acier', 'H. ERNAULT-SOMUA', AX0 + .021, .686, AZ - .0095, .0085, .098, .0008); texte('acier', 'CHOLET 435', AX0 + .021, .670, AZ - .0095, .0085, .062, .0008)
box('acier', AX0 + .021, AX0 + .119, .656, .663, AZ - .0095, AZ - .0090, 0)
for x in (AX0 + .018, AX0 + .122):
    for y in (.653, .702): vis((x, y, AZ - .0095), ZF, .0018, .0008)
noeud('plastron')
# plastron clair et joystick des avances
px, py, pz = AX1 - .070, .815, AZ + .012
plat('noir', px - .041, px + .046, py - .076, py + .063, pz + .0004)
box('acier', px - .040, px + .045, py - .075, py + .062, pz - .001, pz + .003, .0015)
box('noir', px - .010, px + .010, py - .038, py + .032, pz + .002, pz + .0036, .001, 1); box('noir', px - .028, px + .030, py - .006, py + .006, pz + .002, pz + .0036, .001, 1)
for x in (px - .033, px + .038):
    for y in (py - .068, py + .055): vis((x, y, pz + .003), ZF, .0038, .002)
lignes(px - .03, px + .035, py + .038, py + .05, pz + .003, 2)
noeud('levier_avances'); tourne('noir', [(0, 0), (0, .014), (.006, .013), (.014, .008), (.014, 0)], (px, py, pz + .003), ZF, 20, .002); levier((px, py, pz + .01), (px - .018, py - .030, pz + .115), .005, .058, .0095)
noeud('leviers_tablier')
# embrayage des ecrous, leviers bas a boule, purge
cyl('fonte', (AX1 - .115, .665, AZ + .011), ZF, .028, .018, 28); levier((AX1 - .115, .665, AZ + .032), (AX1 - .150, .585, AZ + .060), .0050, 0, .0125, True)
cyl('fonte', (AX1 - .045, .655, AZ + .011), ZF, .024, .016, 28); levier((AX1 - .045, .655, AZ + .028), (AX1 - .035, .575, AZ + .050), .0050, 0, .0125, True)
noeud('tablier'); tourne('laiton', [(0, 0), (0, .013), (.004, .013), (.004, .009), (.0015, .009), (.0015, 0)], (AX0 + .16, .650, AZ - .012), ZF, 22, .001)
cyl('laiton', (AX0 + .035, .924, .25), (0, 1, 0), .008, .006, 12); cyl('laiton', (AX1 - .04, .924, .25), (0, 1, 0), .008, .006, 12)
# moyeu du volant longitudinal et vernier
vx, vy = OX + .135, .775
tourne('fonte', [(0, 0), (0, .045), (.02, .043), (.02, 0)], (vx, vy, AZ - .014), ZF, 40, .003); tourne('acier', [(.02, 0), (.02, .038), (.036, .038), (.036, 0)], (vx, vy, AZ - .014), ZF, 40, .001)
for i in range(30):
    a = 2 * math.pi * i / 30; box('noir', .0375, .0385, -.0004, .0004, 0, .010 if i % 5 == 0 else .006, 0, M=Matrix.Translation((vx, vy, AZ + .008)) @ Matrix.Rotation(a, 4, 'Z'))
# nez du chariot transversal
tx, ty = OX + .05, .905
box('peinture', tx - .055, tx + .055, .862, .944, .26, AZ + .012, .010, 3)
tourne('fonte', [(0, 0), (0, .036), (.022, .034), (.022, 0)], (tx, ty, AZ + .010), ZF, 40, .003)
for a in (.8, 2.35, 3.93, 5.5): vis((tx + .046 * math.cos(a), ty + .036 * math.sin(a), AZ + .012), ZF, .0045, .003)
noeud('arrosage')
# arrosage : flexible annele et robinet
box('fonte', CX1 - .075, CX1 - .025, .928, .960, -.175, -.12, .004); cyl('laiton', (CX1 - .05, .96, -.145), (0, 1, 0), .03, .010, 16)
levier((CX1 - .05, .975, -.137), (CX1 - .05, .985, -.10), .003, .020, .005)
hx = CX1 - .05
tube('noir', [(hx, .985, -.145), (hx + .005, 1.12, -.165), (hx - .03, 1.23, -.14), (hx - .10, 1.255, -.08), (OX + .075, 1.215, -.03), (OX + .055, 1.18, -.008)], .0075, 10, 7)
tourne('laiton', [(0, 0), (0, .008), (.012, .008), (.032, .004), (.032, 0)], (OX + .055, 1.18, -.008), (-.45, -.75, .35), 16, .001)
noeud('tablier')
# conduite descendante vers le bac
tube('peinture_2', [(AX0 + .055, .61, .285), (AX0 + .06, .56, .288), (AX0 + .035, .48, .30), (AX0 + .03, .36, .30)], .0095, 12)

# volant longitudinal
noeud('volant_chariot')
def volant(p, d, R, r, prof, br, poignee, moyeu, a0=0., ond=0, mat='acier'):
    """prof : retrait du moyeu par rapport a la jante"""
    B = base(p, d); D = Vector(d)
    if ond:
        bm = bmesh.new(); rows = []; seg = ond * 6
        for i in range(seg):
            t = 2 * math.pi * i / seg; c = .5 + .5 * math.cos(t * ond); q = r * (.62 + .40 * c); row = []
            for k in range(10):
                u = 2 * math.pi * k / 10; y = math.cos(u); row.append(bm.verts.new((1.15 * r * math.sin(u) * (1 if y > -.2 else .85 + .15 * c), (R + (r if y > 0 else q) * y) * math.cos(t), (R + (r if y > 0 else q) * y) * math.sin(t))))
            rows.append(row)
        for i in range(seg):
            for k in range(10): bm.faces.new((rows[i][k], rows[i][(k + 1) % 10], rows[(i + 1) % seg][(k + 1) % 10], rows[(i + 1) % seg][k]))
        add(mat, bm, B)
    else: anneau(mat, p, d, R, r, 56, 10, 1.15)
    tourne('fonte', [(-prof - .012, 0), (-prof - .012, moyeu), (-prof + .014, moyeu * .85), (-prof + .014, 0)], p, d, 32, .003)
    vis(B @ Vector((-prof + .014, 0, 0)), d, .0075, .005)
    for i in range(br):
        a = a0 + 2 * math.pi * i / br; c, s = math.cos(a), math.sin(a)
        tube(mat, [B @ Vector((-prof, moyeu * .7 * c, moyeu * .7 * s)), B @ Vector((-prof * .85, R * .5 * c, R * .5 * s)), B @ Vector((-.0, (R - r * .5) * c, (R - r * .5) * s))], r * .82, 10, 4)
    a = a0 + math.pi / br if br else a0
    q = B @ Vector((r * .6, R * math.cos(a), R * math.sin(a)))
    cyl('acier', q, d, .010, .0055, 14); tourne('noir', [(0, 0), (0, .0075), (poignee * .3, .0105), (poignee * .75, .0115), (poignee, .0085), (poignee, 0)], q + D * .008, d, 20, .003)
volant((vx, vy, .40), ZF, .096, .0105, .022, 3, .062, .028, .5, 24)
noeud('volant_transversal')
tourne('acier', [(-.032, 0), (-.032, .040), (-.012, .040), (-.012, 0)], (tx, ty, .40), ZF, 48, .001)            # tambour gradue
for i in range(50):
    a = 2 * math.pi * i / 50; box('noir', .0397, .0405, -.0004, .0004, -.030, -.020 if i % 5 == 0 else -.024, 0, M=Matrix.Translation((tx, ty, .40)) @ Matrix.Rotation(a, 4, 'Z'))
tourne('acier', [(-.014, 0), (-.014, .050), (.012, .058), (.018, .056), (.018, .050), (.004, .040), (.002, 0)], (tx, ty, .40), ZF, 56, .002)
tourne('fonte', [(0, 0), (0, .020), (.016, .016), (.020, .012), (.020, 0)], (tx, ty, .40), ZF, 28, .003); vis((tx, ty, .42), ZF, .006, .003)
q = Vector((tx + .044, ty - .022, .408)); cyl('acier', q, ZF, .014, .005, 14)
tourne('noir', [(0, 0), (0, .007), (.015, .0095), (.036, .0105), (.046, .008), (.046, 0)], q + Vector((0, 0, .012)), ZF, 18, .003)

# ================================================================ TRANSVERSAL
noeud('coulisse')
TX0, TX1 = OX - .012, OX + .137
prism('acier_brut', [(TX0, .934), (TX0, .982), (TX0 + .003, .985), (TX1 - .003, .985), (TX1, .982), (TX1, .934), (OX + .134, .932), (OX + .122, .949), (OX + .001, .949), (OX - .009, .932)], 'z', -.115, .255, .0015, 1)
for x in (OX + .015, OX + .10): box('noir', x - .005, x + .005, .9835, .9853, -.112, .07, 0)                    # rainures en T
for i in range(4): vis((TX1, .965, -.08 + i * .095), (1, 0, 0), .005, .004)                                 # vis de lardon
box('peinture', TX0 + .01, TX1 - .01, .936, .978, -.128, -.113, .004)
PX, PZ = OX + .0575, .155                                                  # centre de tourelle
noeud('petit_chariot')
tourne('fonte', [(0, 0), (0, .066), (.018, .066), (.018, 0)], (PX, .985, PZ), (0, 1, 0), 56, .002)            # embase pivotante
for i in range(36):
    a = 2 * math.pi * i / 36; box('noir', .0657, .0664, .002, .012 if i % 3 == 0 else .008, -.0004, .0004, 0, M=Matrix.Translation((PX, .985, PZ)) @ Matrix.Rotation(a, 4, 'Y'))
prism('fonte', [(PZ - .040, 1.002), (PZ - .030, 1.016), (PZ + .030, 1.016), (PZ + .040, 1.002)], 'x', OX - .004, OX + .215, .0015, 1)
prism('acier_brut', [(PZ - .052, 1.004), (PZ - .052, 1.040), (PZ + .052, 1.040), (PZ + .052, 1.004), (PZ + .044, 1.004), (PZ + .034, 1.018), (PZ - .034, 1.018), (PZ - .044, 1.004)], 'x', OX - .003, OX + .185, .002)
for i in range(3): vis((OX + .04 + i * .055, 1.021, PZ + .052), ZF, .0045, .0035)
noeud('manivelle')
# manivelle du petit chariot
box('fonte', OX + .185, OX + .200, 1.004, 1.040, PZ - .035, PZ + .035, .003)
tourne('acier', [(0, 0), (0, .021), (.016, .021), (.016, .012), (.034, .012), (.034, 0)], (OX + .200, 1.022, PZ), X, 36, .001)
for i in range(24):
    a = 2 * math.pi * i / 24; box('noir', .001, .007, .0207, .0213, -.0003, .0003, 0, M=Matrix.Translation((OX + .200, 1.022, PZ)) @ Matrix.Rotation(a, 4, 'X'))
tube('acier', [(OX + .226, 1.022 - .034, PZ + .02), (OX + .226, 1.022, PZ), (OX + .226, 1.022 + .034, PZ - .02)], .0052, 12)
for s, r in ((-1, .008), (1, .0095)): levier((OX + .222, 1.022 + s * .034, PZ - s * .02), (OX + (.262 if s > 0 else .238), 1.022 + s * .036, PZ - s * .021), .004, 0, r, True)
noeud('tourelle')
# tourelle carree
TB, TH = .0555, 1.040
box('fonte', PX - TB, PX + TB, TH, 1.0785, PZ - TB, PZ + TB, .003); box('fonte', PX - .034, PX + .034, 1.076, 1.106, PZ - .034, PZ + .034, .001, 1)
box('fonte', PX - TB, PX + TB, 1.104, 1.127, PZ - TB, PZ + TB, .003)
for k in range(4):
    R = Matrix.Translation((PX, 0, PZ)) @ Matrix.Rotation(k * math.pi / 2, 4, 'Y')
    for u in (-.040, -.013, .014):
        p = R @ Vector((-.0455, 0, u)); cyl('acier', (p.x, 1.100, p.z), (0, 1, 0), .034, .0050, 12); box('acier', -.0045, .0045, 1.132, 1.144, -.0045, .0045, .0012, 1, M=Matrix.Translation((p.x, 0, p.z)))
noeud('levier_tourelle')
tourne('acier', [(0, 0), (0, .024), (.006, .024), (.010, .021), (.046, .019), (.050, .016), (.050, 0)], (PX, 1.127, PZ), (0, 1, 0), 40, .002)
levier((PX + .012, 1.163, PZ + .010), (PX + .095, 1.215, PZ + .085), .0062, .055, .0105)
noeud('porte_outil')
# outil a charioter : corps 20 x 20, plaquette rapportee, pointe en (OX, AXE, .06)
zt = .06
prism('noir', [(OX + .0010, zt + .0035), (OX + .0010, PZ + TB + .012), (OX + .0200, PZ + TB + .012), (OX + .0200, zt + .022), (OX + .0125, zt + .0070)], 'y', 1.0800, 1.0995, .0010, 1)
prism('laiton', [(OX, zt), (OX + .0004, zt + .0130), (OX + .0118, zt + .0150), (OX + .0112, zt + .0035)], 'y', AXE - .0048, AXE, .0003, 1)
vis((OX + .0062, AXE - .0003, zt + .0085), (0, 1, 0), .0021, .0008)

# ================================================================ CONTRE-POUPEE
noeud('pointe')
QX = 1.0; WX = 1.112; LX = .285          # base en retrait : elle passe entre les ailes du trainard
tourne('acier', [(0, 0), (.0256, .0148), (.044, .0156), (.044, .0135), (.058, .0142), (.058, 0)], (QX, AXE, 0), X, 40, .0006)     # pointe a 60 degres
noeud('fourreau')
tourne('acier', [(.050, .012), (.050, .0345), (.053, .036), (.130, .036), (.130, .012)], (QX, AXE, 0), X, 56, .0015, True)         # fourreau de 72 mm
for i in range(8): box('noir', QX + .058 + i * .005, QX + .0584 + i * .005, AXE + .0350, AXE + .0364, -.012 if i % 5 else -.018, -.006, 0)
noeud('corps_cp')
tourne('fonte', [(-.006, 0), (-.006, .046), (.002, .046), (.002, 0)], (WX, AXE, 0), X, 48, .0015)
for i in range(3): a = .5 + i * 2 * math.pi / 3; vis((WX - .006, AXE + .041 * math.cos(a), .041 * math.sin(a)), (-1, 0, 0), .0036, .002)
prism('peinture', [(-.055, 1.066), (-.055, 1.132), (-.040, 1.152), (.040, 1.152), (.055, 1.132), (.055, 1.066), (.044, 1.050), (-.044, 1.050)], 'x', WX, WX + LX, .006, 3)
box('peinture_2', WX + .10, WX + LX - .02, 1.150, 1.156, -.030, .030, .002)
# jambes, fenetre entre les deux, voile arriere
prism('peinture', [(WX + .012, 1.075), (WX + .100, 1.075), (WX + .100, 1.050), (WX + .092, 1.030), (WX + .092, .960), (WX + .096, .946), (WX + .110, .938), (WX + .110, .925), (WX + .062, .925), (WX + .062, 1.010)], 'z', -.046, .050, .006, 3)
prism('peinture', [(WX + LX - .070, 1.075), (WX + LX - .002, 1.075), (WX + LX - .002, .925), (WX + LX - .056, .925), (WX + LX - .056, .938), (WX + LX - .042, .946), (WX + LX - .038, .960), (WX + LX - .038, 1.030), (WX + LX - .046, 1.050), (WX + LX - .070, 1.054)], 'z', -.046, .050, .006, 3)
box('peinture', WX + .07, WX + LX - .02, .93, 1.07, -.045, -.026, .004)
BA, BB = WX + .056, WX + LX + .004
box('peinture', BA, BB, .908, .940, -.066, .066, .006, 3)
box('peinture', BA, BB, .880, .905, -.074, .074, .005, 3); box('noir', BA + .003, BB - .003, .904, .909, -.063, .063, 0)
box('fonte', BA + .001, BB - .001, .868, .882, -.073, .073, .002, 1)
for x in (BA + .02, BB - .02): vis((x, .924, .066), ZF, .0055, .004); vis((x, .8925, .074), ZF, .0055, .004)
cx = (BA + BB) / 2; cyl('acier', (cx, .940, .018), (0, 1, 0), .003, .021, 24); cyl('acier', (cx, .943, .018), (0, 1, 0), .012, .0165, 6, .001); cyl('acier', (cx, .943, .018), (0, 1, 0), .024, .009, 18)
box('acier', BB - .0005, BB + .0015, .902, .912, -.030, .030, .0005, 1)                                    # repere de deport
for i in range(13): box('noir', BB + .0014, BB + .0019, .903, .911 if i % 6 == 0 else .908, -.0242 + i * .004, -.0238 + i * .004, 0)
cyl('laiton', (WX + LX - .05, 1.156, .010), (0, 1, 0), .006, .006, 14); cyl('laiton', (WX + .13, 1.156, .010), (0, 1, 0), .006, .006, 14)
noeud('levier_fourreau'); cyl('fonte', (WX + .055, 1.150, 0), (0, 1, 0), .028, .015, 28); levier((WX + .055, 1.170, 0), (WX + .088, 1.268, -.012), .0058, .052, .0100)    # blocage du fourreau
noeud('levier_banc'); cyl('fonte', (WX + LX - .022, .985, -.046), (0, 0, -1), .034, .017, 28); levier((WX + LX - .022, .985, -.068), (WX + LX + .085, 1.045, -.090), .0070, .080, .0120)  # blocage sur le banc
noeud('corps_cp'); box('acier', WX + .12, WX + .19, 1.092, 1.112, .0545, .0562, .0008, 1); lignes(WX + .125, WX + .185, 1.094, 1.110, .0562, 4)
for x in (WX + .123, WX + .187): vis((x, 1.102, .0562), ZF, .0018, .0008)
WE = WX + LX
tourne('fonte', [(-.002, 0), (-.002, .047), (.010, .045), (.010, 0)], (WE, AXE, 0), X, 48, .002)
noeud('volant_cp')
noeud('vernier_cp')
tourne('acier', [(.010, 0), (.010, .036), (.026, .034), (.026, .024), (.040, .024), (.040, 0)], (WE, AXE, 0), X, 48, .001)
for i in range(40):
    a = 2 * math.pi * i / 40; box('noir', .011, .020 if i % 5 == 0 else .016, .0345, .0362, -.0004, .0004, 0, M=Matrix.Translation((WE, AXE, 0)) @ Matrix.Rotation(a, 4, 'X'))
noeud('volant_cp')
volant((WE + .068, AXE, 0), X, .100, .0105, .020, 3, .062, .027, .3, 24)

# ================================================================ SORTIE
CONV = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))        # repere du site -> Blender
sc = bpy.context.scene; objs = {}
for n, (pa, o) in NOEUDS.items():
    e = bpy.data.objects.new(n, None); sc.collection.objects.link(e); objs[n] = e
    q = Vector(o) - (Vector(NOEUDS[pa][1]) if pa else Vector()); e.location = CONV @ q
    if n in ECLATE: e['eclate'] = [round(float(x), 4) for x in ECLATE[n][0]]; e['ordre'] = float(ECLATE[n][1]); e['nom'] = ECLATE[n][2]
for n, (pa, o) in NOEUDS.items():
    if pa: objs[n].parent = objs[pa]
tris = {}
# Occlusion ambiante par sommet. Un organe mobile n'assombrit pas ce qu'il quitte : le bati ignore chariot et contre-poupee.
FIXE = tuple(n for n in lignee('bati') if n not in SEULS) + ('vis_mere', 'barre_chariotage')
MD = ('mandrin', 'mors_1', 'mors_2', 'mors_3'); TRAIN = tuple(n for n in lignee('chariot') if n not in SEULS); CP = lignee('contre_pointe')
sans = lambda *k: tuple(n for n in FIXE if n not in k)
VOIT = {n: (n,) for n in NOEUDS}; VOIT.update({n: FIXE for n in FIXE if n != 'vis_mere'}); VOIT.update({n: FIXE + TRAIN for n in TRAIN if 'volant' not in n}); VOIT.update({n: FIXE + CP for n in CP}); VOIT.update({n: MD for n in MD})
VOIT['poupee'] = sans('poupee_capot', 'poupee_facade', 'leviers', 'boite_avances', 'poupee_porte', *lignee('leviers')); VOIT['socle_g'] = sans('grille_g', 'grille_moteur'); VOIT['socle_d'] = sans('grille_d')
PORTEE, NR = .35, 32
DIRS = [(math.sqrt((i + .5) / NR), 2.399963 * i) for i in range(NR)]; DIRS = [(math.sqrt(1 - a * a), a * math.cos(t), a * math.sin(t)) for a, t in DIRS]
ARBRES = {}
def arbre(g):
    if g not in ARBRES:
        V_, F_ = [], []
        for (n, m), (v, f) in GEO.items():
            if n in g: o = len(V_); V_.extend(v); F_.extend([[o + i for i in q] for q in f])
        ARBRES[g] = BVHTree.FromPolygons(V_, F_, epsilon=0)
    return ARBRES[g]
def occlusion(n, v, f, no):
    T = arbre(VOIT[n]); sol = n in FIXE and n != 'vis_mere'; ao = [None] * len(v); vide = []; tir = T.ray_cast
    for i, p in enumerate(v):
        d = no[i]
        if d.length < .5: vide.append(i); continue
        u = Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0)); a = (u - d * u.dot(d)).normalized(); b = d.cross(a)
        o = p + d * .0006; s_ = 0.; dedans = 0
        for x, y, z in DIRS:
            r = d * x + a * y + b * z; h = tir(o, r, PORTEE); t = h[3] if h[0] is not None else PORTEE
            if h[0] is not None and h[1].dot(r) > 0: dedans += 1
            if sol and r.y < 0: t = min(t, max(0, -o.y / r.y))
            s_ += 1 - t / PORTEE
        if dedans > NR * .4: vide.append(i)
        else: ao[i] = 1 - s_ / NR
    vois = {i: set() for i in range(len(v))}
    for q in f:
        for a, b in zip(q, q[1:] + q[:1]): vois[a].add(b); vois[b].add(a)
    for _ in range(4):                                                  # sommets noyes dans une autre piece : valeur des voisins
        reste = []
        for i in vide:
            k = [ao[j] for j in vois[i] if ao[j] is not None]
            if k: reste.append((i, sum(k) / len(k)))
        for i, x in reste: ao[i] = x
        vide = [i for i in vide if ao[i] is None]
    ao = [.7 if x is None else x for x in ao]
    return [max(.18, min(1, x)) ** 1.25 for x in ao]
import time; from mathutils.bvhtree import BVHTree; t0 = time.time()
for (n, mat), (v, f) in GEO.items():
    o = Vector(NOEUDS[n][1]); me = bpy.data.meshes.new(n + '_' + mat)
    me.from_pydata([CONV @ (p - o) for p in v], [], f); me.validate()
    me.materials.append(bpy.data.materials[mat]); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38))
    if not os.environ.get('SANS_AO'):
        inv = CONV.inverted().to_3x3(); ao = occlusion(n, v, f, [inv @ q.normal for q in me.vertices])
        at = me.color_attributes.new('Col', 'BYTE_COLOR' if 0 else 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', [c for x in ao for c in (x, x, x, 1)])
        me.color_attributes.active_color = at
    ob = bpy.data.objects.new(n + '_' + mat, me); sc.collection.objects.link(ob); ob.parent = objs[n]
    w = ob.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 80
    tris[n] = tris.get(n, 0) + sum(len(p.vertices) - 2 for p in me.polygons)
os.makedirs(os.path.dirname(SORTIE), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=SORTIE, export_format='GLB', export_yup=True, export_apply=True, export_extras=True, export_texcoords=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False, export_morph=False)
def alleger(chemin):
    import json, struct, array
    d = open(chemin, 'rb').read(); n = struct.unpack_from('<I', d, 12)[0]; g = json.loads(d[20:20 + n]); bn = d[28 + n:]
    coul = {p['attributes']['COLOR_0'] for m in g['meshes'] for p in m['primitives'] if 'COLOR_0' in p['attributes']}
    propre = {g['accessors'][i]['bufferView']: i for i in coul}; out = bytearray()
    normes = {g['accessors'][p['attributes']['NORMAL']]['bufferView']: p['attributes']['NORMAL'] for m in g['meshes'] for p in m['primitives']}
    for k, bv in enumerate(g['bufferViews']):
        o = bv.get('byteOffset', 0); b = bn[o:o + bv['byteLength']]
        if k in propre:
            a = g['accessors'][propre[k]]; t, m = {5126: ('f', 1), 5123: ('H', 65535), 5121: ('B', 255)}[a['componentType']]; c = array.array(t, b); w = 4 if a['type'] == 'VEC4' else 3
            b = bytes(x for i in range(0, len(c), w) for x in [max(0, min(255, round(c[i] / m * 255)))] * 3 + [255])
            a.update(componentType=5121, normalized=True, type='VEC4'); a.pop('min', None); a.pop('max', None)
        if k in normes:
            a = g['accessors'][normes[k]]; c = array.array('f', b); h = array.array('h', bytes(2 * (len(c) // 3 * 4)))
            for e in range(3): h[e::4] = array.array('h', [round(max(-1, min(1, x)) * 32767) for x in c[e::3]])
            b = h.tobytes(); bv['byteStride'] = 8; a.update(componentType=5122, normalized=True); a.pop('min', None); a.pop('max', None)
        while len(out) % 4: out.append(0)
        bv['byteOffset'] = len(out); bv['byteLength'] = len(b); out += b
    while len(out) % 4: out.append(0)
    if normes: g.setdefault('extensionsUsed', []).append('KHR_mesh_quantization'); g.setdefault('extensionsRequired', []).append('KHR_mesh_quantization')
    g['buffers'][0]['byteLength'] = len(out); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(chemin, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(j) + len(out), len(j), 0x4E4F534A) + j + struct.pack('<II', len(out), 0x004E4942) + out)
alleger(SORTIE)
print('AO', round(time.time() - t0, 1), 's'); print('PIECES', len({n for n, m in GEO}), 'vides', [n for n in ECLATE if n not in {k for k, _ in GEO}], 'sans eclate', [n for n, _ in GEO if n not in ECLATE]); print('TRIANGLES', sum(tris.values()), tris); print('POIDS', os.path.getsize(SORTIE), 'MAILLAGES', len(GEO)); os.replace(SORTIE, FINAL)
