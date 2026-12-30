"""Prépare public/lisieux/ : photos IGN (WMTS), site.json (BD TOPO + relief).
Usage : python donnees.py [photos] [site]   (Pillow requis ; dépôt racine = ../..)"""
import concurrent.futures as cf, io, json, math, pathlib, sys, time, urllib.parse, urllib.request, warnings
from PIL import Image
warnings.filterwarnings('ignore')
OUT = pathlib.Path(__file__).resolve().parents[2] / 'public/lisieux'
LON, LAT, Z, W, H = 0.21185, 49.13945, 18, 1920, 1280
UA = {'User-Agent': 'Mozilla/5.0 (compatible; map-script/1.0)'}
COUCHES = {
    '1947': ('ORTHOIMAGERY.ORTHOPHOTOS.1950-1965', 'image/png', 'BDORTHOHISTORIQUE', 'PM_0_18'),
    '1972': ('ORTHOIMAGERY.ORTHOPHOTOS.1965-1980', 'image/png', 'BDORTHOHISTORIQUE', 'PM_3_18'),
    '1984': ('ORTHOIMAGERY.ORTHOPHOTOS.1980-1995', 'image/png', 'BDORTHOHISTORIQUE', 'PM_3_18'),
    '2005': ('ORTHOIMAGERY.ORTHOPHOTOS2000-2005', 'image/jpeg', 'normal', 'PM_6_18'),
    '2026': ('ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg', 'normal', 'PM_0_19')}
N = 256 * 2 ** Z

def px(lon, lat):
    return (lon + 180) / 360 * N, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * N
def geo(x, y):
    return x / N * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / N))))
CX, CY = px(LON, LAT); X0, Y0 = CX - W / 2, CY - H / 2
M = 156543.03392 * math.cos(math.radians(LAT)) / 2 ** Z   # mètres par pixel

def get(url, data=None, t=20):
    for k in range(6):
        try:
            h = dict(UA)
            if data: h['Content-Type'] = 'application/json'
            return urllib.request.urlopen(urllib.request.Request(url, data, h), timeout=t).read()
        except Exception as e:
            err = e; time.sleep(1 + 2 * k)
    raise err

def photos():
    for an, (l, f, s, t) in COUCHES.items():
        im = Image.new('RGB', (W, H))
        def g(j):
            return j, Image.open(io.BytesIO(get(f'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER={l}&STYLE={s}&FORMAT={f}&TILEMATRIXSET={t}&TILEMATRIX={Z}&TILEROW={j[1]}&TILECOL={j[0]}'))).convert('RGB')
        js = [(x, y) for x in range(int(X0 // 256), int((X0 + W) // 256) + 1) for y in range(int(Y0 // 256), int((Y0 + H) // 256) + 1)]
        with cf.ThreadPoolExecutor(10) as ex:
            for j, tu in ex.map(g, js): im.paste(tu, (round(j[0] * 256 - X0), round(j[1] * 256 - Y0)))
        q = 82
        while True:
            im.save(OUT / f'{an}.webp', quality=q, method=5); n = (OUT / f'{an}.webp').stat().st_size
            if n <= 445_000 or q < 30: break
            q -= 6
        print(an, q, n // 1024, 'Ko')

def wfs(t):
    a, b = geo(X0 - 20, Y0 + H + 20), geo(X0 + W + 20, Y0 - 20)
    q = urllib.parse.urlencode(dict(SERVICE='WFS', VERSION='2.0.0', REQUEST='GetFeature', TYPENAMES='BDTOPO_V3:' + t, OUTPUTFORMAT='application/json', SRSNAME='EPSG:4326', COUNT=3000, BBOX=f'{a[1]},{a[0]},{b[1]},{b[0]},urn:ogc:def:crs:EPSG::4326'))
    return json.loads(get('https://data.geopf.fr/wfs?' + q))['features']

def loc(r):
    o = []
    for c in r:
        x, y = px(c[0], c[1]); p = [round(x - X0, 1), round(y - Y0, 1)]
        if not o or o[-1] != p: o.append(p)
    return o

def site():
    bat = []
    for f in wfs('batiment'):
        p, g = f['properties'], f['geometry']
        if not p.get('hauteur'): continue
        for poly in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
            r = loc(poly[0])[:-1]
            if all(0 < x < W and 0 < y < H for x, y in r):
                bat.append(dict(id=p['cleabs'], h=p['hauteur'], sol=p.get('altitude_minimale_sol'), toit=[p.get('altitude_minimale_toit'), p.get('altitude_maximale_toit')], c=r))
    rail = [loc(f['geometry']['coordinates']) for f in wfs('troncon_de_voie_ferree')]
    rues = {}
    for f in wfs('troncon_de_route'):
        n = f['properties'].get('nom_voie_ban_gauche') or f['properties'].get('nom_collaboratif_gauche')
        if n in ('Rue Henri Papin', 'Route de Falaise', 'Avenue du 6 Juin', 'Route de Caen'): rues.setdefault(n, []).append(loc(f['geometry']['coordinates']))
    nx, ny = 97, 65
    pts = [geo(X0 + i * W / (nx - 1), Y0 + j * H / (ny - 1)) for j in range(ny) for i in range(nx)]
    def alt(k):
        s = pts[k:k + 200]
        d = json.dumps(dict(lon='|'.join(f'{p[0]:.6f}' for p in s), lat='|'.join(f'{p[1]:.6f}' for p in s), resource='ign_rge_alti_wld', delimiter='|', zonly='true')).encode()
        z = json.loads(get('https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json', d))['elevations']
        assert len(z) == len(s); return z
    zs = []
    for k in range(0, len(pts), 200):   # service limité en débit : un paquet à la fois
        zs += [round(z, 1) for z in alt(k)]; time.sleep(.5)
    print('relief', min(zs), max(zs), 'bat', len(bat), 'rail', len(rail), {k: len(v) for k, v in rues.items()}, 'm/px', M)
    json.dump(dict(w=W, h=H, m=round(M, 5), relief=dict(nx=nx, ny=ny, z=zs), bat=bat, rail=rail, rues=rues), open(OUT / 'site.json', 'w'), separators=(',', ':'))

if __name__ == '__main__':
    for a in sys.argv[1:] or ['photos', 'site']: globals()[a]()
