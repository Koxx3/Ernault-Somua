/* La chaîne du Cholet 435, dents d'origine : notice du constructeur, p. 30 (docs/recherche/boite.md). */
export const PLATE = {
  V: [500, 640, 800, 1000, 1270, 1600],
  H: [125, 160, 200, 250, 320, 400],
  h: [32, 40, 50, 64, 80, 100],
};
export const MOTOR = 1500;
export const BELT = 155 / 134;
export const FIRST = [[21, 41], [31, 32]];
export const SECOND = [[32, 51], [37, 46], [41, 42]];
export const BACK = [41, 112];
export const LAST = { H: [43, 63], h: [14, 82] };
export const stage = (col) => [FIRST[col < 3 ? 0 : 1], SECOND[col % 3]];
const q = ([a, b]) => a / b;
export function computed(range, col) {
  const [a, b] = stage(col);
  const pulley = MOTOR * q(a) * q(b) * BELT;
  return range === 'V' ? pulley : pulley * q(BACK) * q(LAST[range]);
}

/* Contour d'une roue à développante, angle de pression 20°, dent centrée sur l'angle 0. */
const inv = (a) => Math.tan(a) - a;
export function gearPath(z, r, hole = 0) {
  const m = (2 * r) / z, alpha = Math.PI / 9, rb = r * Math.cos(alpha), ra = r + m * 0.95, rf = r - m * 1.2;
  const half = (p) => Math.PI / (2 * z) * 0.96 + inv(alpha) - inv(Math.acos(Math.min(1, rb / p)));
  const start = Math.max(rb, rf), pts = [], n = z > 70 ? 3 : 5;
  const put = (p, a) => pts.push((p * Math.cos(a)).toFixed(2) + ' ' + (p * Math.sin(a)).toFixed(2));
  for (let k = 0; k < z; k++) {
    const c = (k * 2 * Math.PI) / z;
    if (rf < rb) put(rf, c - half(start));
    for (let i = 0; i <= n; i++) { const p = start + ((ra - start) * i) / n; put(p, c - half(p)); }
    for (let i = n; i >= 0; i--) { const p = start + ((ra - start) * i) / n; put(p, c + half(p)); }
    if (rf < rb) put(rf, c + half(start));
  }
  const h = hole ? `M${hole} 0A${hole} ${hole} 0 1 0 ${-hole} 0A${hole} ${hole} 0 1 0 ${hole} 0Z` : '';
  return 'M' + pts.join('L') + 'Z' + h;
}

/* Angle de la roue menée pour que ses creux reçoivent les dents de la menante ; phi : direction menante vers menée. */
export function mesh(t1, z1, z2, phi, near) {
  const t = phi + Math.PI - ((t1 - phi) * z1) / z2 + Math.PI / z2, p = (2 * Math.PI) / z2;
  return t + Math.round((near - t) / p) * p;
}

/* Dents d'une roue vue par la tranche : creux visibles de la moitié avant. */
export function rim(z, r, t, w) {
  const p = (2 * Math.PI) / z;
  let d = '';
  for (let k = Math.ceil(-t / p); k * p + t < Math.PI; k++) {
    const a = k * p + t, y1 = -r * Math.cos(Math.max(0, a - p / 4)), y2 = -r * Math.cos(Math.min(Math.PI, a + p / 4));
    d += `M0 ${y1.toFixed(1)}H${w}V${y2.toFixed(1)}H0Z`;
  }
  return d;
}

/* Cinématique de toute la chaîne. phi : direction, d'un axe vers le suivant (im, mo, de, ef). Mouvement ralenti SLOW fois. */
export const SLOW = 60;
export function chain(phi) {
  const t = { I: 0, M: 0, O: 0, D: 0, E: 0, F: 0 };
  function step(dt, s, range, col) {
    const [a, b] = stage(col), last = LAST[range];
    const dI = (((MOTOR / 60) * 2 * Math.PI) / SLOW) * dt * s, dM = (-dI * a[0]) / a[1], dO = (-dM * b[0]) / b[1], dD = dO * BELT;
    t.I += dI;
    t.M = mesh(t.I, a[0], a[1], phi.im, t.M + dM);
    t.O = mesh(t.M, b[0], b[1], phi.mo, t.O + dO);
    t.D += dD;
    const dE = (-dD * BACK[0]) / BACK[1];
    t.E = mesh(t.D, BACK[0], BACK[1], phi.de, t.E + dE);
    if (last) t.F = mesh(t.E, last[0], last[1], phi.ef, t.F - (dE * last[0]) / last[1]);
    else { const p = (2 * Math.PI) / BACK[0], w = t.F + dD; t.F = t.D + Math.round((w - t.D) / p) * p; }
    return dD;
  }
  return { t, step };
}
