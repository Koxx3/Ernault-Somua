import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector2, Vector3, Box3, Raycaster, Quaternion, Color, BufferGeometry,
  CircleGeometry, LatheGeometry, MeshStandardMaterial, MeshBasicMaterial, Shape, ShapeGeometry, DoubleSide, TextureLoader, RepeatWrapping,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { studio, finish, lights, floor } from '../studio.js'
import { MACHINES } from './donnees.js'
import { secours } from './secours.js'
import { relever, demonter, avance, tournerPignons, Vedette } from './eclate.js'

const RAD = Math.PI / 180
const AXE = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) }
const borne = (v, a, b) => Math.min(b, Math.max(a, v))

// Ressort amorti sans dépassement : départ et arrivée en douceur, cible modifiable en route.
class Ressort {
  constructor(v = 0, duree = 0.45) { this.v = this.cible = v; this.d = duree; this.vit = 0 }
  poser(v) { this.v = this.cible = v; this.vit = 0 }
  pas(dt) {
    const w = 2 / this.d, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
    const ec = this.v - this.cible, tmp = (this.vit + w * ec) * dt
    this.vit = (this.vit - w * tmp) * e
    this.v = this.cible + (ec + tmp) * e
    const calme = Math.abs(this.v - this.cible) < 2e-4 && Math.abs(this.vit) < 1e-3
    if (calme) this.poser(this.cible)
    return !calme
  }
}

// Démontage : allure constante, en étapes par seconde ; chaque pièce a sa propre douceur.
class Marche {
  constructor() { this.v = this.cible = 0; this.allure = 0.4 }
  poser(v) { this.v = this.cible = v }
  pas(dt) {
    const e = this.cible - this.v
    if (!e) return false
    this.v = Math.abs(e) <= this.allure * dt ? this.cible : this.v + Math.sign(e) * this.allure * dt
    return true
  }
}

function silhouette(couleur) {
  // Ouvrier en blouse, 1,75 m, découpé dans une plaque plate. Demi-contour puis miroir.
  const g = new Group()
  const m = new MeshBasicMaterial({ color: couleur, side: DoubleSide, toneMapped: false })
  const corps = new Shape()
  const d = [[0, 1.5], [0.045, 1.5], [0.055, 1.455], [0.16, 1.425], [0.215, 1.37], [0.235, 1.22], [0.25, 1.02], [0.255, 0.84],
    [0.245, 0.775], [0.215, 0.77], [0.2, 0.83], [0.196, 1.0], [0.178, 1.2], [0.166, 1.2], [0.165, 1.0], [0.19, 0.62],
    [0.15, 0.6], [0.135, 0.3], [0.125, 0.06], [0.15, 0.025], [0.15, 0], [0.035, 0], [0.035, 0.06], [0.03, 0.35], [0.012, 0.6], [0, 0.6]]
  corps.moveTo(...d[0])
  for (const p of d.slice(1)) corps.lineTo(...p)
  for (const [x, y] of d.slice(1, -1).reverse()) corps.lineTo(-x, y)
  const tete = new Shape(); tete.absellipse(0, 1.63, 0.083, 0.12, 0, Math.PI * 2)
  g.add(new Mesh(new ShapeGeometry([corps, tete], 32), m))
  return g
}

// Le nœud « leviers » réunit toutes les commandes. On en détache celles qui entourent son origine
// (le moyeu et ses leviers en V) pour les faire pivoter seules autour de Z.
function detacher(noeud, rayon) {
  const pivots = []
  noeud.updateMatrixWorld(true)
  const inverse = noeud.matrixWorld.clone().invert()
  const mailles = []
  noeud.traverse((o) => o.isMesh && mailles.push(o))
  const p = new Vector3()
  for (const o of mailles) {
    const g = o.geometry.index ? o.geometry : null
    if (!g) continue
    const locale = inverse.clone().multiply(o.matrixWorld), pos = g.attributes.position, ix = g.index.array
    const dedans = [], dehors = []
    for (let i = 0; i < ix.length; i += 3) {
      p.set(0, 0, 0)
      for (let k = 0; k < 3; k++) { p.x += pos.getX(ix[i + k]); p.y += pos.getY(ix[i + k]); p.z += pos.getZ(ix[i + k]) }
      p.multiplyScalar(1 / 3).applyMatrix4(locale)
      ;(Math.hypot(p.x, p.y) < rayon ? dedans : dehors).push(ix[i], ix[i + 1], ix[i + 2])
    }
    if (!dedans.length) continue
    const part = (liste) => { const n = new BufferGeometry(); for (const a in g.attributes) n.setAttribute(a, g.attributes[a]); n.setIndex(liste); return n }
    const pivot = new Group()
    const m = new Mesh(part(dedans), o.material)
    m.applyMatrix4(locale)
    m.castShadow = m.receiveShadow = true
    pivot.add(m); noeud.add(pivot); pivots.push(pivot)
    if (dehors.length) o.geometry = part(dehors); else o.removeFromParent()
  }
  return pivots
}

function arbre(teinte) {
  // Pièce tournée entre mandrin et contre-pointe, déjà ébauchée en trois diamètres.
  const p = [[0, -0.02], [0.05, -0.02], [0.05, 0.06], [0.066, 0.062], [0.066, 0.296], [0.0595, 0.299], [0.0595, 0.9], [0.05, 0.902],
    [0.05, 1], [0.046, 1.004], [0.005, 1.004], [0, 0.99]]
  const geo = new LatheGeometry(p.map(([r, x]) => new Vector2(r, x)), 96).rotateZ(-Math.PI / 2)
  const m = new Mesh(geo, new MeshStandardMaterial({ name: 'acier', color: teinte }))
  const g = new Group(); g.name = 'piece'; g.position.set(0, 1.1, 0); g.add(m)
  return g
}

// Anneaux du ruban peints sur le béton : un seul disque, la couleur vient du rayon, l'usure d'un bruit.
function anneaux(couleurs, contact) {
  const grand = 2.06
  const tex = (f) => {
    const t = new TextureLoader().load(`${import.meta.env.BASE_URL}studio/${f}.webp`)
    t.wrapS = t.wrapT = RepeatWrapping
    t.repeat.set(grand * 0.8, grand * 0.8)
    return t
  }
  const mat = new MeshStandardMaterial({ roughness: 0.92, metalness: 0, transparent: true, normalMap: tex('sol-relief'), roughnessMap: tex('sol-rugosite') })
  mat.normalScale.set(0.55, 0.55)
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTeintes = { value: couleurs.map((c) => new Color(c)) }
    sh.uniforms.uContact = { value: new Vector2(...contact) }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xz;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vP; uniform vec3 uTeintes[5]; uniform vec2 uContact;
        float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float n2(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
          return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float ray = length(vP), aa = fwidth(ray), u = (2.02 - ray) / .155, f = fract(u) * .155;
          float bande = smoothstep(0., aa, f) * (1. - smoothstep(.125 - aa, .125, f)) * step(0., u) * step(u, 5.);
          vec3 t = u < 1. ? uTeintes[0] : u < 2. ? uTeintes[1] : u < 3. ? uTeintes[2] : u < 4. ? uTeintes[3] : uTeintes[4];
          float gros = n2(vP * 3.1) * .55 + n2(vP * 9.7) * .3 + n2(vP * 27.) * .15;
          float fin = n2(vP * 95.) * .6 + n2(vP * vec2(210., 60.)) * .4;
          float usure = smoothstep(.2, .5, gros * .75 + fin * .3);
          diffuseColor.rgb = t * mix(.3, .5, gros);
          diffuseColor.a = bande * mix(.25, .93, usure); }`)
      .replace('#include <opaque_fragment>', `outgoingLight *= mix(.28, 1., smoothstep(.25, 1.15, length(vP / uContact)));
        #include <opaque_fragment>`)
  }
  const m = new Mesh(new CircleGeometry(grand, 96).rotateX(-Math.PI / 2), mat)
  m.position.y = 0.002
  m.receiveShadow = true
  m.renderOrder = 1
  return m
}

export async function creerScene({ toile, cadre, teintes, reduit, surPoints, surEtat, surTete, surPieces, surFilm }) {
  const rendu = new WebGLRenderer({ canvas: toile, antialias: true, alpha: true })
  rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 2))

  const scene = new Scene()
  const camera = new PerspectiveCamera(26, 1, 0.4, 24)
  await studio(rendu, scene)
  lights(scene, new Vector3(0.15, 1, 0))
  const contact = [1.75, 1.05]
  const sol = new Group()
  sol.add(floor(rendu, 3.6, { contact }), anneaux(teintes.bandes, contact))
  scene.add(sol)

  const personne = silhouette(teintes.creme)
  personne.visible = false
  scene.add(personne)

  const cam = { x: new Ressort(0), y: new Ressort(1), z: new Ressort(0), az: new Ressort(0.4, 0.5), el: new Ressort(0.2, 0.5), l: new Ressort(1.5), h: new Ressort(1), zoom: new Ressort(1, 0.25), dx: new Ressort(0), dy: new Ressort(0) }
  const eclat = new Marche()
  const cache = {}
  let machine = null, cle = null, actif = null, joue = !reduit, tGeste = 0, sale = true, visible = false, avant = 0, attente = 0
  let largeur = 1, hauteur = 1, avecPersonne = false, tete = { a: 0, b: 0 }
  const ray = new Raycaster()
  const v1 = new Vector3(), v2 = new Vector3(), q1 = new Quaternion()

  function preparer(racine, def, estSecours) {
    const m = { racine, def, estSecours, n: {}, r: {} }
    const cleNoeud = [...Object.keys(def.eclate), 'bati']
    racine.traverse((o) => {
      const nom = o.userData.name || o.name
      if (cleNoeud.includes(nom) && !m.n[nom]) m.n[nom] = { o, pos: o.position.clone(), quat: o.quaternion.clone() }
    })
    if (def.fichier.includes('tour') && !m.n.piece) {
      const o = arbre(teintes.acier)
      racine.add(o)
      m.n.piece = { o, pos: o.position.clone(), quat: o.quaternion.clone() }
    }
    finish(racine)
    racine.updateMatrixWorld(true)
    let dejaCoupe = false
    m.n.leviers?.o.traverse((o) => { if (o !== m.n.leviers.o && o.userData.eclate) dejaCoupe = true })
    if (m.n.leviers && !dejaCoupe) m.pivots = detacher(m.n.leviers.o, def.rayonLeviers)
    const objets = new Map(Object.entries(m.n).map(([k, n]) => [n.o, k]))
    m.boite = new Box3()
    for (const [k, n] of Object.entries(m.n)) {
      n.nom = k
      // Boîte propre au nœud, sans ses enfants nommés.
      const b = new Box3()
      const visite = (o) => {
        if (o !== n.o && objets.has(o)) return
        if (o.isMesh) { o.geometry.computeBoundingBox(); b.union(v1b(o)) }
        o.children.forEach(visite)
      }
      visite(n.o)
      n.centre = b.isEmpty() ? n.o.getWorldPosition(new Vector3()) : b.getCenter(new Vector3())
      m.boite.union(b)
    }
    Object.assign(m, relever(racine, m.n, def, teintes.creme))
    for (const k of Object.keys(m.n)) {
      m.r[k] = { glisse: new Ressort(0, 0.5), vitesse: new Ressort(0, 0.7), angle: 0, tete: new Ressort(0, 0.4) }
    }
    m.lev = new Ressort(0, 0.3)
    m.points = def.reperes.map((rep, i) => {
      const n = m.n[rep.noeud]
      if (!n) return null
      const ancre = n.centre.clone()
      if (rep.ancre) ancre.set(...rep.ancre)
      return { i, rep, n, ancre: n.o.worldToLocal(ancre), vu: false, x: 0, y: 0 }
    })
    return m
  }
  const v1b = (o) => o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)

  const chargeur = new GLTFLoader()
  async function charger(k) {
    if (cache[k]) return cache[k]
    const def = MACHINES[k]
    try {
      const gltf = await chargeur.loadAsync(import.meta.env.BASE_URL + def.fichier)
      return (cache[k] = preparer(gltf.scene, def, false))
    } catch { return preparer(secours(k), def, true) }
  }

  // Cadre d'ensemble : boîte de la machine (éclatée ou non), silhouette comprise.
  function viserEnsemble(doux = true, garder = false) {
    const { def } = machine
    // Cadrage exact : la distance qui fait tenir toutes les pièces, telles qu'elles seront à l'étape visée.
    const e = Math.min(1, eclat.cible), b = new Box3(), points = []
    const boites = machine.cubes.map(({ b: c, chaine }) => {
      const d = new Vector3()
      for (const p of chaine) d.addScaledVector(p.dir, avance(p, eclat.cible))
      return c.clone().translate(d)
    })
    if (avecPersonne) boites.push(new Box3(new Vector3(personne.position.x - 0.26, 0, -0.1), new Vector3(personne.position.x + 0.26, 1.75, 0.3)))
    boites.push(new Box3(new Vector3(machine.boite.min.x, 0, machine.boite.min.z), new Vector3(machine.boite.max.x, 0.01, machine.boite.max.z)))
    for (const c of boites) { b.union(c); for (let i = 0; i < 8; i++) points.push(new Vector3(i & 1 ? c.max.x : c.min.x, i & 2 ? c.max.y : c.min.y, i & 4 ? c.max.z : c.min.z)) }
    const c = b.getCenter(new Vector3()), el = (def.vue.el + 5 * e) * RAD, az = garder ? cam.az.cible : def.vue.az * RAD
    const tv = Math.tan((camera.fov * RAD) / 2), th = tv * camera.aspect
    const f = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
    const dr = new Vector3(Math.cos(az), 0, -Math.sin(az)), ht = new Vector3().crossVectors(f, dr)
    let d = 0, bas = 0, haut = 0
    const coins = points.map((p) => p.sub(c))
    for (const q of coins) d = Math.max(d, Math.abs(q.dot(dr)) / (th * (e ? 0.84 : 0.92)) + q.dot(f), Math.abs(q.dot(ht)) / (tv * (e ? 0.84 : 0.88)) + q.dot(f))
    for (const q of coins) { const y = q.dot(ht) / (tv * (d - q.dot(f))); bas = Math.min(bas, y); haut = Math.max(haut, y) }
    viser(c, { ...def.vue, el: def.vue.el + 5 * e, l: 0, h: (d - 0.2) * tv }, 0, (bas + haut) / 4 - 0.025, doux, garder)
  }
  function viser(p, vue, dx, dy, doux, garder = false) {
    let az = vue.az * RAD
    az += Math.round((cam.az.v - az) / (2 * Math.PI)) * 2 * Math.PI
    const c = { x: p.x, y: p.y, z: p.z, az, el: vue.el * RAD, l: vue.l, h: vue.h, zoom: 1, dx, dy }
    if (garder) { delete c.az; delete c.el; delete c.zoom }
    for (const k in c) { cam[k].cible = c[k]; if (!doux || reduit) cam[k].poser(c[k]) }
    sale = true
  }
  function viserActif(doux = true) {
    if (actif === null) return viserEnsemble(doux)
    const p = machine.points[actif]
    const c = p.rep.ancre ? new Vector3(...p.rep.ancre) : p.n.centre.clone()
    viser(c, p.rep.vue, 0, 0, doux)
  }

  function poser(dt) {
    let bouge = false
    const { def, n: noeuds, r } = machine
    if (joue && actif !== null) tGeste += dt
    const rep = actif === null ? null : def.reperes[actif]
    // À l'arrêt, le geste reste figé où il en est ; sans mouvement, on montre l'organe à mi-course.
    const g = rep?.geste ? rep.geste(reduit && !joue && tGeste === 0 ? 1.6 : tGeste) : {}
    for (const k in noeuds) {
      const s = r[k]
      s.glisse.cible = g.glisse?.[k] || 0
      s.vitesse.cible = joue ? g.tourne?.[k] || 0 : 0
      if (reduit && !joue) { s.glisse.poser(s.glisse.cible); s.vitesse.poser(0) }
      bouge = s.glisse.pas(dt) || bouge
      bouge = s.vitesse.pas(dt) || bouge
      if (s.vitesse.v) { s.angle += s.vitesse.v * dt; bouge = true }
    }
    suivreRegime(g.tourne?.broche || 0)
    const lev = g.leviers || 0
    if (Math.sign(lev) !== Math.sign(machine.lev.cible) && lev) signaler(true)
    machine.lev.cible = lev
    bouge = machine.lev.pas(dt) || bouge
    if (eclat.pas(dt)) { bouge = true; surFilm(eclat.v, eclat.v !== eclat.cible) }
    if (demonter(machine, eclat.v)) signaler(true)
    if (eclat.v > 0.05 && joue) { tournerPignons(machine, dt); bouge = bouge || machine.pignons.length > 0 }
    if (r.tete_a) { r.tete_a.tete.cible = tete.a * RAD; bouge = r.tete_a.tete.pas(dt) || bouge }
    if (r.tete_b) { r.tete_b.tete.cible = tete.b * RAD; bouge = r.tete_b.tete.pas(dt) || bouge }

    for (const k in noeuds) {
      const { o, pos, quat, piece } = noeuds[k], s = r[k]
      if (!piece) o.position.copy(pos)
      if (def.glisse[k]) o.position[def.glisse[k]] += s.glisse.v
      let angle = s.angle + s.tete.v
      const lie = def.lie[k]
      if (lie && r[lie[0]]) angle += r[lie[0]].glisse.v * lie[1]
      o.quaternion.copy(quat)
      if (angle && def.axes[k]) o.quaternion.multiply(q1.setFromAxisAngle(AXE[def.axes[k]], angle))
    }
    leverLeviers()
    return bouge
  }
  // La bande son écoute ces annonces : régime de broche, bruit sec d'un levier ou d'une pièce qui se détache.
  let regime = 0
  function signaler(clac = false) {
    if (clac && !visible) return
    window.dispatchEvent(new CustomEvent('machine', { detail: { source: cle === 'fraiseuse' ? 'fraiseuse' : 'atelier', broche: regime, effort: 0, ...(clac && { clac: true }) } }))
  }
  function suivreRegime(w) {
    const n = visible && joue ? Math.round((w * 30) / Math.PI) : 0
    if (n !== regime) { regime = n; signaler() }
  }
  function avancerFilm(dt) {
    film.t += dt
    const [ouvre, pause, ferme] = [9, 4, 7], t = film.t
    const v = t < ouvre ? t / ouvre : t < ouvre + pause ? 1 : Math.max(0, 1 - (t - ouvre - pause) / ferme)
    eclat.cible = v
    if (t >= ouvre + pause + ferme) { film = null; viserEnsemble(true, true) }
    surFilm(v, !!film)
  }
  function leverLeviers() {
    machine.pivots?.forEach((o) => o.quaternion.setFromAxisAngle(AXE.z, machine.lev.v))
  }

  function cadrer() {
    const tv = Math.tan((camera.fov * RAD) / 2), th = tv * camera.aspect
    const d = Math.max(cam.l.v / th, cam.h.v / tv) / cam.zoom.v + 0.2
    v1.set(cam.x.v, cam.y.v, cam.z.v)
    const ce = Math.cos(cam.el.v)
    camera.position.set(v1.x + Math.sin(cam.az.v) * ce * d, Math.max(0.12, v1.y + Math.sin(cam.el.v) * d), v1.z + Math.cos(cam.az.v) * ce * d)
    camera.lookAt(v1)
    camera.setViewOffset(largeur, hauteur, -cam.dx.v * largeur, -cam.dy.v * hauteur, largeur, hauteur)
    camera.updateMatrixWorld(true)
    if (avecPersonne) personne.rotation.y = Math.atan2(camera.position.x - personne.position.x, camera.position.z - personne.position.z)
  }

  const vedette = new Vedette(teintes.jaune)
  let pointeur = null
  function designer() {
    if (!pointeur) return
    ray.setFromCamera(new Vector2((pointeur.x / largeur) * 2 - 1, 1 - (pointeur.y / hauteur) * 2), camera)
    ray.far = 50
    pointeur = null
    let o = eclat.v > 0.03 ? ray.intersectObject(machine.racine, true)[0]?.object : null
    while (o && !machine.parObjet.has(o)) o = o.parent
    if (vedette.montrer(o ? machine.parObjet.get(o) : null)) sale = true
  }

  let tour = 0
  function occulter(p) {
    p.n.o.localToWorld(v1.copy(p.ancre))
    v2.copy(v1).sub(camera.position)
    const dist = v2.length()
    ray.set(camera.position, v2.normalize())
    ray.far = dist
    const touche = ray.intersectObject(machine.racine, true)[0]
    let vu = !touche || touche.distance > dist - 0.03
    for (let o = touche?.object; o && !vu; o = o.parent) if (o === p.n.o) vu = true
    p.vu = vu
  }
  // À la fin, les pièces principales de toute la machine ; en cours de route, celles de l'étape.
  function nommer(p) {
    if (p.v < 0.5 || p.boite.isEmpty()) return false
    if (eclat.v >= machine.etapes.length) return p.principal
    return p.premier && p.etape === Math.ceil(eclat.v) - 1
  }
  function projeter(tout) {
    const pts = machine.points.filter(Boolean)
    if (tout) pts.forEach(occulter); else occulter(pts[tour++ % pts.length])
    for (const p of pts) {
      p.n.o.localToWorld(v1.copy(p.ancre)).project(camera)
      p.x = (v1.x * 0.5 + 0.5) * largeur; p.y = (0.5 - v1.y * 0.5) * hauteur
      p.dedans = v1.z < 1 && p.x > 18 && p.x < largeur - 18 && p.y > 18 && p.y < hauteur - 18
    }
    // Deux pastilles ne se recouvrent jamais : on les écarte à l'écran.
    const vus = pts.filter((p) => p.vu && p.dedans)
    for (let k = 0; k < 4; k++) for (const a of vus) for (const b of vus) if (a.i < b.i) {
      let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy)
      if (d >= 44) continue
      if (d < 1) { dx = 1; dy = 0.3; d = 1.04 }
      const e = (44 - d) / 2 / d
      a.x -= dx * e; a.y -= dy * e; b.x += dx * e; b.y += dy * e
    }
    surPoints(pts.map((p) => ({ i: p.i, x: p.x, y: p.y, vu: p.vu && p.dedans && eclat.v < 0.03 })))
    surPieces(eclat.v < 0.03 ? [] : machine.pieces.filter((p) => p === vedette.piece || nommer(p)).map((p) => {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
      for (let i = 0; i < 8; i++) {
        v1.set(i & 1 ? p.boite.max.x : p.boite.min.x, i & 2 ? p.boite.max.y : p.boite.min.y, i & 4 ? p.boite.max.z : p.boite.min.z).add(p.trajet).project(camera)
        const x = (v1.x * 0.5 + 0.5) * largeur, y = (0.5 - v1.y * 0.5) * hauteur
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      }
      p.boite.getCenter(v1).add(p.trajet).project(camera)
      return { id: p.id, nom: p.nom, x: (v1.x * 0.5 + 0.5) * largeur, y: (0.5 - v1.y * 0.5) * hauteur, l: x1 - x0, h: y1 - y0, vif: p === vedette.piece }
    }), largeur, hauteur)
  }

  function image(ms) {
    if (!visible) return
    requestAnimationFrame(image)
    const dt = borne((ms - avant) / 1000, 0, 0.15); avant = ms
    if (!machine) return
    designer()
    let bouge = poser(dt)
    for (const k in cam) bouge = cam[k].pas(dt) || bouge
    if (!bouge && !sale) { if (attente) { attente = 0; projeter(true) } return }
    sale = false; attente = 1
    cadrer()
    // D'abord le reflet (la machine retournée sous le sol), puis la scène par-dessus.
    const { racine } = machine
    rendu.render(scene, camera)
    projeter(false)
  }

  // Pivot : à l'horizontale au doigt (la page garde le défilement vertical), dans les deux sens à la souris.
  let prise = null
  const viserPiece = (e) => { const b = toile.getBoundingClientRect(); pointeur = { x: e.clientX - b.left, y: e.clientY - b.top } }
  toile.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !prise) viserPiece(e) })
  toile.addEventListener('pointerleave', () => { if (vedette.montrer(null)) sale = true })
  toile.addEventListener('pointerdown', (e) => {
    if (e.button || prise) return
    prise = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }
    toile.setPointerCapture(e.pointerId); cadre.dataset.prise = ''
  })
  toile.addEventListener('pointermove', (e) => {
    if (prise?.id !== e.pointerId) return
    cam.az.cible -= (e.clientX - prise.x) * 0.0075
    if (e.pointerType === 'mouse') cam.el.cible = borne(cam.el.cible + (e.clientY - prise.y) * 0.004, 0, 1.25)
    if (reduit) { cam.az.poser(cam.az.cible); cam.el.poser(cam.el.cible) }
    prise.x = e.clientX; prise.y = e.clientY; sale = true
  })
  const lacher = (e) => { if (prise?.id === e.pointerId) { if (e.type === 'pointerup' && Math.hypot(e.clientX - prise.x0, e.clientY - prise.y0) < 8) viserPiece(e); prise = null; delete cadre.dataset.prise } }
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) toile.addEventListener(t, lacher)

  function taille() {
    const b = cadre.getBoundingClientRect()
    if (!b.width || !b.height) return
    largeur = b.width; hauteur = b.height
    rendu.setSize(largeur, hauteur, false)
    camera.aspect = largeur / hauteur
    camera.updateProjectionMatrix()
    if (machine && actif === null) viserEnsemble(false, true)
    sale = true
  }
  new ResizeObserver(taille).observe(cadre)
  taille()

  const api = {
    async montrer(k) {
      cle = k
      surEtat('charge')
      const m = await charger(k)
      if (cle !== k) return
      if (machine) { suivreRegime(0); scene.remove(machine.racine) }
      vedette.montrer(null); eclat.poser(0)
      machine = m; actif = null; tGeste = 0; tete = { a: 0, b: 0 }
      scene.add(m.racine)
      sol.position.set((m.boite.min.x + m.boite.max.x) / 2, 0, (m.boite.min.z + m.boite.max.z) / 2)
      // La silhouette se tient à côté de la machine, du côté de l'opérateur.
      const c = m.def.cotePersonne
      personne.position.set(c > 0 ? m.boite.max.x + 0.42 : m.boite.min.x - 0.42, 0, 0.15)
      viserEnsemble(false)
      surEtat(m.estSecours ? 'secours' : 'pret', m.def.reperes.map((r) => !!m.n[r.noeud]), m.etapes)
    },
    choisir(i) {
      if (!machine || (i !== null && !machine.points[i])) return
      actif = i; tGeste = 0; joue = !reduit
      vedette.montrer(null)
      eclat.cible = 0; eclat.allure = 4; if (reduit) eclat.poser(0)
      if (i !== null && machine.def.reperes[i].curseurs && !tete.a && !tete.b) { tete = { a: 35, b: -20 }; surTete(tete) }
      viserActif()
    },
    jouer(oui) { joue = oui; sale = true },
    // Mène le démontage à l'étape n, à l'allure donnée en étapes par seconde.
    demonter(n, allure = 0.4) {
      if (!machine) return
      actif = null; joue = !reduit
      eclat.cible = borne(n, 0, machine.etapes.length); eclat.allure = allure
      if (reduit) eclat.poser(eclat.cible)
      viserEnsemble(true, true)
      surFilm(eclat.v, eclat.v !== eclat.cible)
    },
    arreter() { eclat.cible = eclat.v; surFilm(eclat.v, false) },
    designer(x, y) { pointeur = { x, y }; designer(); sale = true },
    orienter(a, b) { tete = { a, b }; sale = true },
    silhouette(oui) { avecPersonne = personne.visible = oui; if (actif === null) viserEnsemble(); sale = true },
    zoomer(f) { cam.zoom.cible = borne(cam.zoom.cible * f, 0.6, 3.2); if (reduit) cam.zoom.poser(cam.zoom.cible); sale = true },
    tourner(a) { cam.az.cible += a; if (reduit) cam.az.poser(cam.az.cible); sale = true },
    ensemble() { actif = null; viserEnsemble() },
    visible(oui) { if (oui && !visible) { visible = true; sale = true; avant = performance.now(); requestAnimationFrame(image) } else if (!oui) { visible = false; suivreRegime(0) } },
    // Avance la scène d'un coup puis dessine une seule image (contrôles sur machine lente).
    avancer(s) {
      for (let t = 0; t < s; t += 0.05) { poser(0.05); for (const k in cam) cam[k].pas(0.05) }
      cadrer(); rendu.render(scene, camera); projeter(true)
    },
    get machine() { return machine },
  }
  return api
}
