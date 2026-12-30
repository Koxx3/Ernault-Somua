import '@fontsource-variable/anybody/standard.css';
import '@fontsource-variable/instrument-sans';
import './tokens.css';
import './base.css';
import { mountBar } from './barreau.js';

const lots = import.meta.glob('./*/index.js');
const sections = [['tour', 'tour'], ['lisieux', 'lisieux'], ['recit', 'recit'], ['atelier', 'atelier'], ['mecanismes', 'mecanismes']];

async function start([id, lot]) {
  const el = document.getElementById(id);
  const load = lots[`./${lot}/index.js`];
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
