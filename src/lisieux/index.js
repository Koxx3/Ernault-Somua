import './style.css';
import { EPOCHS, STORY } from './donnees.js';
import { createVernier } from './vernier.js';
import { mountTime } from './temps.js';

const years = EPOCHS.map((e) => e.y);
const link = ([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const IGN = 'Photos aériennes : © IGN, Licence Ouverte Etalab 2.0.';

export function mount(el) {
  el.innerHTML = `
  <header class="lis-tete">
    <h2>L'usine de Lisieux</h2>
    <p>Elle n'est née ni de Somua, ni d'Henri Ernault. Une troisième société, Noël Ernault, est fondée à Paris fin 1938. Elle achète une usine à Lisieux pour y fabriquer ses tours. Les premiers sortent en mars 1940.</p>
  </header>

  <div class="lis-machine">
    <div class="lis-scene" role="group"></div>
    <div class="lis-pupitre">
      <div class="lis-v1"></div>
      <div class="lis-legende" aria-live="polite"><h3></h3><p></p></div>
      <fieldset class="lis-reperes"><legend>Repères sur la photo</legend>
        ${[['usine', "Contour de l'usine"], ['rue', 'Rue Henri-Papin'], ['rail', 'Voie ferrée'], ['route', 'Route de Falaise']].map(([k, t]) => `<label class="${k}"><input type="checkbox" value="${k}" checked><span>${t}</span></label>`).join('')}
      </fieldset>
      <p class="lis-credit">${IGN} Dates de vol : graphes de mosaïquage de l'IGN. Les contours de 1947 et de 1972 sont relevés sur la photo, les suivants viennent de la BD TOPO.</p>
    </div>
  </div>

  <div class="lis-recit">
    ${STORY.map((c) => `<article style="--c:${c.color}"><header><h3>${c.name}</h3><p>${c.when}</p></header>
      <ol>${c.facts.map(([d, t, s]) => `<li><b>${d}</b><p>${t} <small>${link(s)}</small></p></li>`).join('')}</ol></article>`).join('')}
  </div>

  <div class="lis-relief">
    <div class="lis-relief-tete"><h3>Le site en volume</h3>
      <p>Un fond de vallée, une rue, une voie ferrée, et l'usine glissée entre les deux. Faites tourner la maquette, puis changez d'époque avec la coulisse.</p></div>
    <div class="lis-maquette"><p class="lis-attente">La maquette se charge.</p>
      <div class="lis-boutons">${[['gauche', 'Tourner à gauche', 'M15 5a8 8 0 1 0 4 7M15 5l-5-2M15 5l-3 5'], ['droite', 'Tourner à droite', 'M9 5a8 8 0 1 1-4 7M9 5l5-2M9 5l3 5'], ['moins', "S'éloigner", 'M5 12h14'], ['plus', 'Se rapprocher', 'M5 12h14M12 5v14']].map(([k, t, d]) => `<button type="button" data-k="${k}" aria-label="${t}" title="${t}"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`).join('')}</div>
    </div>
    <div class="lis-pupitre bas"><div class="lis-v2"></div>
      <p class="lis-volumes" aria-live="polite"></p>
      <p class="lis-credit">Relief RGE ALTI et bâtiments BD TOPO : © IGN, Licence Ouverte Etalab 2.0. Échelle verticale réelle.</p></div>
  </div>

  <div class="lis-preuves">
    <div><h3>Comment on l'a retrouvée</h3>
      <p>Wikipédia donne une adresse pour l'usine Ernault-Somua de Lisieux : ${link(['rue Henry Papin', 'https://fr.wikipedia.org/wiki/Ernault-Batignolles'])}. L'inventaire national des anciens sites industriels place dans cette rue une « usine de fabrication de machine outils et de mécanique générale », et son point tombe sur ce bâtiment (${link(['CASIAS, fiche SSP3794028', 'https://fiches-risques.brgm.fr/georisques/casias/SSP3794028'])}). C'est aussi, de loin, le plus grand bâtiment industriel de la rue.</p>
      <p>Aucun document consulté n'écrit pourtant le nom d'Ernault-Somua sur ce bâtiment. Nous le tenons donc pour très probable, pas pour certain.</p>
      <p>Une coopérative d'agencement de magasins, la SCAM, y travaillait encore en 2023 (${link(['préfecture du Calvados', 'https://www.calvados.gouv.fr/contenu/telechargement/21494/158884/file/SCAM%20-%20Enregistrement%202023.pdf'])}).</p></div>
    <div class="lis-manque"><h3>Ce qu'on ne sait pas encore</h3>
      <p>Quand l'usine a fermé. Combien de personnes y ont travaillé. Quels modèles elle a construits sous le nom d'Ernault-Somua. Si l'usine achetée par Noël Ernault est bien celle de la rue Henri-Papin.</p>
      <p>Des réponses se trouvent sans doute dans ${link(['Mémoire ouvrière de Lisieux', 'https://www.cahiersdutemps.fr/memoire-ouvriere-de-lisieux-f154062.html'])}, d'Yves Robert, qui a recueilli la parole d'anciens d'Ernault-Somua, et dans le ${link(['plan de 1980', 'https://www.societehistoriquedelisieux.fr/?s=ernault'])} gardé par la Société historique de Lisieux.</p></div>
  </div>`;

  const $ = (q) => el.querySelector(q);
  let site, time, model, now = 0;
  const verniers = [];
  function set(i) {
    now = i; const e = EPOCHS[i];
    $('.lis-legende h3').textContent = e.date;
    $('.lis-legende p').textContent = e.text;
    $('.lis-volumes').textContent = i === EPOCHS.length - 1
      ? "2026 : tous les bâtiments sont montrés à leur hauteur mesurée. L'usine est en rouge minium, son toit est schématisé en quatre nefs."
      : `${e.y} : seule l'usine est en volume. Sa hauteur est celle d'aujourd'hui, ${i < 2 ? `son emprise est relevée sur la photo de ${e.y}` : "son emprise aussi"}.`;
    verniers.forEach((v) => v.set(i)); time?.set(i); model?.set(i);
  }
  verniers.push(createVernier($('.lis-v1'), { years, label: 'Année de la photo aérienne', onChange: set }),
    createVernier($('.lis-v2'), { years, label: 'Époque de la maquette', onChange: set }));
  set(0);

  const near = (node, fn) => { const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '700px' }); io.observe(node); };
  const load = () => (site ||= fetch(`${import.meta.env.BASE_URL}lisieux/site.json`).then((r) => r.json()));
  near($('.lis-machine'), async () => {
    time = mountTime($('.lis-scene'), await load()); time.set(now);
    el.querySelectorAll('.lis-reperes input').forEach((b) => { time.toggle(b.value, b.checked); b.addEventListener('change', () => time.toggle(b.value, b.checked)); });
  });
  near($('.lis-maquette'), async () => {
    const wait = $('.lis-attente');
    try {
      const [{ mountModel }, s] = await Promise.all([import('./maquette.js'), load()]);
      model = mountModel($('.lis-maquette'), s, now); wait.remove();
      $('.lis-boutons').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) model.act(b.dataset.k); });
    } catch (err) { console.warn('maquette de Lisieux', err); wait.textContent = "La maquette 3D ne peut pas s'afficher sur cet appareil. Les photos ci-dessus montrent le même site."; $('.lis-boutons').remove(); }
  });
}
