/* Bande son de l'atelier : vrais enregistrements (sources et licences dans docs/recherche/sons.md).
   Le navigateur interdit le son avant un geste : il démarre donc au premier clic, sauf si le visiteur l'a coupé.
   Commande : window.dispatchEvent(new CustomEvent('machine', { detail: { source, broche, effort, clac, chute } })). */
import './style.css';

const KEY = 'somua-son';
const URL_BASE = `${import.meta.env.BASE_URL}sons/`;
const PAD = 0.25;      // les boucles sont prolongées d'autant à chaque bout : le retard de décodage du MP3 ne s'entend pas
const VOLUME = 2.2;    // le limiteur retient les clacs et les chutes

const LOOPS = ['atelier', 'usine', 'tour', 'copeau', 'fraiseuse'];
const CLACS = ['clac-1', 'clac-2', 'clac-3', 'clac-4'];
const DROPS = ['chute-1', 'chute-2', 'chute-3', 'chute-4', 'chute-5', 'chute-6'];
const SHOTS = ['demarrage', 'arret', ...CLACS, ...DROPS];

/* atelier et usine : niveaux des deux ambiances ; coupure : filtre passe-bas (Hz) ; machine : présence des machines */
const SCENES = {
  tour: { atelier: 0.5, usine: 0.3, coupure: 9000, machine: 1, salle: 0.18 },
  atelier: { atelier: 0.65, usine: 0.3, coupure: 12000, machine: 0.85, salle: 0.24 },
  boite: { atelier: 0.5, usine: 0.3, coupure: 8000, machine: 0.95, salle: 0.18 },
  mecanismes: { atelier: 0.5, usine: 0.3, coupure: 8000, machine: 0.9, salle: 0.18 },
  gamme: { atelier: 0.55, usine: 0.4, coupure: 9000, machine: 0.85, salle: 0.26 },
  lisieux: { atelier: 0.35, usine: 0.75, coupure: 9000, machine: 0.7, salle: 0.45 },
  recit: { atelier: 0.45, usine: 0.5, coupure: 6000, machine: 0.7, salle: 0.35 },
};
/* où chaque machine se trouve ; ailleurs on ne l'entend que de loin */
const HOMES = { tour: ['tour'], atelier: ['atelier'], boite: ['boite'], fraiseuse: ['atelier', 'mecanismes', 'gamme'] };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* 80 tr/min donne 0,7 et 2000 tr/min donne 1,4 : une octave pour toute la gamme de vitesses */
const rateOf = (rpm) => clamp(0.7 * (Math.max(rpm, 1) / 80) ** (Math.LN2 / Math.log(25)), 0.7, 1.4);

let ctx = null;
let g = null;            // les nœuds
let ready = null;        // promesse de chargement
let on = false;
let scene = 'tour';
let sleepTimer = 0;
let last = {};           // dernière variante jouée par famille
let lastShot = {};
const buffers = {};
const states = {};       // par machine : { broche, effort, t }

const save = (v) => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* stockage refusé */ } };
const refused = () => { try { return localStorage.getItem(KEY) === '0'; } catch { return false; } };

const glide = (param, v, tau) => {
  const t = ctx.currentTime;
  param.cancelScheduledValues(t);
  param.setTargetAtTime(v, t, tau);
};

function gainTo(dest, v = 0) {
  const n = ctx.createGain();
  n.gain.value = v;
  n.connect(dest);
  return n;
}

/* réponse courte d'une halle : premières réflexions puis traîne qui s'assourdit */
function hall() {
  const len = Math.round(ctx.sampleRate * 1.3);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let low = 0;
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      const k = 0.55 * Math.exp(-t * 2.2) + 0.05;
      low += k * (Math.random() * 2 - 1 - low);
      d[i] = t < 0.012 ? 0 : low * Math.exp(-t * 4.6);
    }
    for (const ms of c ? [17, 31, 52] : [14, 37, 47]) d[Math.round(ms * ctx.sampleRate / 1000)] += 0.35;
  }
  return buf;
}

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' });
  g = {};
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.knee.value = 10;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.22;
  limiter.connect(ctx.destination);
  g.master = gainTo(limiter, 0);

  g.tone = ctx.createBiquadFilter();
  g.tone.type = 'lowpass';
  g.tone.Q.value = 0.4;
  g.tone.frequency.value = SCENES[scene].coupure;
  g.tone.connect(g.master);

  const room = ctx.createConvolver();
  room.buffer = hall();
  room.connect(g.master);
  g.send = gainTo(room, SCENES[scene].salle);
  g.near = gainTo(g.master, 1);
  g.near.connect(g.send);

  g.pan = ctx.createStereoPanner();
  g.pan.pan.value = -0.2;
  g.pan.connect(g.near);
  g.level = {
    atelier: gainTo(g.tone),
    usine: gainTo(g.tone),
    tour: gainTo(g.pan),
    copeau: gainTo(g.pan),
    fraiseuse: gainTo(g.pan),
  };
  g.src = {};
  /* le système peut couper le contexte (appel, autre application) : on le dit au bouton */
  ctx.addEventListener('statechange', paint);
}

async function load(name) {
  const r = await fetch(`${URL_BASE}${name}.mp3`);
  if (!r.ok) throw new Error(`${name} : ${r.status}`);
  buffers[name] = await ctx.decodeAudioData(await r.arrayBuffer());
  if (LOOPS.includes(name)) {
    const s = ctx.createBufferSource();
    s.buffer = buffers[name];
    s.loop = true;
    s.loopStart = PAD;
    s.loopEnd = PAD + loopLength(buffers[name].duration);
    s.connect(g.level[name]);
    s.start(0, PAD);
    g.src[name] = s;
    mix(0.6);
  }
}
/* les boucles durent un nombre entier de secondes ; le reste du fichier est la marge et le bourrage du MP3 */
const loopLength = (d) => Math.floor(d - 2 * PAD + 0.02);

function loadAll() {
  ready ??= (async () => {
    /* l'ambiance d'abord, les déclenchements ensuite */
    const names = [...LOOPS, ...SHOTS];
    const first = await Promise.allSettled(names.slice(0, 3).map(load));
    const rest = await Promise.allSettled(names.slice(3).map(load));
    const ko = [...first, ...rest].filter((r) => r.status === 'rejected');
    ko.forEach((r) => console.warn('son', r.reason));
    if (ko.length === names.length) { ready = null; throw new Error('aucun son chargé'); }
  })();
  return ready;
}

/* le voisin d'atelier : une machine tourne toujours quelque part, elle attaque une passe puis se dégage */
const neighbour = { source: 'tour', broche: 420, effort: 0 };
let lifeTimer = 0;
function life() {
  clearTimeout(lifeTimer);
  if (!on || document.hidden) return;
  neighbour.effort = neighbour.effort ? 0 : 0.5 + Math.random() * 0.4;
  if (!neighbour.effort) { neighbour.source = Math.random() < 0.6 ? 'tour' : 'fraiseuse'; neighbour.broche = 250 + Math.random() * 600; }
  mix(0.5);
  if (Math.random() < 0.6) shot(pick(Math.random() < 0.5 ? CLACS : DROPS), { gain: 0.22, rate: around(0.95, 0.08), pan: around(0, 0.8) });
  lifeTimer = setTimeout(life, 3500 + Math.random() * 5000);
}

/* la machine qu'on entend : celle de la section visible, sinon la dernière en marche, de loin */
function audible() {
  const all = Object.entries(states).sort((a, b) => b[1].t - a[1].t);
  const here = all.find(([k, s]) => HOMES[k].includes(scene) && s.broche > 0);
  if (here) return { source: here[0], ...here[1], near: 1 };
  const far = all.find(([, s]) => s.broche > 0);
  if (far) return { source: far[0], ...far[1], near: 0.4 };
  return { ...neighbour, near: 0.4 };
}

function mix(tau = 0.25) {
  if (!ctx) return;
  const s = SCENES[scene];
  const slow = Math.max(tau, 0.25);
  glide(g.level.atelier.gain, s.atelier, slow);
  glide(g.level.usine.gain, s.usine, slow);
  glide(g.tone.frequency, s.coupure, slow);
  glide(g.send.gain, s.salle, slow);

  const m = audible();
  const run = m && m.broche > 0;
  /* en dessous de 80 tr/min la machine démarre ou s'arrête : le niveau suit la rampe */
  const amp = run ? s.machine * m.near * Math.min(1, m.broche / 80) ** 0.5 : 0;
  const mill = m?.source === 'fraiseuse';
  const rate = rateOf(m?.broche ?? 0);
  const speed = clamp((rate - 0.7) / 0.7, 0, 1);
  const body = amp * (0.4 + 0.25 * speed);
  const cut = clamp(m?.effort ?? 0, 0, 1);
  const stop = run ? tau : Math.max(tau, 0.45);
  glide(g.level.tour.gain, mill ? 0 : body, stop);
  glide(g.level.fraiseuse.gain, mill ? body * 1.15 : 0, stop);
  glide(g.level.copeau.gain, amp * 0.8 * cut ** 0.7, Math.min(stop, 0.14));
  glide(g.pan.pan, mill ? 0.2 : -0.2, 0.4);
  for (const k of ['tour', 'fraiseuse']) if (g.src[k]) glide(g.src[k].playbackRate, run ? rate : 0.7, run ? 0.35 : 0.6);
  /* le bruit de coupe monte moins que la broche : sa couleur vient surtout de l'outil */
  if (g.src.copeau) glide(g.src.copeau.playbackRate, 1 + (rate - 1) * 0.5, 0.35);
}

function shot(name, { gain = 1, rate = 1, pan = 0, minGap = 0 } = {}) {
  const buf = buffers[name];
  if (!on || !buf || ctx.state !== 'running') return;
  const family = name.replace(/-\d+$/, '');
  const now = ctx.currentTime;
  if (now - (lastShot[family] ?? -9) < minGap) return;
  lastShot[family] = now;
  const s = ctx.createBufferSource();
  s.buffer = buf;
  s.playbackRate.value = rate;
  const p = ctx.createStereoPanner();
  p.pan.value = clamp(pan, -1, 1);
  const v = ctx.createGain();
  v.gain.value = gain;
  s.connect(v).connect(p).connect(g.near);
  s.onended = () => p.disconnect();
  s.start();
}

function pick(list) {
  const family = list[0];
  let i;
  do i = Math.floor(Math.random() * list.length); while (i === last[family]);
  last[family] = i;
  return list[i];
}
const around = (v, d) => v + (Math.random() * 2 - 1) * d;

function onMachine({ detail }) {
  if (!detail || !HOMES[detail.source]) return;
  const { source, broche, effort, clac, chute } = detail;
  const s = states[source] ??= { broche: 0, effort: 0, t: 0 };
  const before = s.broche;
  if (Number.isFinite(broche)) s.broche = Math.max(0, broche);
  if (Number.isFinite(effort)) s.effort = effort;
  s.t = performance.now();
  if (!ctx || !on) return;
  /* une machine qui s'arrête parce qu'elle sort de l'écran ne doit pas claquer dans la section suivante */
  if (!HOMES[source].includes(scene)) { mix(0.5); return; }
  const near = SCENES[scene].machine;
  if (!before && s.broche > 0) shot('demarrage', { gain: 0.6 * near, pan: -0.2, minGap: 1.5 });
  /* arrêt net seulement : quand la broche ralentit en rampe, les boucles la suivent jusqu'à zéro */
  if (before > 80 && !s.broche) shot('arret', { gain: 0.6 * near, pan: -0.2, minGap: 1.5 });
  if (clac) shot(pick(CLACS), { gain: around(0.62, 0.1) * near, rate: around(1, 0.07), pan: around(-0.25, 0.15), minGap: 0.06 });
  if (chute) shot(pick(DROPS), { gain: around(0.4, 0.12) * near, rate: around(1.05, 0.12), pan: around(0.15, 0.3), minGap: 0.09 });
  mix(0.18);
}

/* ---------- marche, arrêt, bouton ---------- */

let button = null;
function paint() {
  if (!button) return;
  const live = on && ctx?.state === 'running';
  button.classList.toggle('actif', live);
  button.lastElementChild.textContent = live ? 'Couper le son' : 'Mettre le son';
  button.title = live ? "Couper le son de l'atelier" : "Écouter le son de l'atelier";
}

function sleep(fade) {
  if (!ctx) return;
  glide(g.master.gain, 0, fade / 4);
  clearTimeout(sleepTimer);
  sleepTimer = setTimeout(() => ctx.suspend(), fade * 1000 + 60);
}

async function wake() {
  clearTimeout(sleepTimer);
  await ctx.resume();
  if (!on || document.hidden) return;
  mix(0.4);
  glide(g.master.gain, VOLUME, 0.35);
  life();
  paint();
}

async function turnOn() {
  on = true;
  if (!ctx) build();
  try {
    await Promise.all([wake(), loadAll()]);
  } catch (e) {
    console.warn('son', e);
    turnOff();
    button.title = 'Le son est indisponible';
  }
}
function turnOff() {
  on = false;
  sleep(0.7);
  paint();
}

export function mount(el) {
  if (!el || button) return;
  if (el.tagName === 'BUTTON') button = el;
  else { button = document.createElement('button'); el.append(button); }
  if (!(window.AudioContext || window.webkitAudioContext)) { el.hidden = true; return; }
  el.hidden = false;
  button.type = 'button';
  button.classList.add('son-bouton');
  button.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><g class="son-ondes"><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18.2 6.5a7.8 7.8 0 0 1 0 11"/></g><path class="son-barre" d="M16 9.5l5 5m0-5l-5 5"/></svg><span>Son de l'atelier</span>`;
  paint();

  button.addEventListener('click', () => {
    dropGesture();
    const live = on && ctx?.state === 'running';
    save(!live);
    if (live) turnOff(); else turnOn();
  });

  /* le navigateur exige un geste avant de laisser passer le son : le premier clic, où qu'il soit, suffit */
  const kinds = ['pointerup', 'keydown'];
  const gesture = (e) => {
    if (button.contains(e.target) || e.key === 'Tab' || e.key === 'Escape') return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    dropGesture();
    turnOn();
  };
  const dropGesture = () => kinds.forEach((k) => window.removeEventListener(k, gesture, true));
  if (!refused()) kinds.forEach((k) => window.addEventListener(k, gesture, true));

  window.addEventListener('machine', onMachine);
  document.addEventListener('visibilitychange', () => {
    if (!on || !ctx) return;
    if (document.hidden) sleep(0.25); else wake();
  });

  const io = new IntersectionObserver((list) => {
    for (const e of list) if (e.isIntersecting) scene = e.target.id;
    mix(0.9);
  }, { rootMargin: '-45% 0px -45% 0px' });
  for (const id of Object.keys(SCENES)) { const s = document.getElementById(id); if (s) io.observe(s); }
}

/* mentions à afficher dans la section des sources : la licence CC BY l'exige pour les trois premières */
export const CREDITS = [
  { titre: 'Tour Atlas des années 1940', auteur: 'KeyKrusher', licence: 'CC BY 4.0', url: 'https://freesound.org/people/KeyKrusher/sounds/160545/' },
  { titre: 'Leviers d\'un tracteur Fordson Major', auteur: 'Yle Arkisto', licence: 'CC BY 4.0', url: 'https://freesound.org/people/YleArkisto/sounds/333999/' },
  { titre: 'Perceuse à colonne dans l\'acier', auteur: 'MattRuthSound', licence: 'CC BY 4.0', url: 'https://freesound.org/people/MattRuthSound/sounds/382952/' },
  { titre: 'Tournage de l\'acier sur un tour Atlas', auteur: 'rocdonald', licence: 'CC0', url: 'https://freesound.org/people/rocdonald/sounds/530768/' },
  { titre: 'Atelier de charpente métallique', auteur: 'jodybruchon', licence: 'CC0', url: 'https://freesound.org/people/jodybruchon/sounds/475217/' },
  { titre: 'Halle d\'usine et pont roulant', auteur: 'craigsmith', licence: 'CC0', url: 'https://freesound.org/people/craigsmith/sounds/438133/' },
  { titre: 'Levier métallique', auteur: 'timgormly', licence: 'CC0', url: 'https://freesound.org/people/timgormly/sounds/151271/' },
  { titre: 'Chute de fil d\'acier dur', auteur: 'MeanRaccoon', licence: 'CC0', url: 'https://freesound.org/people/MeanRaccoon/sounds/829694/' },
  { titre: 'Chutes de barres en tôle d\'acier', auteur: 'Joseph Sardin, BigSoundBank', licence: 'CC0', url: 'https://bigsoundbank.com/falling-sheet-steel-bar-3-s1773.html' },
];

/* pour l'essai automatique, en développement seulement */
export const probe = import.meta.env.DEV ? () => ({
  etat: ctx?.state, on, scene, sons: Object.keys(buffers), durees: Object.fromEntries(Object.entries(buffers).map(([k, b]) => [k, +b.duration.toFixed(3)])),
  gains: g && Object.fromEntries(Object.entries(g.level).map(([k, n]) => [k, +n.gain.value.toFixed(3)])),
  maitre: g?.master.gain.value, coupure: g?.tone.frequency.value,
  vitesse: g?.src.tour?.playbackRate.value, tirs: { ...lastShot }, noeuds: g, ctx,
}) : undefined;
