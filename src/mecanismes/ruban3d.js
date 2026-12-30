/* Copeau continu : une hélice régulière qui naît sur l'arête de coupe et avance sur un chemin fixe.
   Repère : origine à la pointe de l'outil, arête à 45° dans le plan de la plaquette (y = 0), corps de l'outil vers +z. */
import * as THREE from 'three';
import { gris, bruit, doux } from './matiere3d.js';

const R2 = Math.SQRT1_2, F = new THREE.Vector3(R2, 0, R2), E = new THREE.Vector3(-R2, 0, R2), Y = new THREE.Vector3(0, 1, 0);
const EP = 0.0028; // environ 0,3 mm à l'échelle de la pièce de 60 mm

/** Chemin de l'hélice : à plat sur la plaquette, enroulée au rayon rho, puis suspendue à côté du porte-outil.
    eta : angle de dérive, qui fixe le pas. Table échantillonnée une fois, avec un repère transporté parallèlement (sans vrille ni saut). */
export function chemin({ rho, eta, larg = 0.0495, plat = 0.03, monte = 0.05, incline = 0.3, droit = 0.17, coude = 0.15, long = 5 }) {
  const H = 0.0025, n = Math.round(long / H), se = Math.sin(eta), ce = Math.cos(eta), t = { rho, eta, n, H, s0: plat + monte, p: new Float32Array((n + 1) * 3), a: new Float32Array((n + 1) * 3), nn: new Float32Array((n + 1) * 3), infos: [] };
  // courbe plane : tangente horizontale sur la plaquette, courbure qui monte doucement jusqu'à 1/rho
  const u = new Float32Array(n + 1), v = new Float32Array(n + 1), th = new Float32Array(n + 1);
  for (let i = 1; i <= n; i++) { const s = (i - 0.5) * H, k = doux((s - plat) / monte) / rho; th[i] = th[i - 1] + k * H * ce; const m = (th[i] + th[i - 1]) / 2; u[i] = u[i - 1] + Math.cos(m) * H * ce; v[i] = v[i - 1] + Math.sin(m) * H * ce; }
  const j = Math.ceil(t.s0 / H) + 2, uc = u[j] - rho * Math.sin(th[j]), vc = v[j] + rho * Math.cos(th[j]); // centre du cercle
  const N = F.clone(), B = Y.clone(), A = E.clone(), c = E.clone().multiplyScalar(larg / 2).addScaledVector(F, uc).addScaledVector(Y, vc), q = new THREE.Quaternion(), w = new THREE.Vector3(), AXE = F.clone();
  let angle = 0, d = 0; // angle de l'axe : négatif vers le haut, 90° vers le bas
  for (let i = 0; i <= n; i++) {
    if (i) {
      const dd = H * se; d += dd;
      const cible = -incline * doux(d / 0.05) + (Math.PI / 2 + incline) * Math.min(1, Math.max(0, (d - droit) / (coude * (Math.PI / 2 + incline))));
      const da = cible - angle; angle = cible; q.setFromAxisAngle(AXE, da); N.applyQuaternion(q); B.applyQuaternion(q); A.applyQuaternion(q);
      c.addScaledVector(A, dd);
    }
    const x = u[i] - uc, y = v[i] - vc;
    w.copy(c).addScaledVector(N, x).addScaledVector(B, y).toArray(t.p, i * 3); A.toArray(t.a, i * 3);
    w.set(0, 0, 0).addScaledVector(N, -Math.sin(th[i])).addScaledVector(B, Math.cos(th[i])).toArray(t.nn, i * 3); // vers l'intérieur de l'enroulement
    t.infos.push({ s: i * H, angle, y: c.y, d });
  }
  t.ou = (f) => (t.infos.find(f) || t.infos[n]).s;
  t.point = (s, o) => o.fromArray(t.p, Math.min(n, Math.round(s / H)) * 3);
  return t;
}

/** [face intérieure et chants, face extérieure] */
export function matieresRuban() {
  const b = bruit(64, 4), b2 = bruit(9, 3), stries = gris(1024, 32, (u, v) => 0.5 + 0.32 * Math.sin((u * 128 + 0.5 * b2(u, v)) * Math.PI * 2) + 0.36 * (b(u, v) - 0.5));
  const o = { vertexColors: true, metalness: 1, side: THREE.DoubleSide };
  const ext = new THREE.MeshPhysicalMaterial({ ...o, roughness: 0.4, bumpMap: stries, bumpScale: 0.45, envMapIntensity: 1.05 }), int = new THREE.MeshPhysicalMaterial({ ...o, roughness: 0.17, envMapIntensity: 1.3 });
  ext.addEventListener('dispose', () => stries.dispose());
  return [int, ext];
}

const PAS = 0.005, G = 8; // longueur d'un segment, sommets par section
const indices = (n) => { const x = []; for (let f = 0; f < 4; f++) for (let i = 0; i < n; i++) { const a = i * G + f * 2; if (f === 0 || f === 3) x.push(a, a + G, a + 1, a + 1, a + G, a + G + 1); else x.push(a, a + 1, a + G, a + 1, a + G + 1, a + G); } return x; };

export class Ruban {
  constructor(mats, NS = 1000) {
    this.NS = NS; this.n = 0; const g = (this.g = new THREE.BufferGeometry()), m = (NS + 1) * G;
    this.pos = new Float32Array(m * 3); this.nor = new Float32Array(m * 3); this.col = new Float32Array(m * 3); this.uv = new Float32Array(m * 2); this.s = new Float32Array(NS + 1);
    for (const [k, a, t] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, t).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(indices(NS));
    this.mesh = new THREE.Mesh(g, mats); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.c = new THREE.Color();
  }
  /** Longueur L sortie de l'arête. Les sections sont liées à la matière : elles avancent, rien ne saute quand L grandit. */
  trace(ch, L, larg, teinte, temps = 0) {
    const n = (this.n = Math.min(this.NS, Math.max(1, Math.ceil(L / PAS)))), { pos, nor, col, uv, c } = this;
    for (let i = 0; i <= n; i++) {
      const s = i ? L - (n - i) * PAS : 0, m = L - s, x = Math.min(ch.n - 1.001, Math.max(0, s / ch.H)), k = Math.floor(x), f = x - k, l = (t, o) => t[k * 3 + o] + (t[k * 3 + 3 + o] - t[k * 3 + o]) * f;
      this.s[i] = s;
      const bal = 0.02 * doux((s - 1.2) / 2.4), px = l(ch.p, 0) + bal * Math.sin(temps * 1.9), py = l(ch.p, 1), pz = l(ch.p, 2) + bal * 0.6 * Math.sin(temps * 1.4 + 1);
      const ax = l(ch.a, 0), ay = l(ch.a, 1), az = l(ch.a, 2), nx = l(ch.nn, 0), ny = l(ch.nn, 1), nz = l(ch.nn, 2);
      // largeur : quelques pour cent de variation lente, bords à peine irréguliers, bout effilé
      const bout = 0.35 + 0.65 * doux(m / 0.03), lisse = doux(s / 0.02), g0 = bout * larg * 0.5 * (1 + lisse * (0.025 * Math.sin(m * 21) + 0.012 * Math.sin(m * 613))), g1 = bout * larg * 0.5 * (1 + lisse * (0.03 * Math.sin(m * 27 + 2) + 0.018 * Math.sin(m * 487 + 1)));
      // 0 extérieur, 1 intérieur, 2 et 3 les deux chants
      for (let v = 0; v < G; v++) {
        const face = v >> 1, cote = face < 2 ? v & 1 : face - 2, haut = face === 1 || (face > 1 && v & 1) ? EP : 0, a = cote ? g1 : -g0, o = (i * G + v) * 3;
        pos[o] = px + ax * a + nx * haut; pos[o + 1] = py + ay * a + ny * haut; pos[o + 2] = pz + az * a + nz * haut;
        const sn = face === 0 ? -1 : face === 1 ? 1 : 0, sa = face < 2 ? (cote ? 0.12 : -0.12) : cote ? 1 : -1;
        nor[o] = nx * sn + ax * sa; nor[o + 1] = ny * sn + ay * sa; nor[o + 2] = nz * sn + az * sa;
        teinte(s, m, cote ? 1 : -1, c); const e = face > 1 ? 0.8 : 1; col[o] = c.r * e; col[o + 1] = c.g * e; col[o + 2] = c.b * e;
        uv[(i * G + v) * 2] = -m / 0.5; uv[(i * G + v) * 2 + 1] = cote;
      }
    }
    const g = this.g; g.clearGroups(); g.addGroup(0, n * 6, 1); for (let f = 1; f < 4; f++) g.addGroup(f * this.NS * 6, n * 6, 0);
    for (const a of ['position', 'normal', 'color', 'uv']) g.attributes[a].needsUpdate = true;
  }
  /** Copie figée et centrée de la partie située après s, au moment où elle casse. */
  fige(s, ech) {
    let i = 0; while (i < this.n - 1 && this.s[i] < s) i++;
    const n = this.n - i, g = new THREE.BufferGeometry(), z = (i + n + 1) * G;
    for (const [k, a, t] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a.slice(i * G * t, z * t), t));
    g.setIndex(indices(n)); g.addGroup(0, n * 6, 1); g.addGroup(n * 6, n * 18, 0);
    g.computeBoundingBox(); const o = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-o.x, -o.y, -o.z).scale(ech, ech, ech); g.computeBoundingBox(); g.userData.centre = o;
    return g;
  }
  dispose() { this.g.dispose(); }
}
