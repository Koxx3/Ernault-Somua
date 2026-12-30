import './style.css';
import { PLATE } from './train.js';
import { draw } from './dessin.js';

const RANGES = [
  ['V', 'Prise directe'],
  ['H', 'Harnais 1/4'],
  ['h', 'Harnais 1/16'],
];
const ALL = ['h', 'H', 'V'].flatMap((g) => PLATE[g].map((v, c) => [g, c]));
const HOME = ['H', 3];
const TOLD = {
  V: 'Prise directe, dite volée : le clabot lie la broche à la poulie. Le harnais tourne à vide.',
  H: 'Premier harnais : 41 dents sur 112, puis 43 sur 63. La broche tourne quatre fois moins vite que la poulie.',
  h: 'Second harnais : 41 dents sur 112, puis 14 sur 82. La broche tourne seize fois moins vite que la poulie.',
};
const GATE = { h: -52, H: 52, V: 142 };
const STEP = 60;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function mount(el) {
  el.classList.add('boi');
  el.innerHTML = `
    <div class="boi-texte">
      <h2>Deux harnais au lieu d'un</h2>
      <p>Le harnais est un train de pignons qui ralentit la broche et lui donne du couple. La poupée des tours Cholet 435, 550 et 660 en a deux : l'un divise la vitesse par 4, l'autre par 16. Avec les six rapports logés dans le socle, la broche a dix-huit vitesses.</p>
      <p class="boi-vitesse"><b></b><span></span></p>
      <div class="boi-pas"><button type="button" data-pas="-1">Vitesse précédente</button><button type="button" data-pas="1">Vitesse suivante</button></div>
      <p class="boi-etat" role="status"></p>
    </div>
    <div class="boi-vue"><div class="boi-dessin"></div><div class="boi-scene"></div>
      <div class="boi-oeil" hidden><span><button type="button" data-v="g">Tourner à gauche</button><button type="button" data-v="d">Tourner à droite</button><button type="button" data-v="p">Plus près</button><button type="button" data-v="l">Plus loin</button></span><span><button type="button" data-huile>Masquer l'huile</button><button type="button" data-schema>Voir le schéma</button></span></div>
      <p class="boi-huile" hidden>Dans le socle, les roues basses trempent dans l'huile et la projettent. Dans la poupée, une pompe la remonte et la laisse couler sur les pignons.</p></div>
    <div class="boi-commandes">
      <table class="boi-table"><caption>Choisissez un chemin, ou une vitesse en tours par minute</caption><tbody>
        ${RANGES.map(([g, n]) => `<tr><th scope="row"><button type="button" data-g="${g}">${n}</button></th>${PLATE[g].map((v, i) => `<td><button type="button" data-g="${g}" data-c="${i}">${v}</button></td>`).join('')}</tr>`).join('')}
      </tbody></table>
      <div class="boi-main" role="group" aria-labelledby="boi-main-t"><p id="boi-main-t"><b>Faire la manœuvre soi-même</b><button type="button" data-debut>Revenir au début</button></p>
      <div class="boi-selecteur">
        <div class="boi-cadran" role="slider" tabindex="0" aria-label="Sélecteur des six rapports" aria-valuemin="1" aria-valuemax="6">
          <svg viewBox="-104 -104 208 208" aria-hidden="true"><circle class="boi-plaque" r="66"/><g class="boi-chiffres"></g>
            <path class="boi-repere" d="M-7 80L7 80L0 67Z"/>
            <g class="boi-levier"><path class="boi-tige9" d="M0 -64V-74"/><path class="boi-poignee" d="M0 -76V-97"/><circle class="boi-moyeu" r="22"/></g></svg>
        </div>
        <div class="boi-gestes"><b>Sélecteur du socle</b>
          <button type="button" data-tirer aria-pressed="false">Tirer le levier</button>
          <span><button type="button" data-tour="-1" aria-label="Tourner le levier d'un cran à gauche">Un cran à gauche</button><button type="button" data-tour="1" aria-label="Tourner le levier d'un cran à droite">Un cran à droite</button></span></div>
      </div>
      <fieldset class="boi-gamme"><legend>Levier volée-harnais</legend>
        <svg viewBox="-66 -66 132 132" aria-hidden="true"><circle class="boi-plaque" r="44"/><circle class="boi-trou" r="13"/>
          <text x="-24" y="-11">h</text><text x="24" y="-11">H</text><text x="19" y="32">V</text>
          <g class="boi-levier7"><path class="boi-tige9" d="M0 -43V-50"/><path class="boi-poignee" d="M0 -51V-65"/></g></svg>
        <div>${['h', 'H', 'V'].map((g) => `<label><input type="radio" name="boi-g" value="${g}" aria-label="${RANGES.find((r) => r[0] === g)[1]}"><span>${g}</span></label>`).join('')}</div>
      </fieldset>
      <button type="button" class="boi-pedale"><i></i><span></span></button>
      </div>
    </div>
    <p class="boi-note">Vitesses, manœuvre et nombres de dents d'après la <a href="http://www.aab-cholet.fr/images/documentation/machines/HES500/Ernault-somua-Cholet-350-435-550-660--Notice-de-rglages-et-dentretien.pdf">notice du constructeur</a>, conservée par les anciens de l'usine de Cholet. Tracé simplifié, mouvement ralenti 60 fois.</p>`;

  const $ = (s) => el.querySelector(s);
  const view = draw($('.boi-dessin'));
  let solid = null, flat = true;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dial = $('.boi-cadran'), ring = $('.boi-chiffres'), lever = $('.boi-levier'), say = $('.boi-etat'), pull = $('[data-tirer]'), pedal = $('.boi-pedale');
  const st = { on: true, range: 'H', cam: 180, lever: 0, pulled: false, speed: 1 };
  const col = () => (((Math.round(st.cam / STEP) % 6) + 6) % 6);
  let token = 0, visible = false;

  const HINT = 'Appuyez sur « Vitesse suivante » et regardez les pignons se déplacer.';
  const tell = (s, warn) => { say.textContent = s; say.classList.toggle('boi-alerte', !!warn); };

  /* Bande son : l'état de la machine est annoncé, aucun son n'est joué ici. Rien avant le premier geste. */
  let heard = null;
  function emit(clac) {
    const broche = st.on && visible ? PLATE[st.range][col()] : 0;
    if (broche === heard && !clac) return;
    heard = broche;
    window.dispatchEvent(new CustomEvent('machine', { detail: { source: 'boite', broche, effort: 0, ...(clac && { clac: true }) } }));
  }

  let aim = null;
  const aimed = () => { const [g, c] = aim || [st.range, col()]; return ALL.findIndex((a) => a[0] === g && a[1] === c); };

  function paint() {
    const c = col(), v = PLATE[st.range][c];
    ring.innerHTML = PLATE[st.range].map((n, i) => {
      const a = ((st.cam - i * STEP + 180) * Math.PI) / 180;
      return `<text x="${(47 * Math.sin(a)).toFixed(1)}" y="${(-47 * Math.cos(a) + 5.5).toFixed(1)}"${i === c ? ' class="boi-la"' : ''}>${n}</text>`;
    }).join('');
    lever.setAttribute('transform', `rotate(${st.lever})${st.pulled ? ' translate(0 -8)' : ''}`);
    dial.classList.toggle('boi-tire', st.pulled);
    dial.setAttribute('aria-valuenow', c + 1);
    dial.setAttribute('aria-valuetext', `rapport ${c + 1}, ${v} tours par minute${st.pulled ? ', levier tiré' : ''}`);
    pull.textContent = st.pulled ? 'Repousser le levier' : 'Tirer le levier';
    pull.setAttribute('aria-pressed', st.pulled);
    $('.boi-levier7').style.transform = `rotate(${GATE[st.range]}deg)`;
    el.querySelector(`input[value="${st.range}"]`).checked = true;
    for (const b of el.querySelectorAll('.boi-table button')) b.setAttribute('aria-pressed', b.dataset.g === st.range && (!b.dataset.c || +b.dataset.c === c));
    for (const b of el.querySelectorAll('[data-pas]')) b.disabled = !ALL[aimed() + +b.dataset.pas];
    $('.boi-vitesse b').textContent = v;
    $('.boi-vitesse span').textContent = st.on ? 'tr/min à la broche' : 'tr/min choisis, broche arrêtée';
    pedal.classList.toggle('boi-stop', st.on);
    pedal.querySelector('span').textContent = st.on ? 'Pédale de frein' : 'Mettre en marche';
    view.select(st.range, c);
    solid?.select(st.range, c);
    wake();
  }
  function refuse(node) {
    tell('Pas broche tournante. Les pignons baladeurs n\'ont pas de synchronisation : leurs dents se heurteraient. Appuyez sur la pédale de frein, puis manœuvrez.', true);
    for (const n of [node, pedal]) { n.classList.remove('boi-refus'); void n.getBoundingClientRect(); n.classList.add('boi-refus'); }
    paint();
    return false;
  }
  const free = (node) => { stop(); return !st.on || refuse(node); };
  const stop = () => { token++; aim = null; };
  function run(on) {
    st.on = on;
    if (on && st.pulled) st.pulled = false, st.lever = Math.round(st.lever / STEP) * STEP;
    tell(on ? TOLD[st.range] : 'Broche arrêtée. Tournez le sélecteur ou basculez le levier volée-harnais.');
    paint(); emit();
  }
  function turned() {
    const l = ((st.lever % 360) + 360) % 360;
    if (st.pulled) tell('Le levier tourne à vide : la vitesse choisie ne bouge pas. Repoussez-le quand il est à portée de main.');
    else if (l > 100 && l < 260) tell('Le levier pointe vers le bas. Tirez-le vers vous et ramenez-le en haut : la vitesse ne changera pas.');
    else tell('Si les dents se présentent mal, on tourne un peu la broche à la main. Remettez en marche.');
  }
  function turn(n) {
    if (!st.pulled && !free(dial)) return;
    st.lever += n * STEP;
    if (!st.pulled) st.cam += n * STEP;
    turned(); paint(); emit(true);
  }
  function toggle() {
    stop();
    st.pulled = !st.pulled;
    if (!st.pulled) st.lever = Math.round(st.lever / STEP) * STEP;
    tell(st.pulled ? 'Levier tiré : il n\'agit plus sur la boîte. Vous pouvez le ramener à portée de main.' : 'Levier repoussé : il entraîne de nouveau la boîte.');
    paint(); emit(true);
  }
  function shift(g) {
    if (!free($('.boi-gamme'))) return;
    st.range = g;
    tell(TOLD[g] + ' Remettez en marche.');
    paint(); emit(true);
  }
  /* La manœuvre complète, faite à la place du visiteur ; un autre geste l'interrompt. */
  async function pick(g, c, straight) {
    if (g === st.range && c === col() && st.on && !aim && !straight) return;
    const id = ++token, gone = async (ms) => { await wait(calm.matches ? 0 : ms); return id !== token; };
    aim = [g, c];
    st.pulled = false; st.lever = straight ? 0 : Math.round(st.lever / STEP) * STEP; st.cam = Math.round(st.cam / STEP) * STEP;
    if (st.on) run(false);
    paint();
    tell('Pédale de frein : on attend l\'arrêt complet de la broche.');
    if (await gone(1100)) return;
    let n = c - col();
    if (Math.abs(n) > 3) n -= Math.sign(n) * 6;
    if (n) tell('Sélecteur du socle : les baladeurs changent de place.');
    for (; n; n -= Math.sign(n)) { st.cam += Math.sign(n) * STEP; if (!straight) st.lever += Math.sign(n) * STEP; paint(); emit(true); if (await gone(750)) return; }
    if (g !== st.range) { st.range = g; tell('Levier volée-harnais : on change de chemin dans la poupée.'); paint(); emit(true); if (await gone(1100)) return; }
    aim = null;
    run(true);
  }

  pull.addEventListener('click', toggle);
  el.querySelectorAll('[data-tour]').forEach((b) => b.addEventListener('click', () => turn(+b.dataset.tour)));
  pedal.addEventListener('click', () => { stop(); run(!st.on); });
  $('.boi-gamme').addEventListener('change', (e) => shift(e.target.value));
  $('.boi-gamme svg').addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect(), a = (Math.atan2(e.clientX - r.x - r.width / 2, r.y + r.height / 2 - e.clientY) * 180) / Math.PI;
    shift(Object.keys(GATE).sort((p, q) => Math.abs(GATE[p] - a) - Math.abs(GATE[q] - a))[0]);
  });
  $('.boi-table').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(b.dataset.g, b.dataset.c ? +b.dataset.c : aim ? aim[1] : col()); });
  $('.boi-pas').addEventListener('click', (e) => { const b = e.target.closest('button'), to = b && ALL[aimed() + +b.dataset.pas]; if (to) pick(...to); });
  $('[data-debut]').addEventListener('click', () => { solid?.move.reset(); pick(...HOME, true); });
  dial.addEventListener('keydown', (e) => {
    const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (n) turn(n); else if (e.key === ' ' || e.key === 'Enter') toggle(); else return;
    e.preventDefault();
  });

  /* Glisser le levier autour du moyeu. */
  let grab = null;
  const angle = (e) => { const r = dial.getBoundingClientRect(); return (Math.atan2(e.clientX - r.x - r.width / 2, r.y + r.height / 2 - e.clientY) * 180) / Math.PI; };
  dial.addEventListener('pointerdown', (e) => { grab = angle(e); dial.setPointerCapture(e.pointerId); });
  dial.addEventListener('pointermove', (e) => {
    if (grab === null) return;
    const a = angle(e), d = ((a - grab + 540) % 360) - 180;
    if (!st.pulled && st.on) { if (Math.abs(d) > 6) { grab = null; free(dial); } return; }
    const c = Math.round(st.lever / STEP);
    stop(); grab = a; st.lever += d; if (!st.pulled) st.cam += d;
    paint(); if (Math.round(st.lever / STEP) !== c) emit(true);
  });
  const drop = () => { if (grab === null) return; grab = null; const l = st.lever; st.lever = Math.round(l / STEP) * STEP; st.cam = Math.round(st.cam / STEP) * STEP; if (!st.on || st.pulled) turned(); paint(); };
  dial.addEventListener('pointerup', drop);
  dial.addEventListener('pointercancel', drop);

  /* Boucle : seulement si visible, arrêtée quand rien ne bouge. */
  let raf = 0, last = 0;
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    const goal = st.on ? 1 : 0;
    st.speed += Math.sign(goal - st.speed) * Math.min(Math.abs(goal - st.speed), dt * (goal ? 1.2 : 2.4));
    const moving = (flat ? view : solid).frame(calm.matches ? 0 : dt, calm.matches ? +st.on : st.speed, calm.matches);
    if (visible && !calm.matches && (moving || st.on || st.speed > 0)) raf = requestAnimationFrame(tick);
  }
  function wake() { if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  /* La 3D remplace le schéma dès qu'elle est prête ; le schéma reste à un bouton. Sans WebGL, le schéma suffit. */
  let oiled = true;
  const eye = $('.boi-oeil'), swap = $('[data-schema]');
  function show(schema) {
    flat = schema;
    el.classList.toggle('boi-en3d', !flat);
    eye.firstElementChild.hidden = $('[data-huile]').hidden = $('.boi-huile').hidden = flat;
    swap.textContent = flat ? 'Voir la machine en 3D' : 'Voir le schéma';
    if (!flat) solid.resize();
    (flat ? view : solid).frame(0, st.speed, true);
    wake();
  }
  async function load() {
    try {
      const s = await (await import('./scene3d.js')).scene3d($('.boi-scene'));
      s.select(st.range, col());
      solid = s;
      el.boite3d = s;
      eye.hidden = false;
      show(false);
      for (const ms of [500, 1500, 4000]) setTimeout(() => flat || s.frame(0, st.speed, calm.matches), ms);      // textures du sol arrivées après coup
      new ResizeObserver(() => { if (flat) return; s.resize(); s.frame(0, st.speed, calm.matches); }).observe($('.boi-scene'));
      let from = null;
      s.canvas.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; s.canvas.setPointerCapture(e.pointerId); });
      s.canvas.addEventListener('pointermove', (e) => { if (!from) return; s.move.turn((from[0] - e.clientX) * 0.006); if (e.pointerType === 'mouse') s.move.tilt((e.clientY - from[1]) * 0.004); from = [e.clientX, e.clientY]; wake(); });
      for (const n of ['pointerup', 'pointercancel']) s.canvas.addEventListener(n, () => { from = null; });
    } catch (e) { console.warn('boîte en 3D indisponible, schéma conservé', e); }
  }
  eye.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b === swap) return show(!flat);
    if ('huile' in b.dataset) { oiled = !oiled; solid.oil(oiled); b.textContent = oiled ? 'Masquer l\'huile' : 'Montrer l\'huile'; return wake(); }
    ({ g: () => solid.move.turn(-0.35), d: () => solid.move.turn(0.35), p: () => solid.move.zoom(0.8), l: () => solid.move.zoom(1.25) })[b.dataset.v]();
    wake();
  });
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); load(); } }, { rootMargin: '900px' });
  near.observe(el);

  view.select(st.range, col());
  view.frame(0, 0, true);
  tell(HINT);
  paint();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (heard !== null) emit(); if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0; } }).observe($('.boi-vue'));
  calm.addEventListener('change', wake);
}
