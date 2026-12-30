/* L'huile : bain et barbotage dans la boîte du socle, pompe, rampe et filets dans la poupée (notice, p. 11 et 12).
   Repère du modèle : millimètres du schéma, axe de broche à 0, convertis en mètres. */
import * as THREE from 'three';

const X = (x) => (x - 430) / 1000, Y = (y) => (y + 538) / 1000, Z = (z) => z / 1000;
const AMBER = 0xb8620c, DEEP = 0x9a4204;
const BATHS = {
  box: { x: [346, 580], z: [-84, 131], y: -468, floor: -514, nx: 36, nz: 22 },
  head: { x: [303, 602], z: [-150, -1], y: -272, floor: -300, nx: 36, nz: 13 },
};
const DROPS = 260;

export function oil(scene, node, kin) {
  const group = new THREE.Group();
  scene.add(group);
  const top = new THREE.MeshPhysicalMaterial({ color: AMBER, roughness: 0.09, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.03, transparent: true, opacity: 0.84, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.5, specularIntensity: 0.32, emissive: DEEP, emissiveIntensity: 0.16 });
  const cut = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.16, clearcoat: 0.5, clearcoatRoughness: 0.05, envMapIntensity: 0.4, transparent: true, opacity: 0.74, depthWrite: false, side: THREE.DoubleSide, emissive: DEEP, emissiveIntensity: 0.3 });
  const bead = new THREE.MeshPhysicalMaterial({ color: 0xd9820f, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.88, emissive: DEEP, emissiveIntensity: 0.25 });

  /* Bain : surface qui ondule, coupe avant plus sombre vers le fond, ménisque. */
  const baths = Object.values(BATHS).map((b) => {
    const [x0, x1] = b.x.map(X), [z0, z1] = b.z.map(Z), y0 = Y(b.y), nx = b.nx, nz = b.nz;
    const s = new THREE.BufferGeometry(), p = new Float32Array((nx + 1) * (nz + 1) * 3), n = new Float32Array(p.length), idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const k = (j * (nx + 1) + i) * 3;
      p[k] = x0 + ((x1 - x0) * i) / nx; p[k + 1] = y0; p[k + 2] = z0 + ((z1 - z0) * j) / nz; n[k + 1] = 1;
      if (i < nx && j < nz) { const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    }
    s.setIndex(idx); s.setAttribute('position', new THREE.BufferAttribute(p, 3)); s.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    const f = new THREE.PlaneGeometry(x1 - x0, 1, nx, 4), fp = f.attributes.position, col = new Float32Array(fp.count * 3), hi = new THREE.Color(0xd9780f), lo = new THREE.Color(0x4a1c02), c = new THREE.Color();
    for (let k = 0; k < fp.count; k++) { const v = fp.getY(k) + 0.5; c.lerpColors(lo, hi, v * v); col.set([c.r, c.g, c.b], k * 3); fp.setXYZ(k, fp.getX(k) + (x0 + x1) / 2, Y(b.floor) + v * (y0 - Y(b.floor)), z1); }
    f.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.0021, 0.0021, x1 - x0, 10, 1).rotateZ(Math.PI / 2), bead);
    lip.position.set((x0 + x1) / 2, y0 + 0.0008, z1 - 0.0006);
    const surface = new THREE.Mesh(s, top), front = new THREE.Mesh(f, cut);
    surface.receiveShadow = true;
    surface.renderOrder = 1; front.renderOrder = 2;
    group.add(surface, front, lip);
    return { ...b, x0, x1, z0, z1, y0, p, n, geo: s, front: fp, rings: [], stir: 0 };
  });
  const [box, head] = baths;

  /* Filets qui tombent de la rampe sur les roues de la poupée. */
  const threads = [[321, 38, 0.8], [384, 50, 0.6], [460, 84, 1], [574, 120, 0.9]].map(([x, y, k], i) => {
    const y1 = Y(126), y2 = Y(y), g = new THREE.CylinderGeometry(1, 1, y1 - y2, 9, 26, true);
    const m = new THREE.Mesh(g, bead);
    m.position.set(X(x), (y1 + y2) / 2, 0);
    group.add(m);
    return { m, base: g.attributes.position.array.slice(), k, i, h: y1 - y2 };
  });

  /* Gouttes. */
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), bead, DROPS);
  drops.frustumCulled = false;
  drops.castShadow = true;
  group.add(drops);
  const live = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ORG = new THREE.Vector3();
  const spawn = (x, y, z, vx, vy, vz, r, bath) => { if (live.length < DROPS) live.push({ x, y, z, vx, vy, vz, r, bath, t: 0 }); };
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* Roues qui trempent ou ruissellent : axe, rayon, largeur, arbre. */
  const wheel = (n, dx, r, shaft, dir) => ({ n, dx: dx / 1000, r: r / 1000, shaft, dir });
  const dip = [wheel('bal_entree', 0, 28.4, 'I', 1), wheel('bal_entree', 26, 20.5, 'I', 1), wheel('inter', X(541) * 1000, 38, 'M', -1), wheel('inter', X(459) * 1000, 30, 'M', -1)];
  const drip = [wheel('harnais', X(321) * 1000, 104, 'E'), wheel('broche', X(460) * 1000, 85, 'F'), wheel('bal_harnais', 0, 59, 'E'), wheel('broche', X(574) * 1000, 121, 'F')];

  let clock = 0, wet = 0, flow = 0, debt = 0, dripDebt = 0, shown = true;

  /** s : marche (0 à 1) ; pulley : vitesse de la poulie rapportée à sa plus grande valeur. Rend vrai tant que l'huile bouge. */
  function step(dt, s, pulley, calm) {
    if (!shown) return false;
    clock += dt;
    const drive = calm ? 0 : s * (0.35 + 0.65 * pulley);
    wet = calm ? 0 : Math.max(s, wet - dt * 0.13);
    const want = calm ? 0.7 * s : drive;
    flow += (want - flow) * Math.min(1, dt * (want > flow ? 1.6 : 0.9));
    if (calm) flow = want;

    /* Barbotage : les dents basses remontent l'huile et la projettent vers le haut. */
    debt += dt * drive * 95;
    for (; debt > 1; debt--) {
      const w = dip[Math.random() < 0.5 ? 0 : Math.random() < 0.5 ? 1 : Math.random() < 0.65 ? 2 : 3], o = node[w.n];
      const side = w.dir, a = rnd(0.35, 1.25) * side, v = rnd(0.35, 0.95) * (0.45 + 0.75 * drive);
      const y = o.position.y - w.r * Math.cos(a), z = o.position.z + w.r * Math.sin(a);
      if (y < box.y0) { box.rings.push({ x: o.position.x + w.dx, z, t: 0, k: 0.5 }); continue; }
      spawn(o.position.x + w.dx + rnd(-0.008, 0.008), y, z, rnd(-0.1, 0.1), v * Math.sin(Math.abs(a)) + 0.2, v * Math.cos(a) * side * 0.55 + rnd(-0.05, 0.05), rnd(0.0009, 0.0029), box);
    }
    /* Ruissellement : la poupée s'égoutte, encore un moment après l'arrêt. */
    dripDebt += dt * (flow * 16 + (wet > 0.02 ? wet * 5 : 0));
    if (calm) dripDebt = 0;
    for (; dripDebt > 1; dripDebt--) {
      const low = Math.random() < 0.3, w = low ? dip[Math.random() < 0.5 ? 0 : 2] : drip[(Math.random() * 4) | 0], o = node[w.n], a = rnd(-0.16, 0.16);
      const y = o.position.y - w.r * Math.cos(a);
      if (!low || y > box.y0 + 0.002) spawn(o.position.x + w.dx + rnd(-0.008, 0.008), y, o.position.z + w.r * Math.sin(a), 0, 0, 0, rnd(0.0016, 0.003), low ? box : head);
    }
    let n = 0;
    for (let i = live.length - 1; i >= 0; i--) {
      const d = live[i];
      d.t += dt; d.vy -= 2.6 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      const b = d.bath;
      if (d.z < b.z0 + 0.003 || d.z > b.z1 + 0.012) { d.vz = 0; d.z = Math.min(d.z, b.z1 + 0.012); d.vx = 0; }
      if (d.x < b.x0 || d.x > b.x1) { d.x = Math.min(b.x1, Math.max(b.x0, d.x)); d.vx = 0; }
      if (d.y <= b.y0 && d.t > 0.02) { if (b.rings.length < 14) b.rings.push({ x: d.x, z: d.z, t: 0, k: d.r * 420 }); live.splice(i, 1); }
    }
    for (const d of live) {
      const v = Math.hypot(d.vx, d.vy, d.vz), k = 1 + Math.min(2.2, v * 2.1), g = Math.min(1, d.t * 9 + 0.3);
      Q.setFromUnitVectors(UP, v > 0.01 ? V.set(d.vx / v, d.vy / v, d.vz / v) : UP);
      M.compose(ORG.set(d.x, d.y, d.z), Q, S.set((d.r * g) / Math.sqrt(k), d.r * g * k, (d.r * g) / Math.sqrt(k)));
      drops.setMatrixAt(n++, M);
    }
    drops.count = n;
    drops.instanceMatrix.needsUpdate = true;

    for (const b of baths) {
      const goal = b === box ? drive : flow * 0.25;
      b.stir += (goal - b.stir) * Math.min(1, dt * (goal > b.stir ? 3 : 0.7));
      for (const r of b.rings) r.t += dt;
      b.rings = b.rings.filter((r) => r.t < 1.1).slice(-14);
      const amp = 0.0016 * b.stir, w = b.nx + 1;
      const h = (x, z) => {
        let y = amp * (Math.sin(x * 61 + clock * 5.1) * 0.5 + Math.sin(z * 83 - clock * 6.3 + x * 24) * 0.5 + Math.sin((x + z) * 137 + clock * 8.7) * 0.28);
        for (const r of b.rings) { const q = Math.hypot(x - r.x, z - r.z), e = q - r.t * 0.11; if (Math.abs(e) < 0.02) y += 0.0011 * r.k * (1 - r.t / 1.1) * Math.cos(e * 420) * Math.exp(-e * e * 9000); }
        return y;
      };
      for (let k = 0; k < b.p.length; k += 3) b.p[k + 1] = b.y0 + h(b.p[k], b.p[k + 2]);
      const dx = (2 * (b.x1 - b.x0)) / b.nx, dz = (2 * (b.z1 - b.z0)) / b.nz;
      for (let j = 0; j <= b.nz; j++) for (let i = 0; i < w; i++) {
        const at = (q, l) => b.p[(Math.min(b.nz, Math.max(0, l)) * w + Math.min(b.nx, Math.max(0, q))) * 3 + 1], k = (j * w + i) * 3;
        const a = -(at(i + 1, j) - at(i - 1, j)) / dx, c = -(at(i, j + 1) - at(i, j - 1)) / dz, l = Math.hypot(a, 1, c);
        b.n[k] = (0.55 * a) / l; b.n[k + 1] = 1 / l; b.n[k + 2] = (0.55 * c) / l;
      }
      b.geo.attributes.position.needsUpdate = b.geo.attributes.normal.needsUpdate = true;
      for (let i = 0; i < w; i++) b.front.setY(i, b.p[(b.nz * w + i) * 3 + 1]);
      b.front.needsUpdate = true;
    }

    for (const t of threads) {
      const a = t.m.geometry.attributes.position, r0 = 0.0016 * t.k * Math.sqrt(flow);
      t.m.visible = r0 > 0.0003;
      if (!t.m.visible) continue;
      for (let k = 0; k < a.count; k++) {
        const y = t.base[k * 3 + 1], d = 0.5 - y / t.h;
        const r = r0 * (1.25 - 0.45 * d + 0.22 * Math.sin(y * 260 + clock * 21 + t.i) + (d > 0.93 ? 1.1 : 0)), sway = 0.0009 * d * Math.sin(clock * 3.1 + t.i * 2);
        a.setXYZ(k, t.base[k * 3] * r + sway, y, t.base[k * 3 + 2] * r);
      }
      a.needsUpdate = true;
      t.m.geometry.computeVertexNormals();
    }
    return !calm && (drive > 0 || wet > 0.02 || live.length > 0 || box.stir > 0.03 || flow > 0.03);
  }
  return { group, step, show(v) { shown = v; group.visible = v; if (!v) { live.length = 0; } }, get wet() { return shown ? wet : 0; } };
}
