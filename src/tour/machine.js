// La machine : modèle glTF du contrat, ou géométrie de secours portant les mêmes nœuds.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const AXE = 1.1;
const NOEUDS = ['bati', 'broche', 'chariot', 'transversal'];
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);

function secours() {
  const M = (color, metalness, roughness) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const vert = M(0x2f6b5c, 0.1, 0.42), acier = M(0xb9c2c0, 1, 0.3), fonte = M(0x59635f, 0.7, 0.5), noir = M(0x1a2422, 0.3, 0.5), rouge = M(0xe5491f, 0.1, 0.4);
  const racine = new THREE.Group();
  const nd = (nom, parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.name = nom; g.position.set(x, y, z); parent.add(g); return g; };
  const boite = (p, m, l, h, pr, x, y, z, r = 0.012) => { const o = new THREE.Mesh(new RoundedBoxGeometry(l, h, pr, 3, Math.min(r, l / 2.1, h / 2.1, pr / 2.1)), m); o.position.set(x, y, z); p.add(o); return o; };
  const cyl = (p, m, r1, r2, l, axe, x = 0, y = 0, z = 0, n = 40) => {
    const g = new THREE.CylinderGeometry(r2, r1, l, n);
    if (axe === 'x') g.rotateZ(-Math.PI / 2); if (axe === 'z') g.rotateX(Math.PI / 2);
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o;
  };
  const bati = nd('bati', racine);
  boite(bati, vert, 0.6, 0.72, 0.5, -0.42, 0.36, 0, 0.03); boite(bati, vert, 0.42, 0.72, 0.46, 1.1, 0.36, 0, 0.03);
  boite(bati, noir, 1.2, 0.05, 0.62, 0.45, 0.66, 0.02);
  boite(bati, vert, 1.95, 0.14, 0.3, 0.35, 0.83, 0, 0.015);
  for (const z of [-0.12, -0.05, 0.05, 0.12]) boite(bati, acier, 1.4, 0.03, 0.03, 0.6, 0.915, z, 0.004);
  boite(bati, vert, 0.52, 0.44, 0.42, -0.4, 1.09, 0, 0.035); boite(bati, noir, 0.4, 0.004, 0.3, -0.4, 1.312, 0, 0.002);
  const broche = nd('broche', racine, -0.06, AXE, 0);
  cyl(broche, acier, 0.1, 0.1, 0.075, 'x', -0.01); cyl(broche, fonte, 0.07, 0.07, 0.06, 'x', -0.07);
  for (let i = 0; i < 3; i++) { const g = nd('', broche); g.rotation.x = (i * Math.PI * 2) / 3; boite(g, fonte, 0.055, 0.055, 0.026, 0.032, 0.059, 0, 0.003); }
  const chariot = nd('chariot', racine, 0.3, AXE, 0);
  boite(chariot, fonte, 0.2, 0.035, 0.42, 0.05, -0.15, 0.05, 0.008); boite(chariot, vert, 0.26, 0.2, 0.06, 0.05, -0.26, 0.24, 0.015);
  const volant = (nom, parent, r, x, y, z) => {
    const v = nd(nom, parent, x, y, z), t = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.1, 12, 48), acier); v.add(t);
    cyl(v, acier, r * 0.22, r * 0.22, 0.03, 'z');
    for (let i = 0; i < 3; i++) { const b = nd('', v); b.rotation.z = (i * 2 * Math.PI) / 3; cyl(b, acier, r * 0.07, r * 0.07, r, 'y', 0, r / 2, 0, 12); }
    cyl(v, noir, r * 0.1, r * 0.13, 0.05, 'z', 0, r, 0.03, 16);
  };
  volant('volant_chariot', chariot, 0.075, -0.01, -0.27, 0.3); volant('volant_transversal', chariot, 0.045, 0.05, -0.12, 0.33);
  const tr = nd('transversal', chariot, 0, 0, 0.06);
  boite(tr, fonte, 0.1, 0.05, 0.26, 0.05, -0.105, 0.1, 0.006); boite(tr, acier, 0.085, 0.03, 0.15, 0.05, -0.066, 0.1, 0.005);
  boite(tr, acier, 0.066, 0.06, 0.066, 0.045, -0.02, 0.085, 0.004); cyl(tr, noir, 0.014, 0.014, 0.03, 'y', 0.045, 0.025, 0.085);
  boite(tr, acier, 0.014, 0.014, 0.1, 0.012, -0.007, 0.062, 0.002);
  const f = new THREE.Shape([[0, 0], [0.0045, 0.0135], [0, 0.03], [-0.0045, 0.0135]].map((p) => new THREE.Vector2(...p)));
  const pl = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.005, bevelEnabled: false }).rotateX(Math.PI / 2), rouge); tr.add(pl);
  nd('pointe_outil', tr);
  const cp = nd('contre_pointe', racine, 0.5, AXE, 0);
  cyl(cp, acier, 0.016, 0.001, 0.04, 'x', -0.1); cyl(cp, acier, 0.022, 0.022, 0.1, 'x', -0.03);
  boite(cp, vert, 0.2, 0.13, 0.12, 0.11, 0, 0, 0.03); boite(cp, vert, 0.18, 0.13, 0.2, 0.11, -0.11, 0, 0.012);
  const vis = nd('vis_mere', racine, 0.5, 0.82, 0.19); cyl(vis, acier, 0.013, 0.013, 1.5, 'x');
  const ba = nd('barre_chariotage', racine, 0.5, 0.77, 0.19); cyl(ba, acier, 0.009, 0.009, 1.5, 'x');
  const lev = nd('leviers', racine); for (const x of [-0.5, -0.38]) { cyl(lev, acier, 0.006, 0.006, 0.09, 'y', x, 1.16, 0.235, 12); cyl(lev, noir, 0.013, 0.013, 0.026, 'y', x, 1.21, 0.235, 16); }
  return racine;
}

// Relief vu de dessus (une case par centimètre) de trois couches : fixe, traînard, transversal.
// Les copeaux s'y posent, s'y entassent et suivent le chariot.
const COUCHES = [['bati', 'contre_pointe', 'vis_mere', 'barre_chariotage'], ['chariot', 'volant_chariot', 'volant_transversal'], ['transversal']];
const NC = 120, CASE = 0.01, RX = -0.3, RZ = -0.45, HAUT = 1.35;
function lireRelief(racine, gl) {
  const cible = new THREE.WebGLRenderTarget(NC, NC), sc = new THREE.Scene(), d = (NC * CASE) / 2;
  const cam = new THREE.OrthographicCamera(-d, d, d, -d, 0.001, HAUT + 0.1);
  cam.position.set(RX + d, HAUT, RZ + d); cam.up.set(0, 0, -1); cam.lookAt(RX + d, 0, RZ + d);
  sc.overrideMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending,
    vertexShader: 'varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying float vY; void main(){ float v = clamp(vY / 1.5, 0., 1.) * 255.; gl_FragColor = vec4(floor(v) / 255., fract(v), 0., 1.); }' });
  const noms = new Set(COUCHES.flat().concat('broche', 'leviers')), mailles = [], px = new Uint8Array(NC * NC * 4);
  racine.traverse((o) => { if (!o.isMesh) return; let p = o; while (p && !noms.has(p.name)) p = p.parent; mailles.push([o, p?.name]); });
  sc.add(racine);
  const fond = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha(), omb = gl.shadowMap.autoUpdate;
  gl.shadowMap.autoUpdate = false; gl.setClearColor(0, 0);
  const couches = COUCHES.map((liste) => {
    for (const [o, n] of mailles) o.visible = liste.includes(n);
    gl.setRenderTarget(cible); gl.clear(); gl.render(sc, cam); gl.readRenderTargetPixels(cible, 0, 0, NC, NC, px);
    const h = new Float32Array(NC * NC);
    for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) { const o = ((NC - 1 - j) * NC + i) * 4; h[j * NC + i] = ((px[o] + px[o + 1] / 255) / 255) * 1.5; }
    const tas = new Float32Array(NC * NC);
    return { h, tas, dx: 0, dz: 0, bouge: false,
      pente(c) { // direction de la plus forte pente, si elle dépasse le talus naturel
        const ici = h[c] + tas[c], i = c % NC, j = (c / NC) | 0; let pire = CASE * 0.85, v = null;
        if (i < 1 || j < 1 || i > NC - 2 || j > NC - 2) return v;
        for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const k = c + a + b * NC, q = (ici - h[k] - tas[k]) / Math.hypot(a, b); if (q > pire) { pire = q; v = [a, b]; } }
        return v;
      } };
  });
  gl.setRenderTarget(null); gl.setClearColor(fond, alpha); gl.shadowMap.autoUpdate = omb;
  for (const [o] of mailles) o.visible = true;
  sc.remove(racine); sc.overrideMaterial.dispose(); cible.dispose();
  const r = { y: 0, couche: null, cell: -1 };
  return { couches, dessus(x, z) {
    r.y = 0; r.couche = null; r.cell = -1;
    for (const c of couches) {
      const i = ((x - c.dx - RX) / CASE) | 0, j = ((z - c.dz - RZ) / CASE) | 0;
      if (i < 0 || j < 0 || i >= NC || j >= NC) continue;
      const k = j * NC + i; if (c.h[k] > 0.01 && c.h[k] + c.tas[k] > r.y) { r.y = c.h[k] + c.tas[k]; r.couche = c; r.cell = k; }
    }
    return r;
  } };
}

function preparer(racine, gl) {
  const n = {};
  racine.updateMatrixWorld(true);
  racine.traverse((o) => { if (o.name) n[o.name] ??= o; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const manque = NOEUDS.filter((k) => !n[k]);
  if (manque.length) throw new Error('nœuds absents : ' + manque.join(', '));
  const repos = new Map(Object.values(n).map((o) => [o, { p: o.position.clone(), q: o.quaternion.clone() }]));
  const pointe = new THREE.Vector3(0.3, AXE, 0.06);
  if (n.pointe_outil) n.pointe_outil.getWorldPosition(pointe);
  // La contre-pointe vient se loger dans le bout du barreau.
  let calage = 0;
  if (n.contre_pointe) calage = 0.2165 - new THREE.Box3().setFromObject(n.contre_pointe, true).min.x;
  const glisse = (o, axe, d) => { if (o) o.position[axe] = repos.get(o).p[axe] + d; };
  const q = new THREE.Quaternion();
  const tourne = (o, axe, a) => { if (o) o.quaternion.multiplyQuaternions(q.setFromAxisAngle(axe, a), repos.get(o).q); };
  const api = {
    racine, noeuds: Object.keys(n), relief: null,
    /** x, z : pointe de l'outil en m ; tours : tours de broche ; recul : dégagement de la contre-pointe en m. */
    poser({ x, z, tours, volX, volZ, vis, recul }) {
      glisse(n.chariot, 'x', x - pointe.x); glisse(n.transversal, 'z', z - pointe.z); glisse(n.contre_pointe, 'x', calage + recul);
      tourne(n.broche, X, tours * Math.PI * 2);
      tourne(n.volant_chariot, Z, -volX); tourne(n.volant_transversal, Z, -volZ);
      tourne(n.vis_mere, X, vis); tourne(n.barre_chariotage, X, vis);
      if (!api.relief) return;
      const [, c, t] = api.relief.couches, dx = x - pointe.x, dz = z - pointe.z;
      c.bouge = Math.abs(c.dx - dx) > 1e-6; t.bouge = c.bouge || Math.abs(t.dz - dz) > 1e-6;
      c.dx = t.dx = dx; t.dz = dz;
    },
    dispose() {
      racine.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); for (const t of [].concat(m.material)) t.dispose(); } });
    },
  };
  api.poser({ x: pointe.x, z: pointe.z, tours: 0, volX: 0, volZ: 0, vis: 0, recul: 0 });
  api.relief = lireRelief(racine, gl);
  return api;
}

// Le premier écran montre la zone de coupe : on ôte du bâti les volumes isolés qui la masquent
// (dosseret arrière et protecteur de mandrin). Le fichier du modèle reste entier pour les autres sections.
export function degager(bati, journal) {
  const v = new THREE.Vector3();
  bati.updateMatrixWorld(true);
  bati.traverse((o) => {
    if (!o.isMesh || !o.geometry.index) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index.array, n = p.count;
    const pere = new Int32Array(n), cles = new Map(), id = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const c = `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`;
      if (!cles.has(c)) cles.set(c, i);
      id[i] = cles.get(c); pere[i] = i;
    }
    const tete = (a) => { while (pere[a] !== a) a = pere[a] = pere[pere[a]]; return a; };
    for (let i = 0; i < ix.length; i += 3) for (const k of [1, 2]) pere[tete(id[ix[i + k]])] = tete(id[ix[i]]);
    const boites = new Map();
    for (let i = 0; i < n; i++) {
      const t = tete(id[i]); if (!boites.has(t)) boites.set(t, new THREE.Box3());
      boites.get(t).expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
    }
    const ote = new Set(), nomme = /dosseret|protecteur/.test(o.name) || /dosseret|protecteur/.test(o.parent?.name);
    for (const [t, b] of boites) {
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      const dosseret = cx > -0.12 && cz < -0.17 && b.max.y > 0.98, protecteur = cx > -0.24 && (b.min.y > 1.13 || (b.min.y > 1.1 && b.max.z < -0.13));
      if (nomme || dosseret || protecteur) ote.add(t);
      journal?.push([o.name, ote.has(t), ...b.min.toArray(), ...b.max.toArray()].map((q) => (q.toFixed ? +q.toFixed(3) : q)).join(' '));
    }
    if (ote.size) o.geometry.setIndex(Array.from(ix).filter((_, i) => !ote.has(tete(id[ix[i - (i % 3)]]))));
  });
}

// Une seule maille par matériau dans chaque nœud mobile : quelques dizaines d'appels de dessin au lieu de centaines.
export function fusionner(racine) {
  const noms = new Set([...COUCHES.flat(), 'broche', 'leviers']), lots = new Map(), inv = new THREE.Matrix4();
  racine.updateMatrixWorld(true);
  racine.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    let n = o.parent; while (n && !noms.has(n.name)) n = n.parent;
    if (!n) return;
    const a = o.geometry.attributes, cle = [n.uuid, o.material.uuid, Object.keys(a).sort().map((k) => k + a[k].itemSize + a[k].normalized + a[k].array.constructor.name), !!o.geometry.index].join();
    if (!lots.has(cle)) lots.set(cle, { n, m: o.material, l: [] });
    lots.get(cle).l.push(o);
  });
  for (const { n, m, l } of lots.values()) {
    if (l.length < 2 || l.some((o) => o.children.length)) continue;
    inv.copy(n.matrixWorld).invert();
    const g = mergeGeometries(l.map((o) => o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))));
    if (!g) continue;
    const f = new THREE.Mesh(g, m); f.castShadow = f.receiveShadow = true;
    for (const o of l) { o.removeFromParent(); o.geometry.dispose(); }
    n.add(f);
  }
}

export const machineSecours = (gl) => preparer(secours(), gl);

export async function chargerMachine(url, gl) {
  const rep = await fetch(url);
  if (!rep.ok) throw new Error('modèle absent');
  const buf = await rep.arrayBuffer();
  if (buf.byteLength < 20 || new DataView(buf).getUint32(0, true) !== 0x46546c67) throw new Error('fichier glTF binaire attendu');
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf, '');
  const b = g.scene.getObjectByName('bati'); if (b) degager(b);
  return preparer(g.scene, gl);
}
