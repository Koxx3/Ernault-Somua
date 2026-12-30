/* Studio photo commun aux scènes 3D : reflets d'un vrai atelier (HDR Poly Haven, CC0) complétés de boîtes à lumière,
   matériaux physiques choisis par nom, occlusion cuite par sommet, sol en béton usé.
     const st = await studio(renderer, scene);       reflets, tons, ombres
     finish(root);                                    matériaux du modèle glTF (ou de toute pièce, par nom)
     const l = lights(scene, new Vector3(0, 1, 0));   clé chaude, contre-jour, débouchage
     scene.add(floor(renderer, 3.2));                 disque de béton qui se fond dans le décor */
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const base = import.meta.env.BASE_URL;

export async function studio(renderer, scene, { intensity = 0.85, turn = 0.9 } = {}) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const room = new THREE.Scene();
  const box = (w, h, x, y, z, color, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  try {
    const hdr = await new HDRLoader().loadAsync(`${base}studio/atelier.hdr`);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 24), new THREE.MeshBasicMaterial({ map: hdr, side: THREE.BackSide, color: new THREE.Color(0.55, 0.55, 0.55) }));
    dome.rotation.y = turn;
    room.add(dome);
  } catch {
    room.background = new THREE.Color(0x1a2422);
  }
  box(9, 2.2, -2, 9, 3, 0xfff3df, 7);      // grande boîte au plafond
  box(1.1, 8, -10, 2.5, 5, 0xffffff, 6);   // bande verticale, donne le filet de lumière sur les arrondis
  box(1.1, 8, 10, 2, 1, 0xffd9ab, 5);
  box(10, 1.2, 2, 3, -10, 0xffb36b, 5);    // contre-jour chaud
  const pm = new THREE.PMREMGenerator(renderer);
  const target = pm.fromScene(room, 0.012);
  scene.environment = target.texture;
  scene.environmentIntensity = intensity;
  pm.dispose();
  room.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } });
  return { dispose: () => target.dispose() };
}

/* Bruit 3D dans le repère de l'objet : pas besoin d'UV, le grain suit la pièce quand elle bouge. */
const NOISE = /* glsl */`
varying vec3 vObj;
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
`;

function grain(mat, { scale, bump, stretch = [1, 1, 1], rough = 0.15, dirt = 0, ao }) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uGrain = { value: new THREE.Vector3(...stretch).multiplyScalar(scale) };
    s.uniforms.uBump = { value: bump };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vObj;${ao ? '\nattribute vec3 color;\nvarying float vAo;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvObj = position;${ao ? '\nvAo = color.r;' : ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uGrain; uniform float uBump;${ao ? '\nvarying float vAo;' : ''}\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float big = n3(vObj * 9.) * .6 + n3(vObj * 31.) * .4;
        ${ao ? 'float occ = clamp(vAo, 0., 1.);' : 'float occ = 1.;'}
        diffuseColor.rgb *= 1. - ${dirt.toFixed(3)} * smoothstep(.35, .95, big + (1. - occ) * .7);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (big - .5) * ${(rough * 2).toFixed(3)} + (1. - occ) * .18, .04, 1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float fade = clamp(1. - fwidth(vObj.x * uGrain.x) * .9 - fwidth(vObj.y * uGrain.y) * .9 - fwidth(vObj.z * uGrain.z) * .9, 0., 1.);
          vec3 q = vObj * uGrain; float e = .35;
          float c = n3(q); vec3 g = vec3(n3(q + vec3(e,0,0)), n3(q + vec3(0,e,0)), n3(q + vec3(0,0,e))) - c;
          normal = normalize(normal - mat3(viewMatrix) * g * uBump * fade); }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= occ;
        reflectedLight.indirectSpecular *= mix(occ * occ, 1., .15);
        reflectedLight.directDiffuse *= mix(1., occ, .45);
        reflectedLight.directSpecular *= mix(1., occ, .6);`);
  };
  mat.customProgramCacheKey = () => JSON.stringify([scale, bump, stretch, rough, dirt, !!ao]);
  return mat;
}

const P = (o) => new THREE.MeshPhysicalMaterial(o);
const RECIPES = {
  peinture: [() => P({ color: 0x587b66, roughness: 0.46, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.28 }), { scale: 420, bump: 0.16, rough: 0.1, dirt: 0.14 }],
  peinture_2: [() => P({ color: 0x40604f, roughness: 0.5, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.32 }), { scale: 420, bump: 0.16, rough: 0.1, dirt: 0.14 }],
  acier: [() => P({ color: 0xc3c6c6, roughness: 0.27, metalness: 1 }), { scale: 260, bump: 0.1, stretch: [0.25, 3, 3], rough: 0.14, dirt: 0.22 }],
  acier_brut: [() => P({ color: 0x9fa3a2, roughness: 0.42, metalness: 1 }), { scale: 300, bump: 0.2, stretch: [0.3, 3, 3], rough: 0.18, dirt: 0.35 }],
  fonte: [() => P({ color: 0x787d7b, roughness: 0.52, metalness: 0.9 }), { scale: 520, bump: 0.38, rough: 0.16, dirt: 0.35 }],
  noir: [() => P({ color: 0x121514, roughness: 0.38, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.2 }), { scale: 500, bump: 0.1, rough: 0.12 }],
  laiton: [() => P({ color: 0xc79a4b, roughness: 0.3, metalness: 1 }), { scale: 300, bump: 0.1, rough: 0.16, dirt: 0.3 }],
  rouge: [() => P({ color: 0xb42a16, roughness: 0.36, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.18 }), { scale: 420, bump: 0.1, rough: 0.1, dirt: 0.15 }],
  plaque: [() => P({ color: 0xe2c25a, roughness: 0.42, metalness: 0.1, clearcoat: 0.3 }), { scale: 500, bump: 0.05, rough: 0.12, dirt: 0.18 }],
};

/** Remplace les matériaux d'après leur nom ; ce qui n'a pas de recette garde le sien. Rend la liste créée. */
export function finish(root) {
  const made = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    const ao = !!o.geometry.attributes.color;
    const pick = (m) => {
      const name = m.name?.replace(/\.\d+$/, '');
      const r = RECIPES[name];
      if (!r) return m;
      const key = `${name}|${ao}`;
      if (!made.has(key)) {
        const mat = r[0]();
        mat.name = name;
        made.set(key, grain(mat, { ...r[1], ao }));
      }
      return made.get(key);
    };
    o.material = Array.isArray(o.material) ? o.material.map(pick) : pick(o.material);
  });
  return [...made.values()];
}

export function lights(scene, target = new THREE.Vector3(0, 1, 0), { shadow = 2048 } = {}) {
  const key = new THREE.SpotLight(0xffe8c9, 95, 0, 0.46, 0.9, 2);
  key.position.set(target.x - 2.3, target.y + 2.9, target.z + 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(shadow, shadow);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 9;
  key.shadow.radius = 5;
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 0.006;
  const rim = new THREE.SpotLight(0xffa25a, 70, 0, 0.6, 1, 2);
  rim.position.set(target.x + 2.6, target.y + 1.9, target.z - 2.9);
  const fill = new THREE.DirectionalLight(0xbfe3dc, 0.35);
  fill.position.set(target.x + 3, target.y + 1.2, target.z + 3);
  for (const l of [key, rim, fill]) { l.target.position.copy(target); scene.add(l, l.target); }
  return { key, rim, fill };
}

/** Disque de béton usé, plus sombre et transparent vers le bord, avec une ombre de contact sous la machine. */
export function floor(renderer, radius = 3.2, { contact = [2.2, 1.1] } = {}) {
  const load = new THREE.TextureLoader();
  const tex = (f, srgb) => {
    const t = load.load(`${base}studio/${f}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(radius * 0.8, radius * 0.8);
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const mat = new THREE.MeshStandardMaterial({ map: tex('sol-couleur', true), normalMap: tex('sol-relief'), roughnessMap: tex('sol-rugosite'), color: 0x6f7f7a, roughness: 0.8, metalness: 0, transparent: true });
  mat.normalScale.set(0.7, 0.7);
  mat.onBeforeCompile = (s) => {
    s.uniforms.uContact = { value: new THREE.Vector2(...contact) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP; uniform vec2 uContact;')
      .replace('#include <opaque_fragment>', `float d = length(vP) / ${radius.toFixed(2)};
        float c = length(vP / uContact);
        outgoingLight *= mix(.28, 1., smoothstep(.25, 1.15, c));
        diffuseColor.a *= 1. - smoothstep(.45, 1., d);
        #include <opaque_fragment>`);
  };
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 96).rotateX(-Math.PI / 2), mat);
  m.receiveShadow = true;
  return m;
}
