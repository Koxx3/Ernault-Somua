/* Photos aériennes superposées dans un même cadre de 1920 x 1280 pixels, avec balayage avant / après. */
import { EPOCHS, FACTORY, TRACED } from './donnees.js';

const W = 1920, H = 1280, FOCUS = [1030, 598], LAST = EPOCHS.length - 1;
const src = (y) => `${import.meta.env.BASE_URL}lisieux/${y}.webp`;
const poly = (c) => `M${c.map((p) => p.join(' ')).join('L')}Z`;
const line = (c) => `M${c.map((p) => p.join(' ')).join('L')}`;
const LABELS = [
  ['usine', "L'usine", 728, 748], ['rue', 'Rue Henri-Papin', 822, 398],
  ['rail', 'Voie ferrée', 1130, 640], ['route', 'Route de Falaise', 690, 640],
];

export function contourOf(site, y) { return TRACED[y] || site.bat.find((b) => b.id === FACTORY).c; }

export function mountTime(stage, site) {
  const over = (y) => `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <path class="lis-l route" d="${site.rues['Route de Falaise'].map(line).join('')}"/>
    <path class="lis-l rue" d="${site.rues['Rue Henri Papin'].map(line).join('')}"/>
    <path class="lis-l rail" d="${site.rail.map(line).join('')}"/>
    <path class="lis-l usine" d="${poly(contourOf(site, y))}"/></svg>`;
  stage.innerHTML = `<div class="lis-plan">
      <div class="lis-couche avant">${EPOCHS.map((e) => `<img alt="" width="${W}" height="${H}" decoding="async" data-y="${e.y}">`).join('')}<div></div></div>
      <div class="lis-couche apres"><img alt="" width="${W}" height="${H}" decoding="async" src="${src(EPOCHS[LAST].y)}">${over(EPOCHS[LAST].y)}</div>
    </div>
    ${LABELS.map(([k, t]) => `<span class="lis-repere ${k}">${t}</span>`).join('')}
    <div class="lis-volet" role="slider" tabindex="0" aria-label="Limite entre la photo choisie et celle de 2026" aria-valuemin="0" aria-valuemax="100">
      <span class="g"></span><i aria-hidden="true"></i><span class="d">${EPOCHS[LAST].y}</span></div>`;
  const plan = stage.querySelector('.lis-plan'), before = stage.querySelector('.avant'), after = stage.querySelector('.apres');
  const shade = before.querySelector('div'), grip = stage.querySelector('.lis-volet'), left = grip.querySelector('.g');
  const imgs = [...before.querySelectorAll('img')], tags = LABELS.map(([k]) => stage.querySelector(`.lis-repere.${k}`));
  let solo = false, s = 1, tx = 0, ty = 0, cut = null, i = 0;

  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w) return;
    s = Math.max(w / W, h / H, Math.min(1.12, w / 720));
    const panel = w > 900 ? 380 : 0;            // la légende couvre le bas à gauche sur grand écran
    tx = Math.min(0, Math.max(w - W * s, (w + panel) / 2 - FOCUS[0] * s));
    if (cut === null) cut = (FOCUS[0] * s + tx) / w;
    ty = Math.min(0, Math.max(h - H * s, h / 2 - FOCUS[1] * s));
    plan.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
    stage.style.setProperty('--lis-trait', `${3 / s}px`);
    tags.forEach((t, k) => { t.style.transform = `translate(${LABELS[k][2] * s + tx}px,${LABELS[k][3] * s + ty}px)`; });
    wipe(cut);
  }
  function wipe(v) {
    cut = Math.max(.02, Math.min(.98, v));
    const px = cut * stage.clientWidth;
    grip.style.transform = `translateX(${px}px)`;
    grip.setAttribute('aria-valuenow', Math.round(cut * 100));
    after.style.clipPath = `inset(0 0 0 ${(px - tx) / s}px)`;
  }
  function set(n) {
    i = n; const y = EPOCHS[i].y;
    if (!imgs[i].getAttribute('src')) imgs[i].src = src(y);
    imgs.forEach((im, k) => im.classList.toggle('on', k === i));
    shade.innerHTML = over(y); left.textContent = y;
    stage.classList.toggle('seul', solo || i === LAST);
    stage.setAttribute('aria-label', `Photo aérienne du ${EPOCHS[i].date}`);
  }
  let drag = false;
  const at = (e) => wipe((e.clientX - stage.getBoundingClientRect().left) / stage.clientWidth);
  stage.addEventListener('pointerdown', (e) => { if (e.button || solo || i === LAST) return; drag = true; stage.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse' || e.target.closest('.lis-volet')) at(e); });
  stage.addEventListener('pointermove', (e) => { if (drag) at(e); });
  for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => { drag = false; });
  grip.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -.05, ArrowRight: .05 }[e.key]; if (!d) return; e.preventDefault(); wipe(cut + d);
  });
  set(0); layout(); new ResizeObserver(layout).observe(stage);
  /* les autres époques se chargent ensuite, pour un curseur sans attente */
  setTimeout(() => EPOCHS.forEach((e, k) => { if (!imgs[k].getAttribute('src')) imgs[k].src = src(e.y); }), 1200);
  return { set, compare(on) { solo = !on; set(i); }, toggle(k, on) { stage.classList.toggle(`sans-${k}`, !on); } };
}
