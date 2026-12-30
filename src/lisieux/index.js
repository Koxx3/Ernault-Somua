import './style.css';
import { EPOCHS, STORY } from './donnees.js';
import { createVernier } from './vernier.js';
import { mountTime } from './temps.js';

const years = EPOCHS.map((e) => e.y);
const link = ([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;

export function mount(el) {
  el.innerHTML = `
  <header class="lis-tete">
    <h2>L'usine de Lisieux</h2>
    <p>Elle n'est née ni de Somua, ni d'Henri Ernault. Une troisième société, Noël Ernault, est fondée à Paris fin 1938. Elle achète une usine à Lisieux pour y fabriquer ses tours. Les premiers sortent en mars 1940.</p>
  </header>

  <div class="lis-machine">
    <div class="lis-scene" role="group"></div>
    <div class="lis-maquette" hidden><p class="lis-attente">La maquette se charge.</p>
      <div class="lis-boutons">${[['gauche', 'Tourner à gauche', 'M15 5a8 8 0 1 0 4 7M15 5l-5-2M15 5l-3 5'], ['droite', 'Tourner à droite', 'M9 5a8 8 0 1 1-4 7M9 5l5-2M9 5l3 5'], ['moins', "S'éloigner", 'M5 12h14'], ['plus', 'Se rapprocher', 'M5 12h14M12 5v14']].map(([k, t, d]) => `<button type="button" data-k="${k}" aria-label="${t}" title="${t}"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`).join('')}</div>
    </div>
    <div class="lis-legende">
      <div class="lis-vues" role="group" aria-label="Façon de voir le site">
      <button type="button" data-v="photo" aria-pressed="true">Photo du ciel</button><button type="button" data-v="volume" aria-pressed="false">Maquette 3D</button></div>
      <div aria-live="polite"><h3></h3><p class="lis-vu"></p><p class="lis-volumes" hidden></p></div>
      <fieldset class="lis-reperes"><legend>Repères sur la photo</legend>
        ${[['usine', "L'usine"], ['rue', 'Rue Henri-Papin'], ['rail', 'Voie ferrée'], ['route', 'Route de Falaise']].map(([k, t]) => `<label class="${k}"><input type="checkbox" value="${k}" checked><span>${t}</span></label>`).join('')}
      </fieldset>
    </div>
  </div>
  <div class="lis-pupitre"><div class="lis-v1"></div>
    <p class="lis-credit">Photos, relief et bâtiments : © IGN, Licence Ouverte Etalab 2.0. Contours de 1947 et de 1972 relevés sur la photo, puis BD TOPO.</p></div>

  <div class="lis-recit">
    ${STORY.map((c) => `<article style="--c:${c.color}"><h3>${c.name}</h3><p class="quand">${c.when}</p>
      <ol>${c.facts.map(([d, t, ...src]) => `<li><b>${d}</b> ${t} <small>${src.map(link).join(', ')}</small></li>`).join('')}</ol></article>`).join('')}
  </div>

  <div class="lis-preuves">
    <h3>Ce qu'on ne sait pas encore</h3>
    <div>
      <p>Quand l'usine a fermé, combien de personnes y ont travaillé, quels modèles elle a construits. Ni si l'usine achetée par Noël Ernault est déjà celle de la rue Henri-Papin. Yves Robert a recueilli la parole d'anciens d'Ernault-Somua dans ${link(['Mémoire ouvrière de Lisieux', 'https://www.cahiersdutemps.fr/memoire-ouvriere-de-lisieux-f154062.html'])}.</p>
    <details><summary>Comment on a retrouvé le bâtiment</summary>
      <p>Wikipédia situe l'usine Ernault-Somua de Lisieux ${link(['rue Henry Papin', 'https://fr.wikipedia.org/wiki/Ernault-Batignolles'])}. L'inventaire national des anciens sites industriels place dans cette rue une « usine de fabrication de machine outils et de mécanique générale », et son point tombe sur ce bâtiment (${link(['CASIAS, fiche SSP3794028', 'https://fiches-risques.brgm.fr/georisques/casias/SSP3794028'])}). C'est aussi, de loin, le plus grand bâtiment industriel de la rue.</p>
      <p>Aucun document consulté n'écrit pourtant le nom d'Ernault-Somua sur ce bâtiment. L'identification est très probable, pas certaine.</p>
      <p>La SCAM, coopérative d'agencement de magasins, y travaillait encore en 2023 (${link(['préfecture du Calvados', 'https://www.calvados.gouv.fr/contenu/telechargement/21494/158884/file/SCAM%20-%20Enregistrement%202023.pdf'])}).</p>
      <p>Les dates de vol viennent des graphes de mosaïquage de l'IGN, qui range la photo de 1947 dans sa couche « 1950-1965 ».</p></details></div>
  </div>`;

  const $ = (q) => el.querySelector(q);
  let site, time, model, now = 0;
  function set(i) {
    now = i; const e = EPOCHS[i];
    $('.lis-legende h3').textContent = e.date;
    $('.lis-vu').textContent = e.text;
    $('.lis-volumes').textContent = i === EPOCHS.length - 1
      ? "Tous les bâtiments sont à leur hauteur mesurée. L'usine est en rouge minium. Son toit est schématisé en quatre nefs."
      : `Seule l'usine est en volume. Sa hauteur est celle d'aujourd'hui, ${i < 2 ? `son emprise est relevée sur la photo de ${e.y}` : 'son emprise aussi'}. Son toit est schématisé.`;
    time?.set(i); model?.set(i);
  }
  createVernier($('.lis-v1'), { years, label: 'Année de la photo aérienne', onChange: set });
  set(0);

  const load = () => (site ||= fetch(`${import.meta.env.BASE_URL}lisieux/site.json`).then((r) => r.json()));
  const io = new IntersectionObserver(async (en) => {
    if (!en.some((x) => x.isIntersecting)) return;
    io.disconnect();
    time = mountTime($('.lis-scene'), await load()); time.set(now);
    el.querySelectorAll('.lis-reperes input').forEach((b) => { time.toggle(b.value, b.checked); b.addEventListener('change', () => time.toggle(b.value, b.checked)); });
  }, { rootMargin: '700px' });
  io.observe($('.lis-machine'));

  /* la maquette 3D ne se charge que si on la demande */
  let asked = false;
  async function volume() {
    if (asked) return; asked = true;
    const wait = $('.lis-attente');
    try {
      const [{ mountModel }, s] = await Promise.all([import('./maquette.js'), load()]);
      model = mountModel($('.lis-maquette'), s, now); wait.remove();
      $('.lis-boutons').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) model.act(b.dataset.k); });
    } catch (err) { console.warn('maquette de Lisieux', err); wait.textContent = "La maquette 3D ne peut pas s'afficher sur cet appareil. La photo montre le même site."; $('.lis-boutons').remove(); }
  }
  $('.lis-vues').addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v; if (!v) return;
    const on = v === 'volume';
    el.querySelectorAll('.lis-vues button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
    $('.lis-maquette').hidden = !on; $('.lis-scene').hidden = on;
    $('.lis-reperes').hidden = on; $('.lis-vu').hidden = on; $('.lis-volumes').hidden = !on;
    if (on) volume();
  });
}
