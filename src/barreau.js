/* Avancement de lecture : un barreau brut que l'outil tourne à mesure qu'on descend la page. */
const RAW = 4.6;
const profile = (t) => {
  const s = Math.sin(t * Math.PI * 9);
  return 2.4 + (Math.abs(s) > 0.92 ? 1.6 : 0) + 0.7 * Math.sin(t * 23) + (t % 0.21 < 0.015 ? -1 : 0);
};

export function mountBar(el) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const bar = document.createElementNS(ns, 'path');
  const tool = document.createElementNS(ns, 'path');
  bar.setAttribute('fill', '#8fa19b');
  tool.setAttribute('fill', '#e5491f');
  svg.append(bar, tool);
  el.append(svg);
  const links = [...document.querySelectorAll('.haut nav a')];
  const targets = links.map((a) => document.querySelector(a.getAttribute('href')));
  let queued = false;

  function draw() {
    queued = false;
    const w = el.clientWidth;
    if (!w) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    const cut = max > 0 ? Math.min(1, scrollY / max) * w : 0;
    svg.setAttribute('viewBox', `0 0 ${w} 12`);
    const top = [];
    const bottom = [];
    for (let x = 0; x <= cut; x += 3) {
      const r = Math.max(1, profile(x / w));
      top.push(`${x} ${5 - r}`);
      bottom.unshift(`${x} ${5 + r}`);
    }
    bar.setAttribute('d', `M${[...top, `${cut} ${5 - RAW}`, `${w} ${5 - RAW}`, `${w} ${5 + RAW}`, `${cut} ${5 + RAW}`, ...bottom].join('L')}Z`);
    tool.setAttribute('d', `M${cut} 5l5 7h7V2.4Z`);
    let on = -1;
    targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < innerHeight * 0.4) on = i; });
    links.forEach((a, i) => (i === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  new ResizeObserver(ask).observe(document.body);
  draw();
}
