// Calculs purs, sans DOM : vérifiables hors navigateur.
export const TAU = Math.PI * 2;
const ALPHA = Math.PI / 9; // angle de pression 20°
const inv = (a) => Math.tan(a) - a;

/* ---- Engrenages : roue à développante de cercle, module m, z dents ---- */
export function roue(z, m, pas = 5) {
  const r = (m * z) / 2, rb = r * Math.cos(ALPHA), ra = r + m, rf = r - 1.25 * m;
  const demi = (rho) => Math.PI / (2 * z) + inv(ALPHA) - inv(Math.acos(Math.min(1, rb / rho)));
  const flanc = [];
  if (rf < rb) flanc.push([rf, demi(rb)]);
  const r0 = Math.max(rb, rf);
  for (let i = 0; i <= pas; i++) {
    const rho = r0 + ((ra - r0) * i) / pas;
    flanc.push([rho, demi(rho)]);
  }
  const pts = [];
  for (let k = 0; k < z; k++) {
    const c = (k * TAU) / z;
    for (const [rho, h] of flanc) pts.push([rho * Math.cos(c - h), rho * Math.sin(c - h)]);
    for (let i = flanc.length - 1; i >= 0; i--) {
      const [rho, h] = flanc[i];
      pts.push([rho * Math.cos(c + h), rho * Math.sin(c + h)]);
    }
  }
  return pts;
}

/* Angle de la roue 2 menée par la roue 1. phi : direction du centre 1 vers le centre 2.
   Une dent de l'une tombe toujours dans un creux de l'autre. */
export const engrene = (t1, z1, z2, phi) => phi + Math.PI + ((phi - t1) * z1) / z2 - Math.PI / z2;

/* Centre de la roue intermédiaire de la lyre : tangente aux deux roues, à gauche de la ligne des centres. */
export function centreInter(zA, zI, zB, entraxe, m) {
  const d1 = (m * (zA + zI)) / 2, d2 = (m * (zB + zI)) / 2;
  const y = (d1 * d1 - d2 * d2 + entraxe * entraxe) / (2 * entraxe);
  return [-Math.sqrt(d1 * d1 - y * y), y];
}

/* ---- Filetage : exemple de tour, vis-mère au pas de 4 mm, roue de vis de 80 dents ---- */
export const FIL = { P: 4, zB: 80, zI: 32, entraxe: 74, course: 24 };
export const zBroche = (p) => (p * FIL.zB) / FIL.P;
export const rapport = (p) => zBroche(p) / FIL.zB;
export const avance = (theta, p) => (theta / TAU) * rapport(p) * FIL.P; // mm parcourus par le chariot
export function retombe(p) { // longueur au bout de laquelle vis et filet se retrouvent ensemble
  for (let k = 1; k < 100; k++) if (Math.abs((k * p) / FIL.P - Math.round((k * p) / FIL.P)) < 1e-9) return k * p;
}

/* ---- Copiage : gabarit en segments, coulisse inclinée à 30° de la perpendiculaire à l'axe ---- */
export const INCL = Math.PI / 6;
export const COP = { L: 10, rMin: 0.65, rMax: 2.15, brut: 2.4, descente: Math.tan((40 * Math.PI) / 180), montee: 5.7 };
export function gabarit(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [a, ra] = pts[i - 1], [b, rb] = pts[i];
    if (x <= b) return ra + ((rb - ra) * (x - a)) / (b - a);
  }
  return pts[pts.length - 1][1];
}
export const sortie = (r) => (COP.brut - r) / Math.cos(INCL); // course du coulisseau pour amener l'outil au rayon r
/* Le chariot est en xc ; le palpeur touche le gabarit en X tel que X + sortie·sin30 = xc. */
export function contact(pts, xc) {
  let a = -1, b = COP.L + 3;
  for (let i = 0; i < 44; i++) {
    const m = (a + b) / 2;
    if (m + sortie(gabarit(pts, m)) * Math.sin(INCL) < xc) a = m; else b = m;
  }
  return (a + b) / 2;
}
export function borne(pts, i, x, r) {
  const n = pts.length - 1, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const essai = (xx) => {
    let lo = COP.rMin, hi = COP.rMax;
    if (i > 0) { const d = xx - pts[i - 1][0], g = pts[i - 1][1]; hi = Math.min(hi, g + COP.descente * d); lo = Math.max(lo, g - COP.montee * d); }
    if (i < n) { const d = pts[i + 1][0] - xx, g = pts[i + 1][1]; lo = Math.max(lo, g - COP.descente * d); hi = Math.min(hi, g + COP.montee * d); }
    return lo <= hi + 1e-9 ? [xx, clamp(r, lo, hi)] : null;
  };
  const xx = i === 0 ? 0 : i === n ? COP.L : clamp(x, pts[i - 1][0] + 0.35, pts[i + 1][0] - 0.35);
  return essai(xx) || essai(pts[i][0]) || pts[i];
}

/* ---- Tête universelle : X le long de la table, Y vers le haut, Z vers l'opérateur ----
   Première rotation A autour de Z (bride du montant), seconde B autour de l'axe du tambour (X entraîné par A). */
const rad = Math.PI / 180;
export function tournerA([x, y, z], A) { const c = Math.cos(A * rad), s = Math.sin(A * rad); return [c * x - s * y, s * x + c * y, z]; }
export function tournerB([x, y, z], B) { const c = Math.cos(B * rad), s = Math.sin(B * rad); return [x, c * y + s * z, -s * y + c * z]; }
export const broche = (A, B) => tournerA(tournerB([0, -1, 0], B), A);

/* ---- Vitesse de coupe ---- */
export const tours = (vc, d) => (1000 * vc) / (Math.PI * d);
export const PLAGES = { // m/min, ordres de grandeur en tournage
  ars: { acier: [20, 35], fonte: [15, 25], laiton: [40, 70] },
  carbure: { acier: [80, 180], fonte: [60, 120], laiton: [150, 300] },
};
