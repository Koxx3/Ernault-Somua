import './style.css';
import { EPOCHS, STORY } from './donnees.js';
import { createVernier } from './vernier.js';
import { mountTime } from './temps.js';
import { mountGallery } from './galerie.js';

const years = EPOCHS.map((e) => e.y);
const link = ([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;

export function mount(el) {
  el.innerHTML = `
  <header class="lis-tete">
    <h2>L'usine de Lisieux</h2>
    <p>Elle n'est née ni de Somua, ni d'Henri Ernault. Une troisième société, Noël Ernault, est fondée à Paris fin 1938. Elle achète une usine à Lisieux pour y fabriquer ses tours. Les premiers sortent en mars 1940.</p>
  </header>

  <div class="lis-bloc"><div class="lis-machine">
    <div class="lis-scene" role="group"></div>
    <div class="lis-maquette" hidden><p class="lis-attente">La maquette se charge.</p></div>
    <div class="lis-legende">
      <div class="lis-vues" role="group" aria-label="Façon de voir le site">
      <button type="button" data-v="photo" aria-pressed="true">Photo du ciel</button><button type="button" data-v="volume" aria-pressed="false">Maquette 3D</button></div>
      <div aria-live="polite"><h3></h3><p class="lis-vu"></p><p class="lis-volumes" hidden></p></div>
      <div class="lis-choix lis-compare" role="group" aria-label="Comparaison"><button type="button" data-c="1" aria-pressed="true">Comparer avec aujourd'hui</button><button type="button" data-c="0" aria-pressed="false">Cette photo seule</button></div>
      <div class="lis-choix lis-boutons" hidden>${[['gauche', 'Tourner à gauche'], ['droite', 'Tourner à droite'], ['plus', 'Plus près'], ['moins', 'Plus loin'], ['debut', 'Revenir au début']].map(([k, t]) => `<button type="button" data-k="${k}">${t}</button>`).join('')}</div>
      <fieldset class="lis-reperes"><legend>Montrer sur la photo</legend>
        ${[['usine', "L'usine"], ['rue', 'Rue Henri-Papin'], ['rail', 'Voie ferrée'], ['route', 'Route de Falaise']].map(([k, t]) => `<label class="${k}"><input type="checkbox" value="${k}" checked><span>${t}</span></label>`).join('')}
      </fieldset>
    </div>
  </div>
  <div class="lis-pupitre">
    <div class="lis-dates" role="group" aria-labelledby="lis-aide"><p id="lis-aide">Choisissez une date, l'image change :</p>
      ${years.map((y, i) => `<button type="button" data-i="${i}">${i === years.length - 1 ? "Aujourd'hui" : y}</button>`).join('')}</div>
    <div class="lis-v1"></div>
    <p class="lis-prudence">Ce bâtiment est très probablement l'usine Ernault-Somua de Lisieux. Aucun document consulté ne l'écrit noir sur blanc.</p>
    <p class="lis-credit">Photos aériennes, LiDAR HD et BD TOPO : © IGN, Licence Ouverte Etalab 2.0. Contours de 1947 et de 1972 relevés sur la photo.</p></div></div>

  <div class="lis-galerie"></div>

  <div class="lis-recit">
    ${STORY.map((c) => `<article style="--c:${c.color}"><h3>${c.name}</h3><p class="quand">${c.when}</p>
      <ol>${c.facts.map(([d, t, ...src]) => `<li><b>${d}</b> ${t} <small>${src.map(link).join(', ')}</small></li>`).join('')}</ol></article>`).join('')}
  </div>

  <div class="lis-preuves">
    <h3>Ce qu'on ne sait pas encore</h3>
    <div>
      <p>Quand l'usine a fermé, combien de personnes y ont travaillé, quels modèles elle a construits. Ni si l'usine achetée par Noël Ernault est déjà celle de la rue Henri-Papin, dont le toit portait en 1930 le nom des Tréfileries de Lisieux. Yves Robert a recueilli la parole d'anciens d'Ernault-Somua dans ${link(['Mémoire ouvrière de Lisieux', 'https://www.cahiersdutemps.fr/memoire-ouvriere-de-lisieux-f154062.html'])}.</p>
    <details><summary>Comment on a retrouvé le bâtiment</summary>
      <p>Wikipédia situe l'usine Ernault-Somua de Lisieux ${link(['rue Henry Papin', 'https://fr.wikipedia.org/wiki/Ernault-Batignolles'])}. L'inventaire national des anciens sites industriels place dans cette rue une « usine de fabrication de machine outils et de mécanique générale », et son point tombe sur ce bâtiment (${link(['CASIAS, fiche SSP3794028', 'https://fiches-risques.brgm.fr/georisques/casias/SSP3794028'])}). C'est aussi, de loin, le plus grand bâtiment industriel de la rue.</p>
      <p>L'inventaire ne donne pas le nom de l'entreprise. L'identification est donc très probable, pas certaine.</p>
      <p>La SCAM, coopérative d'agencement de magasins, y travaillait encore en 2023 (${link(['préfecture du Calvados', 'https://www.calvados.gouv.fr/contenu/telechargement/21494/158884/file/SCAM%20-%20Enregistrement%202023.pdf'])}).</p>
      <p>Les dates de vol viennent des graphes de mosaïquage de l'IGN, qui range la photo de 1947 dans sa couche « 1950-1965 ».</p></details></div>
  </div>`;

  const $ = (q) => el.querySelector(q);
  mountGallery($('.lis-galerie'));
  let site, time, model, now = 0;
  function set(i) {
    now = i; const e = EPOCHS[i];
    $('.lis-legende h3').textContent = e.date;
    $('.lis-vu').textContent = e.text;
    $('.lis-volumes').textContent = i === EPOCHS.length - 1
      ? "Sol, toits et arbres sont mesurés au laser depuis un avion. Un bandeau rouge minium désigne l'usine."
      : i > 1 ? "Seule l'usine est en volume. Sa forme est celle d'aujourd'hui, posée sur la photo de l'époque."
        : `Seule l'usine est en volume. Son emprise est relevée sur la photo de ${e.y}. Sa hauteur et la coupe de son toit sont celles d'aujourd'hui.`;
    el.querySelectorAll('.lis-dates button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    $('.lis-compare').classList.toggle('inutile', i === EPOCHS.length - 1);
    time?.set(i); model?.set(i);
  }
  const vernier = createVernier($('.lis-v1'), { years, label: 'Année de la photo aérienne', onChange: set });
  $('.lis-dates').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { set(+b.dataset.i); vernier.set(+b.dataset.i); } });
  $('.lis-compare').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    el.querySelectorAll('.lis-compare button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    time?.compare(b.dataset.c === '1');
  });
  set(0);

  const load = () => (site ||= fetch(`${import.meta.env.BASE_URL}lisieux/site.json`).then((r) => r.json()));
  const io = new IntersectionObserver(async (en) => {
    if (!en.some((x) => x.isIntersecting)) return;
    io.disconnect();
    time = mountTime($('.lis-scene'), await load()); time.set(now);
    el.querySelectorAll('.lis-reperes input').forEach((b) => { time.toggle(b.value, b.checked); b.addEventListener('change', () => time.toggle(b.value, b.checked)); });
  }, { rootMargin: '700px' });
  io.observe($('.lis-bloc'));

  /* la maquette 3D ne se charge que si on la demande */
  let asked = false;
  async function volume() {
    if (asked) return; asked = true;
    const wait = $('.lis-attente');
    try {
      const [{ mountModel }, s] = await Promise.all([import('./maquette.js'), load()]);
      model = await mountModel($('.lis-maquette'), s, now); model.set(now); wait.remove();
      $('.lis-boutons').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) model.act(b.dataset.k); });
    } catch (err) { console.warn('maquette de Lisieux', err); wait.textContent = "La maquette 3D ne peut pas s'afficher sur cet appareil. La photo montre le même site."; $('.lis-boutons').remove(); }
  }
  $('.lis-vues').addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v; if (!v) return;
    const on = v === 'volume';
    el.querySelectorAll('.lis-vues button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
    $('.lis-maquette').hidden = !on; $('.lis-scene').hidden = on;
    $('.lis-reperes').hidden = $('.lis-compare').hidden = on; $('.lis-boutons').hidden = !on; $('.lis-vu').hidden = on; $('.lis-volumes').hidden = !on;
    if (on) volume();
  });
}
