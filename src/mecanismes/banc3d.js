/* Porter : la Z1C à banc fixe, et une fraiseuse à console simplifiée qui reprend la même tête et la même table. */
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fraiseuse, nomme } from './matiere3d.js';
import { levee } from './banc.js';
import { nb } from './svg.js';

const ECH = 0.62, JEU = 0.09, POINTE = 1.07, TABLE = 0.95, FACE = -0.262;

export async function creer3d({ THREE, scene, camera, controls, etiquette, finish, lumieres, sol, base }) {
  const groupe = new THREE.Group(); groupe.scale.setScalar(ECH); scene.add(groupe);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const boite = (p, nom, x0, x1, y0, y1, z0, z1, r = 0.012) => { const m = new THREE.Mesh(new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 4, r), nomme(nom)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); p.add(m); return m; };
  const cyl = (p, nom, r, h, x, y, z, axe = 'y', n = 40) => { const g = new THREE.CylinderGeometry(r, r, h, n); if (axe === 'z') g.rotateX(Math.PI / 2); if (axe === 'x') g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, nomme(nom)); m.position.set(x, y, z); p.add(m); return m; };

  // pièce lourde : un carter de fonte alésé et surfacé, dessiné à la taille 1 × 1 × 1 puis étiré
  const carter = () => {
    const g = new THREE.Group();
    boite(g, 'fonte', -0.5, 0.5, 0, 0.86, -0.42, 0.42, 0.035); boite(g, 'fonte', -0.5, 0.5, 0, 0.16, -0.5, 0.5, 0.03); boite(g, 'acier', -0.47, 0.47, 0.84, 1, -0.4, 0.4, 0.012);
    return g;
  };
  const detail = (g) => { // ronds : posés hors de l'étirement pour rester ronds
    const d = new THREE.Group(); g.add(d);
    const a = [-0.24, 0.24].map((x) => { const q = new THREE.Group(); q.x = x; cyl(q, 'fonte', 0.05, 0.02, 0, 0, 0.006, 'z', 48); cyl(q, 'acier', 0.041, 0.022, 0, 0, 0.008, 'z', 48); cyl(q, 'noir', 0.031, 0.0245, 0, 0, 0.008, 'z', 48); d.add(q); return q; });
    return a;
  };
  const piece = (p) => { const g = new THREE.Group(); p.add(g); const c = carter(); g.add(c); const a = detail(g); finish(g); return { g, c, a }; };
  const taille = (o, m) => {
    const k = (Math.cbrt(m) - Math.cbrt(20)) / (Math.cbrt(500) - Math.cbrt(20)), L = 0.2 + 0.48 * k, H = 0.07 + 0.085 * k, W = 0.15 + 0.13 * k;
    o.c.scale.set(L, H, W); o.a.forEach((q) => { q.position.set(q.x * L, H * 0.52, W * 0.42); q.scale.set(H * 7, H * 7, 1); });
    return H;
  };

  // machine de gauche : la Z1C
  const z1c = await fraiseuse(base, finish); z1c.position.x = -0.96; groupe.add(z1c);
  for (const n of ['lampe', 'potence', 'tuyau_arrosage']) z1c.getObjectByName(n).visible = false;
  const tete = z1c.getObjectByName('coulisseau'), y0 = tete.position.y;
  const pA = piece(z1c); pA.g.position.set(0.09, TABLE, 0);

  // machine de droite : console en porte-à-faux devant une colonne
  const cons = new THREE.Group(); cons.position.x = 0.98; groupe.add(cons);
  const m2 = await fraiseuse(base, finish), prend = (n, p) => { const o = m2.getObjectByName(n); m2.updateWorldMatrix(true, true); p.updateWorldMatrix(true, false); const w = o.getWorldPosition(V(0, 0, 0)); p.add(o); o.position.copy(w); return o; };
  const fixe = new THREE.Group(); cons.add(fixe);
  boite(fixe, 'peinture', -0.36, 0.36, 0.0, 0.15, -0.86, 0.5, 0.03); boite(fixe, 'peinture_2', -0.375, 0.375, 0, 0.05, -0.875, 0.515, 0.015);
  boite(fixe, 'peinture', -0.22, 0.22, 0.13, 1.62, -0.8, -0.285, 0.035);
  boite(fixe, 'fonte', -0.15, 0.15, 0.28, 1.12, -0.3, FACE, 0.006); boite(fixe, 'fonte', -0.128, 0.128, 1.1, 1.605, -0.3, -0.24, 0.005);
  boite(fixe, 'peinture', 0.212, 0.23, 0.35, 0.8, -0.72, -0.4, 0.01); boite(fixe, 'peinture', 0.212, 0.232, 1.0, 1.42, -0.72, -0.4, 0.01);
  for (const [a, b] of [[0.35, 0.8], [1.0, 1.42]]) for (const y of [a + 0.03, b - 0.03]) for (const z of [-0.69, -0.43]) cyl(fixe, 'noir', 0.009, 0.01, 0.235, y, z, 'x', 16);
  cyl(fixe, 'fonte', 0.062, 0.05, 0, 0.17, 0.02); cyl(fixe, 'laiton', 0.044, 0.02, 0, 0.202, 0.02);
  for (let i = 0; i < 4; i++) cyl(fixe, 'noir', 0.008, 0.012, 0.05 * Math.cos(i * 1.571 + 0.78), 0.2, 0.02 + 0.05 * Math.sin(i * 1.571 + 0.78), 'y', 16);
  const tete2 = prend('coulisseau', fixe); tete2.position.y += 0.06;
  const K = new THREE.Group(); K.position.set(0, 0.62, FACE); cons.add(K);
  const D = new THREE.Group(); D.position.set(0, -0.62, -FACE); K.add(D); // repère de la machine, pivot sur la face de la colonne
  const profil = new THREE.Shape([[-0.255, 0.4], [-0.255, 0.835], [0.27, 0.835], [0.27, 0.66], [0.16, 0.6]].map(([z, y]) => new THREE.Vector2(-z, y)));
  const flanc = new THREE.Mesh(new THREE.ExtrudeGeometry(profil, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 4 }).translate(0, 0, -0.18).rotateY(Math.PI / 2), nomme('peinture')); D.add(flanc);
  boite(D, 'fonte', -0.168, 0.168, 0.42, 0.84, -0.262, -0.235, 0.004); boite(D, 'fonte', -0.17, 0.17, 0.83, 0.852, -0.23, 0.265, 0.003); boite(D, 'peinture', -0.34, 0.34, 0.846, 0.874, -0.15, 0.175, 0.008);
  boite(D, 'peinture', -0.1, 0.1, 0.69, 0.81, 0.25, 0.32, 0.015);
  const table = prend('table', D), volant = prend('volant_transversal', D); volant.position.set(0, 0.75, 0.42);
  const v2 = prend('volant_table', D); v2.position.set(0.42, 0.79, 0.3); boite(D, 'peinture', 0.33, 0.49, 0.73, 0.852, 0.06, 0.2, 0.012); cyl(D, 'peinture', 0.05, 0.08, 0.42, 0.79, 0.2, 'z');
  const filet = []; for (let i = 0; i <= 74; i++) for (const [r, y] of [[0.027, 0], [0.027, 0.0036], [0.021, 0.0046], [0.021, 0.0082]]) filet.push(new THREE.Vector2(r, i * 0.0092 + y));
  const vis = new THREE.Mesh(new THREE.LatheGeometry(filet, 28), nomme('acier')); cons.add(vis);
  cyl(D, 'fonte', 0.05, 0.05, 0, 0.6, 0.02);
  const pB = piece(D); pB.g.position.set(0.09, TABLE, 0);
  finish(fixe); for (const o of [flanc, vis]) finish(o); D.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.isMeshPhysicalMaterial) finish(o); });

  // repère horizontal : la flexion se lit contre lui
  const rep = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.007, 0.62), new THREE.MeshBasicMaterial({ color: 0xf4ecd8, toneMapped: false })); cons.add(rep);
  // charges sur les vis
  const rouge = new THREE.MeshBasicMaterial({ color: 0xf2592f, toneMapped: false });
  const fleche = (p, sens) => { const g = new THREE.Group(); g.sens = sens; g.t = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 1, 24), rouge); g.c = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.085, 32), rouge); g.add(g.t, g.c); if (sens < 0) g.c.rotation.x = Math.PI; p.add(g); return g; };
  const regle = (g, l) => { g.t.scale.y = l; g.t.position.y = -g.sens * (l / 2 + 0.04); g.c.position.y = 0; };
  const fA = fleche(z1c, -1), fB = fleche(cons, -1);
  sol.scale.setScalar(1.1); lumieres.key.angle = 0.42;

  const bandes = { a: 'var(--b2)', b: 'var(--b4)' };
  const tA = V(0, 0, 0), tB = V(0, 0, 0), eA = etiquette('', fA, { dx: 74, dy: -34, bande: bandes.a }), eB = etiquette('', fB, { dx: 70, dy: 40, bande: bandes.b });
  etiquette('Banc fixe', tA.set(-0.96, 0.3, 0.32).multiplyScalar(ECH), { dx: 0, dy: 66, bande: bandes.a }); etiquette('Console', tB.set(0.98, 0.1, 0.5).multiplyScalar(ECH), { dx: 0, dy: 42, bande: bandes.b });
  const bout = new THREE.Object3D(); bout.position.set(0.66, 0.93, 0.17); D.add(bout);
  const eF = etiquette('Flexion très exagérée', bout, { dx: 20, dy: -92 });

  let cle = '', vh = null, vm = null;
  return {
    groupe,
    pas(dt, etat) {
      const { h, m } = etat, k = dt ? 1 - Math.exp(-dt * 9) : 1;
      vh = vh === null ? h : Math.abs(h - vh) < 0.1 ? h : vh + (h - vh) * k; vm = vm === null ? m : Math.abs(m - vm) < 0.5 ? m : vm + (m - vm) * k;
      const c = `${vh}|${vm}`; if (c === cle) return false; cle = c;
      const jeu = JEU * (1 - vh / 100), H = taille(pA, vm); taille(pB, vm);
      tete.position.y = y0 + TABLE + H + jeu - POINTE;
      const sag = (vm / 500) * 3.2 * Math.PI / 180, y = POINTE + 0.06 - jeu - TABLE - H;
      K.position.y = 0.62 + y; K.rotation.x = sag;
      vis.position.set(0, y + 0.6 - 0.682, 0.02);
      rep.position.set(0.63, TABLE + y + 0.004, -0.02); eF.montrer(m > 60);
      const v = levee(m); // mêmes masses que dans les lectures
      regle(fA, 0.1 + v.banc / 2600); regle(fB, 0.1 + v.console / 2600);
      fA.position.set(0.26, tete.position.y + 0.8 - 0.12, -0.1); fB.position.set(0.12, y + 0.36, 0.2);
      eA.texte(`${nb(v.banc)} kg sur la vis`); eB.texte(`${nb(v.console)} kg sur la vis`);
      return true;
    },
    cadrer(w, h) {
      const large = w / h;
      if (large < 1) { controls.target.set(0.06, 0.52, 0); camera.position.set(1.7, 1.45, 4.2); } else { controls.target.set(0.02, 0.5, 0); camera.position.set(1.35, 1.2, 3.05); }
      camera.near = 0.1; camera.updateProjectionMatrix();
    },
    dispose() { rouge.dispose(); rep.geometry.dispose(); },
  };
}
