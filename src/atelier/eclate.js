// Vue éclatée : chaque pièce porte dans userData sa direction de démontage (« eclate », en mètres) et son
// rang (« ordre », 0 à 1). Sans ces propriétés, on démonte les nœuds du contrat décrits dans donnees.js.
import { Box3, BufferGeometry, Float32BufferAttribute, LineDashedMaterial, LineSegments, Quaternion, Vector3, Color } from 'three'

const PART = 0.55 // part de l'étape prise par le geste de chaque pièce : les départs se suivent, les gestes se recouvrent
const lisse = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const nomDe = (o) => o.userData.name || o.name || ''

// Pièces nommées une à une : [nom d'atelier, étiquette toujours visible]. Les autres sont nommées au survol.
const PIECES = {
  boite_vitesses: ['Boîte de vitesses', 1], capot_moteur: ['Capot du moteur', 1], carter_gauche: ['Carter des leviers de vitesse', 1], coffret: ['Coffret électrique', 1],
  colonne: ['Colonne', 1], lampe: ['Lampe d’atelier', 0], moteur: ['Moteur', 1], potence: ['Potence', 1], pupitre: ['Pupitre', 1], socle: ['Socle', 1], trappe: ['Trappe de visite', 0],
  vis_verticale: ['Vis de montée et descente', 1], glissieres: ['Glissières du banc', 1], boite_avances: ['Boîte des avances', 1], carter_table: ['Carter gauche', 1],
  flexibles: ['Flexibles de câblage', 0], semelle: ['Chariot transversal', 1], ecrou: ['Écrou de table', 0], palier_droit: ['Palier de vis, à droite', 0], palier_gauche: ['Palier de vis, à gauche', 0],
  plateau: ['Table à rainures en T', 1], vis_table: ['Vis de la table', 1], vis_transversale: ['Vis transversale', 0],
  volant_console_roue: ['Volant', 1], volant_table_roue: ['Volant', 1], volant_transversal_roue: ['Volant', 1],
  volant_console_vernier: ['Tambour gradué', 1], volant_table_vernier: ['Tambour gradué', 1], volant_transversal_vernier: ['Tambour gradué', 1],
  bride_tete: ['Bride de la tête', 0], chariot_tete: ['Coulisseau porte-tête', 1], bride_graduee: ['Bride graduée', 1], cloche: ['Cloche de tête', 1], corps_tete: ['Corps de tête', 1],
  renvoi_tete: ['Renvoi d’angle', 0], bloc_broche: ['Tête de broche', 1], fraise: ['Fraise', 1], tirant: ['Tirant', 1], couple_conique: ['Couple conique', 1],
  roulement_bas: ['Roulement du nez', 1], roulement_haut: ['Roulement arrière', 0],
  protecteur: ['Protecteur de mandrin', 1], grille_g: ['Grille', 0], grille_d: ['Grille', 0], grille_moteur: ['Grille du moteur', 0], poupee_capot: ['Capot de poupée', 1],
  poupee_porte: ['Porte de la poupée', 1], dosseret: ['Dosseret', 1], armoire: ['Armoire électrique', 1], poupee_poulie: ['Poulie', 1], mors_1: ['Mors', 1], mors_2: ['Mors', 1], mors_3: ['Mors', 1],
  mandrin: ['Corps de mandrin', 1], contre_pointe: ['Contre-poupée', 0], corps_cp: ['Corps de contre-poupée', 1], fourreau: ['Fourreau', 1], volant_cp: ['Volant de contre-poupée', 0],
  chariot: ['Traînard', 0], trainard: ['Traînard', 1], transversal: ['Chariot transversal', 0], coulisse: ['Coulisse transversale', 1], petit_chariot: ['Petit chariot', 1],
  tourelle: ['Tourelle', 1], porte_outil: ['Porte-outil', 1], poupee_facade: ['Façade de la poupée', 1], leviers: ['Leviers', 0], volant_chariot: ['Volant du traînard', 1],
  volant_transversal: ['Manivelle transversale', 0], tablier: ['Tablier', 1], vis_mere: ['Vis-mère', 1], barre_chariotage: ['Barre de chariotage', 1], barre_commande: ['Barre de commande', 0],
  palier_barres: ['Palier des barres', 0], frein: ['Barre au pied', 1], bac: ['Bac à copeaux', 1], poupee: ['Carter de poupée', 1], banc: ['Banc', 1], cremaillere: ['Crémaillère', 1],
  arbre_broche: ['Arbre de broche', 1], roulement_av: ['Roulement avant', 1], roulement_ar: ['Roulement arrière', 0], palier_av: ['Palier avant', 0], boite: ['Boîte de vitesses', 1],
  socle_g: ['Socle de poupée', 1], socle_d: ['Socle de contre-poupée', 1], piece: ['Pièce à tourner', 1],
}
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
    const nom = nomDe(o).toLowerCase(), motif = NOMS.find(([m]) => m.test(nom))
    const connu = PIECES[nom] || (motif && [motif[1], motif[2]])
    const p = {
      id, o, pos: o.position.clone(), dir: new Vector3(...d), ordre: Math.min(1, Math.max(0, +ordre || 0)), v: 0, trajet: new Vector3(),
      nom: o.userData.nom?.replace(/'/g, '’') || connu?.[0] || nom.replace(/[_.\d]+/g, ' ').trim().replace(/^./, (c) => c.toUpperCase()),
      principal: o.userData.principal ?? !!connu?.[1], boite: new Box3(),
    }
    if (def.sansDents) p.nom = p.nom.replace(/\s+de \d+ dents/, '')
    p.court = p.nom.replace(/\s*[,(].*$/, '').replace(/ n° \d+$/, '')
    parObjet.set(o, p)
    const n = parNoeud.get(o)
    if (n) n.piece = p
    return p
  })

  const v = new Vector3()
  const mailles = [], cubes = []
  racine.traverse((o) => o.isMesh && mailles.push(o))
  for (const m of mailles) {
    m.geometry.computeBoundingBox()
    const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)
    const chaine = []
    for (let o = m; o; o = o.parent) if (parObjet.has(o)) chaine.push(parObjet.get(o))
    chaine[0]?.boite.union(b)
    cubes.push({ b, chaine })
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

  // Étapes : par le nom, sinon par le rang le plus proche ; les étapes vides sautent.
  const groupes = def.etapes.map((etape) => ({ ...etape, pieces: [] }))
  const orphelines = []
  for (const p of pieces) (groupes.find((g) => g.motif.test(nomDe(p.o).toLowerCase())) || { pieces: orphelines }).pieces.push(p)
  const rang = (g) => g.pieces.reduce((t, p) => t + p.ordre, 0) / g.pieces.length
  const pleins = groupes.filter((g) => g.pieces.length)
  for (const p of orphelines) pleins.reduce((a, b) => (Math.abs(rang(b) - p.ordre) < Math.abs(rang(a) - p.ordre) ? b : a)).pieces.push(p)
  const etapes = pleins.filter((g) => g.pieces.some((p) => p.dir.lengthSq() > 0))
  etapes.forEach((g, i) => {
    const rangs = [...new Set(g.pieces.map((p) => p.ordre))].sort((a, b) => a - b)
    for (const p of g.pieces) { p.etape = i; p.rang = rangs.length > 1 ? rangs.indexOf(p.ordre) / (rangs.length - 1) : 0 }
    const nommes = new Set()
    for (const p of [...g.pieces].sort((a, b) => taille(b) - taille(a))) if (!p.boite.isEmpty() && !nommes.has(p.court)) { nommes.add(p.court); p.premier = true }
    g.noms = [...nommes]
  })
  for (const p of pieces) p.etape ??= etapes.length - 1, p.rang ??= 0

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
    if (!(o.userData.tourne || /^(pignon|roue_|baladeur|poulie|poupee_poulie|harnais$)/.test(nom)) || pignons.some((q) => estDans(o, q.o))) return
    const b = new Box3()
    const inverse = o.matrixWorld.clone().invert()
    o.traverse((x) => { if (x.isMesh) { x.geometry.computeBoundingBox(); b.union(x.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(x.matrixWorld))) } })
    if (b.isEmpty()) return
    const t = b.getSize(new Vector3()), c = b.getCenter(new Vector3())
    const axe = ['x', 'y', 'z'].includes(o.userData.tourne) ? o.userData.tourne : ['x', 'y', 'z'].includes(o.userData.axe) ? o.userData.axe : rond(t)
    c[axe] = 0
    const w = o.localToWorld(b.getCenter(new Vector3())); w[axe] = 0
    const cle = w.toArray().map((q) => q.toFixed(2)).join()
    if (!arbres.has(cle)) arbres.set(cle, arbres.size)
    const rayon = Math.max(0.02, Math.max(...['x', 'y', 'z'].filter((k) => k !== axe).map((k) => t[k])) / 2)
    pignons.push({ o, axe: new Vector3(+(axe === 'x'), +(axe === 'y'), +(axe === 'z')), c, quat: o.quaternion.clone(), pos: o.position.clone(), piece: parObjet.get(o), angle: 0, w: (arbres.get(cle) % 2 ? -1 : 1) * 0.045 / rayon })
  })
  return { pieces, parObjet, cubes, etapes, pignons }
}
// L'axe d'une pièce ronde : les deux autres dimensions sont les plus proches l'une de l'autre.
const rond = (t) => [['x', t.y, t.z], ['y', t.x, t.z], ['z', t.x, t.y]].sort((a, b) => Math.abs(a[1] - a[2]) / Math.max(a[1], a[2]) - Math.abs(b[1] - b[2]) / Math.max(b[1], b[2]))[0][0]
const estDans = (o, parent) => { for (; o; o = o.parent) if (o === parent) return true; return false }

// Avancement d'une pièce quand le démontage en est à « e » (3,5 : au milieu de la quatrième étape).
export const avance = (p, e) => lisse(Math.min(1, Math.max(0, (e - p.etape - p.rang * (1 - PART)) / PART)))

export function demonter(m, e) {
  let detachee = false
  for (const p of m.pieces) {
    const avant = p.v
    p.v = avance(p, e)
    if (p.dir.lengthSq() > 0 && (avant < 0.004) !== (p.v < 0.004)) detachee = true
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
  return detachee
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
