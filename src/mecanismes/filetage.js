import { roue, engrene, centreInter, FIL, zBroche, avance, retombe, TAU } from './geom.js';
import { el, set, d, f, cercle, rect, ligne, mot, cote, nb, choix, bouton, lecture } from './svg.js';

export default {
  id: 'filetage', onglet: 'Fileter', sous: 'un pas exact',
  titre: 'Fileter sans se tromper',
  texte: `<p>Pour tailler une vis, l'outil doit avancer d'un pas exactement à chaque tour de la pièce. La broche entraîne les roues de la lyre, la lyre entraîne la vis-mère, et l'écrou embrayable
    accroche le chariot à cette vis.</p>
    <p>Changer de pas, c'est changer le rapport des roues. En fin de passe, l'outil se dégage et la broche s'inverse sans
    ouvrir l'écrou : l'outil revient dans le même filet, puis creuse un peu plus. Une boîte d'avances évite de démonter les
    roues : le Cholet 435 de l'IUT Nancy-Brabois offre 28 pas métriques, de 0,5 à 7 mm.</p>`,
  aide: 'Choisissez un pas, puis regardez les roues et le chariot.',
  note: 'Exemple : vis-mère au pas de 4 mm, roue de vis de 80 dents.',
  create({ svg, reglages, lectures, reduit }) {
    const e = { p: 1.5, theta: 0, s: 0, passe: 0, phase: 'passe', t: 0, recul: 0, embraye: true, attente: false, thetaD: 0, marche: !reduit };
    if (reduit) { e.passe = 2; e.theta = (17 / e.p) * TAU; e.s = 17; }
    let g = null, k = 11, R = 48;
    const PROF = [0.34, 0.7, 1];

    choix(reglages, 'pas', 'Pas à tailler', [[1, '1 mm'], [1.5, '1,5 mm'], [2, '2 mm'], [3, '3 mm']], e.p, (v) => {
      Object.assign(e, { p: +v, theta: 0, s: 0, passe: 0, phase: 'passe', t: 0, recul: 0, embraye: true, attente: false });
      if (!e.marche) { e.passe = 2; e.s = 17; e.theta = (17 / e.p) * TAU; }
      bE.textContent = "Ouvrir l'écrou"; layout(large);
    });
    const barre = document.createElement('div'); barre.className = 'meca-barre'; reglages.append(barre);
    const bM = bouton(barre, '', () => { e.marche = !e.marche; nomM(); });
    const nomM = () => { bM.textContent = e.marche ? 'Arrêter la broche' : 'Lancer la broche'; }; nomM();
    const bE = bouton(barre, "Ouvrir l'écrou", () => {
      if (e.embraye) { e.embraye = false; e.attente = false; e.thetaD = e.theta; bE.textContent = "Fermer l'écrou"; }
      else { e.attente = !e.attente; bE.textContent = e.attente ? 'En attente du bon filet' : "Fermer l'écrou"; }
      dessine();
    });
    const lit = lecture(lectures, ['Rapport des roues', 'Avance par tour', 'Chariot']);

    let large = 800, xDeb, yB, yV, m, roues, C;
    function layout(w) {
      large = w;
      svg.replaceChildren();
      const duo = w >= 640, zA = zBroche(e.p);
      m = duo ? Math.min(4.1, (w * 0.44) / 93) : Math.min(3.7, (w - 24) / 94);
      const cx = duo ? 52 * m + 12 : w / 2 + 5 * m, yA = 31 * m + 34;
      C = FIL.entraxe * m;
      const hL = yA + C + 41 * m + 14;
      const H = duo ? hL + 6 : hL + 386;
      set(svg, { viewBox: `0 0 ${f(w)} ${f(H)}`, height: f(H) });
      const x0 = duo ? cx + 41 * m + 22 : 8, x1 = w - 8;
      yB = duo ? yA : hL + 92; yV = duo ? yA + C : yB + 212;
      k = Math.min(11.5, (x1 - x0 - 108) / 26.5); R = duo ? 50 : 42;
      if (duo) { ligne(svg, cx, yA, x1, yA, 'meca-axe'); ligne(svg, cx, yV, x1, yV, 'meca-axe'); }

      // lyre
      const inter = centreInter(zA, FIL.zI, FIL.zB, C, m), I = [cx + inter[0], yA + inter[1]], V = [cx, yA + C];
      const a = Math.atan2(I[1] - V[1], I[0] - V[0]), lon = Math.hypot(I[0] - V[0], I[1] - V[1]) + 25 * m;
      const bras = el('g', { transform: `translate(${f(V[0])} ${f(V[1])}) rotate(${f(a * 360 / TAU)})` }, svg);
      rect(bras, -10 * m, -8 * m, lon + 10 * m, 16 * m, 'meca-plein-b meca-t2', 8 * m);
      rect(bras, 14 * m, -2.4 * m, lon - 18 * m, 4.8 * m, 'meca-plein-n', 2.4 * m);
      const fab = (z, x, y, cl, ray) => {
        const gg = el('g', {}, svg), r = (z * m) / 2;
        let p = d(roue(z, m));
        const ri = r - 5.2 * m, rm = Math.max(4.6 * m, r * 0.2);
        if (ray) for (let i = 0; i < ray; i++) { // évidements entre bras
          const a1 = (i / ray) * TAU + 0.2, a2 = ((i + 1) / ray) * TAU - 0.2, ro = rm + 2.4 * m;
          const q = (rr, aa) => `${f(rr * Math.cos(aa))} ${f(rr * Math.sin(aa))}`;
          p += `M${q(ri, a1)}A${f(ri)} ${f(ri)} 0 0 1 ${q(ri, a2)}L${q(ro, a2 - 0.12)}A${f(ro)} ${f(ro)} 0 0 0 ${q(ro, a1 + 0.12)}Z`;
        }
        el('path', { d: p, class: cl + ' meca-t1', 'fill-rule': 'evenodd' }, gg);
        el('path', { d: cercle(f(r)), class: 'meca-primitif' }, gg);
        el('path', { d: cercle(f(rm)), class: 'meca-plein-n' }, gg);
        el('path', { d: cercle(f(1.8 * m)), class: 'meca-plein-p' }, gg);
        el('circle', { cx: f(r - 3.4 * m), cy: 0, r: f(1.15 * m), class: 'meca-repere' }, gg);
        return { g: gg, x, y };
      };
      const rB = fab(FIL.zB, V[0], V[1], 'meca-plein-c', 5), rI = fab(FIL.zI, I[0], I[1], 'meca-plein-o', 0), rA = fab(zA, cx, yA, 'meca-plein-m', zA >= 40 ? 4 : 0);
      roues = { A: rA, I: rI, B: rB, zA, p1: Math.atan2(I[1] - yA, I[0] - cx), p2: Math.atan2(V[1] - I[1], V[0] - I[0]) };
      cote(svg, cx + zA * m * 0.36 + 46, yA - zA * m * 0.36 - 12, `${zA} dents`);
      cote(svg, Math.max(44, I[0] - 16 * m), I[1] + 19.5 * m, `${FIL.zI} dents`);
      cote(svg, V[0], V[1] + 24.5 * m, `${FIL.zB} dents`);
      mot(svg, 6, 20, 'La lyre, vue en bout', 'start', 'meca-titre-vue');

      // vue de dessus
      const v = el('g', {}, svg);
      mot(svg, duo ? x1 : 6, duo ? 20 : hL + 22, 'Le tour, vu de dessus', duo ? 'end' : 'start', 'meca-titre-vue');
      const xM = x0 + 62; xDeb = xM + 10 + 25.6 * k;
      const xFin = xDeb + 0.9 * k;
      // vis-mère
      g = { v };
      const id = 'meca-cl-' + (duo ? 'd' : 'm');
      const defs = el('defs', {}, svg);
      const cp = (n) => el('rect', { y: 0, height: f(H), x: 0, width: 10 }, el('clipPath', { id: id + n }, defs));
      g.cN = cp('n'); g.cP = cp('p'); g.cV = cp('v');
      set(g.cV, { x: f(x0 + 16), width: f(x1 - x0 - 16) });
      rect(v, x0, yV - 26, 18, 52, 'meca-plein-b meca-t2', 3);
      rect(v, x0 + 16, yV - 17, x1 - x0 - 16, 34, 'meca-plein-c meca-t1');
      g.vis = el('path', { class: 'meca-filet', 'clip-path': `url(#${id}v)` }, v);
      // mandrin et contre-pointe
      rect(v, x0, yB - R - 22, 46, 2 * R + 44, 'meca-plein-b meca-t1', 5);
      g.mors = [0, 1, 2].map(() => rect(v, x0 + 30, 0, 32, 10, 'meca-plein-a meca-t2', 2));
      el('path', { d: d([[xFin - 4, yB], [xFin + 20, yB - 13], [x1, yB - 13], [x1, yB + 13], [xFin + 20, yB + 13]]), class: 'meca-plein-b meca-t2' }, v);
      // pièce
      g.brut = rect(v, xM, yB - R, xFin - xM, 2 * R, 'meca-plein-p meca-t1');
      g.pP = el('g', { 'clip-path': `url(#${id}p)` }, v); g.pN = el('g', { 'clip-path': `url(#${id}n)` }, v);
      for (const q of [g.pP, g.pN]) { rect(q, xM + 2, yB - R - 3, xFin - xM, 2 * R + 6, 'meca-plein-f'); q.f = el('path', { class: 'meca-plein-p meca-t2' }, q); q.h = el('path', { class: 'meca-filet' }, q); q.c = el('path', { class: 'meca-crete' }, q); }
      g.xFin = xFin;
      g.xG = xDeb - 24.4 * k;
      // chariot
      const y0 = yB + R;
      g.ch = el('g', {}, v);
      rect(g.ch, -44, y0 + 52, 88, yV - y0 - 82, 'meca-plein-b meca-t1', 6);
      rect(g.ch, -24, y0 + 44, 48, duo ? 84 : 46, 'meca-plein-c meca-t2', 4);
      if (yV - y0 > 150) mot(g.ch, 0, yV - 46, 'chariot', 'middle', 'meca-mot-encre');
      g.ou = el('g', {}, g.ch);
      el('path', { d: d([[0, 0], [9, 15.6], [9, 60], [-9, 60], [-9, 15.6]]), class: 'meca-plein-m meca-t2' }, g.ou);
      rect(g.ou, -22, 32, 44, 30, 'meca-plein-j meca-t2', 3);
      const dent = (s) => { const q = [[-34, 32 * s], [-34, 15 * s]]; for (let x = -34; x < 33; x += 4) q.push([x + 1, (Math.cos(((x + 1) / (4 * k)) * TAU) > 0 ? 12 : 17) * s]); q.push([34, 15 * s], [34, 32 * s]); return d(q); };
      g.n1 = el('path', { d: dent(-1), class: 'meca-plein-m meca-t2' }, g.ch); g.n2 = el('path', { d: dent(1), class: 'meca-plein-m meca-t2' }, g.ch);
      g.cp = cote(v, xDeb - 40, yB - R - 26, `pas ${nb(e.p, e.p % 1 ? 1 : 0)} mm`);
      const lp = e.p * k; // largeur réelle du pas, à l'échelle du dessin
      g.lp = el('path', { d: `M${f(-lp / 2)} 0V-12M${f(lp / 2)} 0V-12M${f(-lp / 2)} -7H${f(lp / 2)}`, class: 'meca-nu' }, v);
      if (duo) { mot(v, x1, yV + 74, 'vis-mère, pas 4 mm', 'end'); g.me = mot(v, 0, yV + 50, 'écrou', 'middle'); }
      else { mot(v, x1, yV + 74, 'vis-mère, pas 4 mm', 'end'); g.me = mot(v, 0, yV + 50, 'écrou', 'middle'); }
      dessine();
    }

    function filets(q, xt, prof) {
      const p = e.p * k, h = prof * 0.613 * p, hw = h * Math.tan(Math.PI / 6), n0 = Math.floor((g.xG - xt) / p) - 1, n1 = Math.ceil((g.xFin - xt) / p) + 1;
      if (!prof) { set(q.f, { d: '' }); set(q.h, { d: '' }); set(q.c, { d: '' }); q.setAttribute('visibility', 'hidden'); return; }
      q.setAttribute('visibility', 'visible');
      const haut = [], bas = []; let s = '', c = '';
      for (let i = n0; i <= n1; i++) {
        const xb = xt + i * p, xh = xb - p / 2;
        haut.push([xh - hw, yB - R], [xh, yB - R + h], [xh + hw, yB - R]);
        bas.push([xb - hw, yB + R], [xb, yB + R - h], [xb + hw, yB + R]);
        for (const [dx, r, cible] of [[0, R - h, 0], [-hw, R, 1], [hw, R, 1]]) {
          let t = '';
          for (let j = 0; j <= 8; j++) { const a = (j / 8) * Math.PI; t += (j ? 'L' : 'M') + f(xh + dx + (p * a) / TAU) + ' ' + f(yB - r * Math.cos(a)); }
          if (cible) c += t; else s += t;
        }
      }
      set(q.f, { d: d([...haut, ...bas.reverse()]) }); set(q.h, { d: s }); set(q.c, { d: c });
    }

    function dessine() {
      const zA = zBroche(e.p);
      lit(`${zA} / ${FIL.zB} = ${nb(zA / FIL.zB, 3)}`, `${nb(e.p, 1)} mm`,
        !e.embraye ? (e.attente ? 'attend le bon filet' : 'arrêté, écrou ouvert') : e.phase === 'passe' ? `passe ${e.passe + 1} sur 3` : e.phase === 'retour' ? 'revient, broche inversée' : "l'outil se dégage");
      if (!g || e.masque) return;
      const { A, I, B, p1, p2 } = roues;
      const tI = engrene(e.theta, zA, FIL.zI, p1), tB = engrene(tI, FIL.zI, FIL.zB, p2);
      for (const [r, t] of [[A, e.theta], [I, tI], [B, tB]]) set(r.g, { transform: `translate(${f(r.x)} ${f(r.y)}) rotate(${((t * 360) / TAU % 360).toFixed(3)})` });
      const xt = xDeb - e.s * k;
      // le filet tourne avec la pièce : il défile d'un pas par tour
      const xf = xDeb - avance(e.theta, e.p) * k;
      const plein = PROF[e.passe], avant = e.passe ? PROF[e.passe - 1] : 0;
      const coupe = e.phase === 'passe' ? xt : g.xG;
      const xCoupe = e.embraye ? coupe : e.phase === 'passe' ? xt : g.xG;
      set(g.cN, { x: f(xCoupe), width: f(g.xFin + 1 - xCoupe) }); set(g.cP, { x: f(g.xG), width: f(Math.max(0, xCoupe - g.xG)) });
      filets(g.pN, xf, e.phase === 'plonge' ? plein : plein); filets(g.pP, xf, avant);
      const P = FIL.P * k, dec = ((-avance(e.theta, e.p) * k) % P + P) % P;
      let s = '';
      for (let x = xDeb % P - 3 * P + dec; x < large + P; x += P) for (const o of [-P * 0.13, P * 0.13]) {
        for (let j = 0; j <= 8; j++) { const a = (j / 8) * Math.PI; s += (j ? 'L' : 'M') + f(x + o + (P * a) / TAU) + ' ' + f(yV - 17 * Math.cos(a)); }
      }
      set(g.vis, { d: s });
      const prof = plein * 0.613 * e.p * k;
      set(g.ch, { transform: `translate(${f(xt)} 0)` });
      set(g.ou, { transform: `translate(0 ${f(yB + R - prof + e.recul * (prof + 12))})` });
      const o = e.embraye ? 0 : 13;
      set(g.n1, { transform: `translate(0 ${f(yV - o)})` }); set(g.n2, { transform: `translate(0 ${f(yV + o)})` });
      set(g.me, { x: f(xt) });
      g.mors.forEach((r, i) => { const a = e.theta + (i * TAU) / 3; const y = -R * Math.cos(a); set(r, { y: f(yB + y - 8), height: 16, visibility: Math.sin(a) > -0.3 ? 'visible' : 'hidden' }); });
      g.cp.maj(xDeb - 34, yB - R - 34);
      set(g.lp, { transform: `translate(${f(xDeb - 34)} ${f(yB - R - 3)})` });
    }

    function tick(dt) {
      if (!e.marche) return;
      const w = TAU * 0.34;
      if (!e.embraye) {
        e.recul = Math.min(1, e.recul + dt * 5);
        const cyc = (retombe(e.p) / e.p) * TAU;
        const n0 = Math.floor((e.theta - e.thetaD) / cyc);
        e.theta += w * dt * (e.attente ? 2.5 : 1);
        const n1 = Math.floor((e.theta - e.thetaD) / cyc);
        if (e.attente && n1 > n0) { e.theta = e.thetaD; e.embraye = true; e.attente = false; bE.textContent = "Ouvrir l'écrou"; }
      } else if (e.phase === 'passe') {
        e.recul = Math.max(0, e.recul - dt * 5);
        if (!e.recul) e.theta += w * dt * (e.p < 1.6 ? 1.6 : 1);
        e.s = avance(e.theta, e.p);
        if (e.s >= FIL.course) { e.s = FIL.course; e.theta = (FIL.course / e.p) * TAU; e.phase = 'sort'; e.t = 0; }
      } else if (e.phase === 'sort') {
        e.t += dt; e.recul = Math.min(1, e.t * 4);
        if (e.t > (e.passe === 2 ? 1.6 : 0.4)) e.phase = 'retour';
      } else {
        e.theta = Math.max(0, e.theta - w * dt * (24 / e.p / 6)); e.s = avance(e.theta, e.p);
        if (!e.theta) { e.phase = 'passe'; e.passe = (e.passe + 1) % 3; }
      }
      dessine();
    }
    return { layout, tick, etat: e };
  },
};
