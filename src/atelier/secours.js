// Volumes simples, mêmes nœuds que les modèles, montrés tant qu'un fichier manque.
import { Group, Mesh, BoxGeometry, CylinderGeometry, MeshStandardMaterial } from 'three'

export function secours(cle) {
  const mat = {
    p: new MeshStandardMaterial({ name: 'peinture' }),
    a: new MeshStandardMaterial({ name: 'acier' }),
    n: new MeshStandardMaterial({ name: 'noir' }),
  }
  const noeud = (nom, parent, x, y, z) => {
    const g = new Group(); g.name = nom
    // Positions données en repère de la machine, converties en repère du parent.
    let p = parent, ox = 0, oy = 0, oz = 0
    while (p) { ox += p.position.x; oy += p.position.y; oz += p.position.z; p = p.parent }
    g.position.set(x - ox, y - oy, z - oz); parent?.add(g); return g
  }
  const boite = (g, m, lx, ly, lz, x = 0, y = 0, z = 0) => {
    const b = new Mesh(new BoxGeometry(lx, ly, lz), mat[m]); b.position.set(x, y, z); g.add(b)
  }
  const rond = (g, m, r, l, axe = 'y', x = 0, y = 0, z = 0) => {
    const c = new Mesh(new CylinderGeometry(r, r, l, 40), mat[m]); c.position.set(x, y, z)
    if (axe === 'x') c.rotation.z = Math.PI / 2
    if (axe === 'z') c.rotation.x = Math.PI / 2
    g.add(c)
  }
  const r = new Group()
  if (cle === 'tour') {
    const b = noeud('bati', r, 0, 0, 0)
    boite(b, 'p', 0.7, 0.72, 0.5, -0.45, 0.36); boite(b, 'p', 0.45, 0.72, 0.45, 1.15, 0.36)
    boite(b, 'a', 1.9, 0.16, 0.36, 0.5, 0.8); boite(b, 'p', 0.62, 0.58, 0.48, -0.5, 1.02)
    rond(noeud('broche', r, 0, 1.1, 0), 'a', 0.1, 0.12, 'x', -0.06)
    const ch = noeud('chariot', r, 0.3, 0.9, 0)
    boite(ch, 'p', 0.34, 0.06, 0.5, 0, 0.02, 0.05); boite(ch, 'p', 0.32, 0.26, 0.08, 0, -0.14, 0.29)
    const tr = noeud('transversal', ch, 0.3, 1.1, 0.06)
    boite(tr, 'a', 0.14, 0.05, 0.3, 0.05, -0.1, 0.12); boite(tr, 'n', 0.1, 0.09, 0.1, 0.05, -0.02, 0.12)
    boite(tr, 'a', 0.02, 0.02, 0.1, 0, -0.01, 0.05)
    rond(noeud('volant_chariot', ch, 0.22, 0.74, 0.37), 'n', 0.08, 0.02, 'z')
    rond(noeud('volant_transversal', ch, 0.34, 0.96, 0.36), 'n', 0.05, 0.02, 'z')
    const cp = noeud('contre_pointe', r, 1, 1.1, 0)
    boite(cp, 'p', 0.24, 0.26, 0.24, 0.25, -0.08); rond(cp, 'a', 0.03, 0.16, 'x', 0.08)
    rond(noeud('vis_mere', r, 0.55, 0.68, 0.24), 'a', 0.016, 1.5, 'x')
    rond(noeud('barre_chariotage', r, 0.55, 0.6, 0.24), 'a', 0.012, 1.5, 'x')
    const lv = noeud('leviers', r, -0.5, 1.05, 0.26)
    for (const x of [-0.18, 0, 0.18]) boite(lv, 'n', 0.02, 0.12, 0.03, x, 0.04, 0.02)
  } else {
    const b = noeud('bati', r, 0, 0, 0)
    boite(b, 'p', 0.7, 0.14, 1.1, 0, 0.07, 0); boite(b, 'p', 0.46, 1.4, 0.5, 0, 0.84, -0.35)
    const co = noeud('console', r, 0, 0.7, 0.15); boite(co, 'p', 0.36, 0.3, 0.5)
    const tr = noeud('transversal', co, 0, 0.9, 0.15); boite(tr, 'p', 0.4, 0.1, 0.34)
    const ta = noeud('table', tr, 0, 1, 0.15); boite(ta, 'a', 1.1, 0.07, 0.28)
    rond(noeud('volant_table', ta, -0.6, 1, 0.15), 'n', 0.08, 0.02, 'x')
    rond(noeud('volant_console', co, 0.1, 0.65, 0.43), 'n', 0.08, 0.02, 'z')
    rond(noeud('volant_transversal', co, -0.1, 0.75, 0.43), 'n', 0.07, 0.02, 'z')
    const cl = noeud('coulisseau', r, 0, 1.65, -0.1); boite(cl, 'p', 0.3, 0.26, 0.9)
    const a = noeud('tete_a', cl, 0, 1.65, 0.36); rond(a, 'p', 0.13, 0.14, 'z', 0, 0, 0.07)
    const bb = noeud('tete_b', a, 0, 1.6, 0.52); boite(bb, 'p', 0.2, 0.26, 0.18)
    const br = noeud('broche', bb, 0, 1.44, 0.52); rond(br, 'a', 0.045, 0.12); rond(br, 'n', 0.02, 0.1, 'y', 0, -0.1)
  }
  return r
}
