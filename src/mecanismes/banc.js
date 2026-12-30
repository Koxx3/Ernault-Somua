import { el, set, d, f, rect, mot, cote, nb, curseur, lecture } from './svg.js';

export const M = { console: 400, tete: 260 }; // kg, exemples
export const levee = (piece) => ({ banc: M.tete, console: M.console + piece });

export default {
  id: 'banc', onglet: 'Porter', sous: 'banc fixe ou console',
  titre: 'Banc fixe ou console',
  texte: `<p>Sur une fraiseuse à console, la table monte vers l'outil. La vis soulève tout : la console, la table et la pièce.
    Plus la pièce est lourde, plus l'effort grandit, et plus la console, tenue d'un seul côté, tend à fléchir.</p>
    <p>La Z1C prend le parti inverse. Son banc repose au sol, la table reste à la même hauteur et c'est la tête qui descend le
    long de la colonne. La vis porte toujours le même poids, avec ou sans pièce. L'opérateur garde aussi sa pièce à hauteur
    constante pour la brider et la mesurer.</p>`,
  aide: 'Alourdissez la pièce, puis rapprochez l\'outil sur les deux machines.',
  note: 'Masses données en exemple. La machine à console est une forme simplifiée. La flexion de la console est très exagérée.',
  create({ svg, reglages, lectures }) {
    const e = { h: 45, m: 250 };
    const cH = curseur(reglages, "Rapprocher l'outil de la pièce", { min: 0, max: 100, pas: 1, saut: 10, val: e.h }, (v) => { e.h = v; dessine(); });
    const cM = curseur(reglages, 'Masse de la pièce', { min: 20, max: 500, pas: 10, saut: 40, val: e.m }, (v) => { e.m = v; dessine(); });
    const lit = lecture(lectures, ['Banc fixe, la vis porte', 'Console, la vis porte']);
    let g, z, C;
    function machine(x, y, t, titre) {
      const q = el('g', { transform: `translate(${f(x)} ${f(y)}) scale(${f(z)})` }, svg), o = { q };
      rect(q, 0, 400, 300, 12, 'meca-plein-t');
      if (t) { // banc fixe
        rect(q, 20, 96, 74, 304, 'meca-plein-b', 8); rect(q, 60, 268, 220, 132, 'meca-plein-b', 8);
        rect(q, 92, 110, 8, 150, 'meca-plein-a');
        o.tete = el('g', {}, q);
        rect(o.tete, 88, 0, 40, 62, 'meca-plein-o', 6); rect(o.tete, 118, -4, 88, 58, 'meca-plein-j', 26); rect(o.tete, 150, 50, 36, 18, 'meca-plein-p', 3); rect(o.tete, 158, 68, 20, 34, 'meca-plein-m', 2);
        o.tab = el('g', {}, q);
        rect(o.tab, 88, 246, 200, 24, 'meca-plein-c', 4);
      } else {
        rect(q, 20, 30, 84, 370, 'meca-plein-b', 8); rect(q, 20, 30, 192, 62, 'meca-plein-b', 20); rect(q, 20, 372, 270, 28, 'meca-plein-b', 6);
        rect(q, 102, 150, 8, 210, 'meca-plein-a');
        rect(q, 150, 88, 36, 18, 'meca-plein-p', 3); rect(q, 158, 106, 20, 34, 'meca-plein-m', 2);
        o.vis = rect(q, 186, 320, 14, 60, 'meca-plein-a');
        o.tab = el('g', {}, q);
        el('path', { d: 'M106 270H270V296L186 326H106Z', class: 'meca-plein-o' }, o.tab);
        rect(o.tab, 88, 246, 200, 24, 'meca-plein-c', 4);
      }
      o.piece = rect(o.tab, 0, 0, 10, 10, 'meca-plein-p', 3);
      o.fl = el('path', { class: 'meca-plein-m' }, q);
      mot(svg, x, y - 14, titre, 'start', 'meca-titre-vue');
      return o;
    }
    function layout(w) {
      svg.replaceChildren();
      const duo = w >= 640; z = duo ? Math.min(1.25, (w - 40) / 620) : Math.min(0.95, w / 320);
      const H = duo ? 420 * z + 90 : 2 * (420 * z + 84);
      set(svg, { viewBox: `0 0 ${f(w)} ${f(H)}`, height: f(H) });
      g = { a: machine(duo ? 0 : (w - 300 * z) / 2, 40, true, 'Banc fixe'), b: machine(duo ? w - 300 * z : (w - 300 * z) / 2, duo ? 40 : 40 + 420 * z + 84, false, 'Console') };
      C = [cote(svg, 0, 0, '000 kg'), cote(svg, 0, 0, '000 kg')];
      const bas = 40 + 420 * z + 18;
      C[0].x = (duo ? 0 : (w - 300 * z) / 2) + 150 * z; C[1].x = (duo ? w - 300 * z : (w - 300 * z) / 2) + 150 * z; C[0].y = bas; C[1].y = duo ? bas : bas + 420 * z + 84;
      dessine();
    }
    function fleche(p, x, y, sens, l) { set(p, { d: d([[x, y], [x + 13, y - 16 * sens], [x + 5, y - 16 * sens], [x + 5, y - (16 + l) * sens], [x - 5, y - (16 + l) * sens], [x - 5, y - 16 * sens], [x - 13, y - 16 * sens]]) }); }
    function dessine() {
      const v = levee(e.m);
      cH.maj(e.h, e.h === 100 ? 'au contact' : `${nb(e.h)} %`); cM.maj(e.m, nb(e.m) + ' kg');
      lit(`${nb(v.banc)} kg, toujours`, `${nb(v.console)} kg`);
      if (!g || e.masque) return;
      const t = e.h / 100, L = 52 + 24 * Math.cbrt(e.m / 20), hp = 18 + 9 * Math.cbrt(e.m / 20), jeu = 56;
      for (const o of [g.a, g.b]) set(o.piece, { x: f(168 - L / 2), y: f(246 - hp), width: f(L), height: f(hp) });
      const haut = 246 - hp - 102; // tête au contact
      set(g.a.tete, { transform: `translate(0 ${f(haut - jeu * (1 - t))})` });
      const y = 140 - (246 - hp) + jeu * (1 - t), fl = (e.m / 500) * 3.2;
      set(g.b.tab, { transform: `translate(0 ${f(y)}) rotate(${f(fl)} 106 270)` });
      set(g.b.vis, { y: f(318 + y), height: f(Math.max(0, 374 - 318 - y)) });
      fleche(g.a.fl, 232, haut - jeu * (1 - t) + 66, 1, v.banc / 14); fleche(g.b.fl, 232, 300 + y + 24, -1, v.console / 14);
      C[0].maj(C[0].x, C[0].y, `${nb(v.banc)} kg sur la vis`); C[1].maj(C[1].x, C[1].y, `${nb(v.console)} kg sur la vis`);
    }
    dessine();
    return { layout, tick() {}, etat: e };
  },
};
