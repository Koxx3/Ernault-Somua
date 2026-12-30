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

const PUB = ['photos/publicite-autobus-somua.jpg', 'Publicité Somua, 1927'];
const TOUR = ['photos/tour-parallele-ernault-institut-electromecanique.jpg', 'Élève au tour parallèle Ernault, agence Meurisse, 1928'];
const L47 = ['lisieux/1947.webp', "Le quartier de l'usine de Lisieux en 1947, photo IGN"];
const L56 = ['photos/usine-lisieux-aerienne-1956.jpg', "Très probablement l'usine de Lisieux, vue du ciel le 9 mars 1956, photo IGN"];
const L72 = ['lisieux/1972.webp', "Le quartier de l'usine de Lisieux en 1972, photo IGN"];
const CN = ['photos/machine-cn-hes-lycee-albert-claveille.jpg', 'Machine à commande numérique H. Ernault-Somua, photo Cjp24, 2017'];

/* [année, voie du schéma, texte, source, photo, légende de la photo] */
const events = [
  [1861, 's', "Étienne Bouhey fonde l'atelier de machines-outils d'où sortira Somua.", W.somab, ...PUB],
  [1863, 'a', 'Alexandre Colmant construit un tour parallèle de précision. Henri Ernault reprendra sa maison en 1892.', W.ern, ...TOUR],
  [1914, 's', "Naissance de la Société d'outillage mécanique et d'usinage d'artillerie, sous l'égide de Schneider. Ses initiales font SOMUA.", W.berliet, 'photos/somua-1925.jpg', 'Bon de 500 francs de la Somua, 1925'],
  [1928, 'a', "Un tour Ernault sert à la formation dans un institut électromécanique. L'agence Meurisse photographie la leçon.", 'https://commons.wikimedia.org/wiki/Category:Lathes_in_France', ...TOUR],
  [1934, 'a', 'La crise a fragilisé Ernault. Batignolles-Châtillon entre au capital, la marque devient H. Ernault-Batignolles.', W.somab, ...TOUR],
  [1939, 'l', 'Noël Ernault, qui a créé sa propre société à Paris fin 1938, achète une usine à Lisieux. Les premiers tours en sortent en mars 1940.', W.worms, ...L47],
  [1946, 'a', 'Ernault présente un tour à copier. Il mènera au Pilote, à cycles automatiques.', W.ern, ...L47],
  [1953, 'l', 'Somua absorbe Noël Ernault. Lisieux entre dans le groupe.', W.norois, ...L56],
  [1955, 's', 'Somua cède ses poids lourds, qui partent chez Saviem.', W.berliet, 'photos/autobus-somua-op5.jpg', 'Autobus Somua OP5 de 1955, photo Oxam Hartog'],
  [1962, 'g', "H. Ernault et Somua réunissent leurs machines-outils : six usines, 2\u00a0500 personnes, 3\u00a0000 machines par an.", W.aab, ...L72],
  [1983, 'g', "Le groupe perd 239 millions de francs dans l'année.", W.senat, ...CN],
  [1985, 'g', "Le japonais Toyoda reprend l'affaire. Cholet devient Ernault-Toyoda, Moulins devient la Somab.", W.somab, ...CN],
  [2007, 'a', "L'entreprise de Cholet est liquidée. Elle comptait encore 82 salariés.", 'https://agence-api.ouest-france.fr/article/ernault-vers-une-liquidation-judiciaire', 'photos/atelier-machine-cn-hes-lycee-albert-claveille.jpg', 'Une machine H.E.S. encore en place dans un lycée de Périgueux, photo Cjp24, 2017'],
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

/* Repères au milieu des bandes, noms au-dessus : rien ne se recouvre quand l'outil s'arrête sur une date. */
const LANES = { a: 150, s: 400, l: 320, g: 235 };
const dotY = ([year, lane]) => (lane === 'l' && year > 1950 ? 390 : lane === 'a' && year > 1985 ? 235 : LANES[lane]);

function bands() {
  const A = 150, H = 235, B = 320, C = 400, M = 62;
  return `
    ${band('a', `M${x(1863)} ${A}H${x(1962) - 60}`, 46)}${band('a', join(1962, A, H - 21), 46)}
    ${band('s', `M${x(1861)} ${C}H${x(1962) - 60}`, 46)}${band('s', join(1962, C, H + 21), 46)}
    ${band('m', `M${x(1957) - 70} ${M}C${x(1957) - 20} ${M} ${x(1957) - 40} ${A - 12} ${x(1957) + 20} ${A - 4}`, 12)}
    ${band('s', `M${x(1955) - 46} ${C + 12}C${x(1955)} ${C + 12} ${x(1955) - 10} 482 ${x(1955) + 50} 482H${x(1966)}`, 14)}
    ${band('g', run(1962, 1985, H), 88)}
    ${band('a', run(1985, 2007, H), 46)}
    ${band('m', `M${x(1985) - 4} ${H - 38}C${x(1985) + 40} ${H - 38} ${x(1985) + 20} ${M} ${x(1985) + 76} ${M}H${x(2009)}`, 12)}
    ${band('l', run(1939, 1950, B), 40)}
    ${band('l', `M${x(1950) - 1} ${B}C${x(1953) + 6} ${B} ${x(1953) - 12} ${C - 10} ${x(1953) + 40} ${C - 10}H${x(1962) - 60}C${x(1962) - 20} ${C - 10} ${x(1962) - 40} ${H + 30} ${x(1962)} ${H + 30}H${x(1980)}`, 9)}
    ${band('l pointille', `M${x(1980) + 6} ${H + 30}H${x(1985) - 6}`, 9)}`;
}

/* [année d'apparition, x, y, texte, classe] */
const names = [
  [1863, x(1863) - 8, 116, 'Colmant, puis H. Ernault', 'nom'], [1934, x(1934) + 8, 116, 'H. Ernault-Batignolles', 'nom'],
  [1863, x(1863) - 8, 196, 'Paris, puis Cholet', 'lieu'],
  [1861, x(1861) - 8, 366, 'Bouhey', 'nom'], [1914, x(1914) - 8, 366, 'Somua', 'nom'], [1861, x(1861) - 8, 447, 'Saint-Ouen', 'lieu'],
  [1939, x(1939) - 8, 290, 'Noël Ernault', 'nom'], [1939, x(1939) - 8, 363, 'Lisieux', 'lieu l'],
  [1962, x(1962) + 12, 178, 'H. Ernault-Somua', 'nom gros'], [1985, x(1985) + 14, 283, 'Ernault-Toyoda, CATO', 'nom'],
  [1985, x(2009) - 58, 44, 'Somab', 'lieu'], [1957, x(1957) - 206, 67, 'Moulins, 1957', 'lieu'], [1955, x(1966) + 12, 488, 'Saviem (camions)', 'lieu'],
  [1980, x(1980) - 130, 313, 'fin de Lisieux : date non trouvée', 'lieu l'],
];

function tree() {
  const years = [1870, 1890, 1910, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000];
  /* La même filiation deux fois : en veilleuse, puis en couleur sous une fenêtre que l'outil ouvre en avançant. */
  return `<svg viewBox="0 -26 1420 571" role="img" aria-labelledby="rec-t rec-d">
    <title id="rec-t">La filiation des trois maisons</title>
    <desc id="rec-d">Ernault à Paris puis Cholet, Noël Ernault à Lisieux et Somua à Saint-Ouen se rejoignent. Lisieux entre chez Somua en 1953, les deux ensembles forment H. Ernault-Somua en 1962, repris par Toyoda en 1985.</desc>
    <defs><clipPath id="rec-clip"><rect class="rec-fenetre" x="0" y="0" width="1420" height="545"/></clipPath></defs>
    <g class="rec-axe">${years.map((y) => `<path d="M${x(y)} 24V500"/>${text(x(y), 530, y)}`).join('')}</g>
    <g class="rec-veille" aria-hidden="true">${bands()}</g>
    <g clip-path="url(#rec-clip)">${bands()}</g>
    <g class="rec-outil"><path class="rec-fil" d="M0 24V500"/><path class="rec-pointe" d="M0 24l-13-22h26z"/><path class="rec-copeau" d=""/></g>
    <g class="rec-noms">${names.map(([, px, py, t, c]) => text(px, py, t, c)).join('')}</g>
    <g class="rec-points">${events.map((e, i) => `<circle data-i="${i}" cx="${x(e[0])}" cy="${dotY(e)}" r="8"/>`).join('')}</g>
  </svg>`;
}

/** Copeau enroulé qui se déroule derrière la pointe pendant l'avance. */
function chip(phase) {
  let d = '';
  for (let i = 0; i <= 60; i++) {
    const a = i * 0.42 + phase;
    const r = 7 + i * 0.16;
    d += `${i ? 'L' : 'M'}${(-8 - i * 1.25 - r * Math.cos(a) * 0.5).toFixed(1)} ${(12 - i * 0.12 + r * Math.sin(a)).toFixed(1)}`;
  }
  return d;
}

export function mount(el) {
  el.innerHTML = `
  <div class="rec-tete">
    <h2>Trois maisons, une plaque</h2>
    <p>Deux Ernault sans parenté établie et un Somua finissent sous un seul nom. L'usine de Lisieux vient de la branche la moins connue.</p>
  </div>
  <div class="rec-arbre" tabindex="0" role="region" aria-label="Schéma de filiation, défilable">${tree()}</div>
  <div class="rec-pied">
    <button type="button" class="rec-jouer"></button>
    <button type="button" class="rec-pas" data-pas="-1">Date précédente</button>
    <button type="button" class="rec-pas" data-pas="1">Date suivante</button>
    <label class="rec-regle"><span class="evite">Année</span><input type="range" min="0" max="1000" value="1000" aria-label="Avancer dans le temps"></label>
  </div>
  <div class="rec-legende"><b></b><p></p><figure><button type="button" class="rec-photo" aria-label="Agrandir la photo"><img alt=""></button><figcaption></figcaption></figure></div>
  <dialog class="rec-grand"><img alt=""><p></p><button type="button">Fermer</button></dialog>`;

  const $ = (s) => el.querySelector(s);
  const win = $('.rec-fenetre');
  const tool = $('.rec-outil');
  const curl = $('.rec-copeau');
  const range = $('input');
  const play = $('.rec-jouer');
  const box = $('.rec-arbre');
  const dots = [...el.querySelectorAll('.rec-points circle')];
  const labels = [...el.querySelectorAll('.rec-noms text')];
  const big = $('.rec-grand');
  $('.rec-photo').addEventListener('click', () => { set(false); big.showModal(); });
  big.addEventListener('click', () => big.close());
  const x0 = x(1859), x1 = x(2010);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pos = x1, running = false, last = 0, current = -1, hold = 0;

  function caption(i) {
    if (i === current) return;
    current = i;
    const [year, lane, t, src, photo, alt] = events[i];
    $('.rec-legende').dataset.voie = lane;
    $('.rec-legende b').textContent = year;
    $('.rec-legende p').innerHTML = `${t} <a href="${src}" rel="noopener">source</a>`;
    for (const img of el.querySelectorAll('.rec-legende img, .rec-grand img')) { img.src = base + photo; img.alt = alt; }
    $('.rec-legende figcaption').textContent = $('.rec-grand p').textContent = alt;
    dots.forEach((d, k) => d.classList.toggle('actif', k === i));
  }

  function render() {
    win.setAttribute('width', pos);
    tool.setAttribute('transform', `translate(${pos} 0)`);
    curl.setAttribute('d', running ? chip(pos * 0.09) : '');
    range.value = ((pos - x0) / (x1 - x0)) * 1000;
    let i = 0;
    events.forEach((e, k) => { if (x(e[0]) <= pos + 0.5) i = k; });
    dots.forEach((d, k) => d.classList.toggle('passe', x(events[k][0]) <= pos + 0.5));
    labels.forEach((t, k) => t.classList.toggle('passe', x(names[k][0]) <= pos + 0.5));
    if (running && i !== current) hold = 2600;
    caption(i);
    if (running && box.scrollWidth > box.clientWidth) box.scrollLeft = (pos / 1420) * box.scrollWidth - box.clientWidth / 2;
  }

  function tick(now) {
    if (!running) return;
    const dt = Math.min(60, now - last);
    last = now;
    if (hold > 0) hold -= dt;
    else pos = Math.min(x1, pos + dt * 0.24);
    if (pos >= x1) set(false);
    render();
    requestAnimationFrame(tick);
  }

  function set(on) {
    running = on;
    play.textContent = on ? 'Arrêter' : 'Dérouler l\'histoire';
    if (on) { if (pos >= x1 - 1) { pos = x0; current = -1; } last = performance.now(); requestAnimationFrame(tick); }
  }

  play.addEventListener('click', () => { set(!running); render(); });
  range.addEventListener('input', () => { set(false); pos = x0 + (range.value / 1000) * (x1 - x0); render(); });
  dots.forEach((d, i) => d.addEventListener('click', () => { set(false); pos = x(events[i][0]) + 1; render(); }));
  el.querySelectorAll('.rec-pas').forEach((b) => b.addEventListener('click', () => {
    set(false);
    const i = Math.max(0, Math.min(events.length - 1, current + Number(b.dataset.pas)));
    pos = x(events[i][0]) + 1;
    render();
    if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: (pos / 1420) * box.scrollWidth - box.clientWidth / 2, behavior: 'smooth' });
  }));
  set(false);
  render();

  let started = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !started && !still) { started = true; set(true); }
    else if (!e.isIntersecting && running) set(false);
  }, { threshold: 0.55 }).observe(box);
}
