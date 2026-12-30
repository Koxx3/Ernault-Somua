import './style.css'
import { MACHINES } from './donnees.js'

const el$ = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild }
const jeton = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim()

export function mount(el) {
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches
  el.classList.add('atl')
  el.append(el$(`
<div class="atl-corps">
  <header class="atl-tete">
    <div>
      <h2>L’atelier</h2>
      <p>Deux machines Ernault-Somua à regarder de près, à éclater et à mettre en marche.</p>
    </div>
    <div class="atl-choix" role="group" aria-label="Choisir la machine">
      ${Object.entries(MACHINES).map(([k, m]) => `<button type="button" data-machine="${k}" aria-pressed="false"><b>${m.nom}</b><span>${m.genre}</span></button>`).join('')}
    </div>
  </header>
  <div class="atl-scene" data-etat="charge">
    <p class="atl-nom" aria-hidden="true"></p>
    <canvas tabindex="0" role="img"></canvas>
    <div class="atl-pieces" aria-hidden="true"></div>
    <div class="atl-points"></div>
    <button type="button" class="atl-ensemble" hidden>Vue d’ensemble</button>
    <p class="atl-etat" role="status"></p>
    <div class="atl-zoom">
      <button type="button" data-zoom="1.25" aria-label="Approcher">+</button>
      <button type="button" data-zoom="0.8" aria-label="Reculer">−</button>
    </div>
  </div>
  <div class="atl-commandes">
    <label class="atl-eclat"><span>Démonter la machine</span><input type="range" min="0" max="100" value="0" step="0.5"></label>
    <button type="button" class="atl-film">Jouer le démontage</button>
    <label class="atl-case"><input type="checkbox"><span>Silhouette de 1,75 m</span></label>
  </div>
  <ol class="atl-liste" aria-label="Organes de la machine"></ol>
  <div class="atl-legende" aria-live="polite"></div>
  <div class="atl-fiche"></div>
</div>`))

  const $ = (s) => el.querySelector(s)
  const cadre = $('.atl-scene'), toile = $('canvas'), points = $('.atl-points'), legende = $('.atl-legende'), liste = $('.atl-liste')
  const glissiere = $('.atl-eclat input'), personne = $('.atl-case input'), ensemble = $('.atl-ensemble'), film = $('.atl-film'), etiquettes = $('.atl-pieces')
  let cle = 'tour', actif = null, ouvert = false, filme = false, scene = null, joue = !reduit, tete = { a: 0, b: 0 }, pastilles = []

  function ecrireMachine() {
    const m = MACHINES[cle]
    for (const b of el.querySelectorAll('[data-machine]')) b.setAttribute('aria-pressed', b.dataset.machine === cle)
    const nom = $('.atl-nom')
    nom.textContent = m.nom; nom.dataset.nom = cle
    toile.setAttribute('aria-label', `${m.genre} ${m.nom} en trois dimensions. Flèches gauche et droite pour tourner autour.`)
    points.replaceChildren(...(pastilles = m.reperes.map((r, i) => {
      const b = el$(`<button type="button" hidden aria-pressed="false" aria-label="${i + 1}, ${r.nom}" title="${r.nom}">${i + 1}</button>`)
      b.addEventListener('click', () => choisir(actif === i ? null : i))
      return b
    })))
    liste.replaceChildren(...m.reperes.map((r, i) => {
      const li = el$(`<li><button type="button" aria-pressed="false" aria-label="${i + 1}, ${r.nom}" title="${r.nom}">${i + 1}</button></li>`)
      li.firstChild.addEventListener('click', () => choisir(actif === i ? null : i))
      return li
    }))
    $('.atl-fiche').innerHTML = `<table><caption>Fiche technique</caption><tbody>${m.fiche.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>
<p>${m.note} Sources : annonces de ${m.sources.map(([n, u]) => `<a href="${u}" rel="noopener" target="_blank">${n}</a>`).join(', ').replace(/, ([^,]*)$/, ' et $1')}. Valeurs indicatives, sans notice du constructeur.</p>`
    ecrireLegende()
  }

  function ecrireLegende() {
    const m = MACHINES[cle], r = actif === null ? null : m.reperes[actif]
    if (ouvert) {
      legende.innerHTML = '<h3>Machine démontée</h3><p>Les traits pointillés relient chaque pièce à sa place. Survolez ou touchez une pièce pour connaître son nom.</p><p class="atl-aide">Intérieur reconstitué d’après le principe, pas d’après un plan.</p>'
      return
    }
    if (!r) { legende.innerHTML = `<h3>${m.genre}</h3><p>${m.phrase}</p><p class="atl-aide">Choisissez un numéro pour voir un organe travailler. Glissez sur la scène pour tourner autour de la machine.</p>`; return }
    legende.innerHTML = `<h3>${r.nom}</h3><p>${r.texte}</p>`
    if (r.geste) {
      const b = el$('<button type="button"></button>')
      const dire = () => { b.textContent = joue ? 'Arrêter le mouvement' : 'Mettre en mouvement' }
      dire()
      b.addEventListener('click', () => { joue = !joue; scene?.jouer(joue); dire() })
      legende.append(b)
    }
    if (r.curseurs) {
      for (const [k, nom, min, max] of [['a', 'Rotation du corps', -90, 90], ['b', 'Rotation de la tête', -90, 45]]) {
        const l = el$(`<label class="atl-angle"><span>${nom}</span><output>0°</output><input type="range" min="${min}" max="${max}" step="1" data-tete="${k}"></label>`)
        const i = l.querySelector('input')
        i.addEventListener('input', () => { tete[k] = +i.value; ecrireTete(); scene?.orienter(tete.a, tete.b) })
        legende.append(l)
      }
      ecrireTete()
    }
  }
  function ecrireTete() {
    for (const i of legende.querySelectorAll('[data-tete]')) {
      i.value = tete[i.dataset.tete]
      i.previousElementSibling.textContent = `${Math.round(tete[i.dataset.tete])}°`
    }
  }

  function choisir(i) {
    ouvrirMachine(0, false)
    actif = i; joue = !reduit; ensemble.hidden = i === null
    pastilles.forEach((b, k) => b.setAttribute('aria-pressed', k === i))
    ;[...liste.children].forEach((li, k) => li.firstChild.setAttribute('aria-pressed', k === i))
    ecrireLegende()
    scene?.choisir(i)
  }

  function changer(k) {
    cle = k; actif = null; ensemble.hidden = true; tete = { a: 0, b: 0 }
    ouvrirMachine(0, false); etiquettes.replaceChildren(); poses.clear()
    ecrireMachine()
    return scene?.montrer(k)
  }

  for (const b of el.querySelectorAll('[data-machine]')) b.addEventListener('click', () => b.dataset.machine !== cle && changer(b.dataset.machine))
  glissiere.addEventListener('input', () => {
    const v = +glissiere.value
    if (actif !== null) { choisir(null); glissiere.value = v }
    ouvrirMachine(v / 100, false)
    scene?.eclater(v / 100)
  })
  personne.addEventListener('change', () => scene?.silhouette(personne.checked))
  ensemble.addEventListener('click', () => choisir(null))
  for (const b of el.querySelectorAll('[data-zoom]')) b.addEventListener('click', () => scene?.zoomer(+b.dataset.zoom))
  toile.addEventListener('keydown', (e) => {
    const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (s) { e.preventDefault(); scene?.tourner(s * 0.25) }
  })
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && actif !== null) choisir(null) })

  // Curseur, bouton et légende suivent l'état du démontage, qu'il vienne de la main ou du film.
  function ouvrirMachine(v, enCours) {
    glissiere.value = v * 100
    if (enCours !== filme) { filme = enCours; film.textContent = enCours ? 'Arrêter' : 'Jouer le démontage' }
    if (ouvert !== v > 0.02) { ouvert = v > 0.02; ecrireLegende() }
  }
  film.addEventListener('click', () => {
    const lancer = !filme
    if (lancer && actif !== null) choisir(null)
    if (lancer) ouvrirMachine(glissiere.value / 100, !reduit)
    scene?.filmer(lancer)
  })

  // Étiquettes au bout d'un trait fin, autour des pièces, jamais l'une sur l'autre.
  const poses = new Map()
  const directions = [...Array(12)].map((_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)])
  function surPieces(liste, L, H) {
    const pris = [], gardees = new Set(), max = L > 700 ? 16 : 6
    const mx = liste.reduce((t, p) => t + p.x, 0) / (liste.length || 1), my = liste.reduce((t, p) => t + p.y, 0) / (liste.length || 1)
    liste.sort((a, b) => b.vif - a.vif)
    for (const p of liste) {
      let t = poses.get(p.id)
      if (!t) {
        const e = el$(`<div><i></i><span>${p.nom}</span></div>`)
        etiquettes.append(e)
        const m = e.lastChild
        poses.set(p.id, (t = { e, trait: e.firstChild, m, l: m.offsetWidth, h: m.offsetHeight, k: -1 }))
      }
      if ((gardees.size >= max && !p.vif) || p.x < 0 || p.y < 0 || p.x > L || p.y > H) continue
      // Vers l'extérieur de la machine de préférence, au plus court, sans couvrir une autre étiquette.
      const ox = p.x - mx, oy = p.y - my, on = Math.hypot(ox, oy) || 1
      let mieux = null
      for (let k = 0; k < 36; k++) {
        const [dx, dy] = directions[k % 12], port = [34, 64, 100][Math.floor(k / 12)] + Math.min(90, Math.min(p.l, p.h) * 0.4)
        const x = p.x + dx * port + (dx * t.l) / 2 - t.l / 2, y = p.y + dy * port + (dy * t.h) / 2 - t.h / 2
        if (x < 8 || y < 6 || x + t.l > L - 8 || y + t.h > H - 8) continue
        if (pris.some((q) => x < q[2] + 6 && x + t.l > q[0] - 6 && y < q[3] + 5 && y + t.h > q[1] - 5)) continue
        let cout = port - ((dx * ox + dy * oy) / on) * 50 - (k === t.k ? 45 : 0)
        for (const q of liste) if (q !== p && q.x > x - 6 && q.x < x + t.l + 6 && q.y > y - 6 && q.y < y + t.h + 6) cout += 60
        if (!mieux || cout < mieux.cout) mieux = { cout, k, x, y }
      }
      if (!mieux) continue
      const { x, y, k } = mieux
      t.k = k
      pris.push([x, y, x + t.l, y + t.h])
      const ax = Math.min(x + t.l, Math.max(x, p.x)), ay = Math.min(y + t.h, Math.max(y, p.y))
      t.m.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
      t.trait.style.width = `${Math.hypot(ax - p.x, ay - p.y).toFixed(1)}px`
      t.trait.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${Math.atan2(ay - p.y, ax - p.x).toFixed(3)}rad)`
      t.e.classList.toggle('vif', p.vif)
      gardees.add(p.id)
    }
    for (const [id, t] of poses) t.e.classList.toggle('la', gardees.has(id))
  }

  function surPoints(pts) {
    for (const p of pts) {
      const b = pastilles[p.i]
      if (!b) continue
      // La pastille active reste : c'est elle qu'on vient de choisir, le clavier ne doit pas la perdre.
      b.hidden = !p.vu && !(p.i === actif && document.activeElement === b)
      b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`
    }
  }
  function surEtat(etat, presents) {
    cadre.dataset.etat = etat
    $('.atl-etat').textContent = etat === 'charge' ? 'La machine arrive.' : etat === 'secours' ? 'Le modèle détaillé n’a pas pu être chargé. Voici ses volumes.' : ''
    presents?.forEach((oui, i) => { liste.children[i].hidden = !oui })
  }

  ecrireMachine()

  let chargement = null
  const ouvrir = () => (chargement ??= (async () => {
    surEtat('charge')
    try {
      const { creerScene } = await import('./scene.js')
      scene = await creerScene({
        toile, cadre, reduit, surPoints, surEtat, surPieces, surFilm: ouvrirMachine, surTete: (t) => { tete = { ...t }; ecrireTete() },
        teintes: Object.fromEntries([...['creme', 'acier'].map((n) => [n, jeton(`--${n}`)]), ['jaune', jeton('--b3')],
          ['bandes', [1, 2, 3, 4, 5].map((n) => jeton(`--b${n}`))]]),
      })
    } catch {
      cadre.dataset.etat = 'sans3d'
      $('.atl-etat').textContent = 'Ce navigateur n’affiche pas la 3D. La liste des organes et la fiche restent lisibles.'
      return
    }
    await scene.montrer(cle)
    if (actif !== null) scene.choisir(actif)
  })())
  new IntersectionObserver(([e]) => { if (e.isIntersecting) ouvrir() }, { rootMargin: '700px 0px' }).observe(cadre)
  new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return scene?.visible(false)
    await ouvrir()
    scene?.visible(true)
  }).observe(cadre)
  if (import.meta.env.DEV) el.atelier = () => scene
}
