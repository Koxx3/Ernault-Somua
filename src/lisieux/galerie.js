/* « L'usine de plus près » : une grande photo à la fois, agrandie en plein écran au clic. */
import { GALLERY } from './donnees.js';

const link = ([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const url = (g) => `${import.meta.env.BASE_URL}lisieux/${g.file}`;
const steps = '<button type="button" data-p="-1">Photo précédente</button><button type="button" data-p="1">Photo suivante</button>';

export function mountGallery(el) {
  el.innerHTML = `
    <h3>L'usine de plus près</h3>
    <button type="button" class="lis-ouvrir"><img alt="" loading="lazy" decoding="async"><span>Agrandir la photo</span></button>
    <div class="lis-fiche">
      <div class="lis-choix lis-pas">${steps}</div>
      <div aria-live="polite"><p class="lis-rang"></p><h4></h4><p class="lis-texte"></p><p class="lis-lieu"></p><p class="lis-source"></p></div>
    </div>
    <p class="lis-dedans">Nous n'avons trouvé aucune photo libre de l'intérieur des ateliers. Les pistes à suivre sont la Société historique de Lisieux, son fonds Sturler (vue générale de l'usine, février 1966) et les archives photos de L'Éveil.</p>
    <dialog class="lis-grand" aria-label="Photo agrandie"><div class="lis-cadre" tabindex="0" aria-label="Photo"><img alt=""></div><p></p><div class="lis-choix">${steps}<button type="button" data-f>Fermer</button></div></dialog>`;
  const $ = (q) => el.querySelector(q), big = $('.lis-grand');
  let now = 0;
  function show(i) {
    now = (i + GALLERY.length) % GALLERY.length;
    const g = GALLERY[now], alt = `${g.title}, ${g.date}`;
    $('.lis-ouvrir img').src = url(g); $('.lis-ouvrir img').alt = alt;
    $('.lis-rang').textContent = `Photo ${now + 1} sur ${GALLERY.length}`;
    $('h4').textContent = `${g.date}. ${g.title}`;
    $('.lis-texte').textContent = g.text;
    $('.lis-lieu').textContent = g.lieu;
    $('.lis-source').innerHTML = `${g.retouche ? g.retouche + ' ' : ''}Photo : ${g.auteur}. ${link(g.licence)}. Source : ${link(g.source)}.`;
    if (big.open) enlarge();
  }
  function enlarge() {
    const g = GALLERY[now], im = big.querySelector('img');
    im.src = url(g); im.alt = $('.lis-ouvrir img').alt; big.querySelector('p').textContent = `${g.date}. ${g.title}. Photo : ${g.auteur}.`;
    if (!big.open) big.showModal();
    /* sur un écran étroit la photo dépasse du cadre : on part du milieu */
    const box = $('.lis-cadre'), center = () => { box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2; };
    im.decode().then(center, center);
  }
  $('.lis-ouvrir').addEventListener('click', enlarge);
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) show(now + +b.dataset.p); });
  big.addEventListener('click', (e) => { if (!e.target.closest('[data-p]')) big.close(); });
  show(0);
}
