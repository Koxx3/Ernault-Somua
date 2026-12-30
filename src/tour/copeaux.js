// Copeaux en hélice : un ruban qui s'enroule à la pointe, puis se casse et tombe dans le bac.
import * as THREE from 'three';

const MAX = 180, G = 9.81;
class Helice extends THREE.Curve {
  constructor(tours, rayon, long) { super(); Object.assign(this, { tours, rayon, long }); }
  getPoint(t, v = new THREE.Vector3()) {
    const a = t * this.tours * Math.PI * 2, r = this.rayon * (0.55 + 0.45 * t);
    return v.set(Math.cos(a) * r, Math.sin(a) * r, t * this.long);
  }
}

export function creerCopeaux(scene) {
  const mat = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.28, color: 0xffffff, side: THREE.DoubleSide });
  const geo = new THREE.TubeGeometry(new Helice(3.5, 0.0034, 0.017), 30, 0.0007, 3);
  const inst = new THREE.InstancedMesh(geo, mat, MAX);
  inst.castShadow = true; inst.frustumCulled = false; inst.count = 0;
  const teintes = [0x3f5f8f, 0x51739c, 0x7288a0, 0x6a5a80, 0xa9936a, 0x8d9ba6].map((c) => new THREE.Color(c));
  const ruban = new THREE.Mesh(new THREE.TubeGeometry(new Helice(6, 0.0042, 0.034), 90, 0.0008, 4), mat.clone());
  ruban.material.color.set(0x5b7ba6); ruban.visible = false; ruban.castShadow = true;
  scene.add(inst, ruban);

  const c = Array.from({ length: MAX }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(),
    w: new THREE.Vector3(), s: 1, vif: false }));
  const m = new THREE.Matrix4(), dq = new THREE.Quaternion(), e = new THREE.Vector3(), ax = new THREE.Vector3();
  let suiv = 0, reserve = 0, vivants = 0, pousse = 0, sol = () => 0.8;
  const al = (a, b) => a + Math.random() * (b - a);

  function lacher(p) {
    const k = c[suiv];
    k.p.copy(p); k.p.y += 0.006; k.p.z += 0.004;
    k.v.set(al(-0.12, 0.3), al(0.1, 0.55), al(0.05, 0.42));
    k.w.set(al(-14, 14), al(-14, 14), al(-14, 14));
    k.q.setFromEuler(new THREE.Euler(al(0, 6), al(0, 6), al(0, 6)));
    k.s = al(0.7, 1.35); k.vif = true;
    inst.setColorAt(suiv, teintes[(Math.random() * teintes.length) | 0]);
    inst.instanceColor.needsUpdate = true;
    suiv = (suiv + 1) % MAX; inst.count = Math.max(inst.count, suiv, inst.count === MAX ? MAX : 0);
    if (suiv === 0) inst.count = MAX;
  }

  return {
    get nombre() { return inst.count; },
    get actifs() { return vivants; },
    surSol(f) { sol = f; },
    /** vol : matière enlevée (mm³) pendant dt ; p : pointe de l'outil. */
    pas(dt, vol, p) {
      const coupe = vol > 0.5;
      reserve = Math.min(reserve + vol / 900, 5);
      pousse = coupe ? pousse + dt * 2.2 : 0;
      if (reserve >= 1 || pousse > 1) {
        const n = Math.max(1, Math.min(3, Math.floor(reserve)));
        for (let i = 0; i < n; i++) lacher(p);
        reserve = Math.max(0, reserve - n); if (pousse > 1) pousse = 0.15;
      }
      ruban.visible = coupe;
      if (coupe) {
        ruban.position.copy(p); ruban.position.y += 0.003;
        ruban.rotation.set(-0.75, 0.55, ruban.rotation.z - dt * 22);
        ruban.scale.set(1, 1, 0.25 + pousse);
      }
      vivants = 0;
      const d = Math.min(dt, 0.05);
      for (let i = 0; i < inst.count; i++) {
        const k = c[i];
        if (!k.vif) continue;
        vivants++;
        k.v.y -= G * d; k.p.addScaledVector(k.v, d);
        const w = k.w.length();
        if (w > 0.01) k.q.premultiply(dq.setFromAxisAngle(ax.copy(k.w).divideScalar(w), w * d));
        const y = sol(k.p.x, k.p.z) + 0.004;
        if (k.p.y < y) {
          k.p.y = y;
          if (k.v.y > -0.5) k.vif = false;
          k.v.y *= -0.25; k.v.x *= 0.5; k.v.z *= 0.5; k.w.multiplyScalar(0.4);
        }
        inst.setMatrixAt(i, m.compose(k.p, k.q, e.setScalar(k.s)));
      }
      if (vivants) inst.instanceMatrix.needsUpdate = true;
    },
    vider() { inst.count = 0; suiv = 0; ruban.visible = false; reserve = 0; for (const k of c) k.vif = false; },
    dispose() { geo.dispose(); mat.dispose(); inst.dispose(); ruban.geometry.dispose(); ruban.material.dispose(); },
  };
}
