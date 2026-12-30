import { gabarit, sortie, contact, borne, COP, INCL } from './geom.js';
import { el, set, d, f, rect, ligne, mot, choix, bouton, lecture, nb } from './svg.js';

const FORMES = {
  arbre: [[0, 1.95], [2.2, 1.95], [2.7, 1.45], [5, 1.45], [7, 0.85], [10, 0.85]],
  quille: [[0, 0.9], [2.1, 1.95], [4, 1.55], [6, 0.75], [8.2, 1.35], [10, 0.8]],
  cone: [[0, 2.1], [2, 1.8], [4, 1.5], [6, 1.2], [8, 0.95], [10, 0.7]],
};
/* Point et direction à la distance s le long d'une ligne brisée. */
function surLigne(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], l = Math.hypot(dx, dy);
    if (s <= l || i === pts.length - 1) return [pts[i - 1][0] + (dx * s) / l, pts[i - 1][1] + (dy * s) / l, Math.atan2(dy, dx) * 180 / Math.PI];
    s -= l;
  }
}
const longueur = (p) => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);

export default {
  id: 'copiage', onglet: 'Copier', sous: 'une forme, en série',
  titre: 'Copier une forme',
  texte: `<p>Un gabarit de tôle porte le profil voulu. Le palpeur le suit et pousse le petit tiroir hydraulique logé dans la
    coulisse. Dès que le tiroir quitte son milieu, l'huile sous pression passe d'un côté du vérin et la coulisse se déplace
    jusqu'à refermer le tiroir. L'outil, porté par la même coulisse, refait donc le même trajet sur la pièce.</p>
    <p>Une pression légère suffit sur le gabarit : c'est l'huile qui fournit l'effort de coupe. Ernault présente son tour à copier
    en 1946. Le Pilote en prolonge l'idée avec des cycles automatiques.</p>`,
  aide: 'Choisissez un gabarit. Vous pouvez aussi tirer ses points rouges.',
  note: 'Schéma de principe, cotes en exemple. La notice du S Pilote donne une coulisse inclinée à 30° : le dessin reprend cet angle, qui permet de monter les épaulements.',
  create({ svg, reglages, lectures, reduit }) {
    const e = { pts: FORMES.arbre.map((p) => [...p]), xc: 0, X: 10, s: 0, v: 0, q: 0, dep: 0, phase: 'passe', t: 0, marche: !reduit, tenu: -1 };
    const xc0 = () => 10.6 + sortie(gabarit(e.pts, 10)) * Math.sin(INCL);
    const place = () => { e.X = contact(e.pts, e.xc); e.s = sortie(gabarit(e.pts, e.X)); };
    const neuf = () => { e.xc = xc0(); e.phase = 'passe'; e.t = 0; e.v = 0; place(); };
    neuf();
    if (reduit) { e.X = 2.5; e.xc = 2.5 + sortie(gabarit(e.pts, 2.5)) * Math.sin(INCL); place(); }

    choix(reglages, 'forme', 'Gabarit', [['arbre', 'Arbre épaulé'], ['quille', 'Quille'], ['cone', 'Cône']], 'arbre', (v) => { e.pts = FORMES[v].map((p) => [...p]); neuf(); if (!e.marche) { e.xc = 5; place(); } layout(large); });
    const barre = document.createElement('div'); barre.className = 'meca-barre'; reglages.append(barre);
    const bM = bouton(barre, '', () => { e.marche = !e.marche; if (!e.marche) e.v = 0; nom(); dessine(); });
    const nom = () => { bM.textContent = e.marche ? "Arrêter l'avance" : "Lancer l'avance"; }; nom();
    bouton(barre, 'Barre neuve', () => { neuf(); dessine(); });
    const lit = lecture(lectures, ['Tiroir', 'Outil', 'Rayon palpé et copié']);

    let large = 800, k, x0, yT, yW, g, H;
    function layout(w) {
      large = w; svg.replaceChildren();
      const duo = w >= 640, wS = duo ? Math.min(w * 0.62, w - 296) : w;
      x0 = duo ? 56 : 40; k = (wS - x0 - (duo ? 92 : 62)) / 10;
      yT = 60 + COP.brut * k; yW = yT + (duo ? 150 : 128) + COP.brut * k;
      const hS = yW + COP.brut * k + 20;
      const z = duo ? Math.min((w - wS - 6) / 290, 1.25) : Math.min(1.15, (w - 8) / 290);
      H = duo ? Math.max(hS, 382 * z) : hS + 10 + 382 * z;
      set(svg, { viewBox: `0 0 ${f(w)} ${f(H)}`, height: f(H) });
      g = {};
      const id = duo ? 'meca-co-d' : 'meca-co-m', defs = el('defs', {}, svg);
      el('rect', { x: 0, y: 0, width: f(wS), height: f(hS) }, el('clipPath', { id }, defs));
      const sc = el('g', { 'clip-path': `url(#${id})` }, svg);
      mot(svg, 6, 20, 'Gabarit, palpeur, outil', 'start', 'meca-titre-vue');
      // coulisse, derrière le gabarit
      g.cha = el('g', {}, sc); g.cou = el('g', {}, sc);
      const L = yW - yT;
      // chariot, avec sa rainure inclinée ; le coulisseau y glisse
      const hc = duo ? 86 : 66, yc = yT + 50, xm = 66 - (COP.brut - 1.4) * Math.tan(INCL) * k, tg = Math.tan(INCL) * hc / 2;
      rect(g.cha, xm - 46, yc, 190, hc, 'meca-plein-b meca-t1', 10);
      el('path', { d: d([[xm + tg - 15, yc], [xm + tg + 15, yc], [xm - tg + 15, yc + hc], [xm - tg - 15, yc + hc]]), class: 'meca-plein-n' }, g.cha);
      mot(g.cha, xm + 42, yc + hc / 2 + 5, 'chariot', 'start', 'meca-mot-encre');
      const yl = 50 + hc / 2 + 1.4 * k;
      rect(g.cou, 30, yl - 8, 36, 16, 'meca-plein-c');
      rect(el('g', { transform: `translate(66 ${f(yl)}) rotate(30)` }, g.cou), -13, -17, 26, 34, 'meca-plein-c meca-t2', 4);
      el('path', { d: d([[16, -40], [38, -40], [38, L - 18], [16, L - 18]]), class: 'meca-plein-c meca-t1' }, g.cou);
      rect(g.cou, 0, -40, 38, 20, 'meca-plein-c'); rect(g.cou, 0, L - 42, 38, 24, 'meca-plein-c');
      // gabarit
      g.gab = el('path', { class: 'meca-plein-o meca-t1' }, sc);
      // pièce
      ligne(sc, 4, yW, wS - 6, yW, 'meca-axe');
      rect(sc, 2, yW - COP.brut * k - 12, 26, 2 * COP.brut * k + 24, 'meca-plein-b meca-t1', 5);
      rect(sc, 22, yW - COP.brut * k - 8, x0 - 16, 14, 'meca-plein-a meca-t2', 2); rect(sc, 22, yW + COP.brut * k - 6, x0 - 16, 14, 'meca-plein-a meca-t2', 2);
      g.piece = el('path', { class: 'meca-plein-p meca-t1' }, sc);
      g.aret = el('path', { class: 'meca-filet' }, sc);
      g.axe2 = ligne(sc, x0 - 10, yW, x0 + 10 * k + 40, yW, 'meca-axe meca-axe-n');
      // pointes : devant
      g.ptes = el('g', {}, sc);
      el('path', { d: d([[0, 0], [7, -14], [7, -44], [-7, -44], [-7, -14]]), class: 'meca-plein-j meca-t2' }, g.ptes);
      g.out = el('path', { d: d([[0, L], [22, L - 14], [22, L - 46], [2, L - 46]]), class: 'meca-plein-m meca-t2' }, g.ptes);
      g.lien = el('line', { x1: 0, y1: 5, x2: 0, y2: f(L - 50), class: 'meca-lien' }, g.ptes);
      mot(sc, x0 + 6, yT + 30, 'gabarit', 'start', 'meca-mot-encre');
      mot(sc, x0 + 6, yW + 24, 'pièce', 'start', 'meca-mot-encre');
      // points à tirer
      g.pts = e.pts.map((p, i) => {
        const h = el('g', { class: 'meca-prise', tabindex: 0, role: 'slider', 'aria-label': `Point ${i + 1} du gabarit, rayon`, 'aria-valuemin': COP.rMin, 'aria-valuemax': COP.rMax }, svg);
        el('circle', { r: 23, class: 'meca-cible' }, h); el('circle', { r: 11, class: 'meca-plein-m meca-t-creme' }, h);
        h.addEventListener('pointerdown', (ev) => { ev.preventDefault(); h.setPointerCapture(ev.pointerId); h.focus({ preventScroll: true }); e.tenu = i; });
        h.addEventListener('pointermove', (ev) => {
          if (e.tenu !== i) return;
          const b = svg.getBoundingClientRect(), z = large / b.width;
          deplace(i, ((ev.clientX - b.left) * z - x0) / k, (yT - (ev.clientY - b.top) * z) / k);
        });
        const fin = () => { if (e.tenu === i) { e.tenu = -1; neuf(); if (!e.marche) { e.xc = 5; place(); } dessine(); } };
        h.addEventListener('pointerup', fin); h.addEventListener('pointercancel', fin);
        h.addEventListener('keydown', (ev) => {
          const m = { ArrowUp: [0, 0.1], ArrowDown: [0, -0.1], ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0] }[ev.key];
          if (!m) return;
          ev.preventDefault(); deplace(i, e.pts[i][0] + m[0], e.pts[i][1] + m[1]); neuf(); if (!e.marche) { e.xc = 5; place(); } dessine();
        });
        return h;
      });
      hydraulique(duo ? wS + 6 : (w - 290 * z) / 2, duo ? 0 : hS + 10, z);
      dessine();
    }
    function deplace(i, x, r) {
      e.pts[i] = borne(e.pts, i, x, r);
      // le palpeur vient sur le point tiré : on voit la coulisse suivre
      const s0 = e.s; e.X = e.pts[i][0]; e.s = sortie(e.pts[i][1]); e.xc = e.X + e.s * Math.sin(INCL);
      if (Math.abs(e.s - s0) > 1e-4) e.v = Math.max(-1, Math.min(1, (e.s - s0) * 14));
      e.phase = 'tire'; dessine();
    }

    let tuy;
    function hydraulique(tx, ty, z) {
      const h = el('g', { transform: `translate(${f(tx)} ${f(ty)}) scale(${f(z)})` }, svg);
      mot(h, 6, 20 / (z > 1 ? z : 1), 'Dans la coulisse', 'start', 'meca-titre-vue');
      const T = {
        P1: [[100, 44], [50, 44], [50, 92]], P2: [[180, 44], [230, 44], [230, 92]],
        A: [[95, 132], [95, 208], [62, 208], [62, 282]], B: [[185, 132], [185, 282]], R: [[140, 132], [140, 226]],
      };
      tuy = {};
      for (const n in T) tuy[n] = { pts: T[n], l: longueur(T[n]), p: el('path', { d: d(T[n], false), class: 'meca-tuyau' }, h) };
      rect(h, 104, 30, 72, 28, 'meca-plein-m meca-t2', 5); mot(h, 140, 49.5, 'pompe', 'middle', 'meca-mot-encre');
      el('path', { d: 'M112 222H168V250H112Z', class: 'meca-plein-a' }, h); mot(h, 140, 242, 'bac', 'middle', 'meca-mot-encre');
      // corps du tiroir
      rect(h, 24, 82, 232, 60, 'meca-plein-b', 6); g.ch = {};
      rect(h, 34, 94, 212, 36, 'meca-plein-n');
      g.ch.G = rect(h, 34, 94, 100, 36, 'meca-huile'); g.ch.M = rect(h, 100, 94, 100, 36, 'meca-huile-r'); g.ch.D = rect(h, 180, 94, 66, 36, 'meca-huile');
      el('path', { d: 'M4 112l4 -9 5 18 5 -18 5 18 5 -18 5 9', class: 'meca-nu' }, h);
      g.tir = el('g', {}, h);
      rect(g.tir, 30, 107, 230, 10, 'meca-plein-p'); rect(g.tir, 81, 94, 28, 36, 'meca-plein-p meca-t2'); rect(g.tir, 171, 94, 28, 36, 'meca-plein-p meca-t2');
      el('path', { d: d([[276, 112], [258, 101], [258, 123]]), class: 'meca-plein-j' }, g.tir);
      mot(h, 254, 166, 'palpeur', 'middle');
      // vérin
      rect(h, 40, 274, 170, 74, 'meca-plein-b', 6); rect(h, 50, 284, 150, 54, 'meca-plein-n');
      g.ch.A = rect(h, 50, 284, 80, 54, 'meca-huile'); g.ch.B = rect(h, 150, 284, 80, 54, 'meca-huile');
      g.pis = el('g', {}, h);
      rect(g.pis, 0, 304, 142, 14, 'meca-plein-p'); rect(g.pis, -9, 284, 18, 54, 'meca-plein-p meca-t2');
      el('path', { d: d([[162, 311], [140, 297], [140, 325]]), class: 'meca-plein-m' }, g.pis);
      mot(h, 140, 372, 'vérin et outil', 'middle');
      g.fl = [];
      for (const n in T) for (let i = 0; i < Math.ceil(tuy[n].l / 34); i++) g.fl.push({ n, i, e: el('path', { d: 'M-5 -5L5 0L-5 5Z', class: 'meca-fleche' }, h) });
    }

    function dessine() {
      const lev = e.phase === 'retour' || e.phase === 'fin' ? e.dep : 0;
      const r = COP.brut - (e.s - lev) * Math.cos(INCL), X = e.xc - (e.s - lev) * Math.sin(INCL);
      const off = 14 * Math.max(-1, Math.min(1, e.v)), ouvert = Math.abs(off) > 0.6, sens = Math.sign(off) * ouvert;
      lit(sens ? (sens > 0 ? 'ouvert, vérin poussé' : 'ouvert, vérin rappelé') : 'au milieu, fermé', sens ? (sens > 0 ? "plonge vers l'axe" : "s'écarte de l'axe") : e.marche ? 'suit un cylindre' : "à l'arrêt",
        `${nb(r * 10, 1)} mm`);
      if (!g || e.masque) return;
      const px = (x) => x0 + x * k, yg = (r) => yT - r * k;
      set(g.gab, { d: d([[px(0) - 22, yg(e.pts[0][1])], ...e.pts.map((p) => [px(p[0]), yg(p[1])]), [px(10) + 30, yg(e.pts[5][1])], [px(10) + 30, yT + 44], [px(0) - 22, yT + 44]]) });
      const mr = Math.max(0, Math.min(10, e.phase === 'tire' ? 0 : e.phase === 'passe' ? e.X : 0));
      const prof = [[mr, gabarit(e.pts, mr)], ...e.pts.filter((p) => p[0] > mr)];
      const haut = [[px(0) - 14, COP.brut], ...(mr > 0 ? [[px(mr), COP.brut]] : [[px(0), COP.brut]]), ...prof.map((p) => [px(p[0]), p[1]])];
      set(g.piece, { d: d([...haut.map(([x, r]) => [x, yW - r * k]), ...haut.slice().reverse().map(([x, r]) => [x, yW + r * k])]) });
      set(g.aret, { d: haut.slice(1, -1).map(([x, r]) => `M${f(x)} ${f(yW - r * k)}V${f(yW + r * k)}`).join('') });
      set(g.cha, { transform: `translate(${f(px(e.xc))} 0)` });
      for (const q of [g.cou, g.ptes]) set(q, { transform: `translate(${f(px(X))} ${f(yg(r))})` });
      e.pts.forEach((p, i) => set(g.pts[i], { transform: `translate(${f(px(p[0]))} ${f(yg(p[1]))})`, 'aria-valuenow': f(p[1]), 'aria-valuetext': `rayon ${nb(p[1] * 10, 1)}, position ${nb(p[0] * 10)}` }));
      // tiroir et huile : v > 0, l'outil avance vers l'axe
      set(g.tir, { transform: `translate(${f(off)} 0)` });
      const a = 81 + off, b = 171 + off;
      set(g.ch.G, { x: 34, width: f(a - 34) }); set(g.ch.M, { x: f(a + 28), width: f(b - a - 28) }); set(g.ch.D, { x: f(b + 28), width: f(246 - b - 28) });
      const pis = 80 + Math.max(-0.1, (e.s - lev) / sortie(COP.rMin)) * 46;
      set(g.pis, { transform: `translate(${f(pis)} 0)` });
      set(g.ch.A, { width: f(pis - 50), class: sens > 0 ? 'meca-huile' : sens < 0 ? 'meca-huile-r' : 'meca-huile-n' });
      set(g.ch.B, { x: f(pis), width: f(200 - pis), class: sens < 0 ? 'meca-huile' : sens > 0 ? 'meca-huile-r' : 'meca-huile-n' });
      const sensT = { P1: sens > 0 ? 1 : 0, P2: sens < 0 ? 1 : 0, A: sens, B: -sens, R: sens ? 1 : 0 };
      const press = { P1: 1, P2: 1, A: sens > 0, B: sens < 0, R: 0 };
      for (const n in tuy) set(tuy[n].p, { class: 'meca-tuyau ' + (press[n] ? 'meca-tuyau-p' : sens ? 'meca-tuyau-r' : 'meca-tuyau-n') });
      for (const q of g.fl) {
        const t = tuy[q.n], v = sensT[q.n];
        if (!v) { set(q.e, { visibility: 'hidden' }); continue; }
        const s = ((q.i * 34 + v * e.q) % t.l + t.l) % t.l, [x, y, an] = surLigne(t.pts, s);
        set(q.e, { visibility: 'visible', transform: `translate(${f(x)} ${f(y)}) rotate(${f(an + (v < 0 ? 180 : 0))})` });
      }
    }
    function tick(dt) {
      if (e.tenu >= 0 || e.phase === 'tire') { e.q += Math.abs(e.v) * 60 * dt; e.v *= Math.exp(-dt * 3); if (e.tenu < 0) neuf(); dessine(); return; }
      if (!e.marche) return;
      const s0 = e.s - e.dep;
      if (e.phase === 'passe') {
        e.dep = 0; e.xc -= dt * 1.05; place();
        if (e.X <= 0.02) { e.phase = 'fin'; e.t = 0; }
      } else if (e.phase === 'fin') {
        e.t += dt; if (e.t > 1) e.dep = Math.min(e.s + 0.4, e.dep + dt * 2.4);
        if (e.dep >= e.s + 0.4) e.phase = 'retour';
      } else if (e.phase === 'retour') {
        e.xc += dt * 7;
        if (e.xc >= xc0()) { neuf(); e.dep = 0; }
      }
      const v = e.phase === 'retour' ? 0 : (e.s - e.dep - s0) / dt / 0.9;
      e.v += (v - e.v) * Math.min(1, dt * 14);
      e.q += Math.min(1, Math.abs(e.v)) * 60 * dt;
      dessine();
    }
    // la planche en volume tire les mêmes points
    e.deplace = (i, x, r) => { e.tenu = i; deplace(i, x, r); };
    e.lacher = () => { e.tenu = -1; neuf(); if (!e.marche) { e.xc = 5; place(); } dessine(); };
    return { layout, tick, etat: e };
  },
};
