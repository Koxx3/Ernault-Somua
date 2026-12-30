/* Régler : l'outil dans la pièce, en gros plan. Le copeau est calculé à chaque image à partir de la vitesse :
   ruban long, copeau qui se brise, bleui, étincelles ; surface arrachée et broutage quand le réglage est mauvais. */
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { nomme, gris, bruit, helice, Copeaux, Etincelles, alea, doux, revenu } from './matiere3d.js';
import { tours, PLAGES } from './geom.js';
import { nb } from './svg.js';

const TAU = Math.PI * 2, AXE = 0.78, AP = 0.035, X0 = 0.34, X1 = -0.12; // l'outil va de X0 vers le mandrin
const rayon = (D) => 0.1 + (0.27 * Math.log(D / 10)) / Math.log(30);    // échelle logarithmique, comme l'abaque
const MATIERES = { acier: { color: 0xc6c9c8, metalness: 1 }, fonte: { color: 0x6f7472, metalness: 0.85 }, laiton: { color: 0xd8a848, metalness: 1 } };

/** Où l'on est par rapport à la plage conseillée : 0 à 1 dedans, négatif trop lent, plus de 1 trop vite. */
export function regime(e) {
  const [a, b] = PLAGES[e.out][e.mat], u = Math.log(e.vc / a) / Math.log(b / a);
  const lent = doux((-u - 0.02) / 0.5), vite = doux((u - 1.02) / 0.6);
  let forme = 'ruban';
  if (e.mat === 'fonte') forme = 'miettes'; else if (e.mat === 'laiton') forme = 'aiguilles';
  else if (u < -0.02) forme = 'arrache'; else if (u > 0.5) forme = 'brise';
  return { u, lent, vite, forme };
}
const DIT = { ruban: 'Ruban long', brise: 'Copeau brisé', arrache: 'Copeau arraché', miettes: 'Copeau en miettes', aiguilles: 'Copeau court, en aiguilles' };

export async function creer3d({ THREE, scene, camera, controls, etiquette, finish, lumieres, sol, reduit }) {
  const groupe = new THREE.Group(); scene.add(groupe);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const met = (geo, nom, x = 0, y = 0, z = 0, p = groupe) => { const m = new THREE.Mesh(geo, nomme(nom)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const rond = (x, l, r) => new THREE.LatheGeometry([[0, 0], [r - 0.004, 0], [r, 0.004], [r, l - 0.004], [r - 0.004, l], [0, l]].map(([a, b]) => new THREE.Vector2(a, b)), 96).rotateZ(-Math.PI / 2).translate(x, 0, 0);

  // mandrin
  const tourne = new THREE.Group(); tourne.position.y = AXE; groupe.add(tourne);
  met(rond(-0.86, 0.36, 0.5), 'acier', 0, 0, 0, tourne); met(rond(-0.505, 0.012, 0.47), 'acier_brut', 0, 0, 0, tourne);
  const mors = [0, 1, 2].map((i) => {
    const g = new THREE.Group(); g.rotation.x = (i * TAU) / 3 + 0.5; tourne.add(g);
    const r = met(new RoundedBoxGeometry(0.03, 0.4, 0.17, 2, 0.004), 'noir', -0.487, 0.27, 0, g); r.castShadow = false;
    const j = new THREE.Group(); g.add(j);
    met(new RoundedBoxGeometry(0.17, 0.2, 0.13, 3, 0.008), 'acier', -0.42, 0.1, 0, j); met(new RoundedBoxGeometry(0.09, 0.12, 0.13, 3, 0.008), 'acier', -0.455, 0.24, 0, j);
    met(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 24).rotateZ(Math.PI / 2), 'noir', -0.405, 0.255, 0, j);
    return j;
  });

  // pièce : brut à gauche, tourné à droite, un congé droit à l'outil
  const raies = gris(8, 512, (u, v) => 0.5 + 0.5 * Math.cos(v * 64 * TAU)); // sillons d'avance
  const b1 = bruit(90, 12), b2 = bruit(200, 40), b3 = bruit(40, 30), b4 = bruit(120, 90);
  const arrache = gris(1024, 256, (u, v) => Math.pow(0.55 * b1(u, v) + 0.45 * b2(u, v), 2) * 1.5);  // métal arraché, dans le sens de la coupe
  const broute = gris(1024, 128, (u, v) => 0.5 + 0.5 * Math.sin((u * 64 + v * 5) * TAU) * (0.75 + 0.25 * b3(u, v))); // facettes régulières du broutage
  const croute = gris(512, 256, (u, v) => 0.55 * b3(u, v) + 0.45 * b4(u, v));
  const mBrut = new THREE.MeshPhysicalMaterial({ roughness: 0.66, bumpMap: croute, bumpScale: 2.2 }), mNet = new THREE.MeshPhysicalMaterial({ roughness: 0.2, bumpMap: raies, bumpScale: 0.6, envMapIntensity: 1.25 });
  const mFace = new THREE.MeshPhysicalMaterial({ roughness: 0.3 });
  const cylindre = (mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 160, 1, true).rotateZ(-Math.PI / 2), mat); m.castShadow = m.receiveShadow = true; tourne.add(m); return m; };
  const pBrut = cylindre(mBrut), pNet = cylindre(mNet), pCone = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 160, 1, true).rotateZ(-Math.PI / 2), mFace); tourne.add(pCone);
  const pBout = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateY(Math.PI / 2), mFace); pBout.castShadow = true; tourne.add(pBout);
  const FIN = 0.46;

  // porte-outil et plaquette : la pointe est en (0, 0, 0), corps vers +Z
  const porte = new THREE.Group(); groupe.add(porte);
  const corps = new THREE.Shape([[-0.012, 0.012], [0.028, 0.004], [0.15, 0.13], [0.15, 0.98], [0.03, 0.98], [0.03, 0.16]].map(([x, z]) => new THREE.Vector2(x, -z)));
  const ext = (sh, h, b) => new THREE.ExtrudeGeometry(sh, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 20 }).rotateX(-Math.PI / 2);
  const queue = met(ext(corps, 0.12, 0.004), 'noir', 0.012, -0.131, 0.01, porte);
  const losange = new THREE.Shape([[0, 0], [0.1, 0.028], [0.128, 0.128], [0.028, 0.1]].map(([x, z]) => new THREE.Vector2(x, -z)));
  const mPlaq = new THREE.MeshPhysicalMaterial({ color: 0xc9992f, metalness: 0.9, roughness: 0.3, emissive: 0xff5a14, emissiveIntensity: 0 });
  const plaq = new THREE.Mesh(ext(losange, 0.03, 0.002), mPlaq); plaq.position.y = -0.029; plaq.castShadow = true; porte.add(plaq);
  met(new THREE.CylinderGeometry(0.02, 0.016, 0.01, 32), 'acier', 0.064, 0.0035, 0.064, porte); met(new THREE.CylinderGeometry(0.009, 0.009, 0.004, 6), 'noir', 0.064, 0.0082, 0.064, porte);
  const tourelle = met(new RoundedBoxGeometry(0.42, 0.3, 0.34, 4, 0.014), 'acier_brut', 0.1, -0.08, 0.9, porte); tourelle.castShadow = true;
  for (const x of [-0.03, 0.09, 0.21]) { met(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 6), 'noir', x, 0.1, 0.8, porte); }
  met(new RoundedBoxGeometry(0.5, 0.5, 0.46, 4, 0.02), 'peinture', 0.1, -0.48, 1.0, porte);
  // bac à copeaux sous la pièce
  met(new RoundedBoxGeometry(1.5, 0.03, 1.15, 3, 0.012), 'peinture_2', 0.02, 0.09, 0.12);
  for (const z of [-0.45, 0.69]) met(new RoundedBoxGeometry(1.5, 0.12, 0.022, 3, 0.008), 'peinture_2', 0.02, 0.13, z);
  finish(groupe);
  for (const m of [pBrut, pNet, pCone, pBout, plaq]) m.receiveShadow = true;
  sol.position.y = 0;

  // copeaux détachés et étincelles
  const formes = [helice({ tours: 0.62, l: 0.8, ep: 0.09, evase: 0.35, seg: 30 }), helice({ tours: 1.35, l: 0.7, pas: 0.5, ep: 0.08, evase: 0.3 }), helice({ tours: 2.6, l: 0.62, pas: 0.85, ep: 0.08, evase: 0.12 }), helice({ tours: 0.16, l: 0.5, ep: 0.16, seg: 40 })];
  const tas = new Copeaux(formes, 130, { g: 2.6, rebond: 0.22, sol: (x, z) => 0.108 + 0.1 * Math.exp(-((x - 0.05) ** 2 * 7 + (z - 0.12) ** 2 * 14)) }); groupe.add(tas.groupe);
  const feu = new Etincelles(200, 2.6); groupe.add(feu.objet);
  const lueur = new THREE.PointLight(0xff7a2a, 0, 1.2, 2); groupe.add(lueur);

  /* Ruban vivant : la ligne moyenne part de l'arête, s'enroule, puis retombe ; la section est mince et dentelée. */
  const NS = 460, geoR = new THREE.BufferGeometry(), pos = new Float32Array((NS + 1) * 4 * 3), nor = new Float32Array((NS + 1) * 4 * 3), col = new Float32Array((NS + 1) * 4 * 3), idx = [];
  for (let i = 0; i < NS; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + ((k + 1) % 4); idx.push(a, a + 4, b, b, a + 4, b + 4); }
  geoR.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geoR.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geoR.setAttribute('color', new THREE.BufferAttribute(col, 3)); geoR.setIndex(idx);
  const mR = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 1, roughness: 0.25, side: THREE.DoubleSide, envMapIntensity: 1.35 });
  const ruban = new THREE.Mesh(geoR, mR); ruban.castShadow = ruban.receiveShadow = true; ruban.frustumCulled = false; groupe.add(ruban);
  const chutes = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mR); m.visible = false; m.castShadow = true; groupe.add(m); return { m, v: V(0, 0, 0), w: V(0, 0, 0), vif: false }; });
  const T = V(0, 0, 0), A = V(0, 0, 0), B = V(0, 0, 0), P = V(0, 0, 0), C = new THREE.Color(), C2 = new THREE.Color(), q = new THREE.Quaternion(), BAS = V(0, -1, 0);
  function trace(L, larg, ep, rho, pas, chaud, temps, u) {
    const n = Math.min(NS, Math.max(2, Math.round(L / 0.0075))), ds = L / n;
    P.set(e.x + 0.004, AXE + 0.003, e.r - AP + 0.002); T.set(0.1, 0.34, 0.93).normalize(); A.set(-0.93, 0.05, 0.36).normalize(); A.addScaledVector(T, -A.dot(T)).normalize();
    for (let i = 0; i <= NS; i++) {
      const k = Math.min(i, n), s = k * ds;
      if (i && i <= n) {
        const courbe = (1 / rho) * doux(s / 0.05) * (1 + 0.1 * Math.sin(s * 5 + 1.3) + 0.05 * Math.sin(s * 17 + temps * 0.7)) * (1 - 0.28 * doux((s - 1.4) / 3));
        q.setFromAxisAngle(A, courbe * ds); T.applyQuaternion(q);
        // l'axe de l'hélice sort vers l'opérateur puis tombe sous son poids
        const chute = 0.9 * doux((s - 0.18) / 1.6);
        B.set(0.8 + 0.12 * Math.sin(temps * 0.9 + s), 0.1, 0.62).normalize().lerp(BAS, chute).normalize();
        const lie = q.setFromUnitVectors(A, C3.copy(A).lerp(B, Math.min(1, ds * 2.4)).normalize()); A.applyQuaternion(lie).normalize(); T.applyQuaternion(lie); T.addScaledVector(A, -T.dot(A)).normalize();
        P.addScaledVector(T, ds * 0.985).addScaledVector(A, ds * pas);
        const h = 0.14 + 0.02 * Math.sin(s * 9); if (P.y < h) P.y = h;
      }
      B.copy(T).cross(A).normalize(); // normale du ruban
      const fin = Math.min(1, (n - k) / 6 + 0.12), dent = (i % 2) * 0.17 * larg, l = larg * fin * 0.5;
      const coins = [[-l, 0], [-l, ep], [l + dent, ep], [l + dent, 0]], ns = [[-0.7, -0.7], [-0.7, 0.7], [0.5, 0.86], [0.5, -0.86]];
      for (let c = 0; c < 4; c++) {
        const o = (i * 4 + c) * 3, [a, b] = coins[c], [na, nn] = ns[c];
        pos[o] = P.x + A.x * a + B.x * b; pos[o + 1] = P.y + A.y * a + B.y * b; pos[o + 2] = P.z + A.z * a + B.z * b;
        nor[o] = A.x * na * 0.4 + B.x * nn; nor[o + 1] = A.y * na * 0.4 + B.y * nn; nor[o + 2] = A.z * na * 0.4 + B.z * nn;
        teinte(chaud * doux(s / 0.3 + 0.25) * (0.88 + 0.16 * Math.sin(s * 11 + c)), C); if (i % 2) C.multiplyScalar(0.72); if (u > 1 && s < 0.12) C.lerp(C2.set(0xff5a18), (1 - s / 0.12) * Math.min(1, u - 1) * 0.8);
        col[o] = C.r; col[o + 1] = C.g; col[o + 2] = C.b;
      }
    }
    geoR.setDrawRange(0, n * 24);
    for (const a of ['position', 'normal', 'color']) geoR.attributes[a].needsUpdate = true;
    return P;
  }
  const C3 = V(0, 0, 0);
  const teinte = (t, c) => (e.mat === 'acier' ? revenu(t, c) : c.set(e.mat === 'laiton' ? 0xe0b256 : 0x5d6260));
  function detache() { // le ruban casse : il tombe dans le bac
    const c = chutes[e.rang++ % chutes.length], n = geoR.drawRange.count / 24;
    if (n < 4) return;
    const g = new THREE.BufferGeometry(), f = (n + 1) * 12;
    for (const [a, t] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(a, new THREE.BufferAttribute(t.slice(0, f), 3));
    g.setIndex(idx.slice(0, n * 24)); g.computeBoundingBox();
    const o = g.boundingBox.getCenter(V(0, 0, 0)); g.translate(-o.x, -o.y, -o.z); g.computeBoundingBox();
    c.m.geometry.dispose(); c.m.geometry = g; c.m.position.copy(o); c.m.rotation.set(0, 0, 0); c.m.visible = true; c.vif = true; c.bas = -g.boundingBox.min.y;
    c.v.set(alea(-0.05, 0.25), 0.1, alea(0.05, 0.25)); c.w.set(alea(-0.8, 0.8), alea(-0.6, 0.6), alea(-0.8, 0.8));
  }

  const eV = etiquette('', V(0, 0, 0), { dx: -20, dy: -96, bande: 'var(--b3)' }), cV = V(0, 0, 0);
  const cC = V(0, 0, 0), eC = etiquette('Copeau', cC, { dx: 90, dy: -46, bande: 'var(--minium)' }), cO = V(0, 0, 0), eO = etiquette('', cO, { dx: 60, dy: 96 });
  cV.x = 0; const lieuV = V(0, 0, 0);
  const etq = etiquette('', lieuV, { dx: 0, dy: -44, bande: 'var(--b3)' }); eV.montrer(false);

  const e = { a: 0, x: X0, r: 0.3, L: 0.05, t: 0, reste: 0, rang: 0, mat: '', cle: '', lent: 0, vite: 0 };
  function semis(mat) { // le bac n'est jamais vide
    for (let i = 0; i < 130; i++) {
      teinte(mat === 'acier' ? alea(0.05, 0.7) : 0, C); C.multiplyScalar(alea(0.7, 1));
      const t = mat === 'acier' ? alea(0.022, 0.044) : alea(0.012, 0.024), x = alea(-0.5, 0.6), z = 0.12 + alea(-0.45, 0.45);
      tas.jette(mat === 'acier' ? i % 3 : 3, P.set(x, 0.3, z), V(0, 0, 0), V(t, t, t), C);
    }
    for (let i = 0; i < 40; i++) tas.pas(0.05);
  }
  function pose(dt, etat) {
    const g = regime(etat), cible = rayon(etat.D), rapide = reduit ? 1 : 1 - Math.exp(-dt * 7);
    const cle = `${etat.mat}|${etat.out}|${etat.D}|${etat.vc}`, change = cle !== e.cle;
    if (change) {
      if (e.mat !== etat.mat) { for (const m of [mBrut, mNet, mFace]) { m.color.set(MATIERES[etat.mat].color); m.metalness = MATIERES[etat.mat].metalness; } mBrut.color.multiplyScalar(0.5); mBrut.metalness *= 0.7; tas.vide(); for (const c of chutes) c.m.visible = c.vif = false; e.L = 1.1; semis(etat.mat); }
      e.cle = cle; e.mat = etat.mat;
      mPlaq.color.set(etat.out === 'carbure' ? 0xc9992f : 0xaeb4b3);
      etq.texte(`${nb(etat.vc)} m/min`);
      eC.texte(DIT[g.forme] + (etat.mat === 'acier' && g.u > 0.74 ? ', bleui' : ''));
      eO.montrer(g.lent > 0.02 || g.vite > 0.02); eO.texte(g.lent > 0.02 ? 'Trop lent : la surface s\'arrache' : 'Trop vite : l\'arête chauffe et s\'use');
      if (g.lent > 0.4 || g.vite > 0.4) { mNet.bumpMap = g.lent > g.vite ? arrache : broute; } else mNet.bumpMap = raies;
      mNet.needsUpdate = true;
    }
    e.r += (cible - e.r) * (dt ? rapide : 1); if (Math.abs(e.r - cible) < 1e-4) e.r = cible;
    e.lent = g.lent; e.vite = g.vite;
    const mal = Math.max(g.lent, g.vite * 0.8), w = (tours(etat.vc, etat.D) / 60 / 20) * TAU, marche = etat.marche && dt > 0;
    if (marche) {
      e.a += w * dt; e.t += dt; e.x -= dt * 0.011;
      if (e.x < X1) { detache(); e.x = X0; e.L = 0.02; }
    }
    // l'outil vibre, la pièce aussi, quand le réglage est mauvais
    const vib = marche ? mal * 0.0035 : 0, vx = vib * Math.sin(e.t * 71), vz = vib * Math.sin(e.t * 93 + 1);
    porte.position.set(e.x + vx * 0.4, AXE + vib * 0.6 * Math.sin(e.t * 83), e.r - AP + vz);
    tourne.rotation.x = e.a; tourne.position.z = -vz * 0.4;
    for (const j of mors) j.position.y = e.r - 0.002;
    const co = 0.018, xa = e.x + 0.002, bl = xa - co - -0.52;
    pBrut.scale.set(bl, e.r, e.r); pBrut.position.x = -0.52 + bl / 2;
    const nl = FIN - xa; pNet.scale.set(nl, e.r - AP, e.r - AP); pNet.position.x = xa + nl / 2;
    if (Math.abs(e.rc - e.r) > 1e-5 || e.rc === undefined) { e.rc = e.r; pCone.geometry.dispose(); pCone.geometry = new THREE.CylinderGeometry(e.r - AP, e.r, co, 160, 1, true).rotateZ(-Math.PI / 2); }
    pCone.position.x = xa - co / 2; pBout.position.x = FIN; pBout.scale.setScalar(e.r - AP);
    for (const t of [raies, arrache, broute]) t.repeat.y = nl / 0.5; // u autour de la pièce, v le long de l'axe
    croute.repeat.y = bl / 0.6;
    mNet.bumpScale = mNet.bumpMap === raies ? 0.7 : 1.5 + 5 * mal; mNet.roughness = 0.2 + 0.4 * g.lent + 0.12 * g.vite;
    // copeau
    const chaud = etat.mat === 'acier' ? Math.min(1, Math.max(0.02, 0.06 + 0.76 * g.u)) : 0, vCh = Math.max(0.42, Math.min(2.6, w * e.r * 0.62)), ep = 0.0045;
    const lieu = P.set(e.x + 0.004, AXE + 0.012, e.r - AP + 0.03);
    if (g.forme === 'ruban' || g.forme === 'brise') {
      const max = g.forme === 'ruban' ? 4.4 - 3.2 * g.u : 0.62 - 0.22 * Math.min(1, g.u), rho = g.forme === 'ruban' ? 0.047 + 0.02 * (1 - g.u) : 0.036;
      if (marche) e.L += Math.max(0.05, vCh) * dt * (g.forme === 'ruban' ? 1 : 1.1);
      if (reduit) e.L = max * 0.8;
      if (e.L > max) {
        if (g.forme === 'ruban' && e.L < max * 1.6) { detache(); }
        else { const n = 1 + (e.rang++ % 2); revenu(chaud * alea(0.85, 1.1), C); const t = alea(0.036, 0.046); tas.jette(n, P.clone().add(V(0.02, 0.05, 0.05)), V(alea(0.05, 0.6), alea(0.35, 0.9), alea(0.35, 1.0)), V(t, t, t), C); }
        e.L = 0.02;
      }
      ruban.visible = true; mR.roughness = 0.22 + 0.1 * g.vite;
      const bout = trace(Math.max(0.02, e.L), 0.034, ep, rho, g.forme === 'ruban' ? 0.32 : 0.2, chaud, e.t, g.u);
      cC.lerp(cible3.set(e.x + 0.07, AXE + 0.1, e.r + 0.05), dt ? 0.2 : 1); void bout;
    } else {
      ruban.visible = true; e.L = 0.018 + 0.03 * Math.abs(Math.sin(e.t * (4 + vCh * 9)));
      trace(e.L, 0.03, ep * 1.4, 0.05, 0.1, chaud, e.t, g.u);
      cC.lerp(cible3.set(e.x + 0.05, AXE + 0.05, e.r + 0.02), dt ? 0.2 : 1);
      if (marche) {
        e.reste += dt * Math.min(46, 7 + vCh * (g.forme === 'miettes' ? 60 : 38));
        while (e.reste > 1) {
          e.reste--; lieu.set(e.x + alea(0, 0.02), AXE + 0.012, e.r - AP + alea(0, 0.03));
          teinte(chaud, C); C.multiplyScalar(alea(0.75, 1.1));
          const t = g.forme === 'arrache' ? alea(0.016, 0.034) : g.forme === 'miettes' ? alea(0.012, 0.024) : alea(0.014, 0.024);
          tas.jette(g.forme === 'arrache' ? (Math.random() < 0.6 ? 0 : 3) : g.forme === 'miettes' ? 3 : Math.random() < 0.5 ? 3 : 0, lieu, V(alea(-0.15, 0.7), alea(0.3, 1.1), alea(0.3, 1.2)), V(t, g.forme === 'aiguilles' ? t * 2.2 : t, t), C);
        }
      }
    }
    // étincelles et arête rouge à l'excès
    const chaleur = g.vite * (etat.mat === 'laiton' ? 0.15 : 1);
    mPlaq.emissiveIntensity = marche || !dt ? chaleur * (2.2 + 0.5 * Math.sin(e.t * 31)) * 0.8 : 0;
    lueur.position.set(e.x, AXE + 0.04, e.r + 0.05); lueur.intensity = marche ? chaleur * (0.5 + 0.25 * Math.sin(e.t * 47)) : 0;
    if (marche && chaleur > 0.05) for (let i = 0; i < 1 + chaleur * 6 * Math.random(); i++) feu.jette(P.set(e.x, AXE, e.r - AP + 0.004), V(alea(-0.5, 0.9), alea(-1.3, 0.9), alea(0.3, 2.1)), alea(0.16, 0.5));
    lieuV.set(e.x - 0.17, AXE + e.r * 0.72, e.r * 0.7); cO.set(e.x + 0.12, AXE - e.r * 0.2, e.r - AP);
    let vif = change || marche || e.r !== cible;
    if (dt) {
      vif = tas.pas(dt) || vif; vif = feu.pas(dt, 0.12) || vif;
      for (const c of chutes) if (c.vif) {
        c.v.y -= 2.4 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt; vif = true;
        const bas = 0.11 + Math.min(0.1, c.bas * 0.35); if (c.m.position.y < bas) { c.m.position.y = bas; c.vif = false; c.m.scale.y = 1; }
      }
    }
    return vif;
  }
  const cible3 = V(0, 0, 0);
  // un fond de copeaux déjà tombés
  return {
    groupe,
    pas(dt, etat) { return pose(dt, etat); },
    cadrer(w, h) {
      const k = w / h < 1 ? 1.15 : 1;
      controls.target.set(0.13, 0.73, 0.22); camera.position.set(0.72 * k, 1.3, 1.28 * k + 0.1);
      camera.near = 0.05; camera.updateProjectionMatrix();
    },
    dispose() { tas.dispose(); feu.dispose(); geoR.dispose(); for (const c of chutes) c.m.geometry.dispose(); for (const t of [raies, arrache, broute, croute, mBrut, mNet, mFace, mR, mPlaq]) t.dispose(); },
  };
}
