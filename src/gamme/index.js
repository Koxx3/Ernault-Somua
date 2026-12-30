import './style.css';
import { ribbon } from '../bandes.js';
import { machines, kinds } from './machines.js';
import { elevation } from './dessin.js';

const link = ([label, url]) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`;

const item = (m) => `<li class="gam-poste" data-id="${m.id}" style="--w:${m.box[1] / 1000};--h:${m.box[2] / 1000}">
  <button type="button" class="gam-machine" data-ton="${m.tone}" aria-pressed="false">
    <span class="gam-dessin">${elevation(m.id, ...m.box)}</span>
    <span class="gam-nom">${m.name}</span>
    <span class="gam-type">${m.type}${m.approx ? ', échelle approchée' : ''}</span>
  </button></li>`;

const card = (m) => `
  <div class="gam-texte"><h3>${m.name}</h3><p class="gam-quand">${m.when}</p><p>${m.text}</p>${m.note ? `<p class="gam-note">${m.note}</p>` : ''}
    <p class="gam-sources">${m.sources.length > 1 ? 'Sources' : 'Source'} : ${m.sources.map(link).join(', ')}</p></div>
  ${m.facts.length ? `<dl class="gam-cotes">${m.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
  ${m.photo ? `<figure class="gam-photo"><img src="${import.meta.env.BASE_URL}photos/${m.photo.file}" width="${m.photo.w}" height="${m.photo.h}" alt="${m.photo.alt}" loading="lazy"><figcaption>Photo : <a href="${m.photo.url}" target="_blank" rel="noopener">${m.photo.credit}</a></figcaption></figure>` : ''}`;

export function mount(el) {
  el.classList.add('gam');
  el.innerHTML = `
    <div class="gam-tete">
      <h2>La gamme, à la même échelle</h2>
      <div class="gam-pas"><button type="button" data-pas="-1">Machine précédente</button><button type="button" data-pas="1">Machine suivante</button></div>
      <p>Dix machines posées sur le même sol. Cliquez sur une machine pour lire sa fiche.</p>
      <div class="gam-filtre" role="group" aria-label="Filtrer les machines">${kinds.map(([k, t], i) => `<button type="button" data-kind="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
    </div>
    <div class="gam-frise" role="region" aria-label="Frise des machines, défilement horizontal">
      <div class="gam-piste">
        <div class="gam-ruban" aria-hidden="true"></div>
        <ul class="gam-ligne">
          <li class="gam-homme" style="--w:.42;--h:1.76">${elevation('human', -210, 420, 1760)}<span class="gam-type">1,75 m</span></li>
          ${machines.map(item).join('')}
        </ul>
        <div class="gam-regle" aria-hidden="true"></div>
      </div>
    </div>
    <article class="gam-fiche" aria-live="polite"></article>`;

  const $ = (s) => el.querySelector(s);
  const frieze = $('.gam-frise');
  const track = $('.gam-piste');
  const posts = [...el.querySelectorAll('.gam-poste')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 'hn200';

  const visible = () => posts.filter((p) => !p.hidden);

  function select(id, { scroll = true, focus = false } = {}) {
    current = id;
    posts.forEach((p) => p.firstElementChild.setAttribute('aria-pressed', p.dataset.id === id));
    $('.gam-fiche').innerHTML = card(machines.find((m) => m.id === id));
    const list = visible();
    const k = list.findIndex((p) => p.dataset.id === id);
    $('[data-pas="-1"]').disabled = k <= 0;
    const last = k >= list.length - 1;
    $('[data-pas="1"]').textContent = last ? 'Revenir au début' : 'Machine suivante';
    const post = list[k];
    if (!post) return;
    if (focus) post.firstElementChild.focus({ preventScroll: true });
    if (scroll) frieze.scrollTo({ left: post.offsetLeft + post.offsetWidth / 2 - frieze.clientWidth / 2, behavior: scroll === 'now' || calm.matches ? 'instant' : 'smooth' });
  }

  function step(d, focus) {
    const list = visible();
    const k = list.findIndex((p) => p.dataset.id === current) + d;
    const next = list[!focus && k === list.length ? 0 : k];
    if (next) select(next.dataset.id, { focus });
  }

  /* Règle au sol et ruban : redessinés quand la longueur de la piste ou l'échelle changent. */
  function dress() {
    const pm = $('.gam-homme').getBoundingClientRect().width / 0.42;
    const len = track.clientWidth;
    if (!pm || !len) return;
    const start = parseFloat(getComputedStyle($('.gam-ligne')).paddingLeft);
    const metres = Math.floor((len - start) / pm - 0.4);
    $('.gam-regle').innerHTML = Array.from({ length: metres + 1 }, (_, i) => `<span style="left:${start + i * pm}px">${i ? `${i} m` : '0'}</span>`).join('');
    $('.gam-regle').style.setProperty('--x0', `${start}px`);
    const mm = 1000 / pm;
    const W = len * mm;
    const H = 2400;
    const hi = H - 1950;
    const lo = H - 640;
    const x = (id) => { const p = posts.find((q) => q.dataset.id === id); return p.hidden ? 0 : p.offsetLeft * mm; };
    const pts = [[-600, hi]];
    for (const [a, b] of [['hn200', 'fh1'], ['c435', 'z1c'], ['z3cl', 'cnhes']]) {
      const u = x(a);
      const v = x(b);
      if (u && v && v - u > 1800) pts.push([u - 150, hi], [u - 150, lo], [v - 200, lo], [v - 200, hi]);
    }
    pts.push([W + 600, hi]);
    $('.gam-ruban').innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${len}" height="${H / mm}">${ribbon(pts, { r: 480, w: 78, gap: 20 })}</svg>`;
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('gam-machine')) select(b.parentElement.dataset.id);
    else if (b.dataset.pas) step(+b.dataset.pas);
    else if (b.dataset.kind) {
      el.querySelectorAll('[data-kind]').forEach((o) => o.setAttribute('aria-pressed', o === b));
      posts.forEach((p) => { p.hidden = b.dataset.kind !== 'tout' && machines.find((m) => m.id === p.dataset.id).kind !== b.dataset.kind; });
      dress();
      const list = visible();
      select(list.some((p) => p.dataset.id === current) ? current : list[0].dataset.id);
    }
  });
  frieze.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    step(d, true);
  });

  new ResizeObserver(dress).observe(track);
  dress();
  select(current, { scroll: innerWidth < 860 && 'now' });
}
