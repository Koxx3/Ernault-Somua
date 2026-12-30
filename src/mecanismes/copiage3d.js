/* Copier, en volume : le même tour, un gabarit d'acier derrière la pièce, une coulisse inclinée qui porte palpeur et outil. */
import * as THREE from 'three';
import { gabarit, COP, INCL, TAU } from './geom.js';
import { mesh, bloc, tourne, copeaux } from './pieces.js';
import { TOUR, bati, mandrin, poupeeMobile } from './filetage3d.js';

const { YA, ZA } = TOUR, K = 0.044, X0 = 0, H = 0.15, ZG = ZA - 0.115, RB = COP.brut * K, XF = 0.44;
const px = (x) => X0 + x * K;

export async function creer3d({ controls, camera, etiquette, poignee, finish, lumieres, sol }) {
  const G = new THREE.Group();
  bati(G); poupeeMobile(G);
  const tourn = new THREE.Group(); tourn.position.set(0, YA, ZA); G.add(tourn);
  mandrin(tourn, RB - 0.006);
  const piece = tourne(tourn, 'acier', [[-0.15, 0], [-0.15, RB], [XF, RB], [XF, 0]], 0, 0, 0, 96);

  // poutre arrière, portée par la poupée et par un montant
  bloc(G, 'acier_brut', -0.5, 0.98, YA + 0.36, YA + 0.45, -0.42, -0.33, 0.006);
  bloc(G, 'peinture', -0.52, -0.36, YA + 0.15, YA + 0.47, -0.44, -0.24, 0.02);
  bloc(G, 'peinture', 0.94, 1.06, 0, YA + 0.47, -0.45, -0.3, 0.025);
  // porte-gabarit et gabarit
  bloc(G, 'fonte', -0.28, 0.66, YA + 0.075, YA + 0.118, ZG - 0.034, ZG - 0.007, 0.005);
  const gab = mesh(new THREE.BufferGeometry(), 'acier', G, 0, 0, ZG);
  for (const x of [-0.05, 0.47]) { const v = mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.012, 6).rotateX(Math.PI / 2), 'noir', G, x, YA + 0.097, ZG + 0.011); v.rotation.z = x * 5; }

  // chariot : chevauche la poutre, tient le guide incliné de la coulisse et son vérin
  const cha = new THREE.Group(); cha.position.set(0, YA + RB, 0); G.add(cha);
  const y0 = -RB; // hauteur de l'axe dans le repère du chariot
  bloc(cha, 'peinture', 0.07, 0.29, y0 + 0.33, y0 + 0.48, -0.45, -0.31, 0.018);
  bloc(cha, 'peinture', 0.12, 0.25, y0 + 0.35, y0 + 0.46, -0.34, ZA + 0.03, 0.018);
  const gui = new THREE.Group(); gui.position.set(0.18, 0.33, ZA); gui.rotation.z = -INCL; cha.add(gui);
  bloc(gui, 'peinture', -0.062, 0.062, -0.085, 0.1, -0.055, 0.055, 0.016);
  bloc(gui, 'acier_brut', -0.05, 0.05, -0.092, -0.083, -0.046, 0.046, 0.002);
  const tube = (r, a, b, m) => { const o = tourne(gui, m, [[a, 0], [a, r - 0.003], [a + 0.003, r], [b - 0.003, r], [b, r - 0.003], [b, 0]], 0, 0, 0, 56); o.rotation.z = Math.PI / 2; return o; };
  tube(0.047, 0.1, 0.116, 'acier_brut'); tube(0.036, 0.116, 0.235, 'acier'); tube(0.047, 0.235, 0.255, 'acier_brut');
  for (const a of [0.8, 2.36, 3.9, 5.5]) mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.15, 10), 'acier', gui, 0.041 * Math.cos(a), 0.18, 0.041 * Math.sin(a));

  // coulisse : pointe de l'outil à l'origine
  const cou = new THREE.Group(); G.add(cou);
  const bel = new THREE.Group(); bel.position.set(0.03, 0.07, 0); bel.rotation.z = -INCL; cou.add(bel);
  bloc(bel, 'acier', -0.036, 0.036, 0.02, 0.31, -0.032, 0.032, 0.004);
  bloc(cou, 'acier', -0.022, 0.075, 0.05, 0.112, -0.036, 0.036, 0.005);
  for (const x of [0.002, 0.028]) { const v = mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 6).rotateX(Math.PI / 2), 'noir', cou, x + 0.012, 0.082, 0.04); v.rotation.z = x * 30; }
  const so = new THREE.Shape(); [[0, 0], [0.019, 0.012], [0.019, 0.075], [0, 0.075]].forEach(([x, y], i) => so[i ? 'lineTo' : 'moveTo'](x, y));
  const ext = (s, e) => new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelOffset: -0.0008, bevelSegments: 1 });
  mesh(ext(so, 0.018), 'acier_brut', cou, 0, 0, -0.009);
  // bras du palpeur, corps du tiroir, bille
  bloc(cou, 'acier', -0.018, 0.13, H + 0.062, H + 0.09, ZG - ZA - 0.018, 0.03, 0.004);
  bloc(cou, 'peinture_2', -0.028, 0.03, H + 0.05, H + 0.135, ZG - ZA - 0.03, ZG - ZA + 0.03, 0.009);
  mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.06, 20), 'acier', cou, 0, H + 0.035, ZG - ZA);
  const bille = mesh(new THREE.SphereGeometry(0.008, 32, 24), 'laiton', cou, 0, H + 0.008, ZG - ZA);
  // flexibles du tiroir au vérin
  const flex = [0, 1].map((i) => mesh(new THREE.BufferGeometry(), 'noir', G));
  finish(G);
  piece.material = Object.assign(piece.material.clone(), { onBeforeCompile: piece.material.onBeforeCompile, customProgramCacheKey: piece.material.customProgramCacheKey, clearcoat: 0.6, clearcoatRoughness: 0.14, metalness: 0.88 });
  piece.material.color.set(0xdde0df);
  const pointe = new THREE.Group(); pointe.position.set(-0.004, 0.012, 0.012); pointe.rotation.set(Math.PI / 2 - 0.4, 0, 0.5); cou.add(pointe);
  const cop = copeaux(pointe, G, { rayon: 0.0135, large: 0.009, sol: 0.004, chute: [-0.02, 0, 0.28] });

  const objet = (p, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); p.add(o); return o; };
  const prises = Array.from({ length: 6 }, () => objet(G, 0, 0, ZG + 0.008));
  let etat = null;
  const plan = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(ZG + 0.008)), P = new THREE.Vector3();
  prises.forEach((o, i) => poignee(o, {
    nom: `Point ${i + 1} du gabarit : tirer, ou flèches du clavier`,
    tirer: (r) => { if (etat && r.intersectPlane(plan, P)) etat.deplace(i, (P.x - X0) / K, (P.y - YA - H) / K); },
    lacher: () => etat?.lacher(),
    touche: (dx, dy) => { if (etat) { etat.deplace(i, etat.pts[i][0] + dx * 0.2, etat.pts[i][1] + dy * 0.1); etat.lacher(); } },
  }));
  etiquette('gabarit', objet(G, px(0) - 0.05, YA + 0.17, ZG + 0.007), { dx: -46, dy: -62 });
  etiquette('palpeur', bille, { dx: -74, dy: -52 });
  etiquette('outil', objet(cou, 0.004, 0.025, 0.01), { dx: -86, dy: 30, bande: 'var(--minium)' });
  const eV = etiquette('vérin', objet(cha, 0.27, 0.49, ZA + 0.03), { dx: 70, dy: -26 });

  let cg = '', cp = '', cle = '', th = 0;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function pas(dt, e) {
    etat = e;
    const coupe = e.marche && e.phase === 'passe' && e.X < 10 && e.X > 0.02 && gabarit(e.pts, e.X) < COP.brut - 0.02 ? 0.95 : 0;
    const bc = cop.pas(dt, coupe), n = `${e.xc}|${e.s}|${e.dep}|${e.phase}|${e.pts}`;
    if (e.marche) th += dt * TAU * 0.9;
    if (n === cle && !bc && !e.marche) return false;
    cle = n;
    tourn.rotation.x = th % TAU;
    const kg = String(e.pts);
    if (kg !== cg) {
      cg = kg;
      const s = new THREE.Shape(); s.moveTo(px(0) - 0.07, YA + 0.08); s.lineTo(px(10) + 0.06, YA + 0.08); s.lineTo(px(10) + 0.06, YA + H + e.pts[5][1] * K);
      for (let i = 5; i >= 0; i--) s.lineTo(px(e.pts[i][0]), YA + H + e.pts[i][1] * K);
      s.lineTo(px(0) - 0.07, YA + H + e.pts[0][1] * K); s.closePath();
      gab.geometry.dispose(); gab.geometry = ext(s, 0.012); gab.geometry.translate(0, 0, -0.006);
      prises.forEach((o, i) => o.position.set(px(e.pts[i][0]), YA + H + e.pts[i][1] * K, ZG + 0.008));
    }
    const mr = Math.max(0, Math.min(10, e.phase === 'tire' ? 0 : e.phase === 'passe' ? e.X : 0)), kp = `${mr.toFixed(3)}|${kg}`;
    if (kp !== cp) {
      cp = kp;
      const pr = [[-0.15, 0], [-0.15, RB - 0.003], [-0.147, RB], [px(mr), RB]];
      if (mr < 10) { pr.push([px(mr), gabarit(e.pts, mr) * K]); for (const p of e.pts) if (p[0] > mr + 1e-4) pr.push([px(p[0]), p[1] * K]); }
      const f = pr[pr.length - 1]; if (f[0] > pr[pr.length - 2][0] + 0.004) { pr.pop(); pr.push([f[0] - 0.003, f[1]], [f[0], f[1] - 0.003]); }
      pr.push([px(10), 0]);
      const t = tourne(null, 'acier', pr, 0, 0, 0, 80); piece.geometry.dispose(); piece.geometry = t.geometry;
    }
    const lev = e.phase === 'retour' || e.phase === 'fin' ? e.dep : 0, s = (e.s - lev) * K;
    cha.position.x = px(e.xc);
    cou.position.set(px(e.xc) - s * Math.sin(INCL), YA + RB - s * Math.cos(INCL), ZA);
    flex.forEach((o, i) => {
      const a = v3(cou.position.x - 0.012 + i * 0.026, cou.position.y + H + 0.13, ZG), b = v3(cha.position.x + 0.18 + (i ? 0.145 : 0.09) * 0.5 * 2 * 0.72 - 0.03, cha.position.y + 0.33 + (i ? 0.225 : 0.13) * 0.866 + 0.018, ZA + 0.02);
      const c = new THREE.CatmullRomCurve3([a, v3(a.x - 0.02 - i * 0.012, a.y + 0.07, ZG + 0.01), v3((a.x + b.x) / 2 - 0.05, Math.max(a.y, b.y) + 0.05 + i * 0.05, ZG + 0.05), b]);
      o.geometry.dispose(); o.geometry = new THREE.TubeGeometry(c, 40, 0.0062, 10);
    });
    return true;
  }
  lumieres.key.position.set(-1.7, 3.1, 2.4); lumieres.key.angle = 0.36; lumieres.key.intensity = 88;
  lumieres.key.target.position.set(0.2, 0.75, -0.1); lumieres.rim.intensity = 55;
  sol.material.color.multiplyScalar(1.15);
  const vue = (x, y, z, d, az, el) => { controls.target.set(x, y, z); camera.position.set(x + d * Math.sin(az) * Math.cos(el), y + d * Math.sin(el), z + d * Math.cos(az) * Math.cos(el)); };
  return {
    groupe: G, pas,
    cadrer(w, h) { camera.fov = 26; camera.updateProjectionMatrix(); vue(0.27, YA + 0.17, -0.1, 2.6 * Math.max(1, 1.38 / (w / h)), -0.3, 0.36); eV.montrer(w >= 640); },
    pres(w, h) { vue(0.24, YA + 0.13, -0.12, 1.45 * Math.max(1, 1.3 / (w / h)), -0.24, 0.42); eV.montrer(w >= 640); },
    dispose() { G.traverse((o) => o.geometry?.dispose()); },
  };
}
