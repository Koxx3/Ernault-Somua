// Vue éclatée : chaque pièce porte dans userData sa direction de démontage (« eclate », en mètres) et son
// rang (« ordre », 0 à 1). Sans ces propriétés, on démonte les nœuds du contrat décrits dans donnees.js.
import { Box3, BufferGeometry, Float32BufferAttribute, LineDashedMaterial, LineSegments, Quaternion, Vector3, Color } from 'three'

const PART = 0.34 // part du trajet total prise par chaque pièce : les départs se suivent, les gestes se recouvrent
const lisse = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const nomDe = (o) => o.userData.name || o.name || ''

// Noms d'atelier, du plus précis au plus général. Le second champ dit si la pièce mérite son étiquette.
const NOMS = [
  [/chapeau/, 'Chapeau de palier', 0], [/roulement|palier/, 'Roulement de broche', 1], [/mors/, 'Mors', 1], [/mandrin/, 'Corps de mandrin', 1],
  [/protecteur|protection/, 'Protecteur de mandrin', 1], [/dosseret|ecran/, 'Dosseret', 1], [/bac/, 'Bac à copeaux', 1],
  [/pignon|engrenage|roue/, 'Pignons', 1], [/carter_poupee|poupee_carter|carter/, 'Carter de poupée', 1], [/couvercle|capot/, 'Capot', 1],
  [/facade|platine/, 'Façade de commande', 1], [/boite/, 'Boîte de vitesses', 1], [/tablier/, 'Tablier', 1], [/tourelle|porte_outil/, 'Tourelle porte-outil', 1],
  [/outil/, 'Outil', 0], [/volant_table/, 'Volant', 0], [/volant/, 'Volant', 0], [/manivelle/, 'Manivelle', 0],
  [/fourreau/, 'Fourreau', 1], [/contre_pointe|contre_poupee/, 'Contre-poupée', 1], [/petit_chariot|chariot_sup|orientable/, 'Petit chariot', 1],
  [/coulisse(?!au)/, 'Coulisse', 1], [/transversal/, 'Chariot transversal', 1], [/trainard|chariot/, 'Traînard', 1], [/lunette/, 'Lunette', 1],
  [/socle|pied/, 'Socle', 1], [/banc/, 'Banc', 1], [/vis_mere/, 'Vis-mère', 1], [/barre_chariotage/, 'Barre de chariotage', 1], [/barre|frein/, 'Barre au pied', 0],
  [/levier/, 'Leviers', 1], [/moteur/, 'Moteur', 1], [/courroie/, 'Courroies', 0], [/poulie/, 'Poulie', 1], [/coffret|armoire/, 'Coffret électrique', 1], [/pupitre/, 'Pupitre', 1],
  [/trappe|porte|grille/, 'Trappe', 0], [/colonne/, 'Colonne', 1], [/console/, 'Banc fixe', 1], [/coulisseau/, 'Coulisseau porte-tête', 1],
  [/tete_a/, 'Corps de tête', 1], [/tete_b/, 'Tête orientable', 1], [/pince|cone/, 'Porte-outil', 1], [/fraise/, 'Fraise', 1], [/arbre/, 'Arbre', 0], [/broche/, 'Broche', 1],
  [/table/, 'Table', 1], [/bride/, 'Bride', 0], [/vis/, 'Vis', 0], [/lampe/, 'Lampe', 0], [/plaque/, 'Plaque', 0], [/bati/, 'Bâti', 1], [/piece/, 'Pièce à tourner', 1],
]

export function relever(racine, noeuds, def, creme) {
  const trouves = []
  racine.traverse((o) => { if (Array.isArray(o.userData.eclate) && o.userData.eclate.length === 3) trouves.push([o, o.userData.eclate, o.userData.ordre]) })
  const complet = trouves.length > 0
  const secours = Object.entries(def.eclate).filter(([k]) => noeuds[k] && (!complet || k === 'piece'))
  secours.forEach(([k, d], i) => trouves.push([noeuds[k].o, d, k === 'piece' ? 0 : (i + 1) / secours.length]))

  const parObjet = new Map(), parNoeud = new Map(Object.values(noeuds).map((n) => [n.o, n]))
  const pieces = trouves.map(([o, d, ordre], id) => {
    const nom = nomDe(o).toLowerCase(), connu = NOMS.find(([motif]) => motif.test(nom))
    const p = {
      id, o, pos: o.position.clone(), dir: new Vector3(...d), ordre: Math.min(1, Math.max(0, +ordre || 0)), v: 0, trajet: new Vector3(),
      nom: o.userData.nom || connu?.[1] || nom.replace(/[_.\d]+/g, ' ').trim().replace(/^./, (c) => c.toUpperCase()),
      principal: o.userData.principal ?? !!connu?.[2], boite: new Box3(),
    }
    parObjet.set(o, p)
    const n = parNoeud.get(o)
    if (n) n.piece = p
    return p
  })

  const boiteEclat = new Box3(), v = new Vector3()
  const mailles = []
  racine.traverse((o) => o.isMesh && mailles.push(o))
  for (const m of mailles) {
    m.geometry.computeBoundingBox()
    const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)
    v.set(0, 0, 0)
    let premiere = null
    for (let o = m; o; o = o.parent) { const p = parObjet.get(o); if (p) { premiere ??= p; v.add(p.dir) } }
    premiere?.boite.union(b)
    boiteEclat.union(b.translate(v))
  }
  for (const p of pieces) {
    p.parents = []
    for (let o = p.o.parent; o; o = o.parent) if (parObjet.has(o)) p.parents.push(parObjet.get(o))
    if (p.boite.isEmpty()) p.principal = false
  }
  // Un même nom n'est étiqueté qu'une fois : la plus grosse pièce le porte.
  const taille = (p) => p.boite.isEmpty() ? 0 : p.boite.getSize(v).length()
  const vus = new Set()
  pieces.sort((a, b) => taille(b) - taille(a))
  for (const p of pieces) if (p.principal) { if (vus.has(p.nom)) p.principal = false; else vus.add(p.nom) }

  // Axes de montage : un trait pointillé de la place d'origine à la pièce.
  const trait = new LineDashedMaterial({ color: new Color(creme), dashSize: 0.018, gapSize: 0.014, transparent: true, opacity: 0.6, toneMapped: false })
  for (const p of pieces) {
    if (p.dir.length() < 0.03 || p.boite.isEmpty()) continue
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3))
    g.setAttribute('lineDistance', new Float32BufferAttribute([0, 0], 1))
    p.axe = new LineSegments(g, trait)
    p.axe.raycast = () => {}
    p.axe.frustumCulled = false
    p.axe.visible = false
    // Même repère que la pièce : le trait part du centre de sa place vide.
    p.depart = p.o.parent.worldToLocal(p.boite.getCenter(new Vector3()))
    p.o.parent.add(p.axe)
  }

  // Pignons : un disque tourne autour de sa plus petite dimension, plus vite s'il est petit.
  const pignons = [], arbres = new Map()
  racine.traverse((o) => {
    const nom = nomDe(o).toLowerCase()
    if (!(o.userData.tourne || /pignon|engrenage|roue_dentee/.test(nom)) || pignons.some((q) => estDans(o, q.o))) return
    const b = new Box3()
    const inverse = o.matrixWorld.clone().invert()
    o.traverse((x) => { if (x.isMesh) { x.geometry.computeBoundingBox(); b.union(x.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(x.matrixWorld))) } })
    if (b.isEmpty()) return
    const t = b.getSize(new Vector3()), c = b.getCenter(new Vector3())
    const axe = ['x', 'y', 'z'].includes(o.userData.tourne) ? o.userData.tourne : ['x', 'y', 'z'].includes(o.userData.axe) ? o.userData.axe : t.x <= t.y && t.x <= t.z ? 'x' : t.y <= t.z ? 'y' : 'z'
    c[axe] = 0
    const w = o.localToWorld(b.getCenter(new Vector3())); w[axe] = 0
    const cle = w.toArray().map((q) => q.toFixed(2)).join()
    if (!arbres.has(cle)) arbres.set(cle, arbres.size)
    const rayon = Math.max(0.02, Math.max(...['x', 'y', 'z'].filter((k) => k !== axe).map((k) => t[k])) / 2)
    pignons.push({ o, axe: new Vector3(+(axe === 'x'), +(axe === 'y'), +(axe === 'z')), c, quat: o.quaternion.clone(), pos: o.position.clone(), piece: parObjet.get(o), angle: 0, w: (arbres.get(cle) % 2 ? -1 : 1) * 0.045 / rayon })
  })
  return { pieces, parObjet, boiteEclat, pignons }
}
const estDans = (o, parent) => { for (; o; o = o.parent) if (o === parent) return true; return false }

export function demonter(m, e) {
  for (const p of m.pieces) {
    p.v = lisse(Math.min(1, Math.max(0, (e - p.ordre * (1 - PART)) / PART)))
    p.o.position.copy(p.pos).addScaledVector(p.dir, p.v)
    if (p.axe) {
      p.axe.visible = p.v > 0.02
      const a = p.axe.geometry.attributes, d = p.depart
      a.position.setXYZ(0, d.x, d.y, d.z)
      a.position.setXYZ(1, d.x + p.dir.x * p.v, d.y + p.dir.y * p.v, d.z + p.dir.z * p.v)
      a.lineDistance.setX(1, p.dir.length() * p.v)
      a.position.needsUpdate = a.lineDistance.needsUpdate = true
    }
  }
  for (const p of m.pieces) {
    p.trajet.copy(p.dir).multiplyScalar(p.v)
    for (const q of p.parents) p.trajet.addScaledVector(q.dir, q.v)
  }
}

const q = new Quaternion(), d = new Vector3()
export function tournerPignons(m, dt) {
  for (const g of m.pignons) {
    g.angle += g.w * dt
    q.setFromAxisAngle(g.axe, g.angle)
    g.o.quaternion.copy(g.quat).multiply(q)
    // Rotation autour du centre du disque, même si l'origine du nœud est ailleurs.
    d.copy(g.c).sub(new Vector3().copy(g.c).applyQuaternion(q)).applyQuaternion(g.quat)
    g.o.position.add(d)
    if (!g.piece) g.o.position.copy(g.pos).add(d)
  }
}

// Pièce désignée : même matière, éclairée de l'intérieur par un peu de jaune.
export class Vedette {
  constructor(couleur) { this.couleur = new Color(couleur); this.piece = null; this.copies = new Map(); this.avant = [] }
  montrer(p) {
    if (p === this.piece) return false
    for (const [o, m] of this.avant) o.material = m
    this.avant = []
    this.piece = p
    p?.o.traverse((o) => {
      if (!o.isMesh) return
      this.avant.push([o, o.material])
      o.material = Array.isArray(o.material) ? o.material.map((m) => this.copie(m)) : this.copie(o.material)
    })
    return true
  }
  copie(m) {
    if (!this.copies.has(m)) {
      const c = m.clone()
      c.onBeforeCompile = m.onBeforeCompile
      c.customProgramCacheKey = m.customProgramCacheKey
      c.emissive?.copy(this.couleur)
      c.emissiveIntensity = 0.2
      this.copies.set(m, c)
    }
    return this.copies.get(m)
  }
}
