/* La poupée et la boîte du socle en 3D, coupées comme un modèle d'école. Modèle : outils/blender/boite.py. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { studio, finish, lights, floor } from '../studio.js';
import { chain, stage, BELT } from './train.js';
import { oil } from './huile.js';

const X = (x) => (x - 430) / 1000;
/* Mêmes positions que le schéma. */
const IN_AT = [515, 459], OUT_AT = [459, 403, 515];
const LAY_AT = { V: 492, H: 460, h: 533 }, DOG_AT = { V: 332, H: 384, h: 384 };
const AXES = { I: [-423, 93.5], M: [-395, 45], O: [-335, 0], D: [0, 0], E: [-140, 0] };
const phi = (a, b) => Math.atan2(AXES[b][1] - AXES[a][1], AXES[b][0] - AXES[a][0]);
/* Nœud, arbre qui l'entraîne, bande de couleur. */
const PARTS = {
  entree: ['I', '--b1'], bal_entree: ['I', '--b1'], inter: ['M', '--b2'], sortie: ['O', '--b3'], bal_sortie: ['O', '--b3'],
  douille: ['D', '--b3'], harnais: ['E', '--b4'], bal_harnais: ['E', '--b4'], broche: ['F', '--b5'], clabot: ['F', '--b5'],
};

export async function scene3d(host) {
  const canvas = document.createElement('canvas');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio)));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  const target = new THREE.Vector3(-0.02, 0.348, 0);
  const [gltf] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(import.meta.env.BASE_URL + 'modeles/boite.glb'), studio(gl, scene, { intensity: 0.75 })]);
  gl.toneMappingExposure = 1.05;
  const root = gltf.scene;
  finish(root);
  const l = lights(scene, target, { shadow: 1024 });
  l.key.intensity = 80;
  l.rim.intensity = 60;
  const ground = floor(gl, 1.9, { contact: [0.62, 0.34] });
  ground.position.y = -0.001;
  scene.add(root, ground);

  /* Film d'huile sur l'acier, et rehaut de couleur propre à chaque arbre. */
  const css = getComputedStyle(document.documentElement);
  const glow = {}, oiled = [], dry = new THREE.Color(0xc3c6c6), wetColor = new THREE.Color(0xd6c39c);
  const own = (mesh, group) => {
    const src = mesh.material, m = src.clone();
    m.onBeforeCompile = src.onBeforeCompile;
    m.customProgramCacheKey = src.customProgramCacheKey;
    if (m.name === 'acier') Object.assign(m, { roughness: 0.24, clearcoat: 0.85, clearcoatRoughness: 0.08 });
    if (m.name === 'huile') Object.assign(m, { color: new THREE.Color(0xd08a22), roughness: 0.12, clearcoat: 0.6, emissive: new THREE.Color(0x7a3a06), emissiveIntensity: 0.3 });
    if (m.name === 'verre') Object.assign(m, { color: new THREE.Color(0xffffff), transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.01, depthWrite: false });
    if (m.name === 'acier' && group) oiled.push(m);
    if (m.name === 'laiton') Object.assign(m, { clearcoat: 0.5, clearcoatRoughness: 0.15 });
    if (group && m.name !== 'noir') { m.emissive = new THREE.Color(css.getPropertyValue(PARTS[group][1]).trim()); m.emissiveIntensity = 0; (glow[group] ||= []).push(m); }
    mesh.material = m;
  };
  const node = {};
  root.traverse((o) => { if (!o.isMesh) node[o.name] = o; });
  for (const n in node) for (const c of node[n].children) if (c.isMesh) {
    if (PARTS[n]) own(c, n);
    else { own(c); if (n === 'carter') Object.assign(c.material, { roughness: 0.62, clearcoat: 0.12, side: THREE.DoubleSide }); }
  }

  const kin = chain({ im: phi('I', 'M'), mo: phi('M', 'O'), de: phi('D', 'E'), ef: phi('E', 'D') });
  const pos = {}, goal = {}, light = {}, aim = {};
  let oilOn = true, range = 'V', col = 0, first = true, wide = 1;
  const view = { a: 0.5, e: 0.2, d: 1, ta: 0.5, te: 0.2, td: 1 };

  const lube = oil(scene, node, kin);
  const pulley = () => { const [a, b] = stage(col); return ((a[0] / a[1]) * (b[0] / b[1]) * BELT) / 1.094; };

  function select(r, c) {
    range = r; col = c;
    Object.assign(goal, { bal_entree: IN_AT[c < 3 ? 0 : 1], bal_sortie: OUT_AT[c % 3], bal_harnais: LAY_AT[r], clabot: DOG_AT[r] });
    for (const p in PARTS) aim[p] = 1;
    if (r === 'V') aim.harnais = aim.bal_harnais = 0; else aim.clabot = 0;
    if (first) { Object.assign(pos, goal); Object.assign(light, aim); first = false; }
  }
  const FORK = { bal_entree: 'f_entree', bal_sortie: 'f_sortie', bal_harnais: 'f_harnais', clabot: 'f_clabot' };

  function frame(dt, s, quick) {
    kin.step(dt, s, range, col);
    let moving = false;
    for (const k in goal) {
      const d = goal[k] - pos[k];
      if (Math.abs(d) < 0.2 || quick) pos[k] = goal[k]; else { pos[k] += d * Math.min(1, dt * 6); moving = true; }
      node[k].position.x = node[FORK[k]].position.x = X(pos[k]);
    }
    for (const p in PARTS) {
      node[p].rotation.x = kin.t[PARTS[p][0]] % (2 * Math.PI);
      const d = aim[p] - light[p];
      if (Math.abs(d) < 0.01 || quick) light[p] = aim[p]; else { light[p] += d * Math.min(1, dt * 5); moving = true; }
      for (const m of glow[p]) m.emissiveIntensity = 0.075 * light[p];
    }
    for (const [v, t] of [['a', 'ta'], ['e', 'te'], ['d', 'td']]) {
      const d = view[t] - view[v];
      if (Math.abs(d) < 0.001 || quick) view[v] = view[t]; else { view[v] += d * Math.min(1, dt * 5); moving = true; }
    }
    if (lube.step(dt, s, pulley(), quick)) moving = true;
    for (const m of oiled) { m.color.lerpColors(dry, wetColor, oilOn ? 0.45 : 0); m.clearcoat = oilOn ? 1 : 0.35; m.clearcoatRoughness = oilOn ? 0.04 : 0.2; m.roughness = oilOn ? 0.2 : 0.34; }
    const r = 1.62 * view.d * wide;
    cam.position.set(target.x + r * Math.sin(view.a) * Math.cos(view.e), target.y + r * Math.sin(view.e), target.z + r * Math.cos(view.a) * Math.cos(view.e));
    cam.lookAt(target);
    gl.render(scene, cam);
    return moving;
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    gl.setSize(w, h, false);
    cam.aspect = w / h;
    wide = Math.max(1, 1.36 / cam.aspect);
    cam.updateProjectionMatrix();
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /* Essais : avance le calcul de n images sans dessiner. */
  const sim = (n, stop) => { for (let i = 0; i < n; i++) { kin.step(1 / 60, 1, range, col); for (const k in goal) { pos[k] = goal[k]; node[k].position.x = X(pos[k]); } lube.step(1 / 60, 1, pulley(), false); } for (let i = 0; i < stop; i++) lube.step(1 / 60, 0, pulley(), false); };
  const move = {
    jump() { Object.assign(view, { a: view.ta, e: view.te, d: view.td }); },
    turn(d) { view.ta = clamp(view.ta + d, -1.1, 1.25); },
    tilt(d) { view.te = clamp(view.te + d, 0.02, 0.9); },
    zoom(k) { view.td = clamp(view.td * k, 0.38, 1.15); },
    reset() { Object.assign(view, { ta: 0.5, te: 0.2, td: 1 }); },
  };
  canvas.className = 'boi-3d';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Poupée et boîte à six rapports en coupe : arbres, pignons, baladeurs, fourchettes, courroies.');
  host.append(canvas);
  resize();
  return { canvas, select, frame, resize, move, kin, sim, oil(v) { oilOn = v; lube.show(v); }, info: () => gl.info.render };
}
