// La machine : modèle glTF du contrat, ou géométrie de secours portant les mêmes nœuds.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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

function preparer(racine) {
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
  // Relief sous la zone de travail, pour poser les copeaux.
  const NX = 9, NZ = 8, x0 = -0.08, z0 = -0.12, px = 0.06, pz = 0.06, h = new Float32Array(NX * NZ);
  const ray = new THREE.Raycaster(), bas = new THREE.Vector3(0, -1, 0), o = new THREE.Vector3();
  for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) {
    ray.set(o.set(x0 + i * px, AXE - 0.03, z0 + k * pz), bas);
    h[i * NZ + k] = ray.intersectObject(n.bati, true)[0]?.point.y ?? 0;
  }
  return {
    racine, noeuds: Object.keys(n),
    sol(x, z) {
      const i = Math.round((x - x0) / px), k = Math.round((z - z0) / pz);
      return i < 0 || k < 0 || i >= NX || k >= NZ ? 0 : h[i * NZ + k];
    },
    /** x, z : pointe de l'outil en m ; tours : tours de broche ; recul : dégagement de la contre-pointe en m. */
    poser({ x, z, tours, volX, volZ, vis, recul }) {
      glisse(n.chariot, 'x', x - pointe.x); glisse(n.transversal, 'z', z - pointe.z); glisse(n.contre_pointe, 'x', calage + recul);
      tourne(n.broche, X, tours * Math.PI * 2);
      tourne(n.volant_chariot, Z, -volX); tourne(n.volant_transversal, Z, -volZ);
      tourne(n.vis_mere, X, vis); tourne(n.barre_chariotage, X, vis);
    },
    dispose() {
      racine.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); for (const t of [].concat(m.material)) t.dispose(); } });
    },
  };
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
    const ote = new Set();
    for (const [t, b] of boites) {
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      const dosseret = cx > -0.12 && cz < -0.17 && b.max.y > 0.98, protecteur = cx > -0.24 && (b.min.y > 1.13 || (b.min.y > 1.1 && b.max.z < -0.13));
      if (dosseret || protecteur) ote.add(t);
      journal?.push([o.name, ote.has(t), ...b.min.toArray(), ...b.max.toArray()].map((q) => (q.toFixed ? +q.toFixed(3) : q)).join(' '));
    }
    if (ote.size) o.geometry.setIndex(Array.from(ix).filter((_, i) => !ote.has(tete(id[ix[i - (i % 3)]]))));
  });
}

export const machineSecours = () => preparer(secours());

export async function chargerMachine(url) {
  const rep = await fetch(url);
  if (!rep.ok) throw new Error('modèle absent');
  const buf = await rep.arrayBuffer();
  if (buf.byteLength < 20 || new DataView(buf).getUint32(0, true) !== 0x46546c67) throw new Error('fichier glTF binaire attendu');
  const g = await new GLTFLoader().parseAsync(buf, '');
  const b = g.scene.getObjectByName('bati'); if (b) degager(b);
  return preparer(g.scene);
}
