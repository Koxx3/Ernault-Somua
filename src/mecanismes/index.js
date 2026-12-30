import './style.css';
import filetage from './filetage.js';
import copiage from './copiage.js';
import tete from './tete.js';
import coupe from './coupe.js';
import banc from './banc.js';

const existe3d = (id) => Object.keys(import.meta.glob('./*3d.js')).includes(`./${id}3d.js`);
const PLANCHES = [filetage, copiage, tete, coupe, banc];

export function mount(hote) {
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  hote.classList.add('meca');
  hote.innerHTML = `<header class="meca-tete"><h2>Comment ça marche</h2>
    <p>Cinq planches à manipuler. Changez un réglage, le mécanisme suit avec les bons rapports.</p></header>
    <div class="meca-onglets" role="tablist" aria-label="Choisir une planche">${PLANCHES.map((p, i) =>
    `<button type="button" role="tab" id="meca-o-${p.id}" aria-controls="meca-p-${p.id}" style="--bande:var(${i < 4 ? '--b' + (i + 1) : '--minium'})"><b>${p.onglet}</b><span>${p.sous}</span></button>`).join('')}</div>
    ${PLANCHES.map((p) => `<div class="meca-planche" role="tabpanel" id="meca-p-${p.id}" aria-labelledby="meca-o-${p.id}" hidden>
      <div class="meca-dire"><h3>${p.titre}</h3>${p.texte}</div>
      <div class="meca-dessin"${p.garde ? ' data-garde' : ''}><div class="meca-volume"></div><svg xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${p.titre}, planche animée"></svg></div>
      <div class="meca-reglages"></div><div class="meca-lit"><p class="meca-note">${p.note}</p></div></div>`).join('')}`;
  const onglets = [...hote.querySelectorAll('[role=tab]')], pans = [...hote.querySelectorAll('[role=tabpanel]')];
  const vues = PLANCHES.map(() => null), larg = PLANCHES.map(() => 0);
  let actif = -1, visible = false, raf = 0, avant = 0;
  let promesse = null, hote3d = null, montree = -1;
  const dessins = pans.map((p) => p.querySelector('.meca-dessin'));

  function mesure() {
    const w = Math.floor(pans[actif].querySelector('.meca-dessin').clientWidth);
    if (montree === actif) hote3d.taille();
    if ((montree !== actif || PLANCHES[actif].garde) && w && w !== larg[actif]) { larg[actif] = w; vues[actif].layout(w); }
  }
  function monte(i) {
    const p = pans[i], regl = p.querySelector('.meca-reglages');
    regl.innerHTML = `<div class="meca-aide"><p>${PLANCHES[i].aide}</p><button type="button" class="meca-bouton">Revenir au début</button></div>`;
    p.querySelector('.meca-lecture')?.remove();
    regl.querySelector('button').addEventListener('click', () => { monte(i); larg[i] = 0; mesure(); if (montree === i) hote3d.recadre(); regl.querySelector('button').focus(); });
    vues[i] = PLANCHES[i].create({ svg: p.querySelector('svg'), reglages: regl, lectures: p.querySelector('.meca-lit'), reduit });
    vues[i].etat.masque = montree === i && !PLANCHES[i].garde;
  }
  /* La 3D remplace le SVG dès qu'elle est prête ; sans WebGL, le SVG reste. */
  async function volume(i) {
    if (!existe3d(PLANCHES[i].id) || dessins[i].dataset.etat === 'plat') return;
    dessins[i].dataset.etat ||= 'attente';
    try {
      hote3d = await (promesse ||= import('./scene.js').then((m) => m.creerHote({ reduit })));
      if (actif !== i) return;
      await hote3d.montre(PLANCHES[i].id, dessins[i].querySelector('.meca-volume'), PLANCHES[i].titre);
      if (actif !== i) return volume(actif);
      montree = i; dessins[i].dataset.etat = 'volume'; vues[i].etat.masque = !PLANCHES[i].garde;
      hote3d.taille(); if (!hote.meca?.fige) hote3d.image(0, vues[i].etat);
    } catch (e) {
      console.warn('planche en 3D indisponible, dessin conservé', e);
      dessins[i].dataset.etat = 'plat';
      if (actif === i) { larg[i] = 0; mesure(); }
    }
  }
  function ouvre(i, focus) {
    if (i !== actif) {
      actif = i;
      onglets.forEach((o, j) => { o.setAttribute('aria-selected', j === i); o.tabIndex = j === i ? 0 : -1; pans[j].hidden = j !== i; });
      if (!vues[i]) monte(i);
      montree = -1; mesure(); if (pres) volume(i);
    }
    if (focus) onglets[i].focus();
  }
  function boucle(t) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (t - avant) / 1000); avant = t;
    if (dt > 0) vues[actif].tick(dt);
    if (montree === actif && !hote.meca?.fige) hote3d.image(dt, vues[actif].etat);
    raf = requestAnimationFrame(boucle);
  }
  const relance = () => { if (!raf && visible && !document.hidden) { avant = performance.now(); raf = requestAnimationFrame(boucle); } };

  onglets.forEach((o, i) => {
    o.addEventListener('click', () => ouvre(i));
    o.addEventListener('keydown', (e) => {
      const n = PLANCHES.length, j = { ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i + n - 1) % n, ArrowUp: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault(); ouvre(j, true);
    });
  });
  const zone = hote.querySelectorAll('.meca-dessin');
  let pres = false;
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); pres = true; volume(actif); } }, { rootMargin: '900px' }).observe(hote);
  for (const n of ['input', 'change', 'click', 'keydown']) hote.addEventListener(n, () => hote3d?.salir());
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.target === zone[actif]) visible = e.isIntersecting; relance(); });
  const ro = new ResizeObserver(() => mesure());
  ouvre(0);
  zone.forEach((q) => { io.observe(q); ro.observe(q); });
  document.addEventListener('visibilitychange', relance);
  if (import.meta.env?.DEV) hote.meca = { ouvre, vues, get hote3d() { return hote3d; }, get montree() { return montree; } };
}
