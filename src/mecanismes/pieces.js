/* Pièces communes aux planches 3D : volumes chanfreinés, roues à développante, filets calculés, copeaux. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { roue, TAU } from './geom.js';

const mats = {};
export const mat = (n) => (mats[n] ||= Object.assign(new THREE.MeshStandardMaterial(), { name: n }));
export const mesh = (g, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); p?.add(o); return o; };
export const bloc = (p, m, x0, x1, y0, y1, z0, z1, r = 0.012) => mesh(new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 4, Math.min(r, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01)), m, p, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** Tourné : profil [[x, rayon], ...] le long de X, arêtes vives. */
export function tourne(p, m, profil, x = 0, y = 0, z = 0, n = 64) {
  const pts = [];
  profil.forEach(([a, r], i) => { pts.push(new THREE.Vector2(Math.max(r, 1e-5), a)); if (i && i < profil.length - 1) pts.push(new THREE.Vector2(Math.max(r, 1e-5), a)); });
  // points doublés : normales franches entre deux facettes
  const P = [], N = [], I = [];
  for (let k = 0; k + 1 < pts.length; k += 2) {
    const a = pts[k], b = pts[k + 1], dx = b.y - a.y, dr = b.x - a.x, l = Math.hypot(dx, dr) || 1, nx = -dr / l, nr = dx / l, o = P.length / 3;
    for (let i = 0; i <= n; i++) { const t = (i / n) * TAU, c = Math.cos(t), s = Math.sin(t); P.push(a.y, a.x * c, a.x * s, b.y, b.x * c, b.x * s); N.push(nx, nr * c, nr * s, nx, nr * c, nr * s); }
    for (let i = 0; i < n; i++) { const q = o + i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  return mesh(g, m, p, x, y, z);
}
/** Cylindre d'axe X entre x0 et x1, arêtes chanfreinées. */
export const arbre = (p, m, x0, x1, r, y = 0, z = 0, c = 0.004) => tourne(p, m, [[x0, 0], [x0, r - c], [x0 + c, r], [x1 - c, r], [x1, r - c], [x1, 0]], 0, y, z);

/* Contour du dessin (u à droite, v vers le bas, vu depuis -X) placé dans le plan perpendiculaire à X. */
const POSE = new THREE.Matrix4().set(0, 0, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
export function plaque(forme, ep, ch = 0.002, seg = 2) {
  const g = new THREE.ExtrudeGeometry(forme, { depth: ep - 2 * ch, bevelEnabled: true, bevelThickness: ch, bevelSize: ch, bevelOffset: -ch, bevelSegments: seg, curveSegments: 40 });
  g.translate(0, 0, -(ep - 2 * ch) / 2);
  return g.applyMatrix4(POSE);
}
const trou = (r) => { const h = new THREE.Path(); h.absarc(0, 0, r, 0, TAU, true); return h; };

/** Écrou ou tête de vis à six pans, axe X. */
export function sixpans(p, m, x, r, ep, y = 0, z = 0) {
  const s = new THREE.Shape(); for (let i = 0; i < 6; i++) s[i ? 'lineTo' : 'moveTo'](r * Math.cos((i * TAU) / 6), r * Math.sin((i * TAU) / 6));
  return mesh(plaque(s, ep, ep * 0.14), m, p, x, y, z);
}

/** Roue dentée d'axe X centrée en x = 0, dents à développante. Moyeu cerclé de la couleur du ruban. */
export function engrenage({ z, m, large, matiere, bande, bras = 0 }) {
  const g = new THREE.Group(), pts = roue(z, m, 4), r = (z * m) / 2;
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const rj = r - 5.4 * m, rm = Math.max(5 * m, r * 0.24);
  if (bras) {
    s.holes.push(trou(rj)); mesh(plaque(s, large), matiere, g);
    const w = new THREE.Shape(); w.absarc(0, 0, rj + 0.002, 0, TAU);
    for (let i = 0; i < bras; i++) {
      const a1 = (i / bras) * TAU + 0.17, a2 = ((i + 1) / bras) * TAU - 0.17, ro = rj - 1.6 * m, rr = rm + 1.8 * m, h = new THREE.Path();
      const k = 0.5 * (ro / rr - 1) * 0.12;
      h.absarc(0, 0, ro, a1, a2, false); h.absarc(0, 0, rr, a2 - k - 0.1, a1 + k + 0.1, true); h.closePath();
      w.holes.push(h);
    }
    mesh(plaque(w, large * 0.42, 0.004, 3), matiere, g);
  } else {
    mesh(plaque(s, large), matiere, g);
  }
  tourne(g, matiere, [[-large * 0.72, 0], [-large * 0.72, rm - 0.003], [-large * 0.72 + 0.003, rm], [large * 0.72 - 0.003, rm], [large * 0.72, rm - 0.003], [large * 0.72, 0]]);
  // anneau peint sur le moyeu : la couleur suit le texte
  const c = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(bande).trim() || '#a8cbbb'), roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  c.name = 'bande';
  const a = rm * 0.7;
  tourne(g, c, [[-large * 0.72 - 0.0025, a], [-large * 0.72 - 0.0025, rm - 0.005], [-large * 0.72 + 0.001, rm - 0.004], [-large * 0.72 + 0.001, a]]);
  // bout d'arbre, clavette, rondelle, écrou
  arbre(g, 'acier', -large * 0.72 - 0.012, large, a * 0.62);
  bloc(g, 'acier_brut', -large * 0.72 - 0.004, 0, a * 0.52, a * 0.92, -a * 0.16, a * 0.16, 0.0015);
  tourne(g, 'acier_brut', [[-large * 0.72 - 0.006, 0], [-large * 0.72 - 0.006, a * 0.5]], 0, 0, 0);
  sixpans(g, 'acier', -large * 0.72 - 0.013, a * 0.55, 0.016);
  // repère au pointeau, garni de peinture claire
  const cl = new THREE.MeshPhysicalMaterial({ color: 0xf4ecd8, roughness: 0.5 });
  const rep = mesh(new THREE.CylinderGeometry(m * 1, m * 1, 0.002, 20).rotateZ(Math.PI / 2), cl, g, -large / 2 - 0.0006, 0, r - 3.2 * m);
  rep.renderOrder = 1;
  return g;
}

/* ---- Filet calculé dans le shader : la pièce est un cylindre finement découpé, le creux suit les réglages. ---- */
export function filet({ x0, x1, r, nx = 640, na = 80, matiere = 'acier', trapeze = false, chan = 0.006 }) {
  const P = [], N = [], I = [];
  for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx, q = Math.max(0, chan - Math.min(x - x0, x1 - x));
    for (let j = 0; j <= na; j++) { const a = (j / na) * TAU; P.push(x, (r - q) * Math.cos(a), (r - q) * Math.sin(a)); N.push(0, Math.cos(a), Math.sin(a)); }
  }
  const w = na + 1;
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const o = i * w + j; I.push(o, o + 1, o + w, o + w, o + 1, o + w + 1); }
  const fin = [0, nx].map((i) => { const c = P.length / 3, x = i ? x1 : x0; P.push(x, 0, 0); N.push(i ? 1 : -1, 0, 0); for (let j = 0; j <= na; j++) { const a = (j / na) * TAU; P.push(x, (r - chan) * Math.cos(a), (r - chan) * Math.sin(a)); N.push(i ? 1 : -1, 0, 0); } for (let j = 0; j < na; j++) i ? I.push(c, c + 1 + j, c + 2 + j) : I.push(c, c + 2 + j, c + 1 + j); return c; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const o = mesh(g, matiere);
  // uOrg : abscisse du creux face à l'opérateur ; uPas ; uTool : front de coupe ; uD : creux derrière et devant l'outil ; uFin : bout du filet
  const u = { uOrg: { value: 0 }, uPas: { value: 0.05 }, uTool: { value: -9 }, uD: { value: new THREE.Vector2(0, 0) }, uFin: { value: -9 } };
  o.userData.u = u;
  o.userData.pose = () => { // après finish()
    const src = o.material, m = src.clone(), avant = src.onBeforeCompile;
    m.onBeforeCompile = (s, rr) => {
      avant(s, rr); Object.assign(s.uniforms, u);
      const loi = /* glsl */`
uniform float uOrg, uPas, uTool, uFin; uniform vec2 uD;
varying vec3 vFil;
vec2 creux(vec3 p){ // x : profondeur, y : pente dr/dx
  float q = (p.x - uOrg) / uPas - (atan(p.z, p.y) - 1.5707963) / 6.2831853;
  float s = (fract(q + .5) - .5) * uPas, d = p.x > uTool ? uD.x : uD.y; if (p.x < uFin) d = 0.;
  ${trapeze ? 'float a = abs(s), h = clamp((.29 * uPas - a) / (.05 * uPas), 0., 1.); return vec2(h * d, h > 0. && h < 1. ? sign(s) * d / (.05 * uPas) : 0.);'
    : 'float h = d - abs(s) * 1.7320508; return h > 0. ? vec2(h, sign(s) * 1.7320508) : vec2(0.);'} }`;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${loi}`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFil = position; { float l = length(position.yz); if (l > .001) transformed.yz *= max(.1, (l - creux(position).x) / l); }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${loi}`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          vec2 fc = creux(vFil);
          if (abs(fc.y) > 0. && length(vFil.yz) > .001) { vec3 nf = normalize(vec3(-fc.y, normalize(vFil.yz)));
            float fl = clamp(1.6 - fwidth(vFil.x) * 9. / uPas, 0., 1.);
            normal = normalize(mix(normal, normalize(mat3(uVue) * nf), fl)); }`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n float oc = 1. - .55 * smoothstep(0., max(uD.x, .0001), fc.x); reflectedLight.indirectSpecular *= oc; reflectedLight.indirectDiffuse *= oc; reflectedLight.directSpecular *= mix(1., oc, .5);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat4 uVue;');
      s.uniforms.uVue = u.uVue;
    };
    m.customProgramCacheKey = () => src.customProgramCacheKey() + 'filet' + trapeze;
    o.material = m;
    return m;
  };
  u.uVue = { value: o.modelViewMatrix };
  return o;
}

/* ---- Copeau : ruban enroulé dont on montre le début ; `n` segments visibles. ---- */
export function ruban({ tours = 7, rayon = 0.02, pas = 0.017, large = 0.013, graine = 1 } = {}) {
  const n = Math.ceil(tours * 22), P = [], N = [], I = [];
  const br = (u) => Math.sin(u * 1.7 + graine) * 0.5 + Math.sin(u * 4.3 + graine * 2) * 0.3 + Math.sin(u * 9.1) * 0.2;
  for (let i = 0; i <= n; i++) {
    const a = (i / 22) * TAU, t = Math.min(1, i / 16), r = rayon * (0.35 + 0.65 * t) * (1 + 0.07 * br(i * 0.21)), c = Math.cos(a), s = Math.sin(a), l = (pas * a) / TAU;
    for (const k of [-1, 1]) { const rr = r + k * large * 0.14 + 0.0008 * br(i * 1.3 + k); P.push(c * rr, l + k * large * 0.5 * (1 + 0.12 * br(i * 2.1 + k)), s * rr); N.push(c, -0.14 * k, s); }
    if (i < n) { const o = i * 2; I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  g.userData.n = n;
  return g;
}
export function matCopeau(teinte = 0xcfc3a2) {
  const m = new THREE.MeshPhysicalMaterial({ color: teinte, metalness: 1, roughness: 0.3, side: THREE.DoubleSide, iridescence: 0.35, iridescenceIOR: 1.6 });
  m.name = 'copeau'; return m;
}
/** Copeau vivant à la pointe de l'outil et copeaux tombés. `lieu` : groupe porteur ; `monde` : groupe fixe. */
export function copeaux(lieu, monde, { rayon, large, sol = 0.004, max = 16, teinte, chute = [0, 0, 0.1] }) {
  const gs = [1, 2.3, 4.1].map((q) => ruban({ rayon, large, pas: large * 1.25, graine: q })), m = matCopeau(teinte);
  const vif = new THREE.Mesh(gs[0], m); vif.castShadow = true; lieu.add(vif);
  const morts = Array.from({ length: max }, () => { const o = new THREE.Mesh(gs[0], m); o.visible = false; o.castShadow = o.receiveShadow = true; monde.add(o); return { o, v: new THREE.Vector3(), w: 0, vole: false }; });
  let long = 0, fin = 70, k = 0;
  const p = new THREE.Vector3();
  return {
    vif,
    pas(dt, coupe) {
      let bouge = false;
      if (coupe) { long += dt * 34 * coupe; bouge = true; vif.rotation.y = Math.sin(long * 0.35) * 0.12; }
      if (long > fin || (!coupe && long > 8)) {
        const c = morts[k++ % max]; vif.getWorldPosition(p);
        c.o.geometry = vif.geometry.clone(); c.o.geometry.setDrawRange(0, Math.floor(long) * 6);
        c.o.position.copy(p); c.o.quaternion.copy(vif.getWorldQuaternion(new THREE.Quaternion())); c.o.visible = true; c.vole = true;
        c.v.set(chute[0] + (Math.random() - 0.5) * 0.25, 0.15, chute[2] * (1.5 + Math.random() * 2.5)); c.w = 3 + Math.random() * 5;
        long = 0; fin = 45 + Math.random() * 90; vif.geometry = gs[k % 3]; bouge = true;
      }
      if (!coupe) long = 0;
      vif.visible = long > 1; vif.geometry.setDrawRange(0, Math.floor(long) * 6);
      for (const c of morts) if (c.vole) {
        bouge = true; c.v.y -= 5 * dt; c.o.position.addScaledVector(c.v, dt); c.o.rotateX(c.w * dt); c.o.rotateZ(c.w * 0.6 * dt);
        if (c.o.position.y < sol + rayon) { c.o.position.y = sol + rayon; c.vole = false; c.o.rotation.set(0, Math.random() * 6, Math.PI / 2 + (Math.random() - 0.5) * 0.2); }
      }
      return bouge;
    },
    vide() { long = 0; for (const c of morts) { c.o.visible = false; c.vole = false; } },
  };
}
/** Filet d'huile entre deux points (repère local). */
export function jet(p, a, b, r = 0.004) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xc8922e, roughness: 0.04, transparent: true, opacity: 0.62, clearcoat: 1, specularIntensity: 1 });
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), mid = A.clone().lerp(B, 0.5); mid.x = A.x + (B.x - A.x) * 0.72; mid.z = A.z + (B.z - A.z) * 0.72;
  const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, mid, B), 24, r, 10), m);
  p.add(o); return o;
}
export function volant(p, r, x, y, z, axe = 'z') {
  const g = new THREE.Group(); g.position.set(x, y, z);
  mesh(new THREE.TorusGeometry(r, r * 0.13, 16, 56), 'noir', g);
  const h = mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.26, r * 0.5, 32).rotateX(Math.PI / 2), 'acier', g);
  h.position.z = r * 0.05;
  for (let i = 0; i < 3; i++) { const b = mesh(new THREE.CylinderGeometry(r * 0.09, r * 0.12, r * 0.95, 14).translate(0, r * 0.5, 0), 'acier', g); b.rotation.z = (i * TAU) / 3; }
  mesh(new THREE.CapsuleGeometry(r * 0.13, r * 0.42, 6, 16).rotateX(Math.PI / 2), 'noir', g, 0, r * 0.98, r * 0.42);
  if (axe === 'x') g.rotation.y = Math.PI / 2;
  p.add(g); return g;
}
