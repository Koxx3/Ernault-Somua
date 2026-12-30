import { FIRST, SECOND, BELT, MOTOR, stage, gearPath, mesh, rim } from './train.js';

const SP = 150, HA = 290, OUT = 465, MID = 540, INP = 596;
const A = 140, A1 = 56, A2 = 75;                       // entraxes du dessin
const R = {
  back: [(A * 41) / 153, (A * 112) / 153], H: [(A * 43) / 106, (A * 63) / 106], h: [(A * 14) / 96, (A * 82) / 96],
  in: { 21: (A1 * 21) / 62, 31: (A1 * 31) / 63 }, mid: { 41: 37, 37: (A2 * 37) / 83, 32: 28.7 }, out: { 51: (A2 * 51) / 83, 46: (A2 * 46) / 83, 42: (A2 * 42) / 83 },
};
const MX = { 37: 375, 32: 459, 41: 541 };
const IN_AT = [541 - 26, 459];                          // abscisse de la roue de 31
const OUT_AT = [459, 403, 515];                         // abscisse de la roue de 51
const LAY_AT = { V: 492, H: 460, h: 533 };              // abscisse de la roue de 43
const DOG_AT = { V: 360, H: 394, h: 394 };
const SLOW = 60;                                        // ralenti annoncé dans la note

export function draw(host) {
  const gears = [];
  const gear = (id, x, r, z, w, part, shaft, label, on) => {
    gears.push({ id, r, z, w, shaft, on });
    const at = label === 'up' ? `x="0" y="${-r - 7}" text-anchor="middle"` : label === 'down' ? `x="0" y="${r + 20}" text-anchor="middle"`
      : label === 'left' ? `x="${-w / 2 - 5}" y="66" text-anchor="end"` : `x="${w / 2 + 3}" y="-14"`;
    return `<g class="boi-p boi-${part}" data-g="${id}" transform="translate(${x} 0)"><rect x="${-w / 2}" y="${-r}" width="${w}" height="${2 * r}" rx="2"/>
      <path class="boi-dents" transform="translate(${-w / 2} 0)"/><text class="boi-z" ${at}>${z}</text></g>`;
  };
  const shaft = (id, x1, x2, y, r, part) => {
    gears.push({ id, r, z: 6, w: x2 - x1, shaft: id.slice(2) });
    return `<g class="boi-p boi-${part}" data-g="${id}" transform="translate(${x1} ${y})"><rect y="${-r}" width="${x2 - x1}" height="${2 * r}"/><path class="boi-dents boi-canne"/></g>`;
  };
  const belts = [0, 1, 2, 3, 4, 5].map((i) => `<path d="M${161 + i * 20} ${SP}V${OUT}"/>`).join('');
  const bear = (x, y, r) => `<rect class="boi-palier" x="${x - 8}" y="${y - r - 9}" width="16" height="${2 * r + 18}" rx="3"/>`;

  host.innerHTML = `
  <svg class="boi-coupe" viewBox="90 0 690 656" role="img" aria-label="Coupe développée : le moteur et la boîte à six rapports en bas, six courroies, puis la poupée avec la broche et l'arbre de harnais en haut.">
    <rect class="boi-carter" x="98" y="4" width="552" height="392" rx="10"/><rect class="boi-carter" x="338" y="400" width="250" height="252" rx="10"/>
    <g class="boi-p boi-c1" data-on="1"><rect x="110" y="552" width="180" height="90" rx="12"/><rect x="290" y="588" width="60" height="16"/></g>
    <text class="boi-nom boi-sombre" x="200" y="593" text-anchor="middle">moteur</text><text class="boi-nom boi-sombre" x="200" y="614" text-anchor="middle">${MOTOR} tr/min</text>
    ${bear(338, OUT, 9)}${bear(588, OUT, 9)}${bear(338, MID, 9)}${bear(588, MID, 9)}${bear(588, INP, 9)}
    ${shaft('s-I', 338, 584, INP, 9, 'c1')}${shaft('s-M', 346, 584, MID, 10, 'c2')}${shaft('s-O', 272, 584, OUT, 9, 'c3')}
    <g transform="translate(0 ${MID})">${[37, 32, 41].map((z) => gear('m' + z, MX[z], R.mid[z], z, 18, 'c2', 'M', 'side')).join('')}</g>
    <g data-s="in"><g transform="translate(0 ${INP})">${gear('i31', 0, R.in[31], 31, 18, 'c1', 'I', 'down')}${gear('i21', 26, R.in[21], 21, 18, 'c1', 'I', 'down')}<rect class="boi-fourche" x="-16" y="-15" width="6" height="30"/></g></g>
    <g data-s="out"><g transform="translate(0 ${OUT})">${gear('o46', -28, R.out[46], 46, 18, 'c3', 'O', 'up')}${gear('o42', 26, R.out[42], 42, 18, 'c3', 'O', 'up')}${gear('o51', 0, R.out[51], 51, 18, 'c3', 'O', 'up')}</g></g>
    ${bear(98, SP, 17)}${bear(140, SP, 26)}${bear(290, SP, 26)}${bear(300, HA, 11)}${bear(618, HA, 11)}<rect class="boi-palier" x="604" y="${SP - 34}" width="44" height="68" rx="4"/>
    ${shaft('s-F', 90, 664, SP, 17, 'c5')}${shaft('s-D', 136, 334, SP, 26, 'c3')}${shaft('s-E', 306, 612, HA, 11, 'c4')}
    <g class="boi-p boi-c3" data-on="1"><rect x="148" y="${SP - 45}" width="126" height="90" rx="4"/><rect x="148" y="${OUT - 52}" width="126" height="104" rx="4"/><g class="boi-courroies">${belts}</g><g class="boi-marques">${belts}</g></g>
    <g transform="translate(0 ${HA})">${gear('b112', 321, R.back[1], 112, 22, 'c4', 'E', 'left')}</g>
    <g transform="translate(0 ${SP})">${gear('b41', 321, R.back[0], 41, 24, 'c3', 'D', 'up')}${gear('w63', 460, R.H[1], 63, 22, 'c5', 'F', 'up')}${gear('w82', 574, R.h[1], 82, 22, 'c5', 'F', 'up')}</g>
    <g data-s="lay"><g transform="translate(0 ${HA})">${gear('l43', 0, R.H[0], 43, 22, 'c4', 'E', 'down')}${gear('l14', 41, R.h[0], 14, 22, 'c4', 'E', 'down')}<rect class="boi-p boi-c4" data-lay="1" x="11" y="-15" width="20" height="30"/></g>
      <path class="boi-fourche-l" d="M21 384V${HA + 17}"/></g><path class="boi-tige" d="M440 384H640"/>
    <g data-s="dog"><g class="boi-p boi-c5" data-dog="1"><path d="M-28 ${SP - 48}H26V${SP + 48}H-28V${SP + 38}H-8V${SP - 38}H-28Z"/></g>
      <path class="boi-fourche-l" d="M9 34V${SP - 48}"/><text class="boi-nom" x="0" y="${SP - 78}" text-anchor="end">clabot</text></g><path class="boi-tige" d="M340 34H640"/>
    <g class="boi-p boi-c5" data-on="1"><rect x="650" y="${SP - 40}" width="16" height="80"/><rect x="666" y="${SP - 104}" width="60" height="208" rx="5"/></g>
    <g class="boi-mors"><rect/><rect/><rect/></g><rect class="boi-piece" x="726" y="${SP - 30}" width="54" height="60"/>
    <text class="boi-nom" x="697" y="${SP + 130}" text-anchor="middle">broche</text><text class="boi-nom" x="346" y="${HA + 38}">harnais</text>
    <text class="boi-nom" x="602" y="478">boîte à six</text><text class="boi-nom" x="602" y="503">rapports, logée</text><text class="boi-nom" x="602" y="528">dans le socle</text>
  </svg>
  <svg class="boi-bout" viewBox="784 0 252 656" preserveAspectRatio="xMidYMin slice" role="img" aria-label="Les mêmes roues vues en bout : les dents en prise.">
    <rect class="boi-carter" x="786" y="4" width="248" height="392" rx="10"/><rect class="boi-carter" x="786" y="462" width="248" height="140" rx="10"/>
    <g class="boi-roues"></g>
  </svg>`;

  const q = (s) => host.querySelector(s);
  for (const g of gears) { g.el = q(`[data-g="${g.id}"]`); g.teeth = g.el.querySelector('.boi-dents'); }

  /* Vue en bout */
  const wheels = [];
  const box = q('.boi-roues');
  const P = { I: [985, 532], M: [929, 532], O: [854, 532], D: [910, SP], E: [910, HA], F: [910, SP] };
  const wheel = (id, s, r, z, part, hole = 0) => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `translate(${P[s]})`);
    g.setAttribute('class', `boi-p boi-${part}`);
    const lines = !hole && r > 25 ? `<circle class="boi-gorge" r="${r * 0.8}"/><circle class="boi-gorge" r="${r * 0.7}"/>` : '';
    const arm = hole ? [0, 120, 240].map((a) => `<rect x="0" y="-4" width="${hole + 2}" height="8" transform="rotate(${a})"/>`).join('') : `<rect class="boi-clavette" x="${r * 0.7}" y="-2.5" width="${r * 0.1}" height="5"/>`;
    g.innerHTML = `<circle class="boi-primitif" r="${r}"/><g class="boi-tourne">${hole ? arm : ''}<path fill-rule="evenodd" d="${gearPath(z, r, hole)}"/>${lines}${hole ? '' : arm}</g>`;
    box.append(g);
    wheels.push({ id, s, el: g, rot: g.lastChild });
  };
  wheel('w82', 'F', R.h[1], 82, 'c5'); wheel('w63', 'F', R.H[1], 63, 'c5');
  box.insertAdjacentHTML('beforeend', `<circle class="boi-clabot" cx="910" cy="${SP}" r="46"/>`);
  wheel('b112', 'E', R.back[1], 112, 'c4', 88);
  wheel('l43', 'E', R.H[0], 43, 'c4'); wheel('l14', 'E', R.h[0], 14, 'c4');
  wheel('b41', 'D', R.back[0], 41, 'c3');
  box.insertAdjacentHTML('beforeend', `<circle class="boi-ame" cx="910" cy="${SP}" r="19"/><circle class="boi-trou" cx="910" cy="${SP}" r="10"/><circle class="boi-trou" cx="910" cy="${HA}" r="6"/>`);
  wheel('i31', 'I', R.in[31], 31, 'c1'); wheel('i21', 'I', R.in[21], 21, 'c1');
  wheel('m41', 'M', R.mid[41], 41, 'c2'); wheel('m37', 'M', R.mid[37], 37, 'c2'); wheel('m32', 'M', R.mid[32], 32, 'c2');
  wheel('o51', 'O', R.out[51], 51, 'c3'); wheel('o46', 'O', R.out[46], 46, 'c3'); wheel('o42', 'O', R.out[42], 42, 'c3');
  box.insertAdjacentHTML('beforeend', ['I', 'M', 'O'].map((s) => `<circle class="boi-trou" cx="${P[s][0]}" cy="${P[s][1]}" r="6"/>`).join(''));

  const slide = { in: q('[data-s=in]'), out: q('[data-s=out]'), lay: q('[data-s=lay]'), dog: q('[data-s=dog]') };
  const pos = {}, goal = {};
  const t = { I: 0, M: 0, O: 0, D: 0, E: 0, F: 0 };
  let col = 0, range = 'V', first = true, belt = 0;
  const marks = q('.boi-marques'), jaws = [...host.querySelectorAll('.boi-mors rect')];

  function select(r, c) {
    range = r; col = c;
    Object.assign(goal, { in: IN_AT[c < 3 ? 0 : 1], out: OUT_AT[c % 3], lay: LAY_AT[r], dog: DOG_AT[r] });
    const [a, b] = stage(c), back = r !== 'V';
    const live = new Set(['i' + a[0], 'm' + a[1], 'm' + b[0], 'o' + b[1], 'b41', 's-I', 's-M', 's-O', 's-D', 's-F']);
    if (back) for (const id of ['b112', 's-E', r === 'H' ? 'l43' : 'l14', r === 'H' ? 'w63' : 'w82']) live.add(id);
    for (const g of [...gears, ...wheels]) g.el.classList.toggle('boi-on', live.has(g.id));
    for (const w of wheels) w.live = live.has(w.id) || w.id === 'b112';
    for (const w of wheels) w.el.classList.toggle('boi-vu', w.live);
    q('[data-lay]').classList.toggle('boi-on', back);
    q('[data-dog]').classList.toggle('boi-on', !back);
    q('.boi-clabot').classList.toggle('boi-on', !back);
    host.querySelectorAll('[data-on]').forEach((e) => e.classList.add('boi-on'));
    if (first) { Object.assign(pos, goal); first = false; }
  }

  /** dt en secondes, s : fraction de la vitesse du moteur (0 à 1), quick : sans transition. */
  function frame(dt, s, quick) {
    const [a, b] = stage(col), back = range !== 'V', last = range === 'H' ? [43, 63] : [14, 82];
    const dI = (((MOTOR / 60) * 2 * Math.PI) / SLOW) * dt * s, dM = (-dI * a[0]) / a[1], dO = (-dM * b[0]) / b[1], dD = dO * BELT;
    t.I += dI;
    t.M = mesh(t.I, a[0], a[1], Math.PI, t.M + dM);
    t.O = mesh(t.M, b[0], b[1], Math.PI, t.O + dO);
    t.D += dD;
    const dE = (-dD * 41) / 112;
    t.E = mesh(t.D, 41, 112, Math.PI / 2, t.E + dE);
    t.F = back ? mesh(t.E, last[0], last[1], -Math.PI / 2, t.F - (dE * last[0]) / last[1]) : t.F + dD;
    belt = (belt + dD * R.back[0] * 1.2) % 40;
    let moving = false;
    for (const k in goal) {
      const d = goal[k] - pos[k];
      if (Math.abs(d) < 0.3 || quick) pos[k] = goal[k]; else { pos[k] += d * Math.min(1, dt * 9); moving = true; }
      slide[k].setAttribute('transform', `translate(${pos[k].toFixed(1)} 0)`);
    }
    for (const g of gears) g.teeth.setAttribute('d', rim(g.z, g.r, ((t[g.shaft] % 6.283185307) + 6.283185307) % 6.283185307, g.w));
    for (const w of wheels) if (w.live) w.rot.setAttribute('transform', `rotate(${((t[w.s] * 180) / Math.PI).toFixed(2)})`);
    marks.setAttribute('stroke-dashoffset', (-belt).toFixed(1));
    jaws.forEach((j, i) => {
      const x = t.F + (i * 2 * Math.PI) / 3, y = -72 * Math.cos(x), front = Math.sin(x) > -0.05;
      j.setAttribute('x', 726); j.setAttribute('width', 22); j.setAttribute('height', 50); j.setAttribute('y', (SP + y * 0.92 - 25).toFixed(1));
      j.style.opacity = front ? 1 : 0.35;
    });
    return moving;
  }
  return { select, frame, angles: t };
}
