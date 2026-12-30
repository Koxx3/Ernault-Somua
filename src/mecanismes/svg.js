const NS = 'http://www.w3.org/2000/svg';
export const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); return e; };
export const el = (n, a = {}, p) => { const e = set(document.createElementNS(NS, n), a); if (p) p.append(e); return e; };
export const f = (v) => Math.round(v * 100) / 100;
export const d = (pts, clos = true) => 'M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + (clos ? 'Z' : '');
export const cercle = (r) => `M${r} 0A${r} ${r} 0 1 0 ${-r} 0A${r} ${r} 0 1 0 ${r} 0Z`;
export const rect = (p, x, y, w, h, c, rx = 0) => el('rect', { x: f(x), y: f(y), width: f(Math.max(0, w)), height: f(Math.max(0, h)), rx, class: c }, p);
export const ligne = (p, x1, y1, x2, y2, c) => el('line', { x1: f(x1), y1: f(y1), x2: f(x2), y2: f(y2), class: c }, p);
export function mot(p, x, y, s, a = 'start', c = '') {
  const t = el('text', { x: f(x), y: f(y), 'text-anchor': a, class: 'meca-mot ' + c }, p);
  t.textContent = s;
  return t;
}
/* Cote : étiquette jaune, texte encre. */
export function cote(p, x, y, s, larg) {
  const g = el('g', {}, p), w = larg || s.length * 8.7 + 16;
  const r = rect(g, -w / 2, -13, w, 26, 'meca-cote', 4);
  const t = mot(g, 0, 5.5, s, 'middle', 'meca-mot-cote');
  g.maj = (xx, yy, ss) => {
    set(g, { transform: `translate(${f(xx)} ${f(yy)})` });
    if (ss !== undefined && ss !== t.textContent) { t.textContent = ss; const l = ss.length * 8.7 + 16; set(r, { x: -l / 2, width: l }); }
  };
  g.maj(x, y);
  return g;
}
export const nb = (v, n = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: n, maximumFractionDigits: n });

/* Commandes HTML */
export function choix(hote, nom, legende, options, valeur, cb) {
  const fs = document.createElement('fieldset');
  fs.className = 'meca-choix';
  fs.innerHTML = `<legend>${legende}</legend><div>` + options.map(([v, t]) =>
    `<label><input type="radio" name="meca-${nom}" value="${v}"${String(v) === String(valeur) ? ' checked' : ''}><span>${t}</span></label>`).join('') + '</div>';
  fs.addEventListener('change', (e) => cb(e.target.value));
  hote.append(fs);
  return fs;
}
let rang = 0;
export function curseur(hote, legende, a, cb) {
  const l = document.createElement('div'), id = 'meca-c' + ++rang;
  l.className = 'meca-curseur';
  l.innerHTML = `<label for="${id}">${legende}</label><output for="${id}"></output>
    <button type="button" aria-label="Diminuer : ${legende}">−</button><input type="range" id="${id}"><button type="button" aria-label="Augmenter : ${legende}">+</button>`;
  const i = l.querySelector('input'), o = l.querySelector('output');
  l.querySelectorAll('button').forEach((b, k) => b.addEventListener('click', () => { i.value = +i.value + (k ? 1 : -1) * (a.saut || a.pas); cb(+i.value); }));
  Object.assign(i, { min: a.min, max: a.max, step: a.pas, value: a.val });
  const maj = (v, s) => { i.value = v; o.textContent = s; i.setAttribute('aria-valuetext', s); i.style.setProperty('--part', ((i.value - i.min) / (i.max - i.min)) * 100 + '%'); };
  i.addEventListener('input', () => cb(+i.value));
  hote.append(l);
  return { maj, input: i };
}
export function bouton(hote, texte, cb) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'meca-bouton'; b.textContent = texte;
  b.addEventListener('click', cb);
  hote.append(b);
  return b;
}
export function lecture(hote, lignes) {
  const dl = document.createElement('dl');
  dl.className = 'meca-lecture';
  dl.innerHTML = lignes.map((t) => `<div><dt>${t}</dt><dd></dd></div>`).join('');
  hote.prepend(dl);
  const dd = [...dl.querySelectorAll('dd')];
  return (...v) => v.forEach((s, i) => { if (dd[i].textContent !== s) dd[i].textContent = s; });
}
