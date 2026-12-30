"""Boite a six rapports et poupee a double harnais du Cholet 435, en coupe -> public/modeles/boite.glb
Usage : blender -b -t 2 -P outils/blender/boite.py
Dents d'apres la notice du constructeur, p. 30 (docs/recherche/boite.md). Proportions, carters et fourchettes : schema de principe.
Repere : metres, Y en haut, X le long de la broche, coupe tournee vers +Z. Cotes ci-dessous en millimetres,
axe de broche a Y = 0 (538 mm au-dessus du sol), X comme dans src/boite/dessin.js. Dent centree sur l'angle 0 (vers +Y)."""
import bpy, math, os, time
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

RACINE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
FINAL = os.environ.get('SORTIE_GLB') or os.path.join(RACINE, 'public', 'modeles', 'boite.glb'); SORTIE = FINAL[:-4] + '.tmp.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
T0 = time.time(); PI = math.pi
AX = {'F': (0, 0), 'D': (0, 0), 'E': (-140, 0), 'O': (-373, 0), 'M': (-433, 45), 'I': (-461, 93.5)}   # (y, z) ; memes entraxes que le schema : 140, 75, 56
P0 = lambda a, x=0: (x, AX[a][0], AX[a][1])
NOEUDS = {'carter': (0, 0, 0), 'fixe': (0, 0, 0), 'courroies': (0, 0, 0),
          'broche': P0('F'), 'clabot': P0('F'), 'douille': P0('D'), 'harnais': P0('E'), 'bal_harnais': P0('E'),
          'sortie': P0('O'), 'bal_sortie': P0('O'), 'inter': P0('M'), 'entree': P0('I'), 'bal_entree': P0('I'),
          'f_clabot': (0, 0, 0), 'f_harnais': (0, 0, 0), 'f_sortie': (0, 0, 0), 'f_entree': (0, 0, 0)}
GEO = {}; N = 'carter'
def noeud(n):
    global N; N = n
def volume(v, f):
    s = 0.
    for q in f:
        a = Vector(v[q[0]])
        for i in range(1, len(q) - 1): s += a.dot(Vector(v[q[i]]).cross(Vector(v[q[i + 1]])))
    return s
def add(mat, v, f, sens=None):
    """Chaque appel est une piece fermee, d'enroulement coherent : on l'oriente vers l'exterieur par son volume signe."""
    if (volume(v, f) if sens is None else sens) < 0: f = [tuple(q)[::-1] for q in f]
    V, F = GEO.setdefault((N, mat), ([], [])); o = len(V); V.extend(Vector(p) for p in v); F.extend([o + i for i in q] for q in f)

# ------------------------------------------------ volumes de revolution autour de X, centres sur l'axe du noeud
def tour(mat, prof, n=48, c=(0, 0), rend=False):
    """prof : [(x, r)] ferme si le premier point est repris. c : centre (y, z)."""
    v, f = [], []
    for x, r in prof:
        for i in range(n):
            a = 2 * PI * i / n; v.append((x, c[0] + r * math.cos(a), c[1] + r * math.sin(a)))
    for k in range(len(prof) - 1):
        for i in range(n):
            j = (i + 1) % n; f.append((k * n + i, (k + 1) * n + i, (k + 1) * n + j, k * n + j))
    if rend: return v, f
    add(mat, v, f)
def cyl(mat, x0, x1, r, ch=1.2, n=40, c=(0, 0), r0=0):
    p = [(x0, r0), (x0, r - ch), (x0 + ch, r), (x1 - ch, r), (x1, r - ch), (x1, r0)]
    if r0: p.append((x0, r0))
    tour(mat, p, n, c)
def pave(mat, x0, x1, y0, y1, z0, z1, b=2):
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for w in bm.verts: w.co = Vector(((x0 + x1) / 2 + w.co.x * (x1 - x0), (y0 + y1) / 2 + w.co.y * (y1 - y0), (z0 + z1) / 2 + w.co.z * (z1 - z0)))
    if not b and x1 - x0 > 100 and mat != 'rouge': bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=7, use_grid_fill=True)
    if b: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, offset_type='OFFSET', segments=2, profile=.5, affect='EDGES')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.index_update()
    add(mat, [w.co.copy() for w in bm.verts], [[w.index for w in q.verts] for q in bm.faces]); bm.free()

# ------------------------------------------------ roue a developpante, 20 degres
inv = lambda a: math.tan(a) - a
def roue(mat, z, r, x, w, bore, moyeu=None, voile=None):
    m = 2 * r / z; al = PI / 9; rb = r * math.cos(al); ra = r + .95 * m; rf = r - 1.2 * m
    demi = lambda p: PI / (2 * z) * .965 + inv(al) - inv(math.acos(min(1, rb / p)))
    st = max(rb, rf + .02); k = 3 if z > 70 else 4; ch = min(.45 * m, 1.6)
    fl = [st + (ra - st) * i / k for i in range(k + 1)]
    def profil(cr):                                                        # cr : retrait du sommet pour le chanfrein
        out = []
        for d in range(z):
            c = 2 * PI * d / z; pas = PI / z
            out.append((rf, c - pas + (pas - demi(st)) * .55))
            for p in fl: out.append((min(p, ra - cr) - cr * .25, c - demi(p) * (1 - .12 * (cr > 0))))
            for p in fl[::-1]: out.append((min(p, ra - cr) - cr * .25, c + demi(p) * (1 - .12 * (cr > 0))))
            out.append((rf, c + pas - (pas - demi(st)) * .55))
        return out
    A, B = profil(ch), profil(0); n = len(A); v, f = [], []
    rj = max(rf - 2.6 * m, bore + 2)
    if r < 30: rj = max(bore + 1, rf - m)
    circ = lambda p, xx: (xx, p[0] * math.cos(p[1]), p[0] * math.sin(p[1]))
    for xx, L in ((x - w / 2, [(rj, a) for _, a in A]), (x - w / 2, A), (x - w / 2 + ch, B), (x + w / 2 - ch, B), (x + w / 2, A), (x + w / 2, [(rj, a) for _, a in A])):
        v += [circ(p, xx) for p in L]
    for q in range(5):
        for i in range(n):
            j = (i + 1) % n; f.append((q * n + i, (q + 1) * n + i, (q + 1) * n + j, q * n + j))
    s = 64 if r > 40 else 40; P = [(x + w / 2, rj)]
    if r >= 30 and rj - (moyeu or bore + 9) > 14:
        rh = moyeu or bore + 9; e = (voile or w * .42) / 2
        c = [(w / 2 - 1.2, rj - 1.2), (e + 2, rj - 2.4), (e, rj - 5), (e, rh + 4), (e + 2.5, rh), (w / 2 - 1, rh), (w / 2, rh - 1), (w / 2, bore)]
        P += [(x + a, b) for a, b in c] + [(x - a, b) for a, b in c[::-1]]
    else: P += [(x + w / 2, bore), (x - w / 2, bore)]
    v2, f2 = tour(mat, P + [(x - w / 2, rj)], s, rend=True); o = len(v)
    add(mat, v + v2, f + [tuple(q + o for q in t) for t in f2])
def percages(z, r, x, w, bore, nb, rt, d):                                  # bouchons sombres figurant les trous d'allegement
    for i in range(nb):
        a = 2 * PI * (i + .5) / nb; cyl('noir', x - w * .21 - .25, x + w * .21 + .25, d, .2, 24, (rt * math.cos(a), rt * math.sin(a)))
def cannele(mat, x0, x1, r, n=6, h=2.6):
    pr = []
    for i in range(n):
        c = 2 * PI * i / n; d = PI / n
        for a, q in ((-.92, r - h), (-.5, r - h), (-.47, r), (-.16, r), (.16, r), (.47, r), (.5, r - h), (.92, r - h)): pr.append((q, c + a * d))
    v, f, k = [], [], len(pr)
    for xx, dr in ((x0, 1), (x0 + 1, 0), (x1 - 1, 0), (x1, 1)): v += [(xx, (q - dr) * math.cos(a), (q - dr) * math.sin(a)) for q, a in pr]
    for q in range(3):
        for i in range(k): j = (i + 1) % k; f.append((q * k + i, (q + 1) * k + i, (q + 1) * k + j, q * k + j))
    f.append(tuple(range(k))); f.append(tuple(range(4 * k - 1, 3 * k - 1, -1))); add(mat, v, f)

def roulement(x, w, ri, re, c, rouleaux=False):
    e = (re - ri); rm = (ri + re) / 2; h = w / 2
    tour('acier', [(x - h, re - e * .26), (x - h, re - .8), (x - h + .8, re), (x + h - .8, re), (x + h, re - .8), (x + h, re - e * .26), (x, re - e * .2), (x - h, re - e * .26)], 48, c)
    tour('acier', [(x - h, ri), (x - h, ri + e * .26), (x, ri + e * .2), (x + h, ri + e * .26), (x + h, ri), (x - h, ri)], 48, c)
    d = e * .27; nb = int(2 * PI * rm / (d * 2.5))
    tour('laiton', [(x - h * .55, rm - e * .07), (x - h * .55, rm + e * .07), (x + h * .55, rm + e * .07), (x + h * .55, rm - e * .07), (x - h * .55, rm - e * .07)], 48, c)
    for i in range(nb):
        a = 2 * PI * i / nb; q = (c[0] + rm * math.cos(a), c[1] + rm * math.sin(a))
        if rouleaux: cyl('acier', x - h * .82, x + h * .82, d, 1, 14, q)
        else: tour('acier', [(x - d * math.cos(t), max(.01, d * math.sin(t))) for t in [PI * k / 8 for k in range(9)]], 14, q)

# ------------------------------------------------ cloisons coupees suivant les axes : la tranche est en rouge
def cloison(x0, x1, coupe, dos, mat='peinture_2'):
    """coupe : [(y, z, rayon)] du haut vers le bas, rayon 0 si pas d'alesage. dos : points (y, z) qui ferment, du bas vers le haut."""
    P, rouge = [], []
    for i, (y, z, r) in enumerate(coupe):
        if not r: P.append((y, z)); rouge.append(True); continue
        a, b = coupe[i - 1], coupe[i + 1]
        t0 = math.atan2(a[1] - z, a[0] - y); t1 = math.atan2(b[1] - z, b[0] - y)
        if t1 > t0: t1 -= 2 * PI                                               # on tourne cote matiere, vers z negatif
        for k in range(21): t = t0 + (t1 - t0) * k / 20; P.append((y + r * math.cos(t), z + r * math.sin(t))); rouge.append(k == 20)
    rouge[-1] = False
    P += dos; rouge += [False] * len(dos); n = len(P)
    v = [(x0, *p) for p in P] + [(x1, *p) for p in P]
    cap = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]; bord = [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]; vol = volume(v, cap + bord)
    add(mat, v, cap + [b for b, q in zip(bord, rouge) if not q], vol); add('rouge', v, [b for b, q in zip(bord, rouge) if q], vol)
def plaque_(x0, x1, y0, y1, z0, z1):                                          # paroi horizontale : tranche avant rouge
    pave('peinture_2', x0, x1, y0, y1, z0, z1 - .4, 0); pave('rouge', x0, x1, y0, y1, z1 - .4, z1, 0)

# ================================================ carters
noeud('carter')
H, B, Z = 142, -300, -150
bores = lambda s, h: [(H, 0, 0)] + ([(0, 0, s)] if s else []) + ([(-140, 0, h)] if h else []) + [(B, 0, 0)]
dos = [(B, Z), (H, Z)]
cloison(96, 116, bores(38, 0), dos); cloison(130, 146, bores(48, 0), dos); cloison(284, 303, bores(48, 25), dos); cloison(602, 648, bores(46, 25), dos)
plaque_(96, 648, H, H + 13, Z, 0); plaque_(96, 146, B - 12, B, Z, 0); plaque_(284, 648, B - 12, B, Z, 0)
pave('peinture', 96, 648, B - 12, H + 13, Z - 12, Z, 0); pave('peinture', 90, 654, H + 13, H + 21, Z - 16, 0, 2)
BC = [(-314, 0, 0), (*AX['O'], 23), (*AX['M'], 21), (*AX['I'], 21), (-461, 132, 0)]
bd = [(-514, 132), (-514, -84), (-314, -84)]
cloison(326, 346, BC, bd); cloison(580, 600, BC, bd)
plaque_(326, 600, -526, -514, -84, 132); pave('peinture', 326, 600, -526, -312, -94, -84, 0)
pave('peinture', 318, 608, -538, -526, -100, 140, 2)
for x in (340, 463, 586):
    for z in (124,): cyl('acier_brut', x - 5, x + 5, 5, 1, 6, (-522, z))
# moteur
c = AX['I']
for x0, x1, r in ((150, 162, 58), (162, 282, 60), (282, 296, 64)): cyl('peinture', x0, x1, r, 3, 56, c)
for i in range(30):
    a = 2 * PI * i / 30; M = Matrix.Rotation(a, 4, 'X'); k = len(GEO.get((N, 'peinture'), ([],))[0])
    pave('peinture', 168, 276, 58, 66, -1.4, 1.4, 0)
    V = GEO[(N, 'peinture')][0]
    for j in range(k, len(V)): V[j] = M @ V[j] + Vector((0, *c))
cyl('peinture_2', 128, 150, 54, 6, 48, c); pave('peinture', 170, 274, -538, -520, 50, 137, 2); pave('noir', 200, 246, -404, -384, 72, 114, 3)
# roulements et tiges de fourchettes
noeud('fixe')
roulement(106, 18, 20, 38, (0, 0), True); roulement(138, 16, 28, 48, (0, 0)); roulement(293.5, 17, 28, 48, (0, 0)); roulement(616, 24, 24, 46, (0, 0), True)
roulement(293.5, 16, 11, 25, AX['E']); roulement(618, 18, 11, 25, AX['E'], True)
for a, r in (('O', 23), ('M', 21), ('I', 21)):
    for x in (336, 590): roulement(x, 15, 10, r, AX[a])
TIGE = {'f_clabot': (96, -78), 'f_harnais': (-205, -92), 'f_sortie': (-356, -62), 'f_entree': (-484, 30)}
for n, (x0, x1) in {'f_clabot': (303, 602), 'f_harnais': (303, 602), 'f_sortie': (346, 580), 'f_entree': (346, 580)}.items(): cyl('acier', x0, x1, 6.5, 1, 24, TIGE[n])

# ================================================ broche (F)
noeud('broche')
tour('acier', [(88, 13), (88, 19), (90, 20), (600, 20), (600, 24), (632, 24), (632, 34), (650, 34), (651, 55), (668, 55), (670, 53), (670, 41), (684, 38), (684, 26), (640, 14), (88, 13)], 64)
tour('acier_brut', [(116, 20), (116, 27), (128, 27), (128, 20)], 6)
for i in range(6): a = 2 * PI * i / 6; cyl('noir', 668, 670.6, 3.6, .3, 16, (47.5 * math.cos(a), 47.5 * math.sin(a)))
roue('acier', 63, 140 * 63 / 106, 460, 22, 20, 34); roue('acier', 82, 140 * 82 / 96, 574, 22, 20, 36)
percages(63, 0, 460, 22, 20, 6, 54, 10); percages(82, 0, 574, 22, 20, 8, 73, 15)
noeud('douille')
g = [(148, 21), (148, 44)]
for i in range(6): x = 151 + i * 20.2; g += [(x, 45), (x + 4, 31), (x + 13.5, 31), (x + 17.5, 45)]
tour('fonte', g + [(274, 44), (274, 21)], 64); cyl('acier', 130, 336, 28, 1, 56, r0=21)
roue('acier', 41, 140 * 41 / 153, 321, 24, 21)
# clabot : couronne a denture interieure qui coiffe le pignon de 41
noeud('clabot')
tour('acier', [(-30, 41), (-30, 49), (-28, 50), (0, 50), (2, 48), (2, 43), (14, 43), (14, 48), (16, 50), (26, 50), (28, 48), (28, 21), (-8, 21), (-8, 41), (-30, 41)], 72)
for i in range(41):
    a = 2 * PI * (i + .5) / 41; M = Matrix.Rotation(a, 4, 'X'); k = len(GEO[(N, 'acier')][0]); pave('acier', -29, -9, 37.6, 41.5, -1.2, 1.2, 0)
    V = GEO[(N, 'acier')][0]
    for j in range(k, len(V)): V[j] = M @ V[j]
# ================================================ harnais (E)
noeud('harnais')
cyl('acier', 284, 345, 11, 1); cannele('acier', 345, 604, 13); cyl('acier', 604, 628, 11, 1)
roue('acier', 112, 140 * 112 / 153, 321, 22, 11, 26, 8); percages(112, 0, 321, 19, 11, 8, 61, 17)
noeud('bal_harnais')
roue('acier', 43, 140 * 43 / 106, 0, 22, 13, 25); roue('acier', 14, 140 * 14 / 96, 41, 22, 13); cyl('acier', 11, 14, 24, .5, r0=13); cyl('acier', 14, 27, 17, .3, r0=13); cyl('acier', 27, 30, 22, .5, r0=13)
# ================================================ boite a six rapports
noeud('sortie')
cyl('acier', 262, 348, 10, 1); cannele('acier', 348, 578, 12); cyl('acier', 578, 598, 10, 1)
g = [(148, 10), (148, 51)]
for i in range(6): x = 151 + i * 20.2; g += [(x, 52), (x + 4, 38), (x + 13.5, 38), (x + 17.5, 52)]
tour('fonte', g + [(274, 51), (274, 40), (250, 34), (250, 18), (276, 16), (276, 10)], 64); tour('acier_brut', [(146, 0), (140, 10), (148, 14), (148, 10)], 6)
A2 = 75 / 83
noeud('bal_sortie')
roue('acier', 51, 51 * A2, 0, 18, 12, 24); roue('acier', 46, 46 * A2, -28, 18, 12, 24); roue('acier', 42, 42 * A2, 26, 18, 12, 24)
cyl('acier', -19, -9, 25, .3, r0=12); cyl('acier', 9, 17, 25, .3, r0=12); cyl('acier', 35, 38, 25, .4, r0=12); cyl('acier', 38, 48, 18, .3, r0=12); cyl('acier', 48, 51, 25, .5, r0=12)
noeud('inter')
cyl('acier', 326, 600, 10, 1); cyl('acier', 348, 578, 14, 1)
for z, x, r in ((37, 375, 37 * A2), (32, 459, 32 * A2), (41, 541, 41 * 56 / 62)): roue('acier', z, r, x, 18, 13, 22)
noeud('entree')
cyl('acier', 296, 348, 10, 1); cannele('acier', 348, 578, 12); cyl('acier', 578, 598, 10, 1); cyl('noir', 298, 322, 26, 2); cyl('acier_brut', 306, 314, 27, .5)
noeud('bal_entree')
roue('acier', 31, 31 * 56 / 63, 0, 18, 12); roue('acier', 21, 21 * 56 / 62, 26, 18, 11.5); cyl('acier', 9, 17, 15.5, .3, r0=12)
cyl('acier', -12, -9, 20, .4, r0=12); cyl('acier', -20, -12, 15.5, .3, r0=12); cyl('acier', -23, -20, 20, .4, r0=12)
# ================================================ fourchettes : bronze sur tige d'acier
def fourche(n, axe, x, ri, re, e):
    noeud(n); cy, cz = axe; ty, tz = TIGE[n]; d = math.atan2(tz - cz, ty - cy); L = math.hypot(ty - cy, tz - cz); k = 22
    arc = [d - 1.72 + 3.44 * i / k for i in range(k + 1)]
    pt = lambda r, a: (cy + r * math.cos(a), cz + r * math.sin(a))
    P = [pt(re, a) for a in arc] + [pt(ri, a) for a in arc[::-1]]; m = len(P)
    q = k + 1; v = [(x - e / 2, *p) for p in P] + [(x + e / 2, *p) for p in P]
    f = [(i, i + 1, m - 2 - i, m - 1 - i) for i in range(k)] + [tuple(j + m for j in (m - 1 - i, m - 2 - i, i + 1, i)) for i in range(k)] + [(i, i + m, (i + 1) % m + m, (i + 1) % m) for i in range(m)]
    add('laiton', v, f)
    u = (math.cos(d), math.sin(d)); o = (-u[1], u[0]); b = []
    for s, w in ((re - 2, 11), (L - 6, 8)): b += [(cy + u[0] * s + o[0] * w, cz + u[1] * s + o[1] * w), (cy + u[0] * s - o[0] * w, cz + u[1] * s - o[1] * w)]
    Q = [b[0], b[2], b[3], b[1]]; v = [(x - e / 2 + .3, *p) for p in Q] + [(x + e / 2 - .3, *p) for p in Q]
    add('laiton', v, [(0, 1, 2, 3), (7, 6, 5, 4)] + [(i, i + 4, (i + 1) % 4 + 4, (i + 1) % 4) for i in range(4)])
    cyl('laiton', x - 13, x + 13, 13, 1.5, 32, (ty, tz), r0=6.6); cyl('acier_brut', x - 4, x + 4, 4, .8, 6, (ty + 12, tz))
fourche('f_clabot', (0, 0), 8, 43.5, 60, 11); fourche('f_harnais', AX['E'], 20.5, 17.5, 29, 12)
fourche('f_sortie', AX['O'], 43, 18.5, 30, 9); fourche('f_entree', AX['I'], -16, 16, 26, 7)
# ================================================ six courroies trapezoidales
noeud('courroies')
r0, r1, D = 41.5, 48.5, 373; de = math.asin((r1 - r0) / D); n = 20
for i in range(6):
    xc = 151 + i * 20.2 + 8.75; ch = []
    for k in range(n + 1): a = -PI / 2 - de + (PI + 2 * de) * k / n; ch.append((0, a, r0))        # par-dessus la poulie de broche
    for k in range(n + 1): a = PI / 2 + de + (PI - 2 * de) * k / n; ch.append((-D, a, r1))
    v, f, m = [], [], len(ch)
    for (y, a, r) in ch:
        for dx, dr in ((-5, -6), (-8.2, 4), (8.2, 4), (5, -6)): v.append((xc + dx, y + (r + dr) * math.cos(a), (r + dr) * math.sin(a)))
    for k in range(m):
        for j in range(4): q = (j + 1) % 4; l = (k + 1) % m; f.append((k * 4 + j, l * 4 + j, l * 4 + q, k * 4 + q))
    add('noir', v, f)

# ================================================ graissage : pompe a piston, colonne, rampe (notice, p. 11) ; niveau et vidange
noeud('fixe')
def tuyau(mat, x, y0, y1, z, r):                                               # colonne verticale
    v, f, n = [], [], 16
    for y in (y0, y1):
        for i in range(n): a = 2 * PI * i / n; v.append((x + r * math.cos(a), y, z + r * math.sin(a)))
    f = [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)] + [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]; add(mat, v, f)
XP = 362
tuyau('laiton', XP, -286, 134, -128, 5); tuyau('laiton', XP, -297, -280, -128, 11); pave('fonte', XP - 14, XP + 14, -168, -112, -149, -112, 3); cyl('acier_brut', XP - 6, XP + 6, 9, 1, 24, (-140, -108))
pave('laiton', XP - 6, XP + 6, 127, 139, -134, 4, 2); cyl('laiton', 312, 588, 5, 1, 20, (133, 0))
for x in (321, 384, 460, 574): tuyau('laiton', x, 125, 131, 0, 3.4)
# voyant de circulation sur le couvercle
tuyau('laiton', XP, 163, 169, -40, 20); tuyau('huile', XP, 169, 175, -40, 7)
# niveau rond et bouchon de vidange, sur le flanc pour etre vus (a l'arriere sur la machine)
def hublot(x, y, z, r, niveau):
    tour('laiton', [(x, r + 5), (x + 5, r + 5), (x + 7, r + 3), (x + 7, r), (x + 1, r), (x, r + 5)], 40, (y, z)); cyl('plaque', x - 1, x + 1.2, r, .2, 40, (y, z))
    a0 = math.acos((niveau - y) / r); P = [(y + (r - .5) * math.cos(a0 + (2 * PI - 2 * a0) * i / 24), z + (r - .5) * math.sin(a0 + (2 * PI - 2 * a0) * i / 24)) for i in range(25)]; n = len(P)
    v = [(x + 1.2, *p) for p in P] + [(x + 4, *p) for p in P]; add('huile', v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)])
    tour('verre', [(x + 5, .01), (x + 5, r), (x + 5.6, r), (x + 6.6, r * .5), (x + 7, .01)], 32, (y, z))
hublot(648, -272, -80, 15, -272); hublot(600, -506 + 38, 20, 13, -468)
for x, y, z in ((648, -290, -38), (600, -505, -30)): cyl('laiton', x, x + 5, 9, 1, 28, (y, z)); cyl('acier_brut', x + 5, x + 11, 6.5, .8, 6, (y, z))

# ================================================ occlusion par sommet, export
import random
MATS = {'peinture': (.32, .48, .40, 0, .45), 'peinture_2': (.25, .38, .31, 0, .5), 'acier': (.76, .78, .78, 1, .28), 'acier_brut': (.6, .62, .62, 1, .42), 'fonte': (.47, .49, .48, .9, .5), 'laiton': (.78, .6, .3, 1, .3), 'noir': (.02, .02, .02, 0, .5), 'rouge': (.7, .16, .08, 0, .4), 'plaque': (.85, .76, .5, 0, .4), 'huile': (.8, .42, .05, 0, .1), 'verre': (1, 1, 1, 0, .05)}
for k, (r, g_, b, me, ru) in MATS.items():
    mt = bpy.data.materials.new(k); mt.use_nodes = True; s = mt.node_tree.nodes['Principled BSDF']
    s.inputs['Base Color'].default_value = (r, g_, b, 1); s.inputs['Metallic'].default_value = me; s.inputs['Roughness'].default_value = ru; mt.use_backface_culling = True
CONV = Matrix.Rotation(PI / 2, 4, 'X')
NR = 20; DIRS = [(math.sqrt((i + .5) / NR), 2.399963 * i) for i in range(NR)]; DIRS = [(math.sqrt(1 - a * a), a * math.cos(t), a * math.sin(t)) for a, t in DIRS]
def bvh(noms):
    V, F = [], []
    for (n, m), (v, f) in GEO.items():
        if n in noms: o = len(V); V += v; F += [[o + i for i in q] for q in f]
    return BVHTree.FromPolygons(V, F)
sc = bpy.context.scene; objs = {}; tri = 0; arb = {}
for n, o in NOEUDS.items():
    e = bpy.data.objects.new(n, None); sc.collection.objects.link(e); objs[n] = e; e.location = CONV @ Vector((0, (o[1] + 538) / 1000, o[2] / 1000))
for (n, mat), (v, f) in GEO.items():
    me = bpy.data.meshes.new(n + '_' + mat); lie = n in ('carter', 'fixe')
    glisse = n.startswith('bal') or n in ('clabot',) or n.startswith('f_')
    me.from_pydata([CONV @ (Vector((p.x / 1000 if glisse else (p.x - 430) / 1000, p.y / 1000, p.z / 1000))) for p in v], [], f); me.validate()
    me.materials.append(bpy.data.materials[mat]); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(35))
    k = 'carter' if lie else n
    if k not in arb: arb[k] = bvh(('carter', 'fixe') if lie else (n,))
    iv = CONV.inverted().to_3x3(); ao = []
    for p, q in zip(v, me.vertices):
        d = iv @ q.normal
        if d.length < .5: ao.append(.7); continue
        u = Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0)); a = (u - d * u.dot(d)).normalized(); b = d.cross(a); s = 0
        port = 150 if lie else 26
        for x, y, z in DIRS:
            h = arb[k].ray_cast(p + d * .3, d * x + a * y + b * z, port); s += 1 - (h[3] / port if h[0] is not None else 1)
        ao.append(max(.2, 1 - s / NR) ** 1.2)
    at = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); at.data.foreach_set('color', [c for x in ao for c in (x, x, x, 1)]); me.color_attributes.active_color = at
    ob = bpy.data.objects.new(me.name, me); sc.collection.objects.link(ob); ob.parent = objs[n]; tri += sum(len(p.vertices) - 2 for p in me.polygons)
bpy.ops.export_scene.gltf(filepath=SORTIE, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False, export_morph=False)
os.replace(SORTIE, FINAL)
print('TRIANGLES', tri, 'POIDS', os.path.getsize(FINAL), 'TEMPS', round(time.time() - T0, 1))
