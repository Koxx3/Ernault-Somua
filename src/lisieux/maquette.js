/* Maquette du site : relief IGN, photo drapée, bâtiments BD TOPO à leur hauteur. 1 unité = 1 mètre, est = +X, sud = +Z. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EPOCHS, FACTORY } from './donnees.js';
import { contourOf } from './temps.js';

const BAYS = 4;                                   // nefs parallèles visibles sur les photos de 1984 et 2005
const AXIS = [0.7715, -0.6362];                   // direction du long côté, en pixels du cadre
const color = (n) => new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(n).trim());

export function mountModel(stage, site, epoch) {
  const { w: W, h: H, m: M, relief } = site, base = Math.min(...relief.z);
  const X = (px) => (px - W / 2) * M, Z = (py) => (py - H / 2) * M;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = color('--fond-3');
  const cam = new THREE.PerspectiveCamera(32, 1, 5, 3000);
  const target = new THREE.Vector3(X(1010), 4, Z(610));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(-160, 220, 190);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9fb0a8, 1.9), sun);

  /* terrain */
  const { nx, ny, z } = relief;
  const ground = new THREE.PlaneGeometry(W * M, H * M, nx - 1, ny - 1).rotateX(-Math.PI / 2);
  for (let k = 0; k < z.length; k++) ground.attributes.position.setY(k, z[k] - base);
  ground.computeVertexNormals();
  const photo = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  scene.add(new THREE.Mesh(ground, photo));
  /* tranche du socle, comme une maquette découpée */
  const edge = [];
  for (let i = 0; i < nx; i++) edge.push([i, 0]);
  for (let j = 1; j < ny; j++) edge.push([nx - 1, j]);
  for (let i = nx - 2; i >= 0; i--) edge.push([i, ny - 1]);
  for (let j = ny - 2; j >= 0; j--) edge.push([0, j]);
  const wall = [], P = (e) => [X(e[0] * W / (nx - 1)), z[e[1] * nx + e[0]] - base, Z(e[1] * H / (ny - 1))];
  for (let k = 0; k + 1 < edge.length; k++) quad(wall, P(edge[k]), P(edge[k + 1]), -10);
  scene.add(new THREE.Mesh(geom(wall), new THREE.MeshLambertMaterial({ color: color('--b2'), side: THREE.DoubleSide })));

  const uv = (p) => [(p[0] / M + W / 2) / W, 1 - (p[2] / M + H / 2) / H];
  function quad(out, a, b, y) { out.push(a, b, [b[0], y, b[2]], a, [b[0], y, b[2]], [a[0], y, a[2]]); }
  function geom(v, withUv) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
    if (withUv) g.setAttribute('uv', new THREE.Float32BufferAttribute(v.flatMap(uv), 2));
    g.computeVertexNormals(); return g;
  }
  const cap = (out, ring) => THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(p[0], p[2])), [])
    .forEach((t) => t.forEach((k) => out.push(ring[k])));

  /* bâtiments d'aujourd'hui, usine exceptée */
  const walls = [], roofs = [];
  for (const b of site.bat) {
    if (b.id === FACTORY || b.sol == null) continue;
    const top = b.sol - base + b.h, ring = b.c.map(([x, y]) => [X(x), top, Z(y)]);
    ring.forEach((p, k) => quad(walls, p, ring[(k + 1) % ring.length], b.sol - base - 3));
    cap(roofs, ring);
  }
  const others = new THREE.Group();
  others.add(new THREE.Mesh(geom(walls), new THREE.MeshLambertMaterial({ color: color('--creme'), side: THREE.DoubleSide })),
    new THREE.Mesh(geom(roofs, true), photo));
  scene.add(others);

  /* usine : contour de l'époque, découpé en demi-nefs pour un toit à deux pentes par nef */
  const fac = site.bat.find((b) => b.id === FACTORY), red = new THREE.MeshLambertMaterial({ color: color('--minium'), side: THREE.DoubleSide });
  const ink = new THREE.LineBasicMaterial({ color: color('--minium') });
  const eave = fac.sol - base + fac.h, rise = fac.toit[1] - fac.toit[0], floor = fac.sol - base - 3;
  const across = ([x, y]) => -AXIS[1] * x + AXIS[0] * y;
  const today = fac.c.map(across), v0 = Math.min(...today), half = (Math.max(...today) - v0) / (BAYS * 2);
  const roofY = (p) => { const t = (across(p) - v0) / half; const f = ((t % 2) + 2) % 2; return eave + rise * (f < 1 ? f : 2 - f); };
  function clip(poly, lim, keepAbove) {
    const out = [], ok = (p) => (keepAbove ? across(p) >= lim - 1e-6 : across(p) <= lim + 1e-6);
    poly.forEach((a, k) => {
      const b = poly[(k + 1) % poly.length];
      if (ok(a)) out.push(a);
      if (ok(a) !== ok(b)) { const t = (lim - across(a)) / (across(b) - across(a)); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    });
    return out;
  }
  const cache = {};
  function factory(y) {
    if (cache[y]) return cache[y];
    const c = contourOf(site, y), roof = [], side = [], rim = [], g = new THREE.Group();
    const vs = c.map(across), lo = Math.floor((Math.min(...vs) - v0) / half), hi = Math.ceil((Math.max(...vs) - v0) / half);
    const up = (p) => [X(p[0]), roofY(p), Z(p[1])];
    for (let n = lo; n < hi; n++) {
      const strip = clip(clip(c, v0 + n * half, true), v0 + (n + 1) * half, false);
      if (strip.length > 2) cap(roof, strip.map(up));
    }
    c.forEach((a, k) => {
      const b = c[(k + 1) % c.length], va = across(a), vb = across(b), cuts = [0, 1];
      for (let n = lo; n <= hi; n++) { const t = (v0 + n * half - va) / (vb - va); if (t > 0 && t < 1) cuts.push(t); }
      cuts.sort((p, q) => p - q);
      for (let j = 0; j + 1 < cuts.length; j++) {
        const [p, q] = [cuts[j], cuts[j + 1]].map((t) => up([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
        quad(side, p, q, floor); rim.push(p, q);
      }
    });
    g.add(new THREE.Mesh(geom(roof, true), photo), new THREE.Mesh(geom(side), red),
      new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(rim.flat(), 3)), ink));
    scene.add(g); return (cache[y] = g);
  }

  /* rendu à la demande : rien ne tourne quand rien ne bouge */
  let visible = false, asked = false;
  const draw = () => { if (asked) return; asked = true; requestAnimationFrame(() => { asked = false; if (visible) renderer.render(scene, cam); }); };
  const loader = new THREE.TextureLoader(), maps = {};
  function set(i) {
    const y = EPOCHS[i].y;
    if (!maps[y]) {
      maps[y] = loader.load(`${import.meta.env.BASE_URL}lisieux/${y}.webp`, draw);
      maps[y].colorSpace = THREE.SRGBColorSpace; maps[y].anisotropy = renderer.capabilities.getMaxAnisotropy();
    }
    photo.map = maps[y]; photo.needsUpdate = true;
    factory(y); for (const k in cache) cache[k].visible = +k === y;
    others.visible = i === EPOCHS.length - 1; draw();
  }

  const ctl = new OrbitControls(cam, renderer.domElement);
  ctl.enableZoom = ctl.enablePan = false; ctl.minPolarAngle = .25; ctl.maxPolarAngle = 1.38;
  ctl.target.copy(target); renderer.domElement.style.touchAction = 'pan-y';
  ctl.addEventListener('change', draw);
  let dist = 520, turn = -.42, tilt = .98;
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
      if (k === 'plus') dist = Math.max(230, dist * .8); else if (k === 'moins') dist = Math.min(900, dist * 1.25);
      else turn += k === 'gauche' ? -.35 : .35;
      pose();
    },
  };
}
