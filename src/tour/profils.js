// Profils des pièces (rayons en mm par pas de 0,5 mm) et trajectoire d'outil de la démonstration.
export const L = 220, PAS = 0.5, N = L / PAS + 1, R0 = 30;

// Pointe d'outil : petit rayon de bec puis flancs. Hauteur de l'arête à la distance d (mm) de la pointe.
const BEC = 0.8, FLANC = 3, D1 = 0.759; // D1 : raccord tangent arc / flanc
const H1 = BEC - Math.sqrt(BEC * BEC - D1 * D1);
export const forme = (d) => {
  d = Math.abs(d);
  return d <= D1 ? BEC - Math.sqrt(BEC * BEC - d * d) : H1 + FLANC * (d - D1);
};
export const PORTEE = Math.ceil((R0 / FLANC + 1) / PAS); // nombre d'anneaux de chaque côté
export const FORME = Float32Array.from({ length: PORTEE + 1 }, (_, k) => forme(k * PAS));

// Suite de points [x, r, allure] ; allure : 's' doux, 'l' droit, 'c' creux.
function courbe(pts) {
  return (x) => {
    let i = 1;
    while (i < pts.length - 1 && x > pts[i][0]) i++;
    const [xa, ra] = pts[i - 1], [xb, rb, a] = pts[i];
    let t = Math.min(1, Math.max(0, (x - xa) / (xb - xa)));
    if (a === 's') t = t * t * (3 - 2 * t);
    if (a === 'c') t = 1 - (1 - t) ** 2.4;
    return ra + (rb - ra) * t;
  };
}
const boule = (x, c, r, ry = r) => (Math.abs(x - c) < r ? ry * Math.sqrt(1 - ((x - c) / r) ** 2) : 0);

const pion = courbe([[0, 30], [17, 30], [18, 27.5, 'l'], [34, 27.5, 'l'], [36, 24, 'l'], [41, 24, 'l'], [44, 21, 'l'],
  [116, 9.5, 'c'], [130, 11, 's'], [134, 17, 's'], [138, 17, 'l'], [142, 10, 's'], [152, 9, 's'], [188, 5, 'l'], [220, 5, 'l']]);
const balustre = courbe([[0, 30], [17, 30], [18, 25, 'l'], [30, 25, 'l'], [33, 14, 's'], [36, 14, 'l'], [52, 12, 's'],
  [88, 26, 's'], [150, 9.5, 's'], [160, 9, 'l'], [170, 11, 'l'], [186, 11, 'l'], [189, 22, 's'], [203, 22, 'l'], [205, 7, 'l'], [220, 7, 'l']]);
const toupie = courbe([[0, 30], [17, 30], [26, 5, 'l'], [34, 5, 'l'], [84, 27, 's'], [89, 28.5, 's'], [101, 28.5, 'l'], [106, 25, 's'],
  [124, 11, 's'], [138, 6, 's'], [178, 5, 's'], [186, 9, 's'], [193, 9, 'l'], [198, 5, 's'], [220, 5, 'l']]);

export const PIECES = {
  pion: { nom: 'Pion', art: 'le pion', f: (x) => Math.max(pion(x), boule(x, 170, 20)) },
  balustre: { nom: 'Balustre', art: 'le balustre', f: (x) => Math.max(balustre(x), boule(x, 42, 7, 19), boule(x, 169, 6, 17)) },
  toupie: { nom: 'Toupie', art: 'la toupie', f: toupie },
};

export const profil = (cle) => Float32Array.from({ length: N }, (_, i) => PIECES[cle].f(i * PAS));

// Position radiale minimale de la pointe pour frôler un profil sans l'entamer.
export function frole(r, xmm) {
  const c = xmm / PAS, i0 = Math.max(0, Math.ceil(c - PORTEE)), i1 = Math.min(N - 1, Math.floor(c + PORTEE));
  let m = 2;
  for (let i = i0; i <= i1; i++) { const v = r[i] - forme((i - c) * PAS); if (v > m) m = v; }
  return m;
}

// Trajectoire : trois passes d'ébauche puis une finition, de la contre-pointe vers le mandrin.
export function trajectoire(cle, duree) {
  const r = profil(cle), dep = 226, fin = 15, dx = 0.5, pts = [[dep, 36, 0]];
  const env = [];
  for (let x = dep; x >= fin; x -= dx) env.push([x, frole(r, x)]);
  let brut = env.map(() => R0);
  let t = 0, px = dep, pz = 36;
  const va = (x, z, v) => { t += Math.hypot(x - px, z - pz) / v; px = x; pz = z; pts.push([x, z, t]); };
  for (const niv of [24, 18, 12, 0]) {
    const finition = niv === 0, sur = finition ? 0 : 0.6;
    va(dep, Math.max(niv, env[0][1] + sur, 6), 5);
    env.forEach(([x, e], i) => {
      const z = Math.min(R0 + 1, Math.max(e + sur, niv));
      const air = z >= brut[i] - 0.05;
      if (!air) brut[i] = z;
      va(x, z, finition ? (e > 29.9 ? 5 : 1) : air ? 4.5 : 1.15);
    });
    va(px, 36, 6); va(dep, 36, 7);
  }
  va(dep - 20, 52, 6);
  const k = duree / t;
  for (const p of pts) p[2] *= k;
  return pts;
}
