// Premier écran : un tour que le visiteur conduit. mount(el) remplit la section et rend une petite API.
import * as THREE from 'three';
import './style.css';
import { ribbon } from '../bandes.js';
import { studio, lights, finish } from '../studio.js';
import { PIECES, L, R0, profil, trajectoire } from './profils.js';
import { creerBarreau } from './barreau.js';
import { creerCopeaux } from './copeaux.js';
import { machineSecours, chargerMachine, fusionner } from './machine.js';
import { creerPupitre } from './pupitre.js';

const AXE = 1.1, TOURS = 400, XMIN = 9, XMAX = 232, ZMIN = 3, ZMAX = 62;
const MM_TOUR = { x: 40, z: 10 };          // avance par tour de volant
const DUREE = 17.5, POSE = 3.2;            // démonstration : usinage puis pièce montrée (s)
const borne = (v, a, b) => Math.min(b, Math.max(a, v));

export function mount(el) {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.classList.add('tour');
  const h1 = el.querySelector('h1') ?? document.createElement('h1');
  h1.className = 'tour-titre';
  h1.innerHTML = '<span>ERNAULT-</span><span>SOMUA</span>';
  el.insertAdjacentHTML('beforeend', `
    <svg class="tour-ruban" aria-hidden="true"></svg>
    <div class="tour-scene" tabindex="0" role="group"
      aria-label="Tour parallèle. Flèches gauche et droite : chariot. Flèches haut et bas : transversal."></div>
    <p class="tour-sous"><span>Machines-outils françaises.</span> <span>Une usine à Lisieux.</span></p>
    <div></div>`);
  el.prepend(h1);
  const ruban = el.querySelector('.tour-ruban'), hote = el.querySelector('.tour-scene');

  // ---------- scène
  let gl;
  try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch { el.classList.add('tour-sans-gl'); el.lastElementChild.remove(); return { dispose() {} }; }
  hote.append(gl.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 12);
  const eclairage = studio(gl, scene, { intensity: 0.62 }).then((st) => { gl.toneMappingExposure = 1.05; return st; });
  const { key } = lights(scene, new THREE.Vector3(0.1, 1.05, 0));
  key.shadow.normalBias = 0.014; key.shadow.bias = -0.0005; // la face de la poupée mobile se zébrait
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.45 }));
  sol.receiveShadow = true; scene.add(sol);

  const barreau = creerBarreau(); barreau.groupe.position.y = AXE; scene.add(barreau.groupe);
  const copeaux = creerCopeaux(scene);
  let machine = null, source = 'secours';
  const brancher = (m) => { if (machine) { scene.remove(machine.racine); machine.dispose(); } machine = m; finish(m.racine); fusionner(m.racine); scene.add(m.racine); copeaux.surRelief(m.relief); eveil = 40; };

  // ---------- évènements pour la bande son : window « machine » { source, broche, effort, chute?, clac? }
  let dit = '', tDit = 0, tChute = 0;
  const dire = (plus) => window.dispatchEvent(new CustomEvent('machine', { detail: { source: 'tour', broche: Math.round(omega), effort, ...plus } }));
  copeaux.surChute(() => { const t = performance.now(); if (t - tChute > 340) { tChute = t; dire({ chute: true }); } });

  // ---------- état
  const outil = { x: 226, z: 40 }, but = { x: 226, z: 40 };
  let mode = 'demo', piece = 'pion', chemin = null, iPt = 0, tDemo = 0, recul = 0;
  let marche = !calme, omega = calme ? 0 : TOURS, tours = 0, eveil = 60, bloque = 0, geste = false;
  const passe = { vol: 0, prof: 0 };
  let volume = 0, profondeur = 0, effort = 0;

  const barreauNeuf = () => { barreau.neuf(); recul = 0.07; eveil = 40; };
  function demo(cle2 = piece) {
    piece = cle2; mode = 'demo'; marche = true; tDemo = 0; iPt = 0; chemin = trajectoire(piece, DUREE); barreauNeuf();
  }
  function main() {
    if (mode === 'main') return;
    mode = 'main'; but.x = outil.x; but.z = outil.z; geste = false;
  }
  function versBut(x, z) { main(); geste = true; but.x = borne(x, XMIN, XMAX); but.z = borne(z, ZMIN, ZMAX); eveil = 40; }

  const couper = (x, z) => { barreau.couper(x, z, tours, passe); volume += passe.vol; profondeur = Math.max(profondeur, passe.prof); return passe.prof; };

  function pasDemo(dt) {
    tDemo += dt;
    if (iPt < chemin.length - 1) {
      while (iPt < chemin.length - 1 && chemin[iPt + 1][2] <= tDemo) {
        const p = chemin[++iPt];
        tours += 0.0001; couper(p[0], p[1]); outil.x = p[0]; outil.z = p[1];
      }
      const a = chemin[iPt], b = chemin[iPt + 1];
      if (b) { const k = borne((tDemo - a[2]) / (b[2] - a[2] || 1), 0, 1); outil.x = a[0] + (b[0] - a[0]) * k; outil.z = a[1] + (b[1] - a[1]) * k; }
    } else if (tDemo > DUREE + POSE) demo();
  }

  // L'outil rejoint le but : vite dans l'air, lentement dans la matière. Broche arrêtée, il bute.
  function pasMain(dt) {
    let t = dt, prof = 0, n = 0;
    while (t > 0 && n++ < 1500) {
      const dx = but.x - outil.x, dz = but.z - outil.z, dist = Math.hypot(dx, dz);
      if (dist < 0.005) break;
      const s = Math.min(dist, 0.4), v = prof > 0.02 ? 95 / (1 + prof * 0.35) : 520;
      let x = outil.x + (dx / dist) * s, z = outil.z + (dz / dist) * s;
      if (omega < 40) {
        const f = barreau.frole(x);
        if (z < f - 0.01) { bloque = 1.5; if (barreau.frole(outil.x) > z) z = Math.max(z, barreau.frole(outil.x)); if (barreau.frole(x) > z + 0.01) x = outil.x; }
        if (Math.abs(x - outil.x) + Math.abs(z - outil.z) < 1e-4) break;
      } else prof = couper(x, z);
      outil.x = x; outil.z = z; t -= s / v; tours += (s / v) * (omega / 60) * 0.02;
    }
  }

  const etat = () => {
    if (bloque > 0) return 'La broche est arrêtée. Appuyez sur « Marche » pour couper.';
    if (mode === 'demo') return iPt < chemin.length - 1 ? `Le tour travaille seul : il façonne ${PIECES[piece].art}.` : `${PIECES[piece].nom} terminé${piece === 'toupie' ? 'e' : ''}.`;
    if (!geste && calme) return `${PIECES[piece].nom} terminé. Appuyez sur « Nouveau barreau », puis tournez votre pièce.`;
    return marche ? (outil.z > barreau.frole(outil.x) + 1.5 ? 'Maintenez « Avancer l’outil » pour entrer dans l’acier.' : 'Maintenez « Vers la gauche » pour enlever de la matière.') : 'La broche est arrêtée. Appuyez sur « Marche ».';
  };
  const lire = () => {
    const r = barreau.rayon(outil.x), d = r === null ? null : r * 2;
    return { x: outil.x, z: outil.z, d, n: omega, vc: d === null ? 0 : (Math.PI * d * omega) / 1000, marche, demo: mode === 'demo', piece,
      volX: (outil.x / MM_TOUR.x) * 2 * Math.PI, volZ: -(outil.z / MM_TOUR.z) * 2 * Math.PI, etat: etat() };
  };

  const pupitre = creerPupitre(el.lastElementChild, {
    broche(b) { main(); if (marche !== b) { marche = b; bloque = 0; dire({ clac: true }); } eveil = 60; },
    neuf() { main(); marche = true; barreauNeuf(); but.x = 226; but.z = 40; outil.z = Math.max(outil.z, 34); },
    principal() { if (mode === 'demo') { main(); eveil = 60; pupitre.maj(lire(), true); } else demo(); },
    tenir(t, oui) { if (oui) { main(); tenus.add(t); } else tenus.delete(t); },
    pas(t) { const [a, s] = DIR[t]; main(); versBut(but.x + (a === 'x' ? s * 5 : 0), but.z + (a === 'z' ? s * 1 : 0)); },
    piece: (k) => demo(k), saisie: main, balayer() { copeaux.balayer(); eveil = 60; },
    volant(axe, a) {
      const mm = (a / (2 * Math.PI)) * MM_TOUR[axe];
      main(); versBut(but.x + (axe === 'x' ? mm : 0), but.z - (axe === 'z' ? mm : 0));
    },
  });

  // ---------- pilotage direct sur la scène (souris et stylet ; le doigt garde le défilement)
  const ray = new THREE.Raycaster(), plan = new THREE.Plane(new THREE.Vector3(0, 1, 0), -AXE), pt = new THREE.Vector3(), nd = new THREE.Vector2();
  const viser = (e) => {
    const b = hote.getBoundingClientRect();
    ray.setFromCamera(nd.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam);
    return ray.ray.intersectPlane(plan, pt);
  };
  let prise = null; const para = { x: 0, y: 0, cx: 0, cy: 0 };
  hote.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button) return;
    const p = viser(e); if (!p) return;
    main(); hote.setPointerCapture(e.pointerId); prise = { x: p.x * 1000 - outil.x, z: p.z * 1000 - outil.z }; hote.classList.add('tour-prise');
  });
  hote.addEventListener('pointermove', (e) => {
    if (prise) { const p = viser(e); if (p) versBut(p.x * 1000 - prise.x, p.z * 1000 - prise.z); return; }
    if (e.pointerType === 'mouse' && !calme) { const b = hote.getBoundingClientRect(); para.x = (e.clientX - b.left) / b.width - 0.5; para.y = (e.clientY - b.top) / b.height - 0.5; eveil = Math.max(eveil, 40); }
  });
  const lache = () => { prise = null; hote.classList.remove('tour-prise'); };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) hote.addEventListener(t, lache);
  const touches = new Set(), tenus = new Set(), DIR = { ArrowLeft: ['x', -1], ArrowRight: ['x', 1], ArrowUp: ['z', -1], ArrowDown: ['z', 1] };
  hote.addEventListener('keydown', (e) => {
    const d = DIR[e.key]; if (!d || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); main();
    if (!touches.has(e.key)) { touches.add(e.key); versBut(but.x + (d[0] === 'x' ? d[1] * 0.5 : 0), but.z + (d[0] === 'z' ? d[1] * 0.25 : 0)); }
  });
  hote.addEventListener('keyup', (e) => touches.delete(e.key));
  hote.addEventListener('blur', () => touches.clear());

  // ---------- cadrage et ruban
  let W = 1, H = 1, etroit = false, dpr = Math.min(Math.max(devicePixelRatio || 1, 1.5), 2), dist = 2;
  const cible = new THREE.Vector3(0.09, AXE, 0), v = new THREE.Vector3();
  const AZ = 0.2, EL = 0.56;
  function placerCam() {
    const a = AZ - para.cx * 0.14, h = EL + para.cy * 0.08;
    cam.position.set(cible.x + Math.sin(a) * Math.cos(h) * dist, cible.y + Math.sin(h) * dist, cible.z + Math.cos(a) * Math.cos(h) * dist);
    cam.lookAt(cible); cam.updateMatrixWorld();
  }
  function cadrer() {
    W = hote.clientWidth; H = hote.clientHeight; if (!W || !H) return;
    etroit = W < 760;
    let ppm = etroit ? W * 1.9 : borne(Math.min(W * 0.74, H * 1.18), 640, 1400);
    cam.aspect = W / H;
    const titre = etroit ? el.querySelector('.tour-sous') : h1, haut = titre.offsetTop + titre.offsetHeight;
    const bas = etroit ? el.querySelector('.tour-pupitre').offsetTop : H - 188;
    const ax = etroit ? 0.33 : 0.56, ay = (haut + (bas - haut) * (etroit ? 0.56 : 0.6)) / H;
    cam.setViewOffset(W, H, W / 2 - ax * W, H / 2 - ay * H, W, H);
    const px = para.cx, py = para.cy; para.cx = para.cy = 0;
    // On recule tant que le capot de la poupée mord trop sur le titre.
    for (let i = 0; i < 12; i++) {
      dist = H / (2 * Math.tan((cam.fov * Math.PI) / 360) * ppm); placerCam();
      if (etroit || ((1 - v.set(-0.5, 1.29, -0.3).project(cam).y) / 2) * H > haut - 32) break;
      ppm *= 0.965;
    }
    gl.setPixelRatio(dpr); gl.setSize(W, H, false); copeaux.taille(H * dpr);
    v.set(0, AXE, 0).project(cam);
    const cx = ((v.x + 1) / 2) * W, cy = ((1 - v.y) / 2) * H;
    para.cx = px; para.cy = py;
    dessinerRuban(cx, cy, haut);
    eveil = 40;
  }
  // Le ruban entre à gauche, fait un tour complet autour de l'axe de broche et repart vers le bas.
  function dessinerRuban(cx, cy, haut) {
    const SH = el.clientHeight, w = etroit ? 11 : borne(W * 0.0165, 16, 30), gap = etroit ? 3 : 5, pas = w + gap, tot = 5 * pas;
    const R = Math.max(cy - haut - (etroit ? 14 : 18) - tot / 2, tot * 0.75), o = { r: R, w, gap };
    ruban.setAttribute('viewBox', `0 0 ${W} ${SH}`); ruban.style.height = SH + 'px';
    const fond = (d) => `<path d="${d}" fill="none" stroke="var(--fond)" stroke-width="${tot + gap}"/>`;
    const T = cy - R, D = cx + R;
    // boucle, puis sortie vers le bas, puis entrée par-dessus
    const boucle = ribbon([[cx, T], [D, T], [D, cy + R], [cx - R, cy + R], [cx - R, T], [cx, T]], o);
    ruban.innerHTML = boucle
      + fond(`M${D} ${cy}V${SH + 10}`) + ribbon([[D, cy], [D, SH + 10]], o)
      + fond(`M-10 ${T}H${cx}A${R} ${R} 0 0 1 ${D} ${cy}`) + ribbon([[-10, T], [D, T], [D, cy + 1]], o);
  }

  // ---------- boucle
  let visible = true, actif = true, id = 0, avant = 0, lent = 0;
  function pas(dt) {
    dt = Math.min(dt, 0.25);
    const cibleO = marche ? TOURS : 0;
    omega += borne(cibleO - omega, -700 * dt, 420 * dt);
    tours += (omega / 60) * dt;
    volume = 0; profondeur = 0; bloque = Math.max(0, bloque - dt);
    if (mode === 'demo') pasDemo(dt);
    else {
      for (const k of new Set([...touches, ...tenus])) { const [a, s] = DIR[k]; versBut(but.x + (a === 'x' ? s * 34 * dt : 0), but.z + (a === 'z' ? s * 11 * dt : 0)); }
      pasMain(dt);
    }
    effort += (1 - Math.exp(-volume / dt / 30000) - effort) * Math.min(1, dt * 12);
    if (effort < 0.004) effort = 0;
    tDit += dt;
    if (tDit > 0.125) { const m = `${Math.round(omega / 5)} ${effort.toFixed(2)}`; if (m !== dit) { dit = m; tDit = 0; dire(); } }
    recul = Math.max(0, recul - dt * 0.12);
    barreau.synchro();
    const x = outil.x / 1000, z = outil.z / 1000;
    barreau.groupe.rotation.x = (tours % 1) * Math.PI * 2;
    const s = lire();
    copeaux.pas(dt, volume, profondeur, v.set(x, AXE, z), s.vc);
    machine?.poser({ x, z, tours, volX: s.volX, volZ: s.volZ, vis: ((outil.x / 6) % 1) * Math.PI * 2, recul });
    pupitre.maj(s);
    if (volume || omega > 1 || copeaux.actifs || mode === 'demo') eveil = Math.max(eveil, 3);
  }
  function image(t) {
    id = requestAnimationFrame(image);
    const dt = (t - avant) / 1000; avant = t;
    if (dt <= 0) return;
    pas(dt);
    if (eveil <= 0) return;
    eveil--;
    if (!prise) { para.cx += (para.x - para.cx) * Math.min(1, dt * 4); para.cy += (para.y - para.cy) * Math.min(1, dt * 4); }
    placerCam(); gl.render(scene, cam);
    // Machine modeste : on baisse la finesse plutôt que la cadence.
    lent = dt > 0.024 && dt < 0.2 ? lent + 1 : Math.max(0, lent - 2);
    if (lent > 50 && dpr > 1) { dpr = Math.max(1, dpr - 0.5); lent = 0; cadrer(); }
  }
  const relancer = () => { cancelAnimationFrame(id); id = 0;
    if (!visible || !actif) { dit = ''; window.dispatchEvent(new CustomEvent('machine', { detail: { source: 'tour', broche: 0, effort: 0 } })); }
    if (visible && actif) { avant = performance.now(); eveil = 40; id = requestAnimationFrame(image); } };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; relancer(); }); io.observe(hote);
  const vis = () => { actif = !document.hidden; relancer(); }; document.addEventListener('visibilitychange', vis);
  const ro = new ResizeObserver(cadrer); ro.observe(el); ro.observe(el.querySelector('.tour-pupitre'));
  document.fonts?.ready.then(cadrer);

  if (calme) { barreau.fini(profil(piece)); mode = 'main'; outil.x = but.x = 150; outil.z = but.z = 48; }
  else demo('pion');
  recul = 0;
  cadrer();
  const pret = chargerMachine(import.meta.env.BASE_URL + 'modeles/tour.glb', gl)
    .then((m) => { brancher(m); source = 'modele'; })
    .catch((e) => { console.warn('Tour : géométrie de secours,', e.message); brancher(machineSecours(gl)); })
    .then(() => eclairage).then(() => { eveil = 60; el.dataset.pret = source; });

  return {
    pret,
    /** État courant : outil (mm), diamètre, vitesse, mode, coût des anneaux recalculés, triangles. */
    etat: () => ({ ...lire(), mode, source, rayons: barreau.r, copeaux: copeaux.nombre, ruban: copeaux.ruban, anneaux: { ...barreau.stats }, rendu: { ...gl.info.render }, dpr }),
    /** Coordonnées écran (px, dans la fenêtre) d'un point usinage (mm). */
    ecran(x, z) { const b = hote.getBoundingClientRect(); v.set(x / 1000, AXE, z / 1000).project(cam); return [b.left + ((v.x + 1) / 2) * b.width, b.top + ((1 - v.y) / 2) * b.height]; },
    aller: versBut, demo, avancer: (s) => { for (let t = 0; t < s; t += 0.05) pas(0.05); eveil = 5; },
    dispose() {
      cancelAnimationFrame(id); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', vis);
      barreau.dispose(); copeaux.dispose(); machine?.dispose(); eclairage.then((st) => st.dispose()); gl.dispose();
    },
  };
}
