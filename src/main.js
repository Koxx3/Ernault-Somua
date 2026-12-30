import '@fontsource-variable/anybody/standard.css';
import '@fontsource-variable/instrument-sans';
import './tokens.css';
import './base.css';
import { mountBar } from './barreau.js';

const lots = import.meta.glob('./*/index.js');
const only = location.hostname === '127.0.0.1' && new URLSearchParams(location.search).get('seul');
const sections = only ? [only] : ['tour', 'atelier', 'boite', 'mecanismes', 'gamme', 'lisieux', 'recit', 'sources'];

async function start(id) {
  const el = document.getElementById(id);
  const load = lots[`./${id}/index.js`];
  if (!load) return;
  try {
    (await load()).mount(el);
  } catch (e) {
    console.error(`section ${id}`, e);
  }
}

/* Le premier écran d'abord, puis les autres : les sections réservent leur hauteur, les ancres restent justes. */
await start(sections[0]);
await Promise.all(sections.slice(1).map(start));
document.documentElement.dataset.ready = '1';
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
mountBar(document.querySelector('.barreau'));
lots['./son/index.js']?.().then((m) => m.mount(document.getElementById('son'))).catch((e) => console.error('son', e));
