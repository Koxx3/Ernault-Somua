// Barreau : tableau de rayons (mm) usiné par la pointe d'outil, et sa surface de révolution.
// Même maillage que LatheGeometry, mais rangé anneau par anneau : on ne recalcule et on n'envoie
// à la carte graphique que les anneaux touchés.
import * as THREE from 'three';
import { finish } from '../studio.js';
import { L, PAS, N, R0, FORME, PORTEE, forme, frole } from './profils.js';

const SEG = 56, V = SEG + 1;
const COS = Float32Array.from({ length: V }, (_, k) => Math.cos((k / SEG) * Math.PI * 2));
const SIN = Float32Array.from({ length: V }, (_, k) => Math.sin((k / SEG) * Math.PI * 2));

// Acier du studio, complété par la peau de laminage et les stries d'avance.
function matiere(groupe) {
  groupe.traverse((o) => { if (o.isMesh) o.material = Object.assign(new THREE.MeshStandardMaterial(), { name: 'acier' }); });
  const [m] = finish(groupe), base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base(s, r);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aPhase, aCoupe, aTour; varying float vPhase, vCoupe, vTour; varying vec3 vAxe;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPhase = aPhase; vCoupe = aCoupe; vTour = aTour; vAxe = normalize(normalMatrix * vec3(1., 0., 0.));`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vPhase, vCoupe, vTour; varying vec3 vAxe;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float coupe = clamp(vCoupe, 0., 1.);
        float ph = (vPhase + vTour * 4.) * 6.2832;
        float strie = (1. - smoothstep(1.2, 3., fwidth(ph))) * coupe;
        float peau = n3(vObj * vec3(120., 340., 340.)) * .6 + n3(vObj * 900.) * .4;
        diffuseColor.rgb = mix(mix(vec3(.075, .07, .068), vec3(.20, .165, .14), smoothstep(.3, .75, peau)), diffuseColor.rgb * (1.08 - .12 * strie * (.5 + .5 * sin(ph))), coupe);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(.5 + .3 * peau, .2, coupe);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(.6, 1., coupe);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + vAxe * cos(ph) * .07 * strie);`);
  };
  m.customProgramCacheKey = () => 'tour-barreau';
  return m;
}

export function creerBarreau() {
  const r = new Float32Array(N).fill(R0), phase = new Float32Array(N), coupe = new Float32Array(N);
  const nv = N * V + V + 1; // anneaux, bord du bout, centre du bout
  const P = new THREE.BufferAttribute(new Float32Array(nv * 3), 3), Q = new THREE.BufferAttribute(new Float32Array(nv * 3), 3);
  const A = new THREE.BufferAttribute(new Float32Array(nv), 1), B = new THREE.BufferAttribute(new Float32Array(nv), 1);
  const T = new THREE.BufferAttribute(new Float32Array(nv), 1);
  for (const a of [P, Q, A, B]) a.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i <= N; i++) for (let k = 0; k < V; k++) T.array[i * V + k] = k / SEG;
  const idx = [];
  for (let i = 0; i < N - 1; i++) for (let k = 0; k < SEG; k++) {
    const a = i * V + k, b = a + V;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const bout = N * V, centre = bout + V;
  for (let k = 0; k < SEG; k++) idx.push(centre, bout + k, bout + k + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', P); g.setAttribute('normal', Q);
  g.setAttribute('aPhase', A); g.setAttribute('aCoupe', B); g.setAttribute('aTour', T);
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(L / 2000, 0, 0), 0.13);

  const stats = { n: 0, ms: 0, max: 0, anneaux: 0 };
  let lo = N, hi = -1;

  function ecrire(i0, i1) {
    const p = P.array, q = Q.array;
    for (let i = i0; i <= i1; i++) {
      const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
      const pente = (r[b] - r[a]) / ((b - a) * PAS), inv = 1 / Math.hypot(1, pente);
      const x = (i * PAS) / 1000, ray = r[i] / 1000, nx = -pente * inv;
      let o = i * V * 3;
      for (let k = 0; k < V; k++, o += 3) {
        p[o] = x; p[o + 1] = ray * COS[k]; p[o + 2] = ray * SIN[k];
        q[o] = nx; q[o + 1] = COS[k] * inv; q[o + 2] = SIN[k] * inv;
      }
      A.array.fill(phase[i], i * V, i * V + V); B.array.fill(coupe[i], i * V, i * V + V);
    }
    const n = (i1 - i0 + 1) * V;
    P.addUpdateRange(i0 * V * 3, n * 3); Q.addUpdateRange(i0 * V * 3, n * 3);
    A.addUpdateRange(i0 * V, n); B.addUpdateRange(i0 * V, n);
    if (i1 >= N - 2) {
      const ray = r[N - 1] / 1000;
      for (let k = 0; k <= V; k++) {
        const o = (bout + k) * 3, c = k < V;
        p[o] = L / 1000; p[o + 1] = c ? ray * COS[k] : 0; p[o + 2] = c ? ray * SIN[k] : 0;
        q[o] = 1; q[o + 1] = 0; q[o + 2] = 0; B.array[bout + k] = 0.85;
      }
      P.addUpdateRange(bout * 3, (V + 1) * 3); Q.addUpdateRange(bout * 3, (V + 1) * 3); B.addUpdateRange(bout, V + 1);
    }
    for (const a of [P, Q, A, B]) a.needsUpdate = true;
  }

  const mesh = new THREE.Mesh(g);
  mesh.castShadow = mesh.receiveShadow = true;
  const queue = new THREE.Mesh(new THREE.CylinderGeometry(R0 / 1000, R0 / 1000, 0.05, SEG, 1).rotateZ(Math.PI / 2));
  queue.position.x = -0.025; queue.castShadow = true;
  const groupe = new THREE.Group(); groupe.add(mesh, queue);
  const mat = matiere(groupe);

  const api = {
    r, groupe, stats,
    /** Passe la pointe en (x, z) mm ; rend la matière enlevée (mm³) et la profondeur maximale (mm). */
    couper(x, z, tours, sortie) {
      sortie.vol = 0; sortie.prof = 0;
      if (z > R0) return sortie;
      const c = x / PAS, i0 = Math.max(0, Math.ceil(c - PORTEE)), i1 = Math.min(N - 1, Math.floor(c + PORTEE));
      for (let i = i0; i <= i1; i++) {
        const h = z + forme((i - c) * PAS);
        if (h < r[i] - 1e-4) {
          sortie.vol += Math.PI * (r[i] * r[i] - h * h) * PAS;
          sortie.prof = Math.max(sortie.prof, r[i] - h);
          r[i] = h; coupe[i] = 1; phase[i] = tours * 4;
          if (i < lo) lo = i; if (i > hi) hi = i;
        }
      }
      return sortie;
    },
    frole: (x) => frole(r, x),
    rayon: (x) => (x < 0 || x > L ? null : r[Math.round(x / PAS)]),
    /** Recalcule les seuls anneaux touchés depuis le dernier appel. */
    synchro() {
      if (hi < 0) return false;
      const t = performance.now(), a = Math.max(0, lo - 1), b = Math.min(N - 1, hi + 1);
      ecrire(a, b); lo = N; hi = -1;
      const d = performance.now() - t;
      stats.n++; stats.ms += d; stats.max = Math.max(stats.max, d); stats.anneaux += b - a + 1;
      return true;
    },
    neuf() { r.fill(R0); coupe.fill(0); phase.fill(0); lo = N; hi = -1; ecrire(0, N - 1); },
    fini(prof) {
      for (let i = 0; i < N; i++) { r[i] = prof[i]; coupe[i] = prof[i] < R0 - 0.05 ? 1 : 0; phase[i] = (i * PAS) / 1.6; }
      lo = N; hi = -1; ecrire(0, N - 1);
    },
    dispose() { g.dispose(); mat.dispose(); queue.geometry.dispose(); },
  };
  api.neuf();
  return api;
}
