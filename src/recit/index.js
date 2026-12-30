import './style.css';

const base = import.meta.env.BASE_URL;
const W = {
  ern: 'https://fr.wikipedia.org/wiki/Ernault-Batignolles',
  som: 'https://fr.wikipedia.org/wiki/Somua',
  somab: 'https://www.somab.fr/pages/historique-hes-ernault-somua/',
  worms: 'https://www.wormsetcie.com/fr/archives/1945/19451208de-worms-et-cienote-sur-noel-ernault',
  norois: 'https://www.persee.fr/doc/noroi_0029-182x_1972_num_73_1_3237',
  aab: 'https://www.aab-cholet.fr/index.php?option=com_content&view=article&id=3&Itemid=116',
  berliet: 'https://www.fondationberliet.org/ressources-documentaires-archives/archive-article-dossier-camion-berliet/somua-camion-jl-histoire/',
  senat: 'https://www.senat.fr/rap/1984-1985/i1984_1985_0069_03_23.pdf',
};

const dates = [
  ['1861', "Étienne Bouhey fonde l'atelier de machines-outils d'où sortira Somua.", W.somab],
  ['1863', "Alexandre Colmant construit un tour parallèle de précision. Sa maison reçoit une médaille d'or à l'Exposition universelle de 1867.", W.ern],
  ['1892', "L'ingénieur Henri Ernault prend la direction de la maison Colmant, installée rue d'Alésia à Paris.", W.ern],
  ['1914', "Naissance de la Société d'outillage mécanique et d'usinage d'artillerie, sous l'égide de Schneider. Ses initiales font SOMUA.", W.berliet],
  ['1934', "La crise a fragilisé Ernault. Batignolles-Châtillon entre au capital : la marque devient H. Ernault-Batignolles.", W.somab],
  ['1938', "Noël Ernault crée une autre société à Paris et achète une usine à Lisieux. Les premiers tours en sortent en mars 1940.", W.worms, 1],
  ['1943', "Bombardé à Nantes, l'atelier d'Ernault-Batignolles déménage à Cholet.", W.aab],
  ['1946', 'Ernault présente un tour à copier, puis le tour à cycles automatiques Pilote.', W.ern],
  ['1953', 'Somua absorbe Noël Ernault. Lisieux entre dans le groupe.', W.norois, 1],
  ['1962', "H. Ernault et Somua réunissent leurs machines-outils : H. Ernault-Somua compte six usines, 2 500 personnes et construit 3 000 machines par an.", W.aab],
  ['1983', "Le groupe perd 239 millions de francs dans l'année.", W.senat],
  ['1985', "Le japonais Toyoda reprend l'affaire. Cholet devient le siège d'Ernault-Toyoda, Moulins devient la Somab.", W.somab],
  ['2007', "Liquidation d'Ernault à Cholet, où travaillaient encore 82 salariés.", 'https://agence-api.ouest-france.fr/article/ernault-vers-une-liquidation-judiciaire'],
];

/* Échelle des années : resserrée avant 1930, où il se passe peu de choses sur le schéma. */
const stops = [[1860, 50], [1930, 350], [1990, 1190], [2010, 1370]];
const x = (year) => {
  const i = Math.max(1, stops.findIndex(([y]) => y >= year));
  const [y0, x0] = stops[i - 1];
  const [y1, x1] = stops[i];
  return x0 + ((year - y0) / (y1 - y0)) * (x1 - x0);
};
const run = (from, to, y) => `M${x(from)} ${y}H${x(to)}`;
const join = (year, y0, y1, w = 60) => `M${x(year) - w} ${y0}C${x(year) - w / 3} ${y0} ${x(year) - w / 1.5} ${y1} ${x(year)} ${y1}`;
const band = (cls, d, w) => `<path class="${cls}" d="${d}" stroke-width="${w}"/>`;
const text = (px, py, s, cls = '') => `<text x="${px}" y="${py}" class="${cls}">${s}</text>`;

function tree() {
  const A = 150, H = 235, B = 320, C = 400, M = 62;
  const years = [1870, 1890, 1910, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000];
  return `<svg viewBox="0 0 1420 560" role="img" aria-labelledby="rec-arbre-t rec-arbre-d">
    <title id="rec-arbre-t">La filiation des trois maisons</title>
    <desc id="rec-arbre-d">Ernault à Paris puis Cholet, Noël Ernault à Lisieux et Somua à Saint-Ouen se rejoignent. Lisieux entre chez Somua en 1953, les deux ensembles forment H. Ernault-Somua en 1962, repris par Toyoda en 1985.</desc>
    <g class="rec-axe">${years.map((y) => `<path d="M${x(y)} 24V506"/>${text(x(y), 534, y)}`).join('')}</g>
    ${band('a', run(1863, 1932, A) + `H${x(1962) - 60}`, 46)}${band('a', join(1962, A, H - 21), 46)}
    ${band('s', run(1861, 1962, C).replace(/H.*/, `H${x(1962) - 60}`), 46)}${band('s', join(1962, C, H + 21), 46)}
    ${band('m', `M${x(1957) - 70} ${M}C${x(1957) - 20} ${M} ${x(1957) - 40} ${A - 12} ${x(1957) + 20} ${A - 4}`, 12)}
    ${band('s fin', `M${x(1955) - 46} ${C + 12}C${x(1955)} ${C + 12} ${x(1955) - 10} 482 ${x(1955) + 50} 482H${x(1966)}`, 14)}
    ${band('g', run(1962, 1985, H) , 88)}
    ${band('a', `M${x(1985)} ${H}H${x(2007)}`, 46)}
    ${band('m', `M${x(1985) - 4} ${H - 38}C${x(1985) + 40} ${H - 38} ${x(1985) + 20} ${M} ${x(1985) + 76} ${M}H${x(2009)}`, 12)}
    ${band('l', run(1939, 1950, B), 40)}${band('l', `M${x(1950) - 1} ${B}C${x(1953) + 6} ${B} ${x(1953) - 12} ${C - 10} ${x(1953) + 40} ${C - 10}H${x(1962) - 60}C${x(1962) - 20} ${C - 10} ${x(1962) - 40} ${H + 30} ${x(1962)} ${H + 30}H${x(1980)}`, 9)}
    ${band('l pointille', `M${x(1980) + 6} ${H + 30}H${x(1985) - 6}`, 9)}
    ${text(x(1863) + 16, A + 7, 'Colmant, puis H. Ernault', 'sur')}
    ${text(x(1934) + 8, A + 7, 'H. Ernault-Batignolles', 'sur')}
    ${text(x(1861) + 16, C + 7, 'Bouhey', 'sur')}
    ${text(x(1914) + 14, C + 7, 'Somua', 'sur')}
    ${text(x(1939) + 12, B + 6, 'Noël Ernault', 'sur clair')}
    ${text(x(1939) + 2, B - 30, 'Lisieux', 'lieu l')}
    ${text(x(1962) + 34, H + 4, 'H. Ernault-Somua', 'gros')}
    ${text(x(1985) + 12, H + 6, 'Ernault-Toyoda, CATO', 'sur petit')}
    ${text(x(2009) - 88, M - 16, 'Somab', 'lieu')}
    ${text(x(1957) - 206, M + 5, 'Moulins, 1957', 'lieu')}
    ${text(x(1966) + 12, 487, 'les camions partent chez Saviem', 'lieu')}
    ${text(x(1863), A - 36, 'Paris, puis Cholet', 'lieu')}
    ${text(x(1861), C + 46, 'Saint-Ouen', 'lieu')}
    ${text(x(1980) - 6, H + 78, 'fin de Lisieux : date non trouvée', 'lieu l')}
  </svg>`;
}

const vehicles = [
  ['autobus-somua-op5.jpg', 'Autobus Somua OP5', "Construit pour les lignes parisiennes. Les poids lourds de la maison passent chez Saviem à la fin de 1955."],
  ['somua-mcg-saumur.jpg', 'Somua MCG', "Un tracteur d'artillerie semi-chenillé, sous licence Citroën-Kégresse."],
  ['char-somua-s35-abandonne-1940.jpg', 'Char S35, 1940', "Un char de cavalerie conçu à partir de 1934 et construit à 430 exemplaires. Celui-ci a été abandonné pendant la campagne de France."],
];

export function mount(el) {
  el.innerHTML = `
  <div class="rec-tete">
    <h2>Trois maisons,<br>une plaque</h2>
    <p>Deux Ernault et un Somua. Sur les machines, tout finit par tenir dans un seul nom. L'usine de Lisieux vient de la branche la moins connue : celle de Noël Ernault, une société à part, sans rapport établi avec la maison parisienne d'Henri Ernault.</p>
  </div>
  <div class="rec-arbre" tabindex="0" role="region" aria-label="Schéma de filiation, défilable">${tree()}</div>
  <p class="rec-note">Échelle des années resserrée avant 1930. Certaines pages donnent 1953 pour la fusion d'Ernault et de Somua : les archives consultées rattachent cette date à Noël Ernault, et 1962 à H. Ernault-Batignolles.</p>
  <ol class="rec-dates">${dates.map(([y, t, src, l]) => `<li${l ? ' class="l"' : ''}><b>${y}</b><p>${t} <a href="${src}" rel="noopener">source</a></p></li>`).join('')}</ol>
  <div class="rec-route">
    <h3>Et sur la route</h3>
    <div>${vehicles.map(([f, n, t]) => `<figure><img src="${base}photos/${f}" alt="${n}" loading="lazy"><figcaption><b>${n}</b> ${t}</figcaption></figure>`).join('')}</div>
  </div>`;
}
