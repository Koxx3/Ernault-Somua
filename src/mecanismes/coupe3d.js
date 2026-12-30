/* Régler : l'outil dans la pièce, en gros plan. Le copeau est calculé à chaque image à partir de la vitesse :
   ruban long, copeau qui se brise, bleui, étincelles ; surface arrachée et broutage quand le réglage est mauvais. */
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { nomme, gris, bruit, helice, Copeaux, Etincelles, alea, doux, revenu } from './matiere3d.js';
import { tours, PLAGES } from './geom.js';
import { nb } from './svg.js';
import { chemin, Ruban, matieresRuban } from './ruban3d.js';

const TAU = Math.PI * 2, AXE = 0.78, AP = 0.035, X0 = 0.34, X1 = -0.04; // l'outil va de X0 vers le mandrin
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
  const b1 = bruit(90, 12), b2 = bruit(200, 40), b3 = bruit(40, 30);
  const arrache = gris(1024, 256, (u, v) => Math.pow(0.55 * b1(u, v) + 0.45 * b2(u, v), 2) * 1.5);  // métal arraché, dans le sens de la coupe
  const broute = gris(1024, 128, (u, v) => 0.5 + 0.5 * Math.sin((u * 64 + v * 5) * TAU) * (0.75 + 0.25 * b3(u, v))); // facettes régulières du broutage
  const croute = gris(8, 512, (u, v) => { const x = (v * 32) % 1; return Math.pow(Math.abs(2 * x - 1), 1.6); }); // passe d'ébauche : sillons larges et réguliers
  const mBrut = new THREE.MeshPhysicalMaterial({ roughness: 0.42, bumpMap: croute, bumpScale: 1.6 }), mNet = new THREE.MeshPhysicalMaterial({ roughness: 0.2, bumpMap: raies, bumpScale: 0.6, envMapIntensity: 1.25 });
  const mFace = new THREE.MeshPhysicalMaterial({ roughness: 0.3 });
  const cylindre = (mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 160, 1, true).rotateZ(-Math.PI / 2), mat); m.castShadow = m.receiveShadow = true; tourne.add(m); return m; };
  const pBrut = cylindre(mBrut), pNet = cylindre(mNet), pCone = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 160, 1, true).rotateZ(-Math.PI / 2), mFace); tourne.add(pCone);
  const pBout = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateY(Math.PI / 2), mFace); pBout.castShadow = true; tourne.add(pBout);
  const FIN = 0.46;

  // porte-outil et plaquette : la pointe est en (0, 0, 0), corps vers +Z
  const porte = new THREE.Group(); groupe.add(porte);
  const forme2 = (pts) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const ext = (sh, h, b) => new THREE.ExtrudeGeometry(sh, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 24 }).rotateX(-Math.PI / 2).translate(0, b, 0);
  const mPorte = new THREE.MeshPhysicalMaterial({ color: 0x3b3f42, metalness: 0.85, roughness: 0.46 }), mTour = new THREE.MeshPhysicalMaterial({ color: 0x5d6263, metalness: 0.9, roughness: 0.42 });
  const mBruni = new THREE.MeshPhysicalMaterial({ color: 0x24282e, metalness: 1, roughness: 0.34 }), mCreux = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, metalness: 0.6, roughness: 0.6 });
  const piece = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; porte.add(m); return m; };
  // corps droit, plaquette carrée à 45° : son arête suit exactement l'épaulement de la pièce
  piece(ext(forme2([[0, 0.014], [0.064, 0.078], [0.07, 0.1], [0.07, 0.98], [-0.07, 0.98], [-0.07, 0.1], [-0.064, 0.078]]), 0.12, 0.004), mPorte, 0, -0.133, 0);
  const carre = forme2([[0, 0], [0.0707, 0.0707], [0, 0.1414], [-0.0707, 0.0707]]); carre.holes.push(new THREE.Path().absarc(0, -0.0707, 0.0165, 0, TAU, true));
  const mPlaq = new THREE.MeshPhysicalMaterial({ color: 0xc9992f, metalness: 0.9, roughness: 0.3, emissive: 0xff5a14, emissiveIntensity: 0 });
  const plaq = piece(ext(carre, 0.03, 0.0015), mPlaq, 0, -0.031, 0);
  /** Vis à six pans creux : tête chanfreinée, empreinte percée, fond sombre. */
  const visBTR = (R, h, x, y, z) => {
    const t = new THREE.Shape().absarc(0, 0, R, 0, TAU), six = new THREE.Path(); for (let i = 0; i <= 6; i++) six[i ? 'lineTo' : 'moveTo'](R * 0.56 * Math.cos(-i * TAU / 6), R * 0.56 * Math.sin(-i * TAU / 6));
    t.holes.push(six); piece(ext(t, h, R * 0.1), mBruni, x, y, z);
    piece(new THREE.CylinderGeometry(R * 0.7, R * 0.7, h * 0.4, 24), mCreux, x, y + h * 0.22, z);
  };
  visBTR(0.0155, 0.012, 0, -0.0155, 0.0707); // noyée : le copeau glisse au-dessus
  piece(new RoundedBoxGeometry(0.4, 0.3, 0.34, 4, 0.014), mTour, 0.06, -0.08, 0.9);
  for (const x of [-0.05, 0.06, 0.17]) visBTR(0.03, 0.045, x, 0.069, 0.8);
  met(new RoundedBoxGeometry(0.5, 0.5, 0.46, 4, 0.02), 'peinture', 0.06, -0.48, 1.0, porte);
  // bac à copeaux sous la pièce
  met(new RoundedBoxGeometry(1.5, 0.03, 1.15, 3, 0.012), 'peinture_2', 0.02, 0.09, 0.12);
  for (const z of [-0.45, 0.69]) met(new RoundedBoxGeometry(1.5, 0.12, 0.022, 3, 0.008), 'peinture_2', 0.02, 0.13, z);
  finish(groupe);
  for (const m of [pBrut, pNet, pCone, pBout, plaq]) m.receiveShadow = true;
  sol.position.y = 0;

  // copeaux détachés et étincelles
  const matR = matieresRuban(), LARG = AP * Math.SQRT2;
  const LONG = chemin({ rho: 0.05, eta: 0.25 }), COURT = chemin({ rho: 0.036, eta: 0.27 });
  const TOURS = [0.62, 1.1, 1.7], finCourt = TOURS.map((t) => COURT.s0 + (t * TAU * COURT.rho) / Math.cos(COURT.eta));
  const formes = finCourt.map((L) => { const r = new Ruban(matR, 240); r.trace(COURT, L, LARG, (s, m, b, c) => c.set(0xffffff)); return r.fige(COURT.s0 * 0.5, 1 / COURT.rho); });
  const centres = formes.map((f) => f.userData.centre);
  formes.push(helice({ tours: 0.16, l: 0.5, ep: 0.16, seg: 40 }));
  // rien ne traverse la pièce ni le porte-outil : ce qui les touche est repoussé dehors
  function contact(p, v, R, dt) {
    const k = Math.min(1, dt * 14), y = p.y - AXE, d = Math.hypot(y, p.z), m = R * 0.9;
    if (p.x > -0.52 && p.x < 0.46 + m) { const lim = (p.x < e.x ? e.r : e.r - AP) + m; if (d < lim) { const ny = y / d, nz = p.z / d, vn = v.y * ny + v.z * nz; p.y += ny * (lim - d) * k; p.z += nz * (lim - d) * k; if (vn < 0) { v.y -= vn * ny; v.z -= vn * nz; } } }
    const x = p.x - e.x, z = p.z - (e.r - AP);
    if (z > -m && Math.abs(x) < 0.07 + m && y < m && y > -0.14 - m) {
      if (y > -0.03) { p.y += (m - y) * k; if (v.y < 0) v.y *= -0.2; v.x += (x < 0.03 ? -1 : 1) * 5 * dt; } else { p.x += Math.sign(x) * (0.07 + m - Math.abs(x)) * k; v.x = Math.sign(x) * Math.abs(v.x) * 0.3; }
    }
  }
  const tas = new Copeaux(formes, 130, { g: 2.6, rebond: 0.22, contact, mats: matR, sol: (x, z) => 0.108 + 0.1 * Math.exp(-((x - 0.05) ** 2 * 7 + (z - 0.12) ** 2 * 14)) }); groupe.add(tas.groupe);
  const feu = new Etincelles(200, 2.6); groupe.add(feu.objet);
  const lueur = new THREE.PointLight(0xff7a2a, 0, 1.2, 2); groupe.add(lueur);

  /* Ruban vivant : il suit un chemin fixe, de l'arête au bac ; seule la matière avance. */
  const ruban = new Ruban(matR); ruban.mesh.name = 'ruban'; porte.name = 'porte'; groupe.add(ruban.mesh);
  const chutes = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), matR); m.visible = false; m.castShadow = m.receiveShadow = true; m.name = 'chute'; groupe.add(m); return { m, v: V(0, 0, 0), q: new THREE.Quaternion(), vif: false }; });
  const P = V(0, 0, 0), C = new THREE.Color(), C2 = new THREE.Color();
  const teinte = (t, c) => (e.mat === 'acier' ? revenu(t, c) : c.set(e.mat === 'laiton' ? 0xd9b058 : 0x5d6260));
  const sEch = LONG.ou((c) => c.angle > 1.5) + 0.12, sBas = LONG.ou((c) => c.y < -0.56); // suspendu à côté de l'outil ; près du bac
  function detache(s) { // le bout casse et tombe dans le bac ; ce qui reste tient à l'arête
    if (e.L - s < 0.05) return;
    const c = chutes[e.rang++ % chutes.length], g = ruban.fige(s, 1), o = g.userData.centre, b = g.boundingBox;
    c.m.geometry.dispose(); c.m.geometry = g; c.m.position.copy(o).add(ruban.mesh.position); c.m.quaternion.identity(); c.m.visible = true; c.vif = true;
    c.h = (b.max.y - b.min.y) / 2; c.r = (b.max.x - b.min.x) / 2; c.t = 0;
    if (s < sEch) c.v.set(-0.85, 0.55, 0.7); else c.v.set(alea(-0.16, 0.1), 0, alea(-0.1, 0.04));
    c.q.setFromAxisAngle(V(alea(-0.35, 0.35), 0, 1).normalize(), (c.h > c.r ? 1.5 : 0.25) * (Math.random() < 0.5 ? -1 : 1)); c.pose = 0.012 * (e.rang % 4);
    e.L = s;
  }

  const cC = V(0, 0, 0), eC = etiquette('Copeau', cC, { dx: 90, dy: -46, bande: 'var(--minium)' }), cO = V(0, 0, 0), eO = etiquette('', cO, { dx: 60, dy: 96 });
  const lieuV = V(0, 0, 0);
  const etq = etiquette('', lieuV, { dx: 0, dy: -44, bande: 'var(--b3)' });

  const e = { a: 0, x: X0, r: 0.3, L: 0.05, max: 0, ret: 0, route: null, t: 0, reste: 0, rang: 0, mat: '', cle: '', lent: 0, vite: 0 };
  function semis(mat) { // le bac n'est jamais vide
    for (let i = 0; i < 130; i++) {
      teinte(mat === 'acier' ? alea(0.05, 0.7) : 0, C); C.multiplyScalar(alea(0.7, 1));
      const t = mat === 'acier' ? alea(0.022, 0.044) : alea(0.012, 0.024), x = alea(-0.5, 0.6), z = 0.12 + alea(-0.45, 0.45);
      tas.jette(mat === 'acier' ? i % 3 : 3, P.set(x, 0.3, z), V(0, 0, 0), V(t, t, t), C);
    }
    for (let i = 0; i < 40; i++) tas.pas(0.05);
  }
  const cible3 = V(0, 0, 0), ID = new THREE.Quaternion();
  function pose(dt, etat) {
    const g = regime(etat), cible = rayon(etat.D), rapide = reduit ? 1 : 1 - Math.exp(-dt * 7);
    const cle = `${etat.mat}|${etat.out}|${etat.D}|${etat.vc}`, change = cle !== e.cle;
    if (change) {
      if (e.mat !== etat.mat) { for (const m of [mBrut, mNet, mFace]) { m.color.set(MATIERES[etat.mat].color); m.metalness = MATIERES[etat.mat].metalness; } mBrut.color.multiplyScalar(0.55); tas.vide(); for (const c of chutes) c.m.visible = c.vif = false; e.L = g.forme === 'ruban' ? sEch + 0.35 : 0.05; e.max = 0; e.route = null; e.neuf = true; }
      e.cle = cle; e.mat = etat.mat; if (e.neuf) { e.neuf = false; semis(e.mat); }
      mPlaq.color.set(etat.out === 'carbure' ? 0xc9992f : 0xaeb4b3);
      etq.texte(`${nb(etat.vc)} m/min`);
      eC.texte(DIT[g.forme] + (etat.mat === 'acier' && g.u > 0.74 ? ', bleui' : ''));
      eO.montrer(g.lent > 0.02 || g.vite > 0.02); eO.texte(g.lent > 0.02 ? 'Trop lent : la surface s\'arrache' : 'Trop vite : l\'arête chauffe et s\'use');
      if (g.lent > 0.4 || g.vite > 0.4) { mNet.bumpMap = g.lent > g.vite ? arrache : broute; } else mNet.bumpMap = raies;
      mNet.needsUpdate = true;
    }
    e.r += (cible - e.r) * (dt ? rapide : 1); if (Math.abs(e.r - cible) < 1e-4) e.r = cible;
    e.lent = g.lent; e.vite = g.vite;
    const mal = Math.max(g.lent, g.vite * 0.8), w = (tours(etat.vc, etat.D) / 60 / 20) * TAU, tourneOk = etat.marche && dt > 0;
    if (tourneOk) { e.a += w * dt; e.t += dt; }
    if (e.ret > 0 && tourneOk) { e.ret = Math.max(0, e.ret - dt / 1.8); e.x = X1 + (X0 - X1) * doux(1 - e.ret); } // retour rapide, outil dégagé
    const marche = tourneOk && !e.ret, recul = 0.13 * Math.min(1, 6 * e.ret, 6 * (1 - e.ret));
    if (marche) { e.x -= dt * 0.011; if (e.x < X1) { detache(sEch); detache(0); e.ret = 0.999; } }
    // l'outil vibre, la pièce aussi, quand le réglage est mauvais
    const vib = marche ? mal * 0.0035 : 0, vx = vib * Math.sin(e.t * 71), vz = vib * Math.sin(e.t * 93 + 1);
    porte.position.set(e.x + vx * 0.4, AXE + vib * 0.6 * Math.sin(e.t * 83), e.r - AP + vz + recul);
    tourne.rotation.x = e.a; tourne.position.z = -vz * 0.4;
    for (const j of mors) j.position.y = e.r - 0.002;
    const co = AP, xa = e.x, bl = xa - co - -0.52;
    pBrut.scale.set(bl, e.r, e.r); pBrut.position.x = -0.52 + bl / 2;
    const nl = FIN - xa; pNet.scale.set(nl, e.r - AP, e.r - AP); pNet.position.x = xa + nl / 2;
    if (Math.abs(e.rc - e.r) > 1e-5 || e.rc === undefined) { e.rc = e.r; pCone.geometry.dispose(); pCone.geometry = new THREE.CylinderGeometry(e.r - AP, e.r, co, 160, 1, true).rotateZ(-Math.PI / 2); }
    pCone.position.x = xa - co / 2; pBout.position.x = FIN; pBout.scale.setScalar(e.r - AP);
    for (const t of [raies, arrache, broute]) t.repeat.y = nl / 0.5; // u autour de la pièce, v le long de l'axe
    croute.repeat.y = bl / 0.6;
    mNet.bumpScale = mNet.bumpMap === raies ? 0.7 : 1.5 + 5 * mal; mNet.roughness = 0.24 + 0.4 * g.lent + 0.12 * g.vite;
    // copeau
    const chaud = etat.mat === 'acier' ? Math.min(1, Math.max(0.02, 0.06 + 0.76 * g.u)) : 0, vCh = Math.max(0.5, Math.min(2.6, w * e.r * 0.62)), lieu = P;
    const long = g.forme === 'ruban', continu = long || g.forme === 'brise', route = long ? LONG : COURT;
    if (e.route !== route) { if (e.route === LONG) { detache(sEch); detache(0); } e.route = route; e.max = 0; if (!long) e.L = Math.min(e.L, 0.05); }
    ruban.mesh.visible = !e.ret; ruban.mesh.position.copy(porte.position); matR[0].roughness = 0.17 + 0.12 * g.vite;
    const cT = (s, m, bord, c) => { // teinte : elle monte juste après l'arête, varie un peu d'un bord à l'autre et au fil du ruban
      teinte(chaud * (0.55 + 0.45 * doux(s / 0.09)) * (1 + 0.05 * Math.sin(m * 9) + 0.05 * bord), c); if (g.vite > 0 && s < 0.05) c.lerp(C2.set(0xff5a18), (1 - s / 0.05) * g.vite * 0.8); return c;
    };
    if (!e.max) { e.forme = e.rang % 3; e.max = long ? sBas - (sBas - sEch - 0.5) * Math.min(1, Math.max(0, g.u) * 2) * alea(0.7, 1) : finCourt[e.forme]; }
    if (continu) {
      if (marche) e.L += vCh * dt;
      if (reduit) e.L = e.max * 0.97;
      if (e.L >= e.max) {
        ruban.trace(route, e.max, LARG, cT, e.t);
        if (long) { e.L = e.max; detache(sEch); } else {
          e.rang++; revenu(chaud * alea(0.92, 1.06), C); const t = COURT.rho;
          tas.jette(e.forme, P.copy(centres[e.forme]).add(ruban.mesh.position), V(alea(-0.75, -0.4), alea(0.5, 0.9), alea(0.45, 0.85)), V(t, t, t), C, undefined, true); e.L = COURT.s0 * 0.5;
        }
        e.max = 0;
      }
      ruban.trace(route, e.L, LARG, cT, e.t);
      route.point(Math.min(e.L, long ? 0.5 : 0.16), cible3).add(ruban.mesh.position); cC.lerp(cible3, dt ? 0.15 : 1);
    } else {
      e.L = 0.018 + 0.03 * Math.abs(Math.sin(e.t * (4 + vCh * 9)));
      ruban.trace(route, e.L, LARG, cT, e.t);
      cC.lerp(cible3.set(e.x + 0.05, AXE + 0.05, e.r + 0.02), dt ? 0.2 : 1);
      if (marche) {
        e.reste += dt * Math.min(46, 7 + vCh * (g.forme === 'miettes' ? 60 : 38));
        while (e.reste > 1) {
          e.reste--; lieu.set(e.x + alea(0, 0.02), AXE + 0.012, e.r - AP + alea(0, 0.03));
          teinte(chaud, C); C.multiplyScalar(alea(0.75, 1.1));
          const t = g.forme === 'arrache' ? alea(0.016, 0.034) : g.forme === 'miettes' ? alea(0.012, 0.024) : alea(0.014, 0.024);
          tas.jette(g.forme === 'arrache' ? (Math.random() < 0.6 ? 0 : 3) : g.forme === 'miettes' ? 3 : 3, lieu, V(alea(-0.15, 0.7), alea(0.3, 1.1), alea(0.3, 1.2)), V(t, g.forme === 'aiguilles' ? t * 2.2 : t, t), C);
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
        c.v.y -= 2.6 * dt; c.t = Math.min(1, c.t + dt * 1.5); c.m.position.addScaledVector(c.v, dt); c.m.quaternion.slerpQuaternions(ID, c.q, doux(c.t)); vif = true;
        const k = Math.abs(P.set(0, 1, 0).applyQuaternion(c.m.quaternion).y), bas = 0.112 + c.pose + c.h * k + c.r * Math.sqrt(1 - k * k) * 0.86;
        if (c.m.position.y < bas) { c.m.position.y = bas; c.v.multiplyScalar(Math.max(0, 1 - dt * 9)); c.v.y = 0; if (c.t === 1) c.vif = false; }
      }
    }
    return vif;
  }
  return {
    groupe,
    pas(dt, etat) { return pose(dt, etat); },
    cadrer(w, h) {
      const k = w / h < 1 ? 1.15 : 1;
      controls.target.set(0.13, 0.73, 0.22); camera.position.set(0.72 * k, 1.3, 1.28 * k + 0.1);
      camera.near = 0.05; camera.updateProjectionMatrix();
    },
    dispose() { tas.dispose(); feu.dispose(); ruban.dispose(); for (const c of chutes) c.m.geometry.dispose(); for (const t of [raies, arrache, broute, croute, mBrut, mNet, mFace, mPlaq, mPorte, mTour, mBruni, mCreux, ...matR]) t.dispose(); },
  };
}
