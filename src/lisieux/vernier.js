/* Curseur temporel en pied à coulisse : l'écart entre les becs mesure les années écoulées depuis la première photo. */
const L = 34;                       // place du bec fixe
const TOP = 16, BEAM = 62, LOW = 46, JAW = 30;

export function createVernier(host, { years, index = 0, label, onChange }) {
  const y0 = years[0], y1 = years[years.length - 1];
  host.classList.add('lis-vernier');
  host.innerHTML = `<svg class="lis-regle" aria-hidden="true"></svg>
    <span class="lis-ecart" aria-hidden="true"></span>
    ${years.map((y, i) => `<button type="button" tabindex="-1" data-i="${i}" aria-hidden="true">${y}</button>`).join('')}
    <div class="lis-coulisse" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="${y0}" aria-valuemax="${y1}"><svg aria-hidden="true"></svg><b></b></div>`;
  const rule = host.querySelector('.lis-regle'), slide = host.querySelector('.lis-coulisse'), gap = host.querySelector('.lis-ecart');
  const tag = slide.querySelector('b'), marks = [...host.querySelectorAll('button')];
  let w = 0, sw = 104, span = 1, cur = index, drag = null;
  const xOf = (y) => L + (y - y0) / (y1 - y0) * span;

  function draw() {
    w = host.clientWidth; if (!w) return;
    sw = w < 560 ? 84 : 118; span = w - L - sw - 8;
    const b = TOP + BEAM;
    let t = '';
    for (let y = y0; y <= y1; y++) {
      const h = y % 10 === 0 ? 22 : y % 5 === 0 ? 15 : 9;
      if (span < 420 && y % 2 && y % 5) continue;
      t += `M${xOf(y).toFixed(1)} ${b}v${-h}`;
    }
    rule.setAttribute('viewBox', `0 0 ${w} ${b + LOW + JAW}`);
    rule.style.height = `${b + LOW + JAW}px`;
    rule.innerHTML = `<path class="corps" d="M0 ${TOP}H${w - 4}V${b}H${L}V${b + LOW + JAW - 4}L${L - 8} ${b + LOW + JAW - 14}L0 ${b + 26}Z"/><path class="grad" d="${t}"/>`;
    const s = slide.querySelector('svg');
    s.setAttribute('viewBox', `0 0 ${sw} ${b + LOW + JAW}`);
    s.style.width = slide.style.width = `${sw}px`; s.style.height = slide.style.height = `${b + LOW + JAW}px`;
    let v = '';
    for (let k = 0; k <= 10; k++) v += `M${(1 + k * (sw - 14) / 10).toFixed(1)} ${b}v${k % 5 ? 7 : 12}`;
    s.innerHTML = `<path class="corps" d="M0 ${TOP}V2H${sw - 8}Q${sw} 2 ${sw} 10V${TOP}Z M0 ${b}H${sw}V${b + LOW - 8}Q${sw} ${b + LOW} ${sw - 8} ${b + LOW}H26L8 ${b + LOW + JAW - 14}L0 ${b + LOW + JAW - 4}Z"/>
      <path class="grad" d="${v}"/><path class="index" d="M1 ${TOP}V${b}"/>`;
    tag.style.top = `${b + 13}px`;
    marks.forEach((m, i) => { m.style.left = `${xOf(years[i]) + 5}px`; m.style.top = `${TOP}px`; });
    gap.style.top = `${b + 12}px`;
    place(xOf(years[cur]));
  }
  function place(x) {
    slide.style.transform = `translateX(${x}px)`;
    const y = Math.round(y0 + (x - L) / span * (y1 - y0));
    const open = x - L;
    gap.textContent = open > 84 ? `${y - y0} ans` : '';
    gap.style.left = `${L}px`; gap.style.width = `${Math.max(0, open)}px`;
  }
  function show(i) {
    cur = i; tag.textContent = years[i];
    slide.setAttribute('aria-valuenow', years[i]); slide.setAttribute('aria-valuetext', `Photo de ${years[i]}`);
    marks.forEach((m, k) => m.classList.toggle('on', k === i));
  }
  const go = (i) => { i = Math.max(0, Math.min(years.length - 1, i)); if (i !== cur) { show(i); onChange(i); } place(xOf(years[i])); };
  const nearest = (x) => years.reduce((a, y, i) => (Math.abs(xOf(y) - x) < Math.abs(xOf(years[a]) - x) ? i : a), 0);

  host.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const x = e.clientX - host.getBoundingClientRect().left;
    const on = e.target.closest('.lis-coulisse');
    drag = { off: on ? x - xOf(years[cur]) : 0, x0: x, moved: false };
    host.setPointerCapture(e.pointerId);
    if (!on) go(e.target.dataset.i ? +e.target.dataset.i : nearest(x));
  });
  host.addEventListener('pointermove', (e) => {
    if (!drag) return;
    let x = e.clientX - host.getBoundingClientRect().left;
    if (!drag.moved && Math.abs(x - drag.x0) < 4) return;
    drag.moved = true; host.classList.add('tire');
    x = Math.max(L, Math.min(L + span, x - drag.off));
    const i = nearest(x); if (i !== cur) { show(i); onChange(i); }
    place(x);
  });
  const end = () => { if (!drag) return; drag = null; host.classList.remove('tire'); place(xOf(years[cur])); };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  slide.addEventListener('keydown', (e) => {
    const k = { ArrowRight: cur + 1, ArrowUp: cur + 1, ArrowLeft: cur - 1, ArrowDown: cur - 1, Home: 0, End: years.length - 1 }[e.key];
    if (k === undefined) return; e.preventDefault(); go(k);
  });
  show(cur); draw(); new ResizeObserver(draw).observe(host);
  return { set(i) { if (i !== cur) { show(i); place(xOf(years[i])); } } };
}
