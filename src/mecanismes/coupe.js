import { tours, PLAGES, TAU } from './geom.js';
import { el, set, d, f, rect, ligne, mot, cote, nb, choix, curseur, bouton, lecture } from './svg.js';

const D0 = 8, D1 = 500, N0 = 10, N1 = 10000;
const DROITES = [10, 16, 25, 40, 63, 100, 160, 250];

export default {
  id: 'coupe', garde: true, // l'abaque reste sous la scène en volume
  onglet: 'Régler', sous: 'la vitesse de coupe',
  titre: 'Choisir la vitesse de coupe',
  texte: `<p>Un outil ne connaît pas le nombre de tours. Il connaît la vitesse du métal qui défile devant son arête, en mètres
    par minute. Trop vite, l'arête chauffe et s'use. Trop lentement, on perd du temps et la surface s'arrache.</p>
    <p>À vitesse de coupe égale, une petite pièce doit tourner plus vite qu'une grande. En échelle logarithmique,
    chaque vitesse de coupe devient une droite : on part du diamètre, on monte jusqu'à la droite, on lit le nombre de tours.
    Un coup d'œil remplace le calcul.</p>`,
  aide: 'Choisissez la matière, l\'outil et le diamètre, puis lisez les tours par minute.',
  note: 'Vitesses de coupe : ordres de grandeur usuels en tournage. Rotation ralentie vingt fois. Le curseur sort exprès de la plage conseillée. Copeaux et défauts de surface sont une illustration.',
  create({ svg, reglages, lectures, reduit }) {
    const e = { D: 60, mat: 'acier', out: 'ars', vc: 28, a: 0.4, marche: !reduit, tenu: false };
    const lent = (a) => Math.round(a * 0.45), vite = (b) => Math.round(b * 1.9); // de quoi montrer un mauvais réglage
    const milieu = () => { const [a, b] = PLAGES[e.out][e.mat]; e.vc = Math.round(Math.sqrt(a * b)); cV.input.min = lent(a); cV.input.max = vite(b); };
    choix(reglages, 'mat', 'Matière', [['acier', 'Acier'], ['fonte', 'Fonte'], ['laiton', 'Laiton']], e.mat, (v) => { e.mat = v; milieu(); dessine(); });
    choix(reglages, 'outil', 'Outil', [['ars', 'Acier rapide (ARS)'], ['carbure', 'Carbure']], e.out, (v) => { e.out = v; milieu(); dessine(); });
    const cD = curseur(reglages, 'Diamètre de la pièce', { min: 0, max: 1, pas: 0.005, saut: 0.05, val: 0 }, (v) => { e.D = Math.round(10 * Math.pow(30, v)); dessine(); });
    const cV = curseur(reglages, 'Vitesse de coupe', { min: 20, max: 35, pas: 1, val: 28 }, (v) => { e.vc = v; dessine(); });
    milieu();
    const lit = lecture(lectures, ['Calcul', 'Broche', 'Réglage']);
    const barre = document.createElement('div'); barre.className = 'meca-barre'; reglages.append(barre);
    const bM = bouton(barre, '', () => { e.marche = !e.marche; nom(); });
    const nom = () => { bM.textContent = e.marche ? 'Arrêter la pièce' : 'Faire tourner la pièce'; }; nom();

    let g, B, C, large = 800;
    const lx = (D) => B.x + (B.w * Math.log(D / D0)) / Math.log(D1 / D0), ly = (n) => B.y + B.h - (B.h * Math.log(n / N0)) / Math.log(N1 / N0);
    function layout(w) {
      large = w; svg.replaceChildren();
      const seul = svg.parentNode?.dataset?.etat === 'volume', duo = w >= 640, wP = duo ? w * 0.4 : w;
      C = { r: Math.min(duo ? 150 : 128, wP / 2 - 44) };
      C.x = duo ? C.r + 14 : w / 2 - 28; C.y = duo ? C.r + 90 : C.r + 46;
      const hP = C.y + C.r + 54;
      B = duo ? { x: wP + 72, y: 48, w: w - wP - 90, h: 420 } : { x: 60, y: hP + 48, w: w - 74, h: 360 };
      if (seul) B = { x: 60, y: 48, w: w - 78, h: duo ? 300 : 320 };
      const H = duo && !seul ? 530 : B.y + B.h + 62;
      set(svg, { viewBox: `0 0 ${f(w)} ${f(H)}`, height: f(H) });
      g = { seul };
      const vue = el('g', seul ? { display: 'none' } : {}, svg);
      mot(vue, 6, 20, 'La pièce, vue en bout', 'start', 'meca-titre-vue');
      el('circle', { cx: C.x, cy: C.y, r: C.r + 8, class: 'meca-plein-b' }, vue);
      g.mors = el('g', {}, vue);
      for (let i = 0; i < 3; i++) g['m' + i] = el('g', { transform: `rotate(${i * 120})` }, g.mors);
      g.pj = [0, 1, 2].map((i) => rect(g['m' + i], 0, -17, 10, 34, 'meca-plein-a meca-t1', 3));
      g.pc = el('g', {}, vue);
      g.disque = el('circle', { class: 'meca-t1' }, g.pc);
      g.stries = [0.82, 0.62, 0.42].map(() => el('circle', { class: 'meca-strie' }, g.pc));
      g.tr = el('path', { class: 'meca-trace' }, g.pc);
      g.outil = el('path', { d: d([[0, 0], [16, 24], [96, 24], [96, -2]]), class: 'meca-plein-m meca-t1' }, vue);
      g.fl = el('path', { class: 'meca-vitesse' }, vue); g.fp = el('path', { class: 'meca-plein-j' }, vue);
      g.co = cote(vue, 0, 0, 'Ø 60 mm'); g.cvc = cote(vue, 0, 0, '26 m/min');
      // abaque
      const p = el('g', {}, svg);
      mot(p, B.x - 54, B.y - 24, 'Tours par minute', 'start', 'meca-titre-vue');
      const id = duo ? 'meca-ab-d' : 'meca-ab-m';
      rect(el('clipPath', { id }, el('defs', {}, p)), B.x, B.y, B.w, B.h, '');
      rect(p, B.x, B.y, B.w, B.h, 'meca-plein-2');
      for (const D of [10, 20, 50, 100, 200, 500]) { ligne(p, lx(D), B.y, lx(D), B.y + B.h, 'meca-grille'); mot(p, lx(D) - (D === 500 ? 6 : 0), B.y + B.h + 22, String(D), D === 500 && !duo ? 'middle' : 'middle'); }
      for (const n of [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]) { ligne(p, B.x, ly(n), B.x + B.w, ly(n), 'meca-grille'); mot(p, B.x - 8, ly(n) + 5, nb(n), 'end'); }
      mot(p, B.x + B.w, B.y + B.h + 46, 'Diamètre en mm', 'end', 'meca-titre-vue');
      const dans = el('g', { 'clip-path': `url(#${id})` }, p);
      g.zone = el('path', { class: 'meca-zone' }, dans);
      const pente = Math.atan2(ly(tours(10, D1)) - ly(tours(10, D0)), lx(D1) - lx(D0)) * 360 / TAU;
      for (const v of DROITES) {
        ligne(dans, lx(D0), ly(tours(v, D0)), lx(D1), ly(tours(v, D1)), 'meca-droite');
      }
      for (const v of DROITES) { // étiquettes le long d'une diagonale
        const D = 14 * Math.pow(v / 10, 0.86), x = lx(D), y = ly(tours(v, D));
        const q = el('g', { transform: `translate(${f(x)} ${f(y)}) rotate(${f(pente)})` }, dans);
        mot(q, 0, -5, String(v), 'middle', 'meca-mot-d');
      }
      g.visee = el('path', { class: 'meca-visee' }, dans);
      g.cour = el('path', { class: 'meca-courante' }, dans);
      g.point = el('g', { class: 'meca-prise' }, svg);
      el('circle', { r: 24, class: 'meca-cible' }, g.point); el('circle', { r: 11, class: 'meca-plein-m meca-t-creme' }, g.point);
      const bouge = (ev) => {
        const b = svg.getBoundingClientRect(), z = large / b.width, x = (ev.clientX - b.left) * z, y = (ev.clientY - b.top) * z;
        e.D = Math.round(Math.min(300, Math.max(10, D0 * Math.pow(D1 / D0, (x - B.x) / B.w))));
        const n = N0 * Math.pow(N1 / N0, (B.y + B.h - y) / B.h), [a, c] = PLAGES[e.out][e.mat];
        e.vc = Math.round(Math.min(vite(c), Math.max(lent(a), (Math.PI * e.D * n) / 1000))); dessine();
      };
      g.point.addEventListener('pointerdown', (ev) => { ev.preventDefault(); g.point.setPointerCapture(ev.pointerId); e.tenu = true; });
      g.point.addEventListener('pointermove', (ev) => e.tenu && bouge(ev));
      for (const n of ['pointerup', 'pointercancel']) g.point.addEventListener(n, () => { e.tenu = false; });
      dessine();
    }
    function dessine() {
      if (!g) return;
      const n = tours(e.vc, e.D), [a, b] = PLAGES[e.out][e.mat];
      const r = C.r * (0.24 + (0.62 * Math.log(e.D / 10)) / Math.log(30)); // rayon dessiné en échelle logarithmique
      set(g.disque, { r: f(r), class: `meca-t1 meca-mat-${e.mat}` });
      g.stries.forEach((s, i) => set(s, { r: f(r * [0.84, 0.64, 0.44][i]) }));
      set(g.tr, { d: `M${f(r * 0.3)} -4H${f(r * 0.92)}V4H${f(r * 0.3)}Z` });
      g.pj.forEach((q) => set(q, { x: f(r - 2), width: f(C.r + 4 - r) }));
      const X = C.x + r;
      set(g.outil, { transform: `translate(${f(X - 4)} ${f(C.y)})` });
      // la surface descend devant l'outil : la flèche a une longueur proportionnelle au logarithme de Vc
      const l = 22 + 34 * Math.log10(e.vc / 10);
      set(g.fl, { d: `M${f(X + 9)} ${f(C.y - 16 - l)}V${f(C.y - 26)}` });
      set(g.fp, { d: d([[X + 9, C.y - 12], [X + 1, C.y - 28], [X + 17, C.y - 28]]) });
      g.co.maj(C.x, C.y + C.r + 32, `Ø ${nb(e.D)} mm`); g.cvc.maj(C.x + C.r * 0.86, C.y - C.r - (large >= 640 ? 14 : 8), `${nb(e.vc)} m/min`);
      place();
      set(g.zone, { d: d([[lx(D0), ly(tours(b, D0))], [lx(D1), ly(tours(b, D1))], [lx(D1), ly(tours(a, D1))], [lx(D0), ly(tours(a, D0))]]) });
      set(g.cour, { d: d([[lx(D0), ly(tours(e.vc, D0))], [lx(D1), ly(tours(e.vc, D1))]], false) });
      const x = lx(e.D), y = ly(n);
      set(g.visee, { d: `M${f(x)} ${f(B.y + B.h)}V${f(y)}H${f(B.x)}` });
      set(g.point, { transform: `translate(${f(x)} ${f(y)})` });
      cD.maj(Math.log(e.D / 10) / Math.log(30), nb(e.D) + ' mm'); cV.maj(e.vc, nb(e.vc) + ' m/min');
      lit(`1000 × ${nb(e.vc)} / (π × ${nb(e.D)})`, `${nb(n)} tr/min`, e.vc < a ? 'trop lent' : e.vc > b ? 'trop vite' : 'dans la plage conseillée');
    }
    const place = () => { const t = `translate(${f(C.x)} ${f(C.y)}) rotate(${f(-(e.a / TAU) * -360 % 360)})`; set(g.pc, { transform: t }); set(g.mors, { transform: t }); };
    function tick(dt) {
      if (g && g.seul !== (svg.parentNode?.dataset?.etat === 'volume')) layout(large);
      if (!e.marche || !g) return;
      e.a = (e.a + (tours(e.vc, e.D) / 60 / 20) * TAU * dt) % TAU; place();
    }
    return { layout, tick, etat: e };
  },
};
