import './style.css';
import { CREDITS } from '../son/index.js';

const base = import.meta.env.BASE_URL;
const read = [
  ["Notice des tours Cholet 350 à 660, H. Ernault-Somua (site des anciens de Cholet)", 'http://www.aab-cholet.fr/images/documentation/machines/HES500/Ernault-somua-Cholet-350-435-550-660--Notice-de-rglages-et-dentretien.pdf'],
  ['Notice d\'entretien du tour S Pilote (Cnum)', 'https://cnum.cnam.fr/redir?M12217'],
  ["Note de la maison Worms sur Noël Ernault, 8 décembre 1945", 'https://www.wormsetcie.com/fr/archives/1945/19451208de-worms-et-cienote-sur-noel-ernault'],
  ['Norois, 1972, sur Lisieux et La Couronne (Persée)', 'https://www.persee.fr/doc/noroi_0029-182x_1972_num_73_1_3237'],
  ['Société historique de Lisieux, fonds et bibliographie', 'https://www.societehistoriquedelisieux.fr/bibliographie-lisieux/'],
  ['Le Maitron, notice Michel Bailleul, ajusteur à Lisieux', 'https://maitron.fr/bailleul-michel/'],
  ['Association des anciens des Batignolles de Cholet', 'https://www.aab-cholet.fr/index.php?option=com_content&view=article&id=3&Itemid=116'],
  ['Somab, historique de la maison', 'https://www.somab.fr/pages/historique-hes-ernault-somua/'],
  ['Fondation Berliet, Somua, une aventure industrielle', 'https://www.fondationberliet.org/ressources-documentaires-archives/archive-article-dossier-camion-berliet/somua-camion-jl-histoire/'],
  ['Wikipédia, Ernault-Batignolles', 'https://fr.wikipedia.org/wiki/Ernault-Batignolles'],
];
const next = [
  ['<a href="https://www.societehistoriquedelisieux.fr/fonds-sturler-photos-et-pellicules/">Fonds Sturler, boîte 63</a>', 'photos « Ets SOMUA », Société historique de Lisieux'],
  ['<a href="https://www.youtube.com/watch?v=AHT4Fqhn6Xg">Dans les coulisses de l\'usine Ernault-Somua</a>', 'vidéo, YouTube'],
  ['<a href="https://fr.calameo.com/read/0004439221837fe217a31">Brochure H. Ernault-Somua, 1963</a>', '38 pages, avec photos et plans'],
  ['Yves Robert, Mémoire ouvrière de Lisieux, Cahiers du temps, 2006', "témoignages d'anciens d'Ernault-Somua"],
  ["Jean-Pierre Coirre, L'industrie lexovienne 1949-1986, 2005", 'Société historique de Lisieux'],
  ['Archives départementales des Yvelines, 75 J', 'fonds H. Ernault-Somua, 1865-1972'],
];

export function mount(el) {
  el.innerHTML = `
  <div class="src-haut">
    <h2>Vous y avez travaillé ?</h2>
    <p>La mémoire de Lisieux tient encore à des photos de famille, des bulletins de paie et des souvenirs d'atelier. La <a href="https://www.societehistoriquedelisieux.fr/">Société historique de Lisieux</a> conserve déjà un plan de l'usine et des clichés de 1966 : c'est la bonne porte où frapper.</p>
  </div>
  <div class="src-cols">
    <div><h3>Ce qui a servi ici</h3><ul>${read.map(([t, u]) => `<li><a href="${u}">${t}</a></li>`).join('')}</ul></div>
    <div><h3>Ce qu'il reste à lire</h3><ul>${next.map(([t, d]) => `<li>${t}<br><span>${d}</span></li>`).join('')}</ul></div>
    <div><h3>Photos</h3><ul class="src-credits"></ul>
      <h3>Sons</h3><ul>${CREDITS.map((c) => `<li><a href="${c.url}">${c.titre}</a><br><span>${c.auteur}, ${c.licence}, montage adapté</span></li>`).join('')}</ul></div>
  </div>
  <p class="src-fin">Site hommage, sans lien avec les sociétés qui ont repris les marques ou l'entretien des machines. Les modèles 3D sont des reconstitutions faites d'après photos, pas des plans de constructeur. Photos aériennes et relief © IGN, Licence Ouverte Etalab 2.0. Les sons sont de vrais enregistrements d'atelier, faits sur d'autres machines que celles de la marque. Reflets et sol des scènes 3D : Poly Haven, domaine public.</p>`;
  fetch(`${base}photos/credits.json`).then((r) => r.json()).then((list) => {
    const ul = el.querySelector('.src-credits');
    for (const c of list) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = c.source;
      a.textContent = c.legende;
      li.append(a, document.createElement('br'), Object.assign(document.createElement('span'), { textContent: `${c.auteur}, ${c.licence}` }));
      ul.append(li);
    }
  }).catch(() => {});
}
