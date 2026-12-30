/* Commun aux planches Orienter, Régler et Porter : la fraiseuse, les solides taillés, les copeaux, les étincelles. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

let promesse = null;
/** Une copie de la Z1C : géométries et matériaux partagés, nœuds propres à l'appelant. */
export async function fraiseuse(base, finish) {
  promesse ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}modeles/fraiseuse.glb`).then((g) => { finish(g.scene); return g.scene; });
  try { return (await promesse).clone(true); } catch (e) { promesse = null; throw e; }
}

export const nomme = (nom, o = {}) => Object.assign(new THREE.MeshStandardMaterial(o), { name: nom });
export const alea = (a, b) => a + Math.random() * (b - a);
export const doux = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

/** Texture de gris calculée point par point ; f(u, v) rend 0..1. */
export function gris(l, h, f) {
  const c = document.createElement('canvas'); c.width = l; c.height = h;
  const x = c.getContext('2d'), im = x.createImageData(l, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
    const k = (j * l + i) * 4, g = Math.round(255 * Math.min(1, Math.max(0, f((i + 0.5) / l, 1 - (j + 0.5) / h))));
    im.data[k] = im.data[k + 1] = im.data[k + 2] = g; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/* ---- Teinte de revenu de l'acier, de 0 (blanc) à 1 (gris-bleu très chaud) ---- */
const REVENU = [[0, 0xc6c9c9], [0.28, 0xcdc6ae], [0.45, 0xb79f78], [0.58, 0x8a6a68], [0.68, 0x57578c], [0.8, 0x35609c], [1, 0x5b7688]].map(([t, c]) => [t, new THREE.Color(c)]);
export function revenu(t, sortie = new THREE.Color()) {
  const x = Math.min(1, Math.max(0, t)); let i = 1;
  while (i < REVENU.length - 1 && REVENU[i][0] < x) i++;
  const [a, ca] = REVENU[i - 1], [b, cb] = REVENU[i];
  return sortie.copy(ca).lerp(cb, (x - a) / (b - a));
}

/* ---- Ruban enroulé en hélice : section mince, bord extérieur dentelé ---- */
export function helice({ tours = 1, r = 1, pas = 0.5, l = 0.4, ep = 0.05, seg = 24, evase = 0.15, dent = 0.1 }) {
  const n = Math.max(8, Math.round(tours * seg)), pos = [], nor = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * tours * Math.PI * 2, R = r * (1 + evase * (i / n)), y = (a / (Math.PI * 2)) * pas, z = dent * (i % 2) * l, m = Math.min(1, 4 * i / n + 0.35, 4 * (n - i) / n + 0.35), c = Math.cos(a), s = Math.sin(a);
    const q = [[0, -l / 2 * m], [ep, -l / 2 * m], [ep + z * 0.3, (l / 2 + z) * m], [0, (l / 2 + z) * m]];
    for (const [u, v, nr, ny] of [[0, 1, 0, -1], [1, 2, 1, 0], [2, 3, 0, 1], [3, 0, -1, 0]]) for (const k of [u, v]) { pos.push((R + q[k][0]) * c, y + q[k][1], (R + q[k][0]) * s); nor.push(nr * c, ny, nr * s); }
    if (i) for (let k = 0; k < 4; k++) { const b = (i - 1) * 8 + k * 2, d = i * 8 + k * 2; idx.push(b, d, b + 1, b + 1, d, d + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  g.center();
  return g;
}
/** Bruit lisse et raccordable, 0..1, pour les textures. */
export function bruit(nu, nv) {
  const t = Array.from({ length: nu * nv }, Math.random), L = (a, b, k) => a + (b - a) * k * k * (3 - 2 * k);
  return (u, v) => { const x = u * nu, y = v * nv, i = Math.floor(x), j = Math.floor(y), q = (a, b) => t[(a % nu) + nu * (b % nv)]; return L(L(q(i, j), q(i + 1, j), x - i), L(q(i, j + 1), q(i + 1, j + 1), x - i), y - j); };
}

/* ---- Copeaux qui volent, retombent et s'entassent ---- */
const Q = new THREE.Quaternion(), M = new THREE.Matrix4(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
export class Copeaux {
  /** formes : géométries unitaires ; sol(x, z) rend la hauteur d'appui ; g : pesanteur à l'échelle de la scène */
  constructor(formes, n, { sol = () => 0, g = 6, rebond = 0.25, contact = null, mats = null } = {}) {
    this.groupe = new THREE.Group(); this.sol = sol; this.contact = contact; this.g = g; this.rebond = rebond; this.n = n; this.lots = [];
    this.mat = new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.3, side: THREE.DoubleSide, envMapIntensity: 1.25 });
    for (const f of formes) {
      const m = new THREE.InstancedMesh(f, f.groups.length && mats ? mats : this.mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < n; i++) { m.setMatrixAt(i, M.makeScale(0, 0, 0)); m.setColorAt(i, C.set(0xffffff)); }
      this.lots.push({ m, i: 0, p: Array(n) }); this.groupe.add(m);
    }
  }
  jette(forme, p, v, taille, couleur, sol, droit = false) { // droit : part dans l'orientation où la forme est dessinée
    const L = this.lots[forme % this.lots.length], i = L.i++ % this.n;
    L.p[i] = { p: p.clone(), v: v.clone(), t: taille, a: droit ? new THREE.Vector3() : new THREE.Vector3(alea(0, 6), alea(0, 6), alea(0, 6)), w: new THREE.Vector3(alea(-9, 9), alea(-9, 9), alea(-9, 9)).multiplyScalar(droit ? 0.5 : 1), vif: true, sol };
    L.m.setColorAt(i, couleur); L.m.instanceColor.needsUpdate = true;
  }
  pas(dt) {
    let bouge = false;
    for (const L of this.lots) {
      let maj = false;
      for (let i = 0; i < this.n; i++) {
        const o = L.p[i]; if (!o || !o.vif) continue;
        maj = true;
        o.v.y -= this.g * dt; o.p.addScaledVector(o.v, dt); o.a.addScaledVector(o.w, dt);
        this.contact?.(o.p, o.v, o.t.x, dt);
        const s = this.sol(o.p.x, o.p.z, o.sol) + Math.min(o.t.x, o.t.y) * 0.35;
        if (o.p.y < s && o.v.y < 0) {
          o.p.y = s;
          if (o.v.y > -0.35) { o.vif = false; }
          o.v.y *= -this.rebond; o.v.x *= 0.45; o.v.z *= 0.45; o.w.multiplyScalar(0.4);
        }
        L.m.setMatrixAt(i, M.compose(o.p, Q.setFromEuler(E.setFromVector3(o.a)), o.t));
      }
      if (maj) { L.m.instanceMatrix.needsUpdate = true; bouge = true; }
    }
    return bouge;
  }
  vide() { for (const L of this.lots) { L.p.fill(undefined); for (let i = 0; i < this.n; i++) L.m.setMatrixAt(i, M.makeScale(0, 0, 0)); L.m.instanceMatrix.needsUpdate = true; } }
  dispose() { for (const L of this.lots) { L.m.geometry.dispose(); L.m.dispose(); } this.mat.dispose(); }
}

/* ---- Étincelles : traits lumineux ---- */
export class Etincelles {
  constructor(n = 160, g = 5) {
    this.n = n; this.g = g; this.p = []; this.pos = new Float32Array(n * 6); this.col = new Float32Array(n * 6);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.objet = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.objet.frustumCulled = false;
  }
  jette(p, v, vie) { if (this.p.length < this.n) this.p.push({ p: p.clone(), v: v.clone(), t: 0, vie }); }
  pas(dt, sol = -1e9) {
    if (!this.p.length && !this.reste) return false;
    this.p = this.p.filter((o) => (o.t += dt) < o.vie);
    this.p.forEach((o, i) => {
      o.v.y -= this.g * dt; o.p.addScaledVector(o.v, dt);
      if (o.p.y < sol && o.v.y < 0) o.v.y *= -0.4;
      const f = 1 - o.t / o.vie, k = i * 6; V.copy(o.p).addScaledVector(o.v, -0.028);
      this.pos.set([o.p.x, o.p.y, o.p.z, V.x, V.y, V.z], k); this.col.set([3 * f, 1.9 * f * f + 0.2 * f, 0.8 * f * f * f, 0.7 * f, 0.2 * f, 0], k);
    });
    this.objet.geometry.setDrawRange(0, this.p.length * 2);
    this.objet.geometry.attributes.position.needsUpdate = this.objet.geometry.attributes.color.needsUpdate = true;
    this.reste = this.p.length;
    return true;
  }
  dispose() { this.objet.geometry.dispose(); this.objet.material.dispose(); }
}

/* ---- Solides convexes taillés par des plans. Un polygone : { p: [Vector3], id }, id = 'brut' ou 'usine' ---- */
export function pave(a, b) {
  const [x0, y0, z0] = a, [x1, y1, z1] = b, P = (...c) => c.map(([x, y, z]) => new THREE.Vector3(x ? x1 : x0, y ? y1 : y0, z ? z1 : z0));
  return [P([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]), P([1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]), P([1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]),
    P([0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]), P([0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]), P([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1])].map((p) => ({ p, id: 'brut' }));
}
/** Garde le côté n·p <= d ; bouche la coupe avec l'identifiant donné (null : pas de face). */
export function taille(polys, n, d, id = 'usine') {
  const out = [], bord = [], eps = 1e-7;
  for (const q of polys) {
    const r = [];
    q.p.forEach((a, i) => {
      const b = q.p[(i + 1) % q.p.length], da = n.dot(a) - d, db = n.dot(b) - d;
      if (da <= eps) r.push(a);
      if ((da < -eps && db > eps) || (da > eps && db < -eps)) { const m = a.clone().lerp(b, da / (da - db)); r.push(m); bord.push(m); }
      else if (Math.abs(da) <= eps) bord.push(a);
    });
    if (r.length > 2) out.push({ p: r, id: q.id });
  }
  if (id && bord.length > 2 && out.length) {
    const c = bord.reduce((s, v) => s.add(v), new THREE.Vector3()).divideScalar(bord.length), u = new THREE.Vector3(1, 0, 0);
    if (Math.abs(n.x) > 0.8) u.set(0, 1, 0);
    u.addScaledVector(n, -n.dot(u)).normalize(); const w = n.clone().cross(u);
    const t = bord.map((v) => { const e = v.clone().sub(c); return [Math.atan2(e.dot(w), e.dot(u)), v]; }).sort((a, b) => a[0] - b[0]).map((x) => x[1]).filter((v, i, l) => v.distanceTo(l[(i + 1) % l.length]) > 1e-6);
    if (t.length > 2) out.push({ p: t, id });
  }
  return out;
}
/** Géométrie à deux groupes (0 brut, 1 usiné) ; uv(p) rend [u, v] pour les faces usinées. */
export function maille(geo, solides, uv) {
  const pos = [], nor = [], tex = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); let c0 = 0;
  for (const id of ['brut', 'usine']) {
    for (const s of solides) for (const q of s) {
      if ((q.id === 'usine') !== (id === 'usine')) continue;
      n.set(0, 0, 0); for (let i = 1; i < q.p.length - 1; i++) n.add(a.copy(q.p[i]).sub(q.p[0]).cross(b.copy(q.p[i + 1]).sub(q.p[0])));
      n.normalize();
      for (let i = 1; i < q.p.length - 1; i++) for (const v of [q.p[0], q.p[i], q.p[i + 1]]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); tex.push(...uv(v)); }
    }
    if (id === 'brut') c0 = pos.length / 3;
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  geo.clearGroups(); geo.addGroup(0, c0, 0); geo.addGroup(c0, pos.length / 3 - c0, 1); geo.computeBoundingSphere();
  return geo;
}
