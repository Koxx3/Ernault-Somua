"""Découpe l'usine de Lisieux dans les clichés d'origine de l'IGN (public/lisieux/usine-*.webp, toit-1930, cour-1956).
Usage : OPENBLAS_NUM_THREADS=1 python galerie.py <dossier des .tif> ; les .tif absents sont téléchargés.
Retouches : rotation, contraste (général et local), grain adouci, netteté. Rien n'est effacé ni ajouté."""
import os, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS = None
D = sys.argv[1]; O = os.path.join(os.path.dirname(__file__), '../../public/lisieux/')
PVA = 'https://data.geopf.fr/telechargement/download/pva/'
SRC = {  # année : (mission, cliché), attributs de la couche WFS pva:image
    '1930': ('CF00Y-201', 'IGNF_PVA_1-0__1930__CCF00Y-201_1930_CAF_Y-20_0001'),
    '1944': ('1712-0031', 'IGNF_PVA_1-0__1944-08-14__C1712-0031_1944_106G2243_3037'),
    '1956': ('1712-0041', 'IGNF_PVA_1-0__1956-03-09__C1712-0041_1956_CDP1068_0006'),
    '1965': ('DUR007255', 'IGNF_PVA_1-0__1965-09-10__CDUR007255_1965_DUR_725_0001'),
    '1972': ('1712-0051', 'IGNF_PVA_1-0__1972__C1712-0051_1972_CDP6743_9921'),
}

def cut(y, box, rot=0):
    """box en pixels du .tif ; rot en degrés, sens inverse des aiguilles."""
    f = os.path.join(D, y + '.tif')
    if not os.path.exists(f):
        subprocess.run(['curl', '-sfm', '600', '-o', f, f'{PVA}{SRC[y][0]}/{SRC[y][1]}.tif'], check=True)
    return Image.open(f).convert('L').crop([round(v) for v in box]).rotate(rot, Image.BICUBIC, expand=rot % 90 == 0)

def trim(im, l, t, r, b):
    w, h = im.size; return im.crop((int(w * l), int(h * t), int(w * r), int(h * b)))

def finish(im, name, w, blur=0, local=0, size=60, clip=(.6, 99.6), sharp=(2, 60)):
    a = np.asarray(im, float)
    if blur: a = nd.gaussian_filter(nd.median_filter(a, 3) if blur > 1.5 else a, blur)
    lo, hi = np.percentile(a, clip); b = np.clip((a - lo) / (hi - lo), 0, 1) * 255
    if local:
        m = nd.gaussian_filter(a, size); d = np.sqrt(nd.gaussian_filter((a - m) ** 2, size * 1.3)) + 3
        b = b * (1 - local) + local * np.clip(122 + (a - m) / d * 46, 0, 255)
    im = Image.fromarray(b.astype('uint8')).resize((w, round(w * im.height / im.width)), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(sharp[0], sharp[1], 2))
    for q in range(84, 40, -6):
        im.save(f'{O}{name}.webp', quality=q, method=5)
        if os.path.getsize(f'{O}{name}.webp') < 450000: break
    print(name, im.size, q)

k = 6780 / 1100
finish(trim(cut('1930', [v * k for v in (225, 455, 495, 680)], -14), .12, .19, .88, .78), 'usine-1930', 1900)
finish(trim(cut('1930', [v * k for v in (320, 545, 400, 605)], -25), .14, .2, .86, .83), 'toit-1930', 1700, sharp=(3, 60))
k = 11418 / 1100
finish(cut('1944', [v * k for v in (920, 640, 1060, 810)], 90).crop((330, 85, 1700, 1000)), 'usine-1944', 1800, 1.51, .35, 110)
k = 14879 / 1100
finish(cut('1956', [v * k for v in (340, 478, 560, 628)], 180), 'usine-1956', 2000, .9)
finish(cut('1956', [v * k for v in (385, 465, 565, 640)], 180).crop((348, 1296, 1113, 1826)), 'cour-1956', 1700, 1.1, .35, 90, sharp=(3, 60))
finish(cut('1965', (3250, 2560, 4660, 3420)), 'usine-1965', 1800, 2.3, 1, 55, sharp=(5, 60))
k = 11867 / 1100
finish(trim(cut('1972', [v * k for v in (690, 385, 800, 490)], -90), .10, .09, .94, .65), 'usine-1972', 1700, .7, sharp=(3, 60))
