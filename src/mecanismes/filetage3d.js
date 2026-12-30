/* Fileter, en volume : la lyre au bout du tour, la vis-mère, l'écrou en deux moitiés, la pièce qui se creuse. */
import * as THREE from 'three';
import { engrene, centreInter, FIL, zBroche, avance, TAU } from './geom.js';
import { mat, mesh, bloc, tourne, arbre, plaque, sixpans, engrenage, filet, copeaux, jet, volant } from './pieces.js';
import { nb } from './svg.js';

const m = 0.0062, C = FIL.entraxe * m, K = 0.019, R = 0.074;
const YV = 0.31, ZV = 0.13, ZA = -0.09, YA = YV + Math.sqrt(C * C - (ZV - ZA) ** 2);
const XR = -0.7, XDEB = 0.42, XFIN = 0.45, PROF = [0.34, 0.7, 1];

const tourneZ = (p, x, y, z) => { // voyant d'huile : bague laiton, verre ambré
  mesh(new THREE.TorusGeometry(0.019, 0.005, 14, 40), 'laiton', p, x, y, z + 0.003);
  mesh(new THREE.CircleGeometry(0.018, 36), new THREE.MeshPhysicalMaterial({ color: 0x8a4c10, roughness: 0.05, clearcoat: 1 }), p, x, y, z + 0.002);
};

/* Le même tour sert à la planche « Copier ». */
export const TOUR = { YA, ZA };
export function bati(G) {
  // ---- bâti : poupée, banc, pieds
  bloc(G, 'peinture', -0.6, -0.27, 0.42, YA + 0.17, ZA - 0.2, ZA + 0.18, 0.03);
  bloc(G, 'peinture', -0.6, -0.27, YA + 0.16, YA + 0.188, ZA - 0.17, ZA + 0.15, 0.012);
  // façade : deux leviers, voyant d'huile, plaque
  for (const [x, a] of [[-0.51, 0.5], [-0.37, -0.35]]) {
    const l = new THREE.Group(); l.position.set(x, YA + 0.075, ZA + 0.18); l.rotation.z = a; G.add(l);
    mesh(new THREE.CylinderGeometry(0.026, 0.029, 0.022, 40).rotateX(Math.PI / 2), 'acier', l, 0, 0, 0.01);
    mesh(new THREE.CylinderGeometry(0.0075, 0.009, 0.085, 16).translate(0, -0.045, 0), 'acier', l, 0, 0, 0.022).rotation.x = -0.25;
    mesh(new THREE.SphereGeometry(0.0165, 28, 20), 'noir', l, 0, -0.094, 0.046);
  }
  bloc(G, 'plaque', -0.51, -0.36, YA - 0.1, YA - 0.045, ZA + 0.176, ZA + 0.1835, 0.002);
  for (const x of [-0.503, -0.367]) mesh(new THREE.SphereGeometry(0.0035, 12, 8), 'laiton', G, x, YA - 0.0725, ZA + 0.1835);
  tourneZ(G, -0.31, YA - 0.07, ZA + 0.18);
  for (const x of [-0.575, -0.295]) for (const z of [ZA - 0.145, ZA + 0.125]) { const b = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 6), 'noir', G, x, YA + 0.192, z); b.rotation.y = x * 7; }
  bloc(G, 'acier_brut', -0.268, -0.25, YA - 0.16, YA + 0.16, ZA - 0.16, ZA + 0.16, 0.008);
  const profil = new THREE.Shape(); // section du banc, vue depuis -X : u = z, v = -y
  [[-0.27, 0.42], [-0.23, 0.42], [-0.215, 0.437], [-0.2, 0.42], [-0.15, 0.42], [-0.15, 0.39], [-0.03, 0.39], [-0.03, 0.42], [0.0, 0.42], [0.018, 0.44], [0.036, 0.42], [0.05, 0.42], [0.05, 0.37], [0.03, 0.35], [0.03, 0.23], [0.05, 0.21], [-0.27, 0.21], [-0.25, 0.23], [-0.25, 0.35], [-0.27, 0.37]].forEach(([z, y], i) => profil[i ? 'lineTo' : 'moveTo'](z, -y));
  mesh(plaque(profil, 1.5, 0.002), 'fonte', G, 0.15, 0, 0);
  for (const [a, b] of [[-0.6, -0.2], [0.55, 0.9]]) bloc(G, 'peinture_2', a, b, 0.0, 0.215, ZA - 0.2, ZA + 0.16, 0.02);
}
export function mandrin(tourn, R) {
  tourne(tourn, 'acier', [[-0.255, 0], [-0.255, 0.12], [-0.24, 0.155], [-0.165, 0.155], [-0.16, 0.15], [-0.16, 0.045]], 0, 0, 0, 96);
  for (let i = 0; i < 3; i++) {
    const j = new THREE.Group(); j.rotation.x = (i * TAU) / 3 + 0.5; tourn.add(j);
    bloc(j, 'acier_brut', -0.162, -0.156, 0.05, 0.15, -0.021, 0.021, 0.002);
    bloc(j, 'acier', -0.158, -0.13, R + 0.036, R + 0.076, -0.018, 0.018, 0.003);
    bloc(j, 'acier', -0.158, -0.1, R, R + 0.038, -0.018, 0.018, 0.003);
    const vi = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 20), 'noir', j); vi.position.set(-0.2, 0.152, 0);
    vi.rotation.x = 0;
  }
}
export function poupeeMobile(G) {
  const poup = new THREE.Group(); poup.position.set(0, YA, ZA); G.add(poup);
  tourne(poup, 'acier', [[XFIN - 0.012, 0], [XFIN + 0.05, 0.034], [XFIN + 0.075, 0.034], [XFIN + 0.075, 0.044], [XFIN + 0.079, 0.048], [XFIN + 0.26, 0.048]]);
  bloc(G, 'peinture', 0.63, 0.88, YA - 0.09, YA + 0.09, ZA - 0.09, ZA + 0.09, 0.05);
  bloc(G, 'peinture', 0.62, 0.89, 0.44, YA - 0.03, ZA - 0.13, ZA + 0.1, 0.03);
  arbre(G, 'acier', 0.88, 0.93, 0.02, YA, ZA);
}

export async function creer3d({ scene, camera, controls, etiquette, finish, lumieres, sol }) {
  const G = new THREE.Group(); G.name = 'filetage';
  bati(G);
  // paliers de la vis
  for (const [a, b] of [[-0.6, -0.54], [0.82, 0.88]]) { bloc(G, 'peinture', a, b, YV - 0.055, YV + 0.055, 0.03, ZV + 0.055, 0.02); }
  for (const y of [-0.035, 0.035]) sixpans(G, 'acier_brut', -0.604, 0.008, 0.01, YV + y, ZV - 0.06);

  // ---- roues
  const roues = {};
  const A = new THREE.Group(); A.position.set(XR, YA, ZA); G.add(A);
  for (const p of [1, 1.5, 2, 3]) { const z = zBroche(p); roues[z] = engrenage({ z, m, large: 0.05, matiere: 'acier', bande: '--b5', bras: z >= 60 ? 4 : 0 }); A.add(roues[z]); }
  const I = engrenage({ z: FIL.zI, m, large: 0.046, matiere: 'acier_brut', bande: '--b4' }); G.add(I);
  const B = engrenage({ z: FIL.zB, m, large: 0.046, matiere: 'fonte', bande: '--b1', bras: 5 }); B.position.set(XR, YV, ZV); G.add(B);
  arbre(G, 'acier', XR, -0.55, 0.024, YA, ZA); arbre(G, 'acier', XR, -0.55, 0.018, YV, ZV);

  // ---- lyre : bras de fonte à rainure, pivotant sur l'axe de la vis
  const lyre = new THREE.Group(); lyre.position.set(-0.635, YV, ZV); G.add(lyre);
  const L = 66 * m, w = 0.045, sh = new THREE.Shape();
  sh.absarc(0, 0, w * 1.25, Math.PI / 2, (3 * Math.PI) / 2, false); sh.lineTo(L, -w); sh.absarc(L, 0, w, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(0, w * 1.25);
  const f = new THREE.Path(), a0 = 0.1, a1 = L + 0.012, e = 0.0135;
  f.absarc(a1, 0, e, Math.PI / 2, -Math.PI / 2, true); f.absarc(a0, 0, e, -Math.PI / 2, -(3 * Math.PI) / 2, true); f.closePath(); sh.holes.push(f);
  mesh(plaque(sh, 0.03, 0.005, 3), 'peinture_2', lyre);
  const axeI = new THREE.Group(); G.add(axeI);
  arbre(axeI, 'acier', XR, -0.6, 0.0125); sixpans(axeI, 'acier', -0.612, 0.024, 0.016); tourne(axeI, 'acier_brut', [[-0.66, 0], [-0.66, 0.026], [-0.652, 0.026], [-0.652, 0]]);

  // ---- vis-mère
  const vis = filet({ x0: -0.55, x1: 0.84, r: 0.027, nx: 560, na: 32, trapeze: true }); vis.position.set(0, YV, ZV); G.add(vis);
  const uv = vis.userData.u; uv.uPas.value = FIL.P * K; uv.uD.value.set(0.0062, 0.0062); uv.uFin.value = -0.5;

  // ---- mandrin, pièce, contre-pointe
  const tourn = new THREE.Group(); tourn.position.set(0, YA, ZA); G.add(tourn);
  mandrin(tourn, R);
  const piece = filet({ x0: -0.15, x1: XFIN, r: R, nx: 520, na: 72 }); tourn.add(piece);
  const up = piece.userData.u;
  poupeeMobile(G);

  // ---- chariot
  const ch = new THREE.Group(); G.add(ch);
  bloc(ch, 'peinture', -0.12, 0.12, 0.44, 0.488, ZA - 0.16, 0.16, 0.012);
  bloc(ch, 'peinture', -0.12, 0.12, 0.17, 0.47, 0.062, 0.088, 0.01);
  const tr = new THREE.Group(); ch.add(tr);
  bloc(tr, 'acier_brut', -0.062, 0.062, 0.488, 0.53, 0.02, 0.24, 0.005);
  bloc(tr, 'peinture', -0.058, 0.058, 0.53, 0.575, 0.05, 0.21, 0.01);
  bloc(tr, 'acier', -0.05, 0.05, 0.575, 0.6, 0.07, 0.19, 0.004);
  const yt = YA; // tourelle : deux joues, outil serré par trois vis
  bloc(tr, 'acier', -0.045, 0.045, 0.6, yt - 0.022, 0.08, 0.18, 0.004); bloc(tr, 'acier', -0.045, 0.045, yt + 0.019, yt + 0.042, 0.08, 0.18, 0.004); bloc(tr, 'acier', 0.02, 0.045, yt - 0.03, yt + 0.03, 0.081, 0.179, 0.003);
  for (const z of [0.1, 0.13, 0.16]) { const v = mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.03, 6), 'noir', tr, -0.018, yt + 0.054, z); v.rotation.y = z * 9; }
  // outil : pointe à 60°, arête à hauteur d'axe ; sa pointe est à z = 0 du groupe `ou`
  const ou = new THREE.Group(); tr.add(ou);
  const so = new THREE.Shape(); [[0, 0], [0.0165, 0.0286], [0.0165, 0.2], [-0.0165, 0.2], [-0.0165, 0.0286]].forEach(([x, z], i) => so[i ? 'lineTo' : 'moveTo'](x, z));
  const go = new THREE.ExtrudeGeometry(so, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelOffset: -0.0008, bevelSegments: 1 }).rotateX(Math.PI / 2);
  mesh(go, 'acier_brut', ou, 0, yt, 0);
  bloc(ch, 'acier', -0.02, 0.02, 0.49, 0.525, 0.22, 0.26, 0.004);
  const vt = volant(ch, 0.05, 0, 0.508, 0.285); arbre(ch, 'acier', -0.004, 0.004, 0.004, 0.3, 0.3);
  const vc = volant(ch, 0.062, -0.055, 0.235, 0.12);
  // écrou en deux moitiés, bronze, dans leurs coulisseaux
  const demi = (s) => {
    const g = new THREE.Group(); ch.add(g);
    const pr = [], P = FIL.P * K, ri = 0.0275, n = 60;
    pr.push([-0.048, 0.046], [-0.048, ri]);
    for (let i = 1; i < n; i++) { const x = -0.048 + (0.096 * i) / n, t = Math.abs((((x / P + (s < 0 ? 0.5 : 0) + 0.25) % 1) + 1) % 1 - 0.5) * P; pr.push([x, ri - 0.0058 * Math.min(1, Math.max(0, (0.27 * P - t) / (0.05 * P)))]); }
    pr.push([0.048, ri], [0.048, 0.046], [-0.048, 0.046]);
    const g0 = new THREE.LatheGeometry(pr.map(([x, r]) => new THREE.Vector2(r, x)), 40, 0, Math.PI);
    g0.rotateZ(-Math.PI / 2); // axe Y vers X
    const o = mesh(g0, 'laiton', g); o.rotation.x = s > 0 ? 0 : Math.PI;
    for (const a of [-1, 1]) { const q = new THREE.Shape(); q.absarc(0, 0, 0.046, 0, Math.PI); q.absarc(0, 0, ri, Math.PI, 0, true); }
    bloc(g, 'acier', -0.055, 0.055, s > 0 ? 0.036 : -0.075, s > 0 ? 0.075 : -0.036, -0.04, 0.03, 0.004);
    g.position.set(0, YV, ZV); return g;
  };
  const n1 = demi(1), n2 = demi(-1);
  const lev = new THREE.Group(); lev.position.set(0.09, YV - 0.075, 0.1); ch.add(lev);
  mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.03, 28).rotateX(Math.PI / 2), 'acier', lev); mesh(new THREE.CylinderGeometry(0.0065, 0.0085, 0.12, 16).translate(0, 0.06, 0), 'acier', lev, 0, 0, 0.012); mesh(new THREE.SphereGeometry(0.017, 28, 20), 'rouge', lev, 0, 0.13, 0.012);
  // arrosage
  const tuyau = new THREE.CatmullRomCurve3([[-0.09, 0.485, -0.2], [-0.095, 0.7, -0.235], [-0.075, 0.9, -0.21], [-0.03, 0.945, -0.12], [0.002, 0.9, ZA + 0.06]].map((p) => new THREE.Vector3(...p)));
  mesh(new THREE.TubeGeometry(tuyau, 60, 0.0085, 14), 'laiton', ch); mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.03, 20), 'laiton', ch, 0.003, 0.893, ZA + 0.061);
  const huile = jet(ch, [0.003, 0.88, ZA + 0.061], [0, YA + 0.012, ZA + R - 0.004], 0.0042);

  finish(G);
  piece.userData.pose(); const mp = piece.material; mp.clearcoat = 0.7; mp.clearcoatRoughness = 0.12; mp.roughness = 0.26; mp.metalness = 0.86; mp.color.set(0xe4e7e6);
  vis.userData.pose(); vis.material.clearcoat = 0.4; vis.material.clearcoatRoughness = 0.2;
  for (const g of [huile]) g.castShadow = false;
  const pointe = new THREE.Group(); ou.add(pointe); pointe.position.set(0, yt + 0.006, 0.01); pointe.rotation.set(0.5, 0, 0.35);
  const cop = copeaux(pointe, G, { rayon: 0.0145, large: 0.0095, sol: 0.004, chute: [0.05, 0, 0.16] });

  // ---- étiquettes
  const pt = (x, y, z) => new THREE.Vector3(x, y, z);
  const mk = (p, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); p.add(o); return o; };
  const eA = etiquette('', mk(G, XR - 0.04, YA + 0.03, ZA), { dx: -70, dy: -70, bande: 'var(--b5)' });
  const eI = etiquette(`${FIL.zI} dents`, I, { dx: -74, dy: 44, bande: 'var(--b4)' });
  const eB = etiquette(`${FIL.zB} dents`, mk(G, XR - 0.04, YV, ZV), { dx: 20, dy: 92, bande: 'var(--b1)' });
  const eP = etiquette('', mk(G, 0.3, YA + R, ZA), { dx: 30, dy: -74 });
  const eV = etiquette('vis-mère, pas 4 mm', mk(G, 0.62, YV, ZV + 0.027), { dx: 6, dy: 62 });
  const eN = etiquette('écrou', mk(ch, 0.02, YV - 0.05, ZV + 0.045), { dx: 24, dy: 74 });
  const eC = etiquette('chariot', mk(ch, 0.1, 0.46, 0.16), { dx: 84, dy: -8 });

  let vu = '', ouv = 0, thc = 0;
  function pas(dt, e) {
    const cle = `${e.p}|${e.theta}|${e.s}|${e.recul}|${e.embraye}|${e.phase}|${e.passe}`;
    const cible = e.embraye ? 0 : 1, bo = Math.abs(cible - ouv) > 0.002;
    if (bo) ouv += (cible - ouv) * Math.min(1, dt * 9 || 1);
    const coupe = e.marche && e.embraye && e.phase === 'passe' && !e.recul ? (0.5 + 0.35 * e.p) : 0;
    const bc = cop.pas(dt, coupe);
    if (cle === vu && !bo && !bc) return false;
    vu = cle;
    const zA = zBroche(e.p);
    for (const z in roues) roues[z].visible = +z === zA;
    // centres dans le plan des roues, vu depuis -X : u = z, v = -y
    const ps = Math.atan2(YA - YV, ZV - ZA), [ix, iy] = centreInter(zA, FIL.zI, FIL.zB, C, m), r = ps - Math.PI / 2;
    const iu = ZA + ix * Math.cos(r) - iy * Math.sin(r), iv = -YA + ix * Math.sin(r) + iy * Math.cos(r);
    const p1 = Math.atan2(iv + YA, iu - ZA), p2 = Math.atan2(-YV - iv, ZV - iu);
    const tI = engrene(e.theta, zA, FIL.zI, p1), tB = engrene(tI, FIL.zI, FIL.zB, p2);
    roues[zA].rotation.x = e.theta % TAU; I.rotation.x = tI % TAU; B.rotation.x = tB % TAU;
    I.position.set(XR, -iv, iu); axeI.position.set(0, -iv, iu);
    lyre.rotation.x = Math.atan2(iv + YV, iu - ZV);
    tourn.rotation.x = e.theta % TAU;
    // vis : même avance que la pièce, au pas de 4 mm
    vis.rotation.x = ((avance(e.theta, e.p) / FIL.P) * TAU) % TAU;
    uv.uOrg.value = XDEB + (FIL.P * K) / 4 * 0;
    const xt = XDEB - e.s * K, d = PROF[e.passe] * 0.613 * e.p * K, da = e.passe ? PROF[e.passe - 1] * 0.613 * e.p * K : 0;
    up.uPas.value = e.p * K; up.uOrg.value = XDEB; up.uTool.value = e.phase === 'passe' ? xt : -9; up.uD.value.set(d, da); up.uFin.value = XDEB - (FIL.course + 0.6) * K;
    ch.position.x = xt;
    const zt = ZA + R - d + e.recul * (d + 0.03);
    ou.position.z = zt; tr.position.z = 0; tr.position.z = (zt - (ZA + R)) * 0; vt.rotation.z = -zt * 40; vc.rotation.z = (xt / 0.05);
    n1.position.y = YV + ouv * 0.02; n2.position.y = YV - ouv * 0.02; lev.rotation.z = -0.5 + ouv * 1.1;
    huile.visible = !!coupe; if (coupe) { thc += dt * 30; huile.scale.set(1 + 0.02 * Math.sin(thc), 1, 1 + 0.03 * Math.sin(thc * 1.7)); }
    eA.texte(`${zA} dents`); eP.texte(`pas ${nb(e.p, e.p % 1 ? 1 : 0)} mm`);
    return true;
  }
  lumieres.key.position.set(-1.9, 2.9, 2.5); lumieres.key.angle = 0.34; lumieres.key.intensity = 85;
  lumieres.key.target.position.set(0.05, 0.5, 0); lumieres.rim.intensity = 55;
  sol.material.color.multiplyScalar(1.15);
  return {
    groupe: G, pas,
    cadrer(wx, h) {
      const petit = wx < 640, a = wx / h, dist = petit ? 3.9 : 2.95 * Math.max(1, 1.4 / a);
      controls.target.set(0.02, 0.47, 0.0);
      camera.fov = 26; camera.updateProjectionMatrix();
      const az = -0.68, el = 0.3;
      camera.position.set(0.02 + dist * Math.sin(az) * Math.cos(el), 0.47 + dist * Math.sin(el), dist * Math.cos(az) * Math.cos(el));
      for (const q of [eC, eN]) q.montrer(!petit);
    },
    pres(wx, h) {
      const d = 1.45 * Math.max(1, 1.3 / (wx / h));
      controls.target.set(0.2, YA - 0.06, ZA + 0.06);
      camera.position.set(0.2 - d * 0.36, YA - 0.06 + d * 0.42, ZA + 0.06 + d * 0.83);
      for (const q of [eC, eN]) q.montrer(wx >= 640);
    },
    dispose() { G.traverse((o) => o.geometry?.dispose()); },
  };
}
