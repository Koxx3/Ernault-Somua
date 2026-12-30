import { broche, tournerA, tournerB, TAU } from './geom.js';
import { el, set, d, f, mot, cote, nb, curseur, lecture } from './svg.js';

/* Projection axonométrique : v pointe vers l'observateur. */
const AZ = 0.62, EL = 0.42;
const V = [Math.sin(AZ) * Math.cos(EL), Math.sin(EL), Math.cos(AZ) * Math.cos(EL)];
const DX = [Math.cos(AZ), 0, -Math.sin(AZ)];
const UP = [V[1] * DX[2] - V[2] * DX[1], V[2] * DX[0] - V[0] * DX[2], V[0] * DX[1] - V[1] * DX[0]];
const LUM = (() => { const l = [0.15, 0.85, 0.5], n = Math.hypot(...l); return l.map((c) => c / n); })();
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const TONS = {
  col: ['b2', 'b2', 'trait'], bati: ['b2', 'trait', 'fond2'], table: ['b1', 'b2', 'trait'], bride: ['creme', 'acier', 'trait'], tambour: ['b1', 'b2', 'trait'],
  bloc: ['jaune', 'orange', 'b5'], fourreau: ['creme', 'acier', 'trait'], fraise: ['orange', 'minium', 'b5'],
};
/* Solide convexe : faces (sommets orientés vers l'extérieur) et arêtes. */
function prisme(contour, axe) { // contour dans le plan perpendiculaire à axe, h0..h1
  const [c, h0, h1] = contour, n = c.length, P = (q, h) => axe(q[0], q[1], h);
  const s = [...c.map((q) => P(q, h0)), ...c.map((q) => P(q, h1))], F = [c.map((_, i) => n - 1 - i), c.map((_, i) => n + i)];
  for (let i = 0; i < n; i++) F.push([i, (i + 1) % n, n + ((i + 1) % n), n + i]);
  return { s, F };
}
const rond = (r, n = 40) => Array.from({ length: n }, (_, i) => [r * Math.cos((i * TAU) / n), r * Math.sin((i * TAU) / n)]);
const boite = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]];
const pan = (a, b, c) => [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]];
const enZ = (x, y, h) => [x, y, h], enX = (x, y, h) => [h, x, y], enY = (x, y, h) => [y, h, x];
const bouge = (o, fn) => ({ s: o.s.map(fn), F: o.F });

const POS = [['Verticale', 0, 0], ['Horizontale, vers vous', 0, 90], ['Horizontale, le long de la table', -90, 0], ['Oblique', 30, 45]];

export default {
  id: 'tete', onglet: 'Orienter', sous: 'la broche, où il faut',
  titre: 'La tête universelle de la Z1C',
  texte: `<p>La tête de la fraiseuse Z1C tourne sur deux joints gradués. Le premier la fait pivoter autour de l'axe avant-arrière,
    contre le montant. Le second fait tourner le bloc de broche au bout de la cloche, autour d'un axe perpendiculaire au
    premier.</p>
    <p>Ensemble, ces deux angles couchent la broche, la dressent ou la placent en oblique. On perce ou on fraise ainsi
    plusieurs faces d'une pièce en un seul bridage : moins de démontages, donc moins d'erreurs de reprise. C'est la tête qui
    descend vers la pièce. La table garde sa hauteur.</p>`,
  aide: 'Choisissez une position, ou réglez les deux angles.',
  note: 'Cinématique relevée sur photos. Les limites des curseurs et le bloc usiné sont des choix de démonstration.',
  create({ svg, reglages, lectures, reduit }) {
    const e = { A: 30, B: 45, vA: 30, vB: 45 };
    const pos = document.createElement('div'); pos.className = 'meca-barre'; pos.setAttribute('role', 'group'); pos.setAttribute('aria-label', 'Positions utiles');
    const btn = POS.map(([t, a, b]) => {
      const q = document.createElement('button'); q.type = 'button'; q.className = 'meca-bouton'; q.textContent = t;
      q.addEventListener('click', () => { e.vA = a; e.vB = b; if (reduit) { e.A = a; e.B = b; } dessine(); });
      pos.append(q); return q;
    });
    reglages.append(pos);
    const cA = curseur(reglages, 'Premier joint, sur le montant', { min: -90, max: 90, pas: 1, saut: 5, val: 30 }, (v) => { e.A = e.vA = v; dessine(); });
    const cB = curseur(reglages, 'Second joint, au bout de la cloche', { min: -30, max: 90, pas: 1, saut: 5, val: 45 }, (v) => { e.B = e.vB = v; dessine(); });
    const lit = lecture(lectures, ['Le long de la table', 'En hauteur', "Vers l'opérateur"]);

    // montant et table fixes ; tambour décalé, axe du tambour à z = 0
    const col = prisme([boite(0.62, 2.05), -1.75, -1.02], (x, y, h) => [x, y - 0.95, h]);
    const bride = prisme([rond(0.72), -1.02, -0.86], enZ);
    const cou = prisme([rond(0.6), -0.86, -0.3], enZ);
    const table = prisme([boite(0.62, 2.3), -2.98, -2.7], enY);
    const bati = prisme([[[-1.75, -1.2], [0.75, -1.2], [0.75, 1.2], [-1.75, 1.2]], -3.75, -2.98], enY);
    const rainures = [-0.36, 0, 0.36];
    const tambour = prisme([rond(0.62), -0.95, 0.38], enX), culot = prisme([rond(0.34), -1.15, -0.95], enX);
    const joint = prisme([rond(0.68), 0.38, 0.5], enX);
    const bloc = prisme([pan(0.46, 0.5, 0.16), 0.5, 1.12], enX);
    const four = prisme([rond(0.25, 28), 0.5, 0.95], (x, y, h) => [0.81 + x, -h, y]);
    const fraise = prisme([rond(0.17, 24), 0.95, 1.5], (x, y, h) => [0.81 + x, -h, y]);
    const O = [0.81, 0, 0];

    let g, K, cx, cy, large = 800;
    const pr = (p) => [cx + K * dot(p, DX), cy - K * dot(p, UP)];
    function layout(w) {
      large = w; svg.replaceChildren();
      const duo = w >= 640; K = Math.min(104, w / (duo ? 6.4 : 5.1)); cx = w * 0.47;
      const H = K * 6.15 + 24; cy = K * 2.05 + 30;
      set(svg, { viewBox: `0 0 ${f(w)} ${f(H)}`, height: f(H) });
      g = { sol: {}, H };
      mot(svg, 6, 20, 'Vue axonométrique calculée', 'start', 'meca-titre-vue');
      g.scene = el('g', {}, svg);
      for (const [n, t] of [['bati', 'bati'], ['col', 'col'], ['table', 'table'], ['bride', 'bride'], ['cou', 'tambour'], ['culot', 'bride'], ['tambour', 'tambour'], ['joint', 'bride'], ['bloc', 'bloc'], ['fourreau', 'fourreau'], ['fraise', 'fraise']]) {
        const q = el('g', {}, g.scene); q.p = TONS[t].map((c) => el('path', { class: 'meca-f-' + c }, q)); q.a = el('path', { class: 'meca-ar' }, q); q.s = el('path', { class: 'meca-si' }, q); g.sol[n] = q;
      }
      peindre('bati', bati); peindre('table', table); peindre('col', col); peindre('bride', bride);
      const r = rainures.map((z) => d([[-2.3, -2.7, z - 0.05], [2.3, -2.7, z - 0.05], [2.3, -2.7, z + 0.05], [-2.3, -2.7, z + 0.05]].map(pr))).join('');
      el('path', { d: r, class: 'meca-f-fond2' }, g.sol.table);
      for (const x of [-0.5, 0.36]) el('path', { d: d([[x, -2.98, -1.02], [x + 0.14, -2.98, -1.02], [x + 0.14, 1.1, -1.02], [x, 1.1, -1.02]].map(pr)), class: 'meca-plein-a' }, g.sol.col);
      g.grad = el('g', {}, svg); g.gA = el('path', { class: 'meca-arc' }, g.grad); g.gB = el('path', { class: 'meca-arc' }, g.grad);
      g.vec = el('path', { class: 'meca-vec' }, svg); g.pt = el('path', { class: 'meca-plein-m' }, svg);
      // trièdre
      const T = duo ? [w - 96, H - 74] : [w - 62, 96], q = el('g', {}, svg), l = duo ? 54 : 40;
      for (const [v, n] of [[[1, 0, 0], 'X'], [[0, 1, 0], 'Y'], [[0, 0, 1], 'Z']]) {
        const a = [T[0] + l * dot(v, DX), T[1] - l * dot(v, UP)];
        el('path', { d: `M${f(T[0])} ${f(T[1])}L${f(a[0])} ${f(a[1])}`, class: 'meca-nu' }, q);
        mot(q, T[0] + (a[0] - T[0]) * 1.32, T[1] + (a[1] - T[1]) * 1.32 + 5, n, 'middle');
      }
      g.cA = cote(svg, 0, 0, '30°'); g.cB = cote(svg, 0, 0, '45°');
      dessine();
    }
    function peindre(nom, o) {
      const P = o.s.map(pr), ton = ['', '', ''], ar = new Map(), q = g.sol[nom];
      for (const face of o.F) {
        const [a, b, c] = face.map((i) => o.s[i]);
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
        let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const l = Math.hypot(...n); n = n.map((x) => x / l);
        const vu = dot(n, V) > 1e-6;
        if (vu) { const i = dot(n, LUM); ton[i > 0.62 ? 0 : i > 0.02 ? 1 : 2] += d(face.map((j) => P[j])); }
        face.forEach((i, j) => { const k = face[(j + 1) % face.length], id = i < k ? i * 1000 + k : k * 1000 + i; (ar.get(id) || ar.set(id, []).get(id)).push([n, vu, i, k]); });
      }
      let si = '', vi = '';
      for (const [x, y] of ar.values()) if (y) {
        const s = `M${f(P[x[2]][0])} ${f(P[x[2]][1])}L${f(P[x[3]][0])} ${f(P[x[3]][1])}`;
        if (x[1] !== y[1]) si += s; else if (x[1] && dot(x[0], y[0]) < 0.8) vi += s;
      }
      ton.forEach((s, i) => set(q.p[i], { d: s })); set(q.a, { d: vi }); set(q.s, { d: si });
    }
    function dessine() {
      const s = broche(e.A, e.B), n2 = (v) => nb(Math.abs(v) < 5e-4 ? 0 : v, 2);
      cA.maj(Math.round(e.A), nb(e.A) + '°'); cB.maj(Math.round(e.B), nb(e.B) + '°');
      lit(`X ${n2(s[0])}`, `Y ${n2(s[1])}`, `Z ${n2(s[2])}`);
      POS.forEach(([, x, y], i) => btn[i].setAttribute('aria-pressed', x === e.vA && y === e.vB));
      if (!g || e.masque) return;
      const a = (p) => tournerA(p, e.A), ab = (p) => { const q = tournerB(p, e.B); return tournerA(q, e.A); };
      const pose = { cou: bouge(cou, a), culot: bouge(culot, a), tambour: bouge(tambour, a), joint: bouge(joint, a), bloc: bouge(bloc, ab), fourreau: bouge(four, ab), fraise: bouge(fraise, ab) };
      for (const n in pose) peindre(n, pose[n]);
      // ordre exact : solides convexes séparés deux à deux par le plan de leur joint
      const axe = a([1, 0, 0]);
      const bout = dot(s, V) > 0 ? ['bloc', 'fourreau', 'fraise'] : ['fraise', 'fourreau', 'bloc'];
      const corps = ['cou', ...(dot(axe, V) > 0 ? ['culot', 'tambour', 'joint', ...bout] : [...bout, 'joint', 'tambour', 'culot'])];
      for (const n of corps) g.scene.append(g.sol[n]);
      // arcs gradués
      const arc = (fn, de, vers) => { const n = Math.max(2, Math.ceil(Math.abs(vers - de) / 4)); return d(Array.from({ length: n + 1 }, (_, i) => pr(fn(de + ((vers - de) * i) / n))), false); };
      const fA = (t) => { const c = tournerA([0, 1.32, -0.86], t); return c; };
      const fB = (t) => a(tournerB([1.14, -0.98, 0], t));
      const rayA = [pr([0, 0.78, -0.86]), pr(fA(0))], rayB = [pr(a([1.14, 0, 0])), pr(fB(0))];
      set(g.gA, { d: d(rayA, false) + arc(fA, 0, e.A) + d([pr(tournerA([0, 0.78, -0.86], e.A)), pr(fA(e.A))], false) });
      set(g.gB, { d: d(rayB, false) + arc(fB, 0, e.B) + d([rayB[0], pr(fB(e.B))], false) });
      const mA = pr(tournerA([0, 1.62, -0.86], e.A / 2)), mB = pr(a(tournerB([1.14, -1.28, 0], e.B / 2)));
      g.cA.maj(mA[0], mA[1], nb(e.A) + '°'); g.cB.maj(mB[0] + 18, mB[1] , nb(e.B) + '°');
      // vecteur broche
      const o = a(O), p1 = pr(o.map((c, i) => c + s[i] * 1.55)), p2 = pr(o.map((c, i) => c + s[i] * 2.15));
      const dx = p2[0] - p1[0], dy = p2[1] - p1[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
      set(g.vec, { d: d([p1, p2], false) });
      set(g.pt, { d: d([[p2[0] + ux * 16, p2[1] + uy * 16], [p2[0] - uy * 9, p2[1] + ux * 9], [p2[0] + uy * 9, p2[1] - ux * 9]]) });
    }
    function tick(dt) {
      if (e.A === e.vA && e.B === e.vB) return;
      const t = 1 - Math.exp(-dt * 5);
      e.A += (e.vA - e.A) * t; e.B += (e.vB - e.B) * t;
      if (Math.abs(e.A - e.vA) < 0.3 && Math.abs(e.B - e.vB) < 0.3) { e.A = e.vA; e.B = e.vB; }
      dessine();
    }
    return { layout, tick, etat: e };
  },
};
