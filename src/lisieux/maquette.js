/* Maquette du site en lumière rasante. Sol, arbres et toits viennent du LiDAR HD de l'IGN, les emprises de la BD TOPO,
   les couleurs de la photo aérienne de l'époque. 1 unité = 1 mètre, est = +X, sud = +Z. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EPOCHS } from './donnees.js';
import { contourOf } from './temps.js';

const NX = 480, NY = 320;
const color = (n) => new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(n).trim());
/* Coupe du toit des nefs, relevée au lidar : distance en pixels depuis l'origine le long de ACROSS, altitude en mètres. */
const ACROSS = [0.6362, 0.7715];
const PROFILE = [[1020, 55], [1050, 55.6], [1072, 59.9], [1088, 57.7], [1104, 59.8], [1124, 56.4], [1134, 57.8], [1148, 55.6], [1200, 55.4]];

async function pixels(url) {
  const bmp = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
  return g.getImageData(0, 0, c.width, c.height).data;
}

export async function mountModel(stage, site, epoch) {
  const dir = `${import.meta.env.BASE_URL}lisieux/`;
  const [raw, blob] = await Promise.all([pixels(`${dir}sol.png`), fetch(`${dir}volumes.bin`).then((r) => r.arrayBuffer())]);
  const { w: W, h: H, m: M } = site, { base: BASE, groupes } = site.volumes, LOW = 5;
  const X = (px) => (px - W / 2) * M, Z = (py) => (py - H / 2) * M, Y = (alt) => alt - BASE - LOW;
  const small = stage.clientWidth < 700;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio)));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  stage.prepend(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = color('--fond-3');
  scene.fog = new THREE.Fog(scene.background, 560, 1050);
  const cam = new THREE.PerspectiveCamera(32, 1, 5, 2500);
  const target = new THREE.Vector3(X(1010), 6, Z(600));

  /* soleil bas du matin, au sud-est comme sur la photo de 2026, et ciel froid dans les ombres */
  const sun = new THREE.DirectionalLight(0xffe2bd, 4.4); sun.position.set(330, 235, 250);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.radius = 3.5;
  Object.assign(sun.shadow.camera, { left: -440, right: 440, top: 330, bottom: -330, near: 20, far: 1100 });
  sun.shadow.bias = -0.002; sun.shadow.normalBias = 1.6;
  scene.add(sun, new THREE.HemisphereLight(0xccd8e2, 0x66664f, 1.8));

  /* sol nu, et sol avec les arbres d'aujourd'hui */
  const photo = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  const surface = (withTrees) => {
    const g = new THREE.PlaneGeometry(W * M, H * M, NX - 1, NY - 1).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let k = 0; k < NX * NY; k++) p.setY(k, (raw[k * 4] * 256 + raw[k * 4 + 1]) / 100 - LOW + (withTrees ? raw[k * 4 + 2] * .15 : 0));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, photo); mesh.castShadow = mesh.receiveShadow = true; return mesh;
  };
  const bare = surface(false), wooded = surface(true); scene.add(bare, wooded);

  /* tranche du socle */
  const quad = (out, a, b, y) => out.push(a, b, [b[0], y, b[2]], a, [b[0], y, b[2]], [a[0], y, a[2]]);
  const uvOf = (x, z) => [(x / M + W / 2) / W, 1 - (z / M + H / 2) / H];
  const finish = (g) => {
    const p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let k = 0; k < p.count; k++) uv.set(uvOf(p.getX(k), p.getZ(k)), k * 2);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  };
  const geom = (v) => finish(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)));
  const edge = [], pt = (i, j) => { const p = bare.geometry.attributes.position, k = j * NX + i; return [p.getX(k), p.getY(k), p.getZ(k)]; };
  const S = 4;
  for (let i = 0; i < NX - 1; i += S) { const n = Math.min(NX - 1, i + S); quad(edge, pt(i, 0), pt(n, 0), -14); quad(edge, pt(i, NY - 1), pt(n, NY - 1), -14); }
  for (let j = 0; j < NY - 1; j += S) { const n = Math.min(NY - 1, j + S); quad(edge, pt(0, j), pt(0, n), -14); quad(edge, pt(NX - 1, j), pt(NX - 1, n), -14); }
  scene.add(new THREE.Mesh(geom(edge), new THREE.MeshStandardMaterial({ color: color('--trait'), roughness: 1, side: THREE.DoubleSide })));

  /* bâtiments d'aujourd'hui */
  const plaster = new THREE.MeshStandardMaterial({ color: 0xcfc3ab, roughness: .95, side: THREE.DoubleSide });
  const roofing = new THREE.MeshStandardMaterial({ roughness: .72, metalness: .04, side: THREE.DoubleSide });
  const shed = new THREE.MeshStandardMaterial({ color: 0xb9b3a6, roughness: .9, side: THREE.DoubleSide });
  const band = new THREE.MeshStandardMaterial({ color: color('--minium'), emissive: color('--minium'), emissiveIntensity: .25, roughness: .7, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, side: THREE.DoubleSide });
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  const group = (k) => {
    const [a, n, b, c] = groupes[k], q = new Uint16Array(blob, a, n * 3), p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = X(q[i * 3] / 30); p[i * 3 + 1] = q[i * 3 + 2] / 100 - LOW; p[i * 3 + 2] = Z(q[i * 3 + 1] / 30); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(blob, b, c), 1));
    return finish(k.endsWith('mur') ? g.toNonIndexed() : g);
  };
  const town = new THREE.Group(); town.add(mesh(group('toit'), roofing), mesh(group('mur'), plaster)); scene.add(town);

  /* bandeau minium au sommet des murs : c'est lui qui désigne l'usine */
  const ribbon = (segs) => mesh(geom(segs.flatMap(([a, b]) => { const o = []; quad(o, [a[0], a[1] + .25, a[2]], [b[0], b[1] + .25, b[2]], 0); return o.map((p, i) => (i === 2 || i === 4 ? [p[0], b[1] - 1.5, p[2]] : i === 5 ? [p[0], a[1] - 1.5, p[2]] : p)); })), band);
  const now = new THREE.Group(), wallG = group('usine_mur'), wp = wallG.attributes.position, segs = [];
  for (let k = 0; k < wp.count / 2; k += 3) segs.push([[wp.getX(k), wp.getY(k), wp.getZ(k)], [wp.getX(k + 1), wp.getY(k + 1), wp.getZ(k + 1)]]);
  now.add(mesh(group('usine_toit'), roofing), mesh(wallG, shed), ribbon(segs)); scene.add(now);

  /* 1947 et 1972 : contour relevé sur la photo, coupe du toit d'aujourd'hui */
  const across = ([x, y]) => ACROSS[0] * x + ACROSS[1] * y;
  const roofAt = (v) => { let k = 0; while (k < PROFILE.length - 2 && v > PROFILE[k + 1][0]) k++; const [a, b] = [PROFILE[k], PROFILE[k + 1]]; const t = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return Y(a[1] + (b[1] - a[1]) * t); };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  function clip(poly, lim, above) {
    const out = [], ok = (p) => (above ? across(p) >= lim - 1e-6 : across(p) <= lim + 1e-6);
    poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) out.push(lerp(a, b, (lim - across(a)) / (across(b) - across(a)))); });
    return out;
  }
  function past(y) {
    const c = contourOf(site, y), roof = [], side = [], rim = [], up = (p) => [X(p[0]), roofAt(across(p)), Z(p[1])];
    const lims = [-1e5, ...PROFILE.slice(1, -1).map((p) => p[0]), 1e5];
    for (let n = 0; n + 1 < lims.length; n++) {
      const s = clip(clip(c, lims[n], true), lims[n + 1], false); if (s.length < 3) continue;
      THREE.ShapeUtils.triangulateShape(s.map((p) => new THREE.Vector2(...p)), []).forEach((t) => t.forEach((k) => roof.push(up(s[k]))));
    }
    c.forEach((a, k) => {
      const b = c[(k + 1) % c.length], va = across(a), vb = across(b);
      const cuts = [0, 1, ...lims.map((l) => (l - va) / (vb - va)).filter((t) => t > 0 && t < 1)].sort((p, q) => p - q);
      for (let j = 0; j + 1 < cuts.length; j++) { const p = up(lerp(a, b, cuts[j])), q = up(lerp(a, b, cuts[j + 1])); quad(side, p, q, Y(47)); rim.push([p, q]); }
    });
    const g = new THREE.Group(); g.add(mesh(geom(roof), roofing), mesh(geom(side), shed), ribbon(rim)); scene.add(g); return g;
  }
  const old = {};

  /* rendu à la demande : rien ne tourne quand rien ne bouge */
  let visible = false, asked = false;
  const draw = () => { if (asked) return; asked = true; requestAnimationFrame(() => { asked = false; if (visible) renderer.render(scene, cam); }); };
  const loader = new THREE.TextureLoader(), maps = {};
  function set(i) {
    const y = EPOCHS[i].y, last = i === EPOCHS.length - 1;
    if (!maps[y]) { maps[y] = loader.load(`${dir}${y}.webp`, draw); maps[y].colorSpace = THREE.SRGBColorSpace; maps[y].anisotropy = renderer.capabilities.getMaxAnisotropy(); }
    for (const m of [photo, roofing]) { m.map = maps[y]; m.needsUpdate = true; }
    if (i < 2) old[y] ||= past(y);
    for (const k in old) old[k].visible = +k === y;
    now.visible = i > 1; town.visible = wooded.visible = last; bare.visible = !last;
    renderer.shadowMap.needsUpdate = true; draw();
  }

  const ctl = new OrbitControls(cam, renderer.domElement);
  ctl.enableZoom = ctl.enablePan = false; ctl.minPolarAngle = .25; ctl.maxPolarAngle = 1.36;
  ctl.target.copy(target); renderer.domElement.style.touchAction = 'pan-y';
  ctl.addEventListener('change', draw);
  const START = [small ? 430 : 410, -.5, 1.0];
  let [dist, turn, tilt] = START;
  const pose = () => { cam.position.setFromSphericalCoords(dist, tilt, turn).add(target); ctl.update(); draw(); };
  const read = () => { const s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(target)); turn = s.theta; tilt = s.phi; };
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w) return;
    renderer.setSize(w, h); cam.aspect = w / h; cam.fov = w < 700 ? 40 : 32;
    if (w > 900) cam.setViewOffset(w, h, -190, 0, w, h); else cam.clearViewOffset();   // la légende couvre la gauche
    cam.updateProjectionMatrix(); draw();
  }
  size(); pose(); set(epoch); new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) draw(); }, { rootMargin: '100px' }).observe(stage);
  return {
    set,
    act(k) {
      read();
      if (k === 'debut') [dist, turn, tilt] = START;
      else if (k === 'plus') dist = Math.max(190, dist * .8); else if (k === 'moins') dist = Math.min(760, dist * 1.25);
      else turn += k === 'gauche' ? -.35 : .35;
      pose();
    },
  };
}
