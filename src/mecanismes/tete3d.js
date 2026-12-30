/* Orienter : la vraie tête de la Z1C. Les deux brides suivent les curseurs, puis la fraise taille dans un bloc bridé
   dans un étau le pan que cette orientation permet : en bout tant que la broche plonge, avec le flanc quand elle est couchée. */
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fraiseuse, nomme, gris, helice, Copeaux, pave, taille, maille, alea, doux, revenu } from './matiere3d.js';
import { nb } from './svg.js';

const RAD = Math.PI / 180, SOL = -0.65, R = 0.014, LONG = 0.056;
const BAS = [-0.062, 1.045, 0.03], HAUT = [0.062, 1.15, 0.094]; // bloc, repère de la table au repos
const VISIBLES = ['plateau', 'butees', 'palier_gauche', 'palier_droit', 'coulisseau', 'colonne'];
const CACHES = ['lampe', 'potence', 'tuyau_arrosage', 'pupitre', 'coffret', 'porte_coffret', 'flexibles'];

function fraise(THREE) { // deux tailles, quatre dents en hélice ; pointe en y = 0, corps vers le haut
  const n = 64, m = 40, pos = [], idx = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, a = ((t * 4) / (Math.PI * 2)) % 1, y = (j / m) * LONG * 0.86, fin = Math.min(1, (m - j) / 5);
    const q = 1 - (a < 0.18 ? 0 : a < 0.34 ? ((a - 0.18) / 0.16) * 0.42 : 0.42 * Math.pow((1 - a) / 0.66, 1.3)) * fin, h = t + (y / R) * 0.62;
    pos.push(R * q * Math.cos(h), y, -R * q * Math.sin(h));
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); }
  const c = pos.length / 3; pos.push(0, 0.0015, 0); for (let i = 0; i < n; i++) idx.push(c, (i + 1) % n, i);
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
  return g;
}

export async function creer3d({ THREE, scene, camera, controls, etiquette, finish, lumieres, sol, base, reduit }) {
  const groupe = new THREE.Group(); groupe.position.y = SOL; scene.add(groupe); sol.position.y = SOL;
  const m = await fraiseuse(base, finish); groupe.add(m);
  const N = (n) => m.getObjectByName(n);
  // le reste de la machine passe dans l'ombre
  const ombre = new THREE.MeshStandardMaterial({ color: 0x14302b, roughness: 0.78, metalness: 0.1, envMapIntensity: 0.35 });
  const garde = new Set(); for (const n of VISIBLES) N(n)?.traverse((o) => garde.add(o));
  for (const n of CACHES) if (N(n)) N(n).visible = false;
  m.traverse((o) => { if (o.isMesh && !garde.has(o)) { o.material = ombre; o.castShadow = false; } });
  scene.fog = new THREE.Fog(0x0b2422, 2.6, 5.4);

  const table = N('table'), colonne = N('colonne_mobile'), chariot = N('coulisseau'), ta = N('tete_a'), tb = N('tete_b'), br = N('broche');
  const y0 = chariot.position.y;
  N('fraise').visible = false;
  const outil = new THREE.Mesh(fraise(THREE), nomme('acier')); outil.position.y = -0.3; br.add(outil);
  const queue = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.03, 32), nomme('acier')); queue.position.y = -0.3 + LONG * 0.86 + 0.012; br.add(queue);
  finish(outil); finish(queue); outil.material.side = THREE.DoubleSide;

  // étau et bloc, portés par la table
  const lot = new THREE.Group(); table.add(lot); table.updateWorldMatrix(true, false);
  lot.position.y = -0.95;
  const pose = (nom, x0, x1, ya, yb, z0, z1, r = 0.003) => { const q = new THREE.Mesh(new RoundedBoxGeometry(x1 - x0, yb - ya, z1 - z0, 3, r), nomme(nom)); q.position.set((x0 + x1) / 2, (ya + yb) / 2, (z0 + z1) / 2); lot.add(q); return q; };
  pose('fonte', -0.075, 0.075, 0.95, 1.0, -0.085, 0.152, 0.005); pose('acier_brut', -0.072, 0.072, 1.0, 1.046, 0.03, 0.094, 0.001);
  pose('fonte', -0.075, 0.075, 0.99, 1.086, -0.035, 0.018, 0.005); pose('acier', -0.074, 0.074, 1.03, 1.088, 0.0175, 0.03, 0.0015);
  pose('fonte', -0.075, 0.075, 1.001, 1.086, 0.107, 0.145, 0.005); pose('acier', -0.074, 0.074, 1.03, 1.088, 0.094, 0.1075, 0.0015);
  const vis = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 32).rotateX(Math.PI / 2), nomme('acier')); vis.position.set(0, 1.026, 0.165); lot.add(vis);
  const carre = new THREE.Mesh(new RoundedBoxGeometry(0.015, 0.015, 0.024, 2, 0.001), nomme('acier')); carre.position.set(0, 1.026, 0.199); lot.add(carre);
  for (const x of [-0.055, 0.055]) for (const z of [-0.018, 0.128]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.007, 24), nomme('noir')); t.position.set(x, 1.0885, z); lot.add(t); }
  for (const s of [-1, 1]) { pose('fonte', s * 0.098 - 0.022, s * 0.098 + 0.022, 0.95, 0.972, 0.02, 0.09, 0.003); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 6), nomme('acier')); t.position.set(s * 0.1, 0.978, 0.055); lot.add(t); }
  const bloc = new THREE.Mesh(new THREE.BufferGeometry(), [nomme('acier_brut'), nomme('acier')]);
  bloc.castShadow = bloc.receiveShadow = true;
  finish(lot);
  // face usinée : arcs laissés par les dents
  const relief = gris(128, 256, (u, v) => { const a = Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)); const x = ((u * 3 - a * 3.2) % 1 + 1) % 1; return 0.35 + 0.65 * Math.pow(x, 2.2); });
  const brut = new THREE.MeshPhysicalMaterial({ color: 0x6d7271, metalness: 0.85, roughness: 0.62, bumpMap: gris(128, 128, () => 0.5 + Math.random() * 0.5), bumpScale: 0.6 });
  const net = new THREE.MeshPhysicalMaterial({ color: 0xdfe2e1, metalness: 1, roughness: 0.24, bumpMap: relief, bumpScale: 0.9, roughnessMap: relief, envMapIntensity: 1.3 });
  bloc.material = [brut, net]; lot.add(bloc);

  const copeaux = new Copeaux([helice({ tours: 0.45, l: 0.9, ep: 0.07, seg: 26 }), helice({ tours: 0.8, l: 0.8, ep: 0.07, evase: 0.5 }), helice({ tours: 0.3, l: 1.2, ep: 0.06, seg: 30, dent: 0.16 })], 110, {
    g: 3.2, rebond: 0.2,
    sol: (x, z) => (Math.abs(x) < 0.075 && z > -0.035 && z < 0.145 ? (z > 0.03 && z < 0.094 ? 9 : 1.09) : Math.abs(x) < 0.6 && Math.abs(z) < 0.16 ? 0.95 : 0.0),
  });
  const base_sol = copeaux.sol; copeaux.sol = (x, z) => { const h = base_sol(x, z); return h > 5 ? 1.09 : h; };
  lot.add(copeaux.groupe);

  const eA = etiquette('0°', N('bride_tete'), { dx: 96, dy: -70, bande: 'var(--b3)' }), eB = etiquette('0°', N('bride_graduee'), { dx: -80, dy: -78, bande: 'var(--b4)' });
  const eF = etiquette('', new THREE.Vector3(), { dx: 110, dy: 34 }), cibleF = new THREE.Vector3();

  /* Plan taillé pour l'orientation courante, dans le repère de la table. */
  const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  let plan = null;
  function prepare(A, B) {
    const s = new THREE.Vector3(0, -1, 0).applyAxisAngle(X, -B * RAD).applyAxisAngle(Z, A * RAD);
    const bout = -s.y > 0.42 && s.z < 0.2, // broche penchée vers l'opérateur : le flanc donne un pan qu'on voit de face
      n = bout ? s.clone().negate() : Y.clone().addScaledVector(s, -s.y).normalize();
    let fx = bout ? X.clone().addScaledVector(n, -n.x) : n.clone().cross(s);
    if (fx.lengthSq() < 1e-6) fx = Z.clone(); fx.normalize(); if (fx.x + fx.z < 0) fx.negate();
    const g = bout ? n.clone().cross(fx) : s.clone(), brut0 = pave(BAS, HAUT), pts = brut0.flatMap((q) => q.p);
    const incl = Math.sqrt(Math.max(0, 1 - n.y * n.y)), haut = Math.max(...pts.map((p) => n.dot(p)));
    let prof = Math.min(0.006 + 0.034 * incl, 0.044 * Math.max(n.y, 0.12)), d, dessous, dessus, f0, f1, g0, g1;
    for (let i = 0; i < 12; i++, prof *= 0.88) { // moins profond tant que le flanc de la fraise ne couvre pas le pan
      d = haut - prof; dessous = taille(brut0, n, d); dessus = taille(brut0, n.clone().negate(), -d, null);
      const q = dessus.flatMap((o) => o.p), ext = (v) => { const l = q.map((p) => v.dot(p)); return [Math.min(...l), Math.max(...l)]; };
      [f0, f1] = ext(fx); [g0, g1] = ext(g);
      if (bout || g1 - g0 < 0.047 || incl < 0.2) break;
    }
    const larg = g1 - g0;
    let passes, limite = Infinity;
    if (bout) { const k = Math.max(1, Math.ceil(larg / (1.75 * R))), w = larg / k; passes = Array.from({ length: k }, (_, i) => ({ a: g0 + i * w, b: g0 + (i + 1) * w, c: g0 + (i + 0.5) * w })); }
    else { limite = Math.min(g1, g0 + 0.046); passes = [{ a: g0, b: limite, c: limite + (limite === g1 ? 0.004 : 0) }]; }
    plan = { A, B, s, n, f: fx, g, d, bout, dessous, dessus, f0, f1, g0, g1, passes, limite };
  }
  const uv = (p) => [plan.f.dot(p) / 0.0105, (plan.g.dot(p) - plan.passes[0].a) / (plan.passes[0].b - plan.passes[0].a)];
  function solide(k, av) { // passes finies avant k, passe k avancée jusqu'à av
    const { f, g, dessous, dessus, passes, limite, g1 } = plan, S = [dessous], coupe = (o, a, b) => taille(taille(o, g, b), g.clone().negate(), -a);
    if (limite < g1 - 1e-6) S.push(coupe(dessus, limite, g1 + 1));
    passes.forEach((p, i) => { if (i < k) return; let o = coupe(dessus, p.a, p.b); if (i === k) o = taille(o, f.clone().negate(), -av); if (o.length) S.push(o); });
    maille(bloc.geometry, S, uv);
  }

  const e = { ph: 'libre', t: 0, k: 0, av: 0, leve: 1, A: null, B: null, spin: 0 };
  const T = new THREE.Vector3(), O = new THREE.Vector3(), P = new THREE.Vector3(), W = new THREE.Vector3(), couleur = new THREE.Color();
  function place(k, av) { // amène la pointe au point voulu avec les trois chariots de la machine
    const p = plan.passes[Math.min(k, plan.passes.length - 1)], l = doux(e.leve) * 0.075;
    T.set(0, 0, 0).addScaledVector(plan.n, plan.d + (plan.bout ? 0 : R)).addScaledVector(plan.f, av).addScaledVector(plan.g, p.c);
    if (plan.bout) T.addScaledVector(plan.s, -l); else T.addScaledVector(plan.n, l).addScaledVector(plan.s, -l * 0.4);
    ta.rotation.z = plan.A * RAD; tb.rotation.x = -plan.B * RAD;
    O.set(0, -0.3, 0).applyAxisAngle(X, -plan.B * RAD); O.x += 0.095; O.applyAxisAngle(Z, plan.A * RAD);
    table.position.x = O.x - T.x; chariot.position.y = y0 + T.y - 1.37 - O.y; colonne.position.z = T.z - O.z;
  }
  const depart = () => plan.f0 - R * 1.15, arrivee = () => plan.f1 + R * 1.05;
  function jette(dt) {
    const p = plan.passes[e.k], dedans = e.av > plan.f0 - R && e.av < plan.f1 - R * 0.2;
    if (!dedans) return;
    e.reste = (e.reste || 0) + dt * 26;
    while (e.reste > 1) {
      e.reste--;
      const c = plan.bout ? alea(p.a, p.b) : alea(p.a, p.b);
      P.set(0, 0, 0).addScaledVector(plan.n, plan.d + alea(0.002, 0.008)).addScaledVector(plan.f, Math.min(plan.f1, e.av + R * 0.9)).addScaledVector(plan.g, c);
      W.copy(plan.n).multiplyScalar(alea(0.25, 0.75)).addScaledVector(plan.f, alea(0.1, 0.7)).addScaledVector(plan.g, alea(-0.6, 0.6)); W.y += 0.25;
      const t = alea(0.004, 0.0078); revenu(alea(0.05, 0.45), couleur);
      copeaux.jette(Math.floor(alea(0, 3)), P, W, new THREE.Vector3(t, t, t), couleur);
    }
  }
  return {
    groupe,
    pas(dt, etat) {
      const A = etat.A, B = etat.B, change = A !== e.A || B !== e.B;
      if (change) {
        e.A = A; e.B = B; prepare(A, B); eA.texte(`${nb(A)}°`); eB.texte(`${nb(B)}°`);
        if (e.ph !== 'libre') e.ph = 'libre';
        e.t = 0; e.k = 0; e.av = depart(); solide(0, -1);
      }
      e.t += dt; let vif = change;
      if (reduit) { if (change) { e.k = plan.passes.length; e.av = arrivee(); e.leve = 1; solide(9, 0); place(e.k, e.av); } }
      else {
        if (e.ph === 'libre') { e.leve = Math.min(1, e.leve + dt * 2.2); if (e.t > 0.45 && e.leve === 1) { e.ph = 'descend'; e.t = 0; } vif = true; }
        else if (e.ph === 'descend') { e.leve = Math.max(0, e.leve - dt * 1.5); if (!e.leve) e.ph = 'taille'; vif = true; }
        else if (e.ph === 'taille') {
          e.av += dt * 0.032; jette(dt); solide(e.k, e.av + R * 0.55);
          if (e.av > arrivee()) { e.k++; if (e.k >= plan.passes.length) { e.ph = 'remonte'; e.t = 0; solide(9, 0); } else { e.ph = 'retour'; } }
          vif = true;
        } else if (e.ph === 'retour') { e.leve = Math.min(1, e.leve + dt * 3); e.av = Math.max(depart(), e.av - dt * 0.35 * (e.leve > 0.5 ? 1 : 0)); if (e.av <= depart()) e.ph = 'descend'; vif = true; }
        else if (e.ph === 'remonte') { e.leve = Math.min(1, e.leve + dt * 1.6); if (e.t < 5) vif = e.leve < 1 || e.t < 4; else { e.ph = 'libre'; e.t = 0; e.k = 0; e.av = depart(); solide(0, -1); } }
        place(e.k, e.av);
        const tourne = e.ph !== 'remonte' || e.t < 1.5; if (tourne) { e.spin += dt * (e.ph === 'taille' ? 13 : 9); br.rotation.y = -e.spin; vif = true; }
        if (copeaux.pas(dt)) vif = true;
      }
      return vif;
    },
    cadrer(w, h) {
      const k = w / h < 1 ? 1.12 : 1;
      controls.target.set(0.02, 0.56, 0.0); camera.position.set(0.72 * k, 0.98, 1.42 * k);
      camera.near = 0.1; camera.updateProjectionMatrix();
    },
    dispose() { copeaux.dispose(); bloc.geometry.dispose(); outil.geometry.dispose(); for (const t of [relief, brut, net, ombre]) t.dispose(); },
  };
}
