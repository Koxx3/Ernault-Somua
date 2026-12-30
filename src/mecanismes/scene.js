/* Hôte 3D des planches : un seul WebGLRenderer, une scène et une caméra par planche, étiquettes en HTML.
   Une planche = fichier `<id>3d.js` qui exporte
     async creer3d({ THREE, scene, camera, controls, etiquette, poignee, finish, renderer, lumieres, sol, base, reduit })
       -> { groupe, pas(dt, etat), cadrer(largeur, hauteur), pres?(largeur, hauteur), dispose() }
   - Repère : Y vers le haut, sol en y = 0 (sol.position.y réglable), sujet dans une boule d'environ 0.8 autour de (0, 0.6, 0).
     Échelle libre : agrandir une petite pièce. Lumières et reflets déjà posés (lumieres.key, .rim, .fill réglables).
   - pres : seconde position de caméra, facultative ; l'hôte ajoute le bouton « Voir de près ».
   - finish(objet) : à appeler après avoir nommé les matériaux (acier, acier_brut, fonte, laiton, peinture, noir, rouge).
   - pas(dt, etat) : pose la scène d'après `etat` ; rend true si l'image a changé (sinon aucun rendu).
   - etiquette(texte, objet3D | Vector3, { dx, dy, bande }) -> { texte(s), montrer(bool), place(dx, dy) } ; dx, dy en pixels.
   - poignee(objet3D | Vector3, { nom, tirer(Ray), lacher(), touche(dx, dy) }) : rond de 46 px à tirer, clavier compris.
   - etat.masque vaut true quand la 3D remplace le SVG : le module 2D met à jour ses lectures mais ne dessine plus. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { studio, lights, floor, finish } from '../studio.js';

const fichiers = import.meta.glob('./*3d.js');
export const existe = (id) => `./${id}3d.js` in fichiers;

export async function creerHote({ reduit }) {
  const boite = document.createElement('div');
  boite.className = 'meca-scene';
  boite.innerHTML = `<canvas role="img"></canvas><div class="meca-vue" role="group" aria-label="Tourner autour de la machine">
    <button type="button" data-v="g" aria-label="Tourner vers la gauche">‹</button><span>Tourner</span><button type="button" data-v="d" aria-label="Tourner vers la droite">›</button>
    <button type="button" data-v="m" aria-label="Éloigner">−</button><span>Zoom</span><button type="button" data-v="p" aria-label="Rapprocher">+</button><button type="button" class="meca-bouton" data-v="r" hidden>Voir de près</button></div>`;
  const canvas = boite.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio)));
  const modele = new THREE.Scene();
  await studio(renderer, modele, { intensity: 1 });
  /* Panneaux doux en plus : les faces verticales des petites pièces ont toujours quelque chose à refléter. */
  const chambre = new THREE.Scene(); chambre.background = modele.environment;
  for (const [l, h, x, y, z, c, f] of [[8, 5, -6, -0.5, -7, 0xdfeee8, 1.5], [6, 4.5, 7, -0.8, 7, 0xfff1dc, 1.25], [3.2, 6, -9, 2, 2.5, 0xffffff, 1.7], [5, 3, 0.5, 1.5, 10, 0xe8f2ee, 0.9]]) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(f), side: THREE.DoubleSide }));
    q.position.set(x, y, z); q.lookAt(0, 0, 0); chambre.add(q);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  modele.environment = pm.fromScene(chambre, 0.03).texture; pm.dispose();
  const planches = {};
  let actif = null, sale = 3, W = 0, H = 0;
  const v = new THREE.Vector3(), souris = new THREE.Vector2(), rayon = new THREE.Raycaster();
  const lieu = (cible) => (cible.isObject3D ? cible.getWorldPosition(v) : v.copy(cible));

  async function charge(id) {
    if (planches[id]) return planches[id];
    const { creer3d } = await fichiers[`./${id}3d.js`]();
    const scene = new THREE.Scene();
    scene.environment = modele.environment; scene.environmentIntensity = modele.environmentIntensity;
    const camera = new THREE.PerspectiveCamera(28, 1.5, 0.05, 30);
    const controls = new OrbitControls(camera, canvas);
    Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: false, rotateSpeed: 0.6, minPolarAngle: 0.35, maxPolarAngle: 1.62, enabled: false });
    controls.addEventListener('change', () => { sale = Math.max(sale, 1); });
    canvas.style.touchAction = 'pan-y';
    const lumieres = lights(scene, new THREE.Vector3(0, 0.6, 0), { shadow: 2048 });
    lumieres.key.angle = 0.3;
    const sol = floor(renderer, 3, { contact: [1.1, 0.6] });
    scene.add(sol);
    const calque = document.createElement('div');
    calque.className = 'meca-calque'; calque.hidden = true;
    boite.append(calque);
    const etqs = [], poignees = [];
    const etiquette = (texte, cible, { dx = 0, dy = -40, bande = '' } = {}) => {
      const e = document.createElement('div');
      e.className = 'meca-etq';
      e.innerHTML = '<i></i><b></b>';
      const b = e.lastChild; b.textContent = texte;
      if (bande) { e.classList.add('meca-etq-b'); e.style.setProperty('--bande', bande); }
      calque.append(e);
      const o = { e, b, i: e.firstChild, cible, dx, dy, l: 0, vue: true };
      etqs.push(o);
      const maj = (s) => { if (b.textContent !== s) { b.textContent = s; o.l = 0; sale = Math.max(sale, 1); } };
      return {
        maj, dispose() { e.remove(); etqs.splice(etqs.indexOf(o), 1); },
        texte(s) { if (b.textContent !== s) { b.textContent = s; o.l = 0; sale = Math.max(sale, 1); } },
        montrer(x) { if (o.vue !== x) { o.vue = x; e.hidden = !x; o.l = 0; sale = Math.max(sale, 1); } },
        place(x, y) { o.dx = x; o.dy = y; },
      };
    };
    const poignee = (cible, { nom, tirer, lacher, touche }) => {
      const e = document.createElement('button');
      e.type = 'button'; e.className = 'meca-poignee'; e.setAttribute('aria-label', nom);
      calque.append(e);
      const viser = (ev) => { const r = canvas.getBoundingClientRect(); souris.set(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2); rayon.setFromCamera(souris, camera); return rayon.ray; };
      let tenu = false;
      e.addEventListener('pointerdown', (ev) => { tenu = true; e.setPointerCapture(ev.pointerId); });
      e.addEventListener('pointermove', (ev) => { if (tenu) { tirer(viser(ev)); sale = 2; } });
      for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { if (tenu) { tenu = false; lacher?.(); sale = 2; } });
      e.addEventListener('keydown', (ev) => {
        const m = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[ev.key];
        if (m && touche) { ev.preventDefault(); touche(...m); sale = 2; }
      });
      poignees.push({ e, cible });
      return e;
    };
    const p = await creer3d({ THREE, scene, camera, controls, etiquette, poignee, finish, renderer, lumieres, sol, base: import.meta.env.BASE_URL, reduit });
    if (p.groupe && !p.groupe.parent) scene.add(p.groupe);
    return (planches[id] = { ...p, brut: p, scene, camera, controls, calque, etqs, poignees, w: 0, h: 0 });
  }

  function taille() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || !actif) return;
    if (w !== W || h !== H) { W = w; H = h; renderer.setSize(w, h, false); }
    if (actif.w !== w || actif.h !== h) {
      actif.w = w; actif.h = h;
      actif.camera.aspect = w / h; actif.camera.updateProjectionMatrix();
      actif.brut[actif.pr ? 'pres' : 'cadrer'](w, h); actif.controls.update();
      for (const o of actif.etqs) o.l = 0;
    }
    sale = 3;
  }
  function habille() {
    const { camera } = actif;
    for (const o of actif.etqs) {
      if (!o.vue) continue;
      lieu(o.cible).project(camera);
      const x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * H;
      const hors = x < -10 || y < -10 || x > W + 10 || y > H + 10 || v.z > 1;
      o.e.style.visibility = hors ? 'hidden' : '';
      if (hors) continue;
      if (!o.l) { o.l = o.b.offsetWidth; o.h = o.b.offsetHeight; }
      const tx = Math.min(W - o.l / 2 - 6, Math.max(o.l / 2 + 6, x + o.dx)), ty = Math.min(H - o.h / 2 - 6, Math.max(o.h / 2 + 6, y + o.dy));
      o.b.style.transform = `translate(${(tx - o.l / 2).toFixed(1)}px,${(ty - o.h / 2).toFixed(1)}px)`;
      const L = Math.hypot(tx - x, ty - y);
      o.i.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${Math.atan2(ty - y, tx - x).toFixed(4)}rad)`;
      o.i.style.width = L.toFixed(1) + 'px';
    }
    for (const o of actif.poignees) {
      lieu(o.cible).project(camera);
      o.e.style.transform = `translate(${(((v.x + 1) / 2) * W - 23).toFixed(1)}px,${(((1 - v.y) / 2) * H - 23).toFixed(1)}px)`;
    }
  }
  const bPres = boite.querySelector('[data-v=r]');
  const proche = () => { bPres.hidden = !actif.brut.pres; bPres.textContent = actif.pr ? "Voir l'ensemble" : 'Voir de près'; };
  const tourne = (a, k) => {
    const c = actif.camera, t = actif.controls.target, s = new THREE.Spherical().setFromVector3(c.position.clone().sub(t));
    s.theta += a; s.radius *= k;
    c.position.setFromSpherical(s).add(t); actif.controls.update(); sale = 2;
  };
  boite.querySelector('.meca-vue').addEventListener('click', (ev) => {
    const q = ev.target.dataset.v;
    if (q === 'r') { actif.pr = !actif.pr; actif.w = 0; proche(); taille(); return; }
    if (q && actif) tourne(q === 'g' ? 0.35 : q === 'd' ? -0.35 : 0, q === 'p' ? 0.85 : q === 'm' ? 1.18 : 1);
  });

  return {
    boite, renderer, planches,
    /** Montre la planche `id` dans l'élément `zone`. Lève une erreur si elle ne peut pas se construire. */
    async montre(id, zone, nom) {
      const p = await charge(id);
      if (actif && actif !== p) { actif.controls.enabled = false; actif.calque.hidden = true; }
      actif = p; p.controls.enabled = true; p.calque.hidden = false; proche();
      zone.append(boite); canvas.setAttribute('aria-label', nom);
      taille();
      for (const ms of [400, 1200, 3000]) setTimeout(() => { sale = 2; }, ms); // textures du sol arrivées après coup
    },
    recadre() { if (actif) { actif.pr = false; actif.w = 0; proche(); taille(); } },
    salir() { sale = 2; },
    taille,
    image(dt, etat) {
      if (!actif || !W || !boite.isConnected) return;
      if (actif.brut.pas(dt, etat)) sale = Math.max(sale, 1);
      if (!sale) return;
      sale--;
      renderer.render(actif.scene, actif.camera);
      habille();
    },
  };
}
