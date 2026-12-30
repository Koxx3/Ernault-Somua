"""Volumes d'aujourd'hui tirés du LiDAR HD de l'IGN : public/lisieux/sol.png (relief + arbres) et volumes.bin (bâtiments).
sol.png : R,G = altitude du sol en cm au-dessus de BASE ; B = hauteur d'arbre (0,15 m par pas).
volumes.bin : pour chaque groupe, Uint16 x,y,z (x,y : pixel*30, z : cm au-dessus de BASE) puis Uint32 indices.
Usage : OPENBLAS_NUM_THREADS=1 python volumes.py   (numpy, scipy, Pillow)"""
import json, math, urllib.parse
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import Delaunay
import donnees as d

BASE, FACTORY = 40.0, 'BATIMENT0000000201316359'
R = 6378137 * math.pi
bb = ','.join(str(v) for v in ((d.X0 / d.N * 2 - 1) * R, (1 - 2 * (d.Y0 + d.H) / d.N) * R, ((d.X0 + d.W) / d.N * 2 - 1) * R, (1 - 2 * d.Y0 / d.N) * R))

def lidar(k):
    q = urllib.parse.urlencode(dict(SERVICE='WMS', VERSION='1.3.0', REQUEST='GetMap', LAYERS=f'IGNF_LIDAR-HD_{k}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93', STYLES='', CRS='EPSG:3857', BBOX=bb, WIDTH=960, HEIGHT=640, FORMAT='image/x-bil;bits=32'))
    return np.frombuffer(d.get('https://data.geopf.fr/wms-r/wms?' + q, t=40), '<f4').reshape(640, 960).copy()

mnt, mns, mnh = lidar('MNT'), lidar('MNS'), lidar('MNH')
site = json.load(open(d.OUT / 'site.json'))
mask = Image.new('L', (960, 640)); dr = ImageDraw.Draw(mask)
for b in site['bat']: dr.polygon([(x / 2, y / 2) for x, y in b['c']], fill=1)
inside = np.array(mask).astype(bool)
trees = np.where(nd.binary_dilation(inside, iterations=2), 0, np.clip(mnh, 0, 38)); trees[trees < 1.2] = 0
g = np.clip(nd.zoom(mnt, .5, order=1) - BASE, 0, 600) * 100
t = nd.gaussian_filter(trees, 1.3).reshape(320, 2, 480, 2).mean((1, 3)); t[t < .5] = 0; t /= .15   # houppiers adoucis
Image.fromarray(np.dstack([g // 256, g % 256, np.clip(t, 0, 255)]).astype('uint8')).save(d.OUT / 'sol.png', optimize=True)

roof = nd.median_filter(mns, 3)
def at(a, x, y): return float(nd.map_coordinates(a, [[y / 2 - .5], [x / 2 - .5]], order=1, mode='nearest')[0])
def pip(P, r):
    c = np.zeros(len(P), bool); x, y = P[:, 0], P[:, 1]
    for (a, b), (e, f) in zip(r, np.roll(r, -1, 0)):
        if b != f: c ^= ((b > y) != (f > y)) & (x < (e - a) * (y - b) / (f - b) + a)
    return c
G = {k: ([], []) for k in ('usine_toit', 'usine_mur', 'toit', 'mur')}
def push(k, v, i):
    V, I = G[k]; n = sum(map(len, V)); V.append(np.array(v, float)); I.append(np.array(i, int) + n)
for b in site['bat']:
    r = np.array(b['c']); fac = b['id'] == FACTORY; step = 3.2 if fac else 4.0
    ring, cen = [], r.mean(0)
    for a, c in zip(r, np.roll(r, -1, 0)):
        L = np.hypot(*(c - a)); 
        if L < .3: continue
        nrm = np.array([-(c - a)[1], (c - a)[0]]) / L
        if not pip(np.array([(a + c) / 2 + nrm * .8]), r)[0]: nrm = -nrm
        n = max(1, int(L // step))
        for k in range(n):
            p = a + (c - a) * k / n; q = p + nrm * 2.6 + (c - a) / L * (1.6 if k == 0 else 0)
            ring.append((*p, at(roof, *q)))
    if len(ring) < 3: continue
    ring = np.array(ring); med = np.median(ring[:, 2]); ground = min(at(mnt, *p) for p in r)
    top = ground + max(2.2, .6 * b['h']); ring[:, 2] = np.where(ring[:, 2] < top, max(med, top), ring[:, 2])
    x0, y0, x1, y1 = *r.min(0), *r.max(0)
    X, Y = np.meshgrid(np.arange(x0 + step / 2, x1, step), np.arange(y0 + step / 2, y1, step)); P = np.c_[X.ravel(), Y.ravel()]
    P = P[pip(P, r)] if len(P) else P
    if len(P):
        dist = np.min(np.hypot(P[:, None, 0] - ring[None, :, 0], P[:, None, 1] - ring[None, :, 1]), 1); P = P[dist > step * .55]
    z = np.array([max(at(roof, *p), top) for p in P])
    if len(P):   # une branche au-dessus du toit ne fait pas partie du bâtiment
        hi = np.percentile(z, 75) + 3.5; z = np.minimum(z, hi); ring[:, 2] = np.minimum(ring[:, 2], hi)
    V = np.vstack([ring, np.c_[P, z]]) if len(P) else ring
    tri = Delaunay(V[:, :2]).simplices; tri = tri[pip(V[tri, :2].mean(1), r)]
    push('usine_toit' if fac else 'toit', V, tri)
    n = len(ring); low = ring.copy(); low[:, 2] = ground - 2
    i = np.arange(n); j = (i + 1) % n
    push('usine_mur' if fac else 'mur', np.vstack([ring, low]), np.vstack([np.c_[i, j, j + n], np.c_[i, j + n, i + n]]))
head, blob = {}, b''
for k, (V, I) in G.items():
    v = np.vstack(V); i = np.vstack(I).astype('<u4')
    q = np.c_[v[:, 0] * 30, v[:, 1] * 30, (v[:, 2] - BASE) * 100].clip(0, 65535).round().astype('<u2').tobytes(); q += b'\0' * (-len(q) % 4)
    head[k] = [len(blob), len(v), len(blob) + len(q), i.size]; blob += q + i.tobytes()
open(d.OUT / 'volumes.bin', 'wb').write(blob)
site['volumes'] = dict(base=BASE, groupes=head); json.dump(site, open(d.OUT / 'site.json', 'w'), separators=(',', ':'))
print(head, len(blob) // 1024, 'Ko', (d.OUT / 'sol.png').stat().st_size // 1024, 'Ko')
