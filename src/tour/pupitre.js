// Pupitre : deux volants, cotes, marche et arrêt de broche, choix de la pièce.
import { PIECES, profil, L, PAS } from './profils.js';

const volant = (cle, nom) => `
  <div class="tour-volant">
    <div class="tour-roue" data-axe="${cle}" role="slider" tabindex="0" aria-label="Volant du ${nom}">
      <svg viewBox="-60 -60 120 120" aria-hidden="true">
        <g class="tour-tournant">
          <circle r="50" class="tour-jante"/>
          <path d="M0 0V-46M0 0L39.8 23M0 0L-39.8 23" class="tour-rayon"/>
          <circle r="13" class="tour-moyeu"/><circle r="4" class="tour-axe"/>
          <circle cy="-44" r="11" class="tour-poignee"/>
        </g>
      </svg>
    </div>
    <span>${nom[0].toUpperCase() + nom.slice(1)}</span>
  </div>`;

function silhouette(cle) {
  const r = profil(cle);
  let h = '', b = '';
  for (let i = 0; i < r.length; i += 3) {
    const x = (i * PAS).toFixed(1);
    h += `L${x} ${(-r[i]).toFixed(1)}`; b = `L${x} ${r[i].toFixed(1)}` + b;
  }
  return `<svg viewBox="-2 -32 ${L + 4} 64" aria-hidden="true"><path d="M0 0${h}${b}Z"/></svg>`;
}

export function creerPupitre(el, on) {
  el.className = 'tour-pupitre';
  el.innerHTML = `
    <div class="tour-ligne">
      <p class="tour-etat" aria-live="polite"></p>
      <dl>
        <div class="tour-fort"><dt>Diamètre</dt><dd><b data-c="d"></b> mm</dd></div>
        <div class="tour-fort"><dt>Broche</dt><dd><b data-c="n"></b> tr/min</dd></div>
        <div><dt>Coupe</dt><dd title="Vc = π × D × n / 1000"><b data-c="v"></b> m/min</dd></div>
        <div><dt>Position</dt><dd><b data-c="x"></b> mm</dd></div>
      </dl>
    </div>
    <button type="button" class="tour-principal"></button>
    <div class="tour-pieces" role="group" aria-label="Pièce à tourner">
      ${Object.entries(PIECES).map(([k, p]) => `<button type="button" data-piece="${k}">${silhouette(k)}<span>${p.nom}</span></button>`).join('')}
    </div>
    <div class="tour-pad" role="group" aria-label="Déplacer l'outil">
      <button type="button" data-t="ArrowUp">Avancer l’outil</button>
      <button type="button" data-t="ArrowDown">Reculer l’outil</button>
      <button type="button" data-t="ArrowLeft">Vers la gauche</button>
      <button type="button" data-t="ArrowRight">Vers la droite</button>
    </div>
    <div class="tour-volants">${volant('x', 'chariot')}${volant('z', 'transversal')}</div>
    <div class="tour-broche" role="group" aria-label="Broche">
      <button type="button" class="tour-rond tour-marche"><i></i><span>Marche</span></button>
      <button type="button" class="tour-rond tour-arret"><i></i><span>Arrêt</span></button>
    </div>
    <div class="tour-actions">
      <button type="button" data-a="neuf">Nouveau barreau</button>
      <button type="button" data-a="balai">Balayer les copeaux</button>
    </div>`;
  const q = (s) => el.querySelector(s);
  const c = Object.fromEntries([...el.querySelectorAll('[data-c]')].map((b) => [b.dataset.c, b]));
  const marche = q('.tour-marche'), arret = q('.tour-arret'), etat = q('.tour-etat');
  marche.onclick = () => on.broche(true);
  arret.onclick = () => on.broche(false);
  q('[data-a=neuf]').onclick = on.neuf;
  const principal = q('.tour-principal');
  principal.onclick = () => on.principal();
  // Boutons de déplacement : maintenus appuyés, l'outil avance ; au clavier, un appui fait un pas.
  for (const t of el.querySelectorAll('[data-t]')) {
    const lache = () => { on.tenir(t.dataset.t, false); t.classList.remove('tour-tenu'); };
    t.addEventListener('pointerdown', (e) => { if (e.button) return; t.setPointerCapture(e.pointerId); t.classList.add('tour-tenu'); on.tenir(t.dataset.t, true); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) t.addEventListener(n, lache);
    t.addEventListener('contextmenu', (e) => e.preventDefault());
    t.addEventListener('click', (e) => { if (e.detail === 0) on.pas(t.dataset.t); });
  }
  q('[data-a=balai]').onclick = on.balayer;
  const pieces = [...el.querySelectorAll('[data-piece]')];
  for (const b of pieces) b.onclick = () => on.piece(b.dataset.piece);

  const roues = {};
  for (const roue of el.querySelectorAll('.tour-roue')) {
    const axe = roue.dataset.axe, tournant = roue.querySelector('.tour-tournant');
    roues[axe] = { roue, tournant };
    let prec = null;
    const angle = (e) => { const b = roue.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
    roue.addEventListener('pointerdown', (e) => { roue.setPointerCapture(e.pointerId); prec = angle(e); on.saisie(); });
    roue.addEventListener('pointermove', (e) => {
      if (prec === null) return;
      const a = angle(e); let d = a - prec;
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      prec = a; on.volant(axe, d);
    });
    const fin = () => { prec = null; };
    roue.addEventListener('pointerup', fin); roue.addEventListener('pointercancel', fin); roue.addEventListener('lostpointercapture', fin);
    roue.addEventListener('keydown', (e) => {
      const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!s) return;
      e.preventDefault(); on.volant(axe, s * (e.shiftKey ? 0.5 : 0.12));
    });
  }

  const fr = (v, d = 1) => v.toFixed(d).replace('.', ',');
  const mettre = (n, t) => { if (n.textContent !== t) n.textContent = t; };
  let dernier = 0;
  return {
    maj(s, force) {
      roues.x.tournant.style.transform = `rotate(${s.volX}rad)`; roues.z.tournant.style.transform = `rotate(${s.volZ}rad)`;
      const t = performance.now();
      if (!force && t - dernier < 80) return;
      dernier = t;
      mettre(c.d, s.d === null ? '0,0' : fr(s.d)); mettre(c.x, fr(s.x)); mettre(c.n, String(Math.round(s.n))); mettre(c.v, fr(s.vc, 0));
      mettre(etat, s.etat);
      for (const [k, v, u] of [['x', s.x, 'X'], ['z', s.z, 'Rayon']]) {
        const r = roues[k].roue; r.setAttribute('aria-valuenow', v.toFixed(1)); r.setAttribute('aria-valuetext', `${u} ${fr(v)} mm`);
      }
      marche.setAttribute('aria-pressed', s.marche); arret.setAttribute('aria-pressed', !s.marche);
      for (const b of pieces) b.setAttribute('aria-pressed', s.demo && b.dataset.piece === s.piece);
      el.classList.toggle('tour-en-demo', s.demo);
      mettre(principal, s.demo ? 'Prendre les commandes' : 'Reprendre la démonstration');
    },
  };
}
