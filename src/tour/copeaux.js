// Les copeaux : un ruban continu qui s'enroule à la pointe de l'outil, casse, tombe et s'entasse.
import * as THREE from 'three';
import { finish } from '../studio.js';

const G = 9.81, MM = 0.001, TAU = Math.PI * 2;
const al = (a, b) => a + Math.random() * (b - a);
const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bruit = (u) => Math.sin(u * 1.7) * 0.5 + Math.sin(u * 4.3 + 1.3) * 0.3 + Math.sin(u * 9.1 + 4) * 0.2;

// Bande enroulée : deux bords irréguliers, face extérieure tournée vers l'extérieur de l'hélice.
function bande({ tours, rayon, pas, large, evase = 0.3, graine = 1, parTour = 12 }) {
  const n = Math.ceil(tours * parTour), P = [], Q = [], I = [], long = tours * pas;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = t * tours * TAU, u = i * 0.9 + graine * 31;
    const r = rayon * (1 - evase * t) * (1 + 0.06 * bruit(u * 0.4)), c = Math.cos(a), s = Math.sin(a), z = (t - 0.5) * long;
    const w = large * (0.5 + 0.12 * bruit(u)) * Math.min(1, 0.35 + 6 * Math.min(t, 1 - t));
    for (const k of [-1, 1]) {
      const rr = r + k * 0.12 * large + 0.05 * large * bruit(u * 2.3 + k);
      P.push(c * rr * MM, s * rr * MM, (z + k * w) * MM); Q.push(c, s, -0.12 * k);
    }
    if (i < n) { const o = i * 2; I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
  g.setIndex(I);
  return g;
}

// Acier du studio ; la face intérieure est mate et plus sombre, comme sur un vrai copeau.
function matiere(mesh, cle) {
  mesh.material = Object.assign(new THREE.MeshStandardMaterial(), { name: 'acier' });
  const [m] = finish(mesh), base = m.onBeforeCompile;
  m.side = THREE.DoubleSide; m.color.set(0xffffff);
  m.onBeforeCompile = (s, r) => {
    base(s, r);
    s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = gl_FrontFacing ? .27 : .6;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb *= .55;')
      .replace('#include <opaque_fragment>', 'outgoingLight *= 1.75;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'tour-copeau-' + cle;
  return m;
}

// Teinte d'oxydation selon la vitesse de coupe : acier clair, paille, bronze, bleu.
const TEINTES = [[0, 0xc9ccca], [22, 0xcfc3a2], [38, 0xc79f58], [50, 0x8c6470], [62, 0x4a6796], [80, 0x35588f]].map(([v, c]) => [v, new THREE.Color(c)]);
function teinte(vc, out) {
  let i = 1; while (i < TEINTES.length - 1 && vc > TEINTES[i][0]) i++;
  const [a, ca] = TEINTES[i - 1], [b, cb] = TEINTES[i];
  return out.lerpColors(ca, cb, Math.min(1, Math.max(0, (vc - a) / (b - a))));
}

const LOTS = [
  { max: 620, ep: 0.0024, geo: { tours: 0.85, rayon: 4.2, pas: 3, large: 3.6, evase: 0.35, graine: 1, parTour: 10 } },
  { max: 420, ep: 0.0052, geo: { tours: 2.7, rayon: 5.2, pas: 4.6, large: 3.7, evase: 0.4, graine: 2, parTour: 10 } },
  { max: 220, ep: 0.0066, geo: { tours: 8, rayon: 6.6, pas: 5.4, large: 4.3, evase: 0.18, graine: 3, parTour: 11 } },
];
const NOEUDS = 14, PAR_TOUR = 12, SEGS = 500;

export function creerCopeaux(scene) {
  let relief = null, chute = null;
  // ---------- copeaux tombés
  const lots = LOTS.map((l, i) => {
    const mesh = new THREE.InstancedMesh(bande(l.geo), null, l.max);
    mesh.count = 0; mesh.frustumCulled = false;
    matiere(mesh, 'i'); mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    scene.add(mesh);
    const c = Array.from({ length: l.max }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), f: new THREE.Quaternion(),
      w: new THREE.Vector3(), s: 1, vif: false, la: false, pose: false, couche: null, cell: -1, dh: 0, retard: -1, age: 0 }));
    return { ...l, i, mesh, c, suiv: 0, modif: false };
  });
  const m4 = new THREE.Matrix4(), dq = new THREE.Quaternion(), e3 = new THREE.Vector3(), ax = new THREE.Vector3(), eu = new THREE.Euler(), col = new THREE.Color();

  const oublier = (k) => { if (k.couche && k.cell >= 0) k.couche.tas[k.cell] = Math.max(0, k.couche.tas[k.cell] - k.dh); k.couche = null; k.cell = -1; };
  function lacher(type, p, vx, vy, vz, s, vc) {
    const l = lots[type], k = l.c[l.suiv];
    oublier(k);
    k.p.copy(p); k.v.set(vx, vy, vz); k.w.set(al(-16, 16), al(-16, 16), al(-16, 16));
    k.q.setFromEuler(eu.set(al(0, 6), al(0, 6), al(0, 6)));
    k.f.setFromEuler(eu.set(al(-0.3, 0.3), al(0, TAU), al(0, TAU), 'YXZ'));
    k.s = s; k.la = k.vif = true; k.pose = false; k.retard = -1; k.age = 0;
    l.mesh.setColorAt(l.suiv, teinte(vc + al(-14, 10), col).multiplyScalar(al(0.8, 1.1)));
    l.mesh.instanceColor.needsUpdate = true;
    l.suiv = (l.suiv + 1) % l.max; l.mesh.count = Math.min(l.max, Math.max(l.mesh.count, l.suiv || l.max));
  }

  // Pose un copeau sur la couche la plus haute ; rend faux s'il doit encore rouler sur la pente du tas.
  function poser(l, k) {
    const s = relief.dessus(k.p.x, k.p.z);
    if (s.cell >= 0) {
      const v = s.couche.pente(s.cell);
      if (v && k.age < 3) { k.v.set(v[0] * al(0.1, 0.22), al(0.05, 0.16), v[1] * al(0.1, 0.22)); return false; }
      k.dh = l.ep * k.s * al(0.5, 0.8); s.couche.tas[s.cell] += k.dh; k.couche = s.couche; k.cell = s.cell;
      k.p.x -= s.couche.dx; k.p.z -= s.couche.dz;
    }
    k.vif = false; k.pose = true; k.q.copy(k.f);
    return true;
  }

  function physique(d) {
    let vivants = 0;
    for (const l of lots) {
      for (let i = 0; i < l.mesh.count; i++) {
        const k = l.c[i];
        if (!k.la) continue;
        if (k.retard >= 0 && (k.retard -= d) < 0) { // le balai arrive
          if (k.couche) { k.p.x += k.couche.dx; k.p.z += k.couche.dz; }
          oublier(k); k.pose = false; k.vif = true; k.retard = -2; k.age = 0;
          k.v.set(al(0.7, 1.3), al(0.35, 0.9), al(1.0, 1.7)); k.w.set(al(-9, 9), al(-9, 9), al(-9, 9));
        }
        if (k.vif) {
          vivants++; k.age += d;
          k.v.y -= G * d; k.v.multiplyScalar(1 - 0.5 * d); k.p.addScaledVector(k.v, d);
          const w = k.w.length();
          if (w > 0.01) k.q.premultiply(dq.setFromAxisAngle(ax.copy(k.w).divideScalar(w), w * d)).normalize();
          if (k.retard === -2) { if (k.age > 1.1) { k.la = k.vif = false; k.s = 0; } }
          else if (relief) {
            const y = relief.dessus(k.p.x, k.p.z).y + l.ep * 0.7;
            if (k.p.y < y) {
              if (y - k.p.y > 0.05 && k.v.y > -3) { k.v.x *= -0.3; k.v.z *= -0.3; k.p.addScaledVector(k.v, d * 2); if (k.age > 2) k.p.y = y; } // flanc vertical
              else {
                k.p.y = y; k.q.slerp(k.f, 0.45);
                if (l.i === 2 && k.v.y < -0.8) chute?.();
                if (k.v.y > -0.45 || k.age > 4) poser(l, k);
                else { k.v.y *= -al(0.15, 0.32); k.v.x *= 0.55; k.v.z *= 0.55; k.w.multiplyScalar(0.5); }
              }
            }
          }
          l.modif = true;
        } else if (!k.couche?.bouge) continue;
        e3.copy(k.p); if (k.pose && k.couche) { e3.x += k.couche.dx; e3.z += k.couche.dz; }
        l.mesh.setMatrixAt(i, m4.compose(e3, k.q, ax.setScalar(k.s))); l.modif = true;
      }
      if (l.modif) { l.mesh.instanceMatrix.needsUpdate = true; l.modif = false; }
    }
    return vivants;
  }

  // ---------- ruban vivant : une chaîne souple (axe de l'hélice), habillée d'une bande régénérée à chaque image
  const rg = new THREE.BufferGeometry(), rP = new THREE.BufferAttribute(new Float32Array((SEGS + 1) * 6), 3), rN = new THREE.BufferAttribute(new Float32Array((SEGS + 1) * 6), 3);
  rP.setUsage(THREE.DynamicDrawUsage); rN.setUsage(THREE.DynamicDrawUsage);
  const ri = []; for (let i = 0; i < SEGS; i++) { const o = i * 2; ri.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  rg.setAttribute('position', rP); rg.setAttribute('normal', rN); rg.setIndex(ri); rg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
  const ruban = new THREE.Mesh(rg); matiere(ruban, 'r'); ruban.visible = false; ruban.frustumCulled = false; scene.add(ruban);
  const ch = Array.from({ length: NOEUDS }, () => ({ p: new THREE.Vector3(), o: new THREE.Vector3() }));
  const fil = { long: 0, max: 100, u: 0, r: 6, w: 4, pas: 5.4, vc: 40, vide: 0, dir: new THREE.Vector3(-0.35, 0.8, 0.5).normalize(), phase: 0 };
  const T = new THREE.Vector3(), Nn = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();

  function naitre(p) {
    fil.long = 4; fil.u = al(0, 50); fil.phase = al(0, 9); fil.max = al(130, 300);
    fil.dir.set(al(-0.9, -0.25), al(0.6, 1), al(0.1, 0.6)).normalize();
    ch.forEach((n, i) => { n.p.copy(p).addScaledVector(fil.dir, i * 0.0003); n.o.copy(n.p); });
    ruban.visible = true;
  }
  function casser(d) {
    if (!ruban.visible) return;
    ruban.visible = false;
    const n = Math.max(1, Math.round(fil.long / 44));
    for (let i = 0; i < n; i++) {
      const k = ch[Math.min(NOEUDS - 1, Math.round(((i + 0.5) / n) * (NOEUDS - 1)))];
      D.copy(k.p).sub(k.o).divideScalar(Math.max(d, 0.004)).clampLength(0, 0.9);
      lacher(fil.long < 22 ? 1 : 2, k.p, D.x + al(-0.25, 0.1), D.y + al(0, 0.3), D.z + al(-0.2, 0.25), (fil.r / 6.6) * al(0.9, 1.15), fil.vc);
    }
    fil.long = 0;
  }
  function chaine(d, p, temps) {
    const seg = (fil.long * MM) / (NOEUDS - 1), fouet = 5 + fil.long * 0.09;
    for (let i = 1; i < NOEUDS; i++) {
      const n = ch[i], t = i / (NOEUDS - 1);
      D.copy(n.p).sub(n.o).multiplyScalar(0.965); n.o.copy(n.p); n.p.add(D);
      const a = temps * 19 + fil.phase + t * 3.2;
      n.p.x += Math.cos(a) * fouet * t * d * d; n.p.z += Math.sin(a * 1.13) * fouet * t * d * d;
      n.p.y -= G * 0.75 * t * d * d;
      n.p.addScaledVector(fil.dir, (1 - t) * 9 * d * d);
    }
    for (let it = 0; it < 6; it++) {
      ch[0].p.copy(p);
      ch[1].p.lerp(C.copy(p).addScaledVector(fil.dir, seg), 0.6);
      for (let i = 1; i < NOEUDS; i++) {
        const a = ch[i - 1].p, b = ch[i].p, l = D.copy(b).sub(a).length() || 1e-6, k = (l - seg) / l;
        if (i === 1) b.addScaledVector(D, -k); else { a.addScaledVector(D, k * 0.5); b.addScaledVector(D, -k * 0.5); }
      }
    }
    if (relief) for (const n of ch) { const y = relief.dessus(n.p.x, n.p.z).y + fil.r * MM; if (n.p.y < y && y - n.p.y < 0.05) n.p.y = y; }
  }
  function axe(t, out) { // Catmull-Rom sur la chaîne
    const f = Math.min(t, 0.9999) * (NOEUDS - 1), i = f | 0, x = f - i, a = ch[Math.max(0, i - 1)].p, b = ch[i].p, c = ch[i + 1].p, d = ch[Math.min(NOEUDS - 1, i + 2)].p;
    const h = (p, q, r, s) => q + 0.5 * x * (r - p + x * (2 * p - 5 * q + 4 * r - s + x * (3 * (q - r) + s - p)));
    return out.set(h(a.x, b.x, c.x, d.x), h(a.y, b.y, c.y, d.y), h(a.z, b.z, c.z, d.z));
  }
  function habiller() {
    const tours = fil.long / fil.pas, n = Math.min(SEGS, Math.max(6, Math.ceil(tours * PAR_TOUR))), P = rP.array, Q = rN.array;
    Nn.set(0.2, 0.1, 1); axe(0, C);
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = t * tours;
      axe(Math.min(1, t + 1 / n), D); T.copy(D).sub(C);
      if (T.lengthSq() < 1e-14) T.copy(fil.dir); T.normalize();
      Nn.addScaledVector(T, -Nn.dot(T)).normalize(); B.crossVectors(T, Nn);
      const mat = fil.u - s, a = mat * TAU, u = mat * PAR_TOUR * 0.9; // mat : repère de matière, il défile avec l'enroulement
      const r = fil.r * doux(0, 1.6, s) * (1 + 0.07 * bruit(u * 0.35)) * MM, c = Math.cos(a), z = Math.sin(a);
      const w = fil.w * (0.5 + 0.13 * bruit(u)) * MM * (0.5 + 0.5 * doux(0, 0.5, s)) * (t > 0.97 ? 0.5 : 1);
      const nx = Nn.x * c + B.x * z, ny = Nn.y * c + B.y * z, nz = Nn.z * c + B.z * z;
      for (let k = 0; k < 2; k++) {
        const g = k ? 1 : -1, o = (i * 2 + k) * 3, rr = r + g * fil.w * 0.1 * MM + 0.05 * fil.w * MM * bruit(u * 2.1 + g);
        P[o] = C.x + nx * rr + T.x * w * g; P[o + 1] = C.y + ny * rr + T.y * w * g; P[o + 2] = C.z + nz * rr + T.z * w * g;
        Q[o] = nx - T.x * 0.12 * g; Q[o + 1] = ny - T.y * 0.12 * g; Q[o + 2] = nz - T.z * 0.12 * g;
      }
      C.copy(D);
    }
    rg.setDrawRange(0, n * 6); rP.needsUpdate = rN.needsUpdate = true;
    teinte(fil.vc, ruban.material.color);
  }

  // ---------- fumée d'huile
  const NF = 44, fP = new Float32Array(NF * 3), fA = new Float32Array(NF), fT = new Float32Array(NF), fV = new Float32Array(NF * 3).fill(0);
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(fP, 3)); fg.setAttribute('aA', new THREE.BufferAttribute(fA, 1)); fg.setAttribute('aT', new THREE.BufferAttribute(fT, 1));
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 900 } },
    vertexShader: 'attribute float aA, aT; varying float vA; uniform float uH; void main(){ vA = aA; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = aT * uH * projectionMatrix[1][1] * .5 / -p.z; }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = vA * pow(max(0., 1. - d), 1.6); if (a < .002) discard; gl_FragColor = vec4(.78, .82, .79, a); }' });
  const fumee = new THREE.Points(fg, fm); fumee.frustumCulled = false; fumee.renderOrder = 5; scene.add(fumee);
  const vie = new Float32Array(NF); let fs = 0, fr = 0, fumant = 0;
  function fumer(d, force, p) {
    fr += d * 26 * Math.min(1, force);
    while (fr > 1) { fr--; const i = fs; fs = (fs + 1) % NF; vie[i] = 1; fP.set([p.x + al(-0.003, 0.003), p.y + 0.004, p.z - 0.004], i * 3); fV.set([al(-0.02, 0.03), al(0.07, 0.13), al(-0.03, 0.01)], i * 3); fA[i] = 0; fT[i] = 0.012; }
    fumant = 0;
    for (let i = 0; i < NF; i++) if (vie[i] > 0) {
      vie[i] -= d * 0.62; fumant++;
      for (let k = 0; k < 3; k++) fP[i * 3 + k] += fV[i * 3 + k] * d;
      fP[i * 3] += Math.sin(vie[i] * 9 + i) * 0.012 * d;
      fT[i] += d * 0.055; fA[i] = 0.13 * doux(0, 0.75, vie[i]) * doux(0, 0.12, 1 - vie[i]);
    }
    if (fumant) for (const k in fg.attributes) fg.attributes[k].needsUpdate = true;
  }

  let reserve = 0, temps = 0, vivants = 0;
  function sous(d, vol, prof, p, vc) {
    temps += d;
    const coupe = vol > 0.02;
    if (coupe) {
      if (!ruban.visible) naitre(p);
      fil.vide = 0;
      const k = Math.min(1, d * 7);
      fil.r += (4.4 + Math.min(prof, 9) * 0.6 - fil.r) * k; fil.w += (2 + Math.min(prof, 9) * 0.55 - fil.w) * k; fil.pas = fil.w * 1.12 + 1.1; fil.vc += (vc - fil.vc) * k;
      const tours = Math.min(24, (Math.max(vc, 12) * 1000) / 60 / 2.3 / (TAU * fil.r)) * d;
      fil.u += tours; fil.long += tours * fil.pas;
      if (fil.long > fil.max || fil.long / fil.pas > SEGS / PAR_TOUR) casser(d);
      reserve += vol / 560;
      let n = Math.min(14, Math.floor(reserve)); reserve = Math.min(reserve - n, 30);
      while (n-- > 0) {
        const h = Math.random(), type = h < 0.52 ? 0 : h < 0.9 ? 1 : 2, f = 0.75 + Math.min(prof, 9) * 0.07;
        D.copy(p); D.x += al(-0.004, 0.002); D.y += al(0.002, 0.008); D.z += al(-0.002, 0.006);
        lacher(type, D, al(-0.62, 0.2), al(0.2, 1.05), al(-0.34, 0.42), f * al(0.75, 1.3), vc);
      }
    } else if (ruban.visible && (fil.vide += d) > 0.07) casser(d);
    if (ruban.visible) chaine(d, C.copy(p).setY(p.y + 0.001).clone(), temps);
    vivants = physique(d);
    fumer(d, coupe ? 0.25 + prof * 0.16 : 0, p);
  }

  return {
    get nombre() { return lots.reduce((s, l) => s + l.c.reduce((n, k) => n + (k.la ? 1 : 0), 0), 0); },
    get actifs() { return vivants + (ruban.visible ? 1 : 0) + fumant; },
    get ruban() { return ruban.visible ? fil.long : 0; },
    surRelief(r) { relief = r; },
    /** Appelé quand un long copeau touche le bac. */
    surChute(f) { chute = f; },
    /** vol : matière enlevée (mm³) pendant dt ; prof : profondeur (mm) ; p : pointe ; vc : vitesse de coupe (m/min). */
    pas(dt, vol, prof, p, vc) {
      const n = Math.max(1, Math.ceil(dt / 0.017));
      for (let i = 0; i < n; i++) sous(dt / n, vol / n, prof, p, vc);
      if (ruban.visible) habiller();
    },
    taille(h) { fm.uniforms.uH.value = h; },
    /** Le balai passe de gauche à droite et pousse tout vers l'opérateur. */
    balayer() {
      casser(0.016);
      for (const l of lots) for (const k of l.c) if (k.la) { const x = k.p.x + (k.pose && k.couche ? k.couche.dx : 0); k.retard = Math.max(0, x + 0.25) * 1.1 + al(0, 0.12); }
    },
    dispose() { for (const l of lots) { l.mesh.geometry.dispose(); l.mesh.material.dispose(); l.mesh.dispose(); } rg.dispose(); ruban.material.dispose(); fg.dispose(); fm.dispose(); },
  };
}
