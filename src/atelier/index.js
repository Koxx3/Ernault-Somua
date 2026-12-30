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
      <p>Choisissez un organe pour le voir travailler, ou démontez la machine étape par étape.</p>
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
    <p class="atl-etat" role="status"></p>
  </div>
  <div class="atl-commandes">
    <div class="atl-demonte" role="group" aria-label="Démontage">
      <button type="button" class="atl-fort" data-etape="suivante">Démonter</button>
      <button type="button" data-etape="precedente">Étape précédente</button>
      <button type="button" data-etape="tout">Tout démonter</button>
      <button type="button" data-etape="rien">Tout remonter</button>
    </div>
    <div class="atl-regards" role="group" aria-label="Point de vue">
      <button type="button" data-tour="-0.6">Tourner à gauche</button>
      <button type="button" data-tour="0.6">Tourner à droite</button>
      <button type="button" data-zoom="1.3">Plus près</button>
      <button type="button" data-zoom="0.77">Plus loin</button>
      <button type="button" class="atl-personne" aria-pressed="false">Avec une personne</button>
      <button type="button" class="atl-debut">Revenir au début</button>
    </div>
  </div>
  <ol class="atl-liste" aria-label="Organes de la machine"></ol>
  <div class="atl-legende" aria-live="polite"></div>
  <div class="atl-fiche"></div>
</div>`))

  const $ = (s) => el.querySelector(s)
  const cadre = $('.atl-scene'), toile = $('canvas'), points = $('.atl-points'), legende = $('.atl-legende'), liste = $('.atl-liste')
  const personne = $('.atl-personne'), etiquettes = $('.atl-pieces'), corps = $('.atl-corps')
  const bouton = Object.fromEntries([...el.querySelectorAll('[data-etape]')].map((b) => [b.dataset.etape, b]))
  let cle = 'tour', actif = null, etapes = [], rendu = 0, visee = 0, enMarche = false, ligne = '', scene = null, joue = !reduit, tete = { a: 0, b: 0 }, pastilles = []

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
      const li = el$(`<li><button type="button" aria-pressed="false"><i>${i + 1}</i>${r.court || r.nom}</button></li>`)
      li.firstChild.addEventListener('click', () => choisir(actif === i ? null : i))
      return li
    }))
    $('.atl-fiche').innerHTML = `<table><caption>Fiche technique</caption><tbody>${m.fiche.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>
<p>${m.note} Chiffres relevés dans des annonces de revendeurs : ${m.sources.map(([n, u]) => `<a href="${u}" rel="noopener" target="_blank">${n}</a>`).join(', ').replace(/, ([^,]*)$/, ' et $1')}.</p>`
    ecrireLegende()
  }

  function ecrireLegende() {
    const m = MACHINES[cle], r = actif === null ? null : m.reperes[actif]
    const k = Math.ceil(rendu - 1e-6), e = etapes[k - 1]
    corps.dataset.mode = e ? 'demonte' : r ? 'organe' : 'ensemble'
    if (e) {
      const fini = rendu >= etapes.length
      legende.innerHTML = fini
        ? `<h3>Machine démontée</h3><p>${etapes.reduce((t, x) => t + x.pieces.length, 0)} pièces séparées. Les pointillés les relient à leur place.</p><p>Touchez une pièce pour lire son nom.</p><p class="atl-aide">Intérieur reconstitué d’après le principe, pas d’après un plan.</p>`
        : `<p class="atl-rang">Étape ${k} sur ${etapes.length}</p><h3>${e.titre}</h3><p>${e.texte}</p>${e.principe ? '<p>L’intérieur est reconstitué d’après le principe, sans plan d’origine.</p>' : ''}<p class="atl-aide">Pièces : ${e.noms.slice(0, 9).join(', ')}${e.noms.length > 9 ? `, et ${e.noms.length - 9} autres` : ''}.</p>`
      return
    }
    if (!r) { legende.innerHTML = `<h3>${m.genre}</h3><p>${m.phrase}</p>`; return }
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
        const l = el$(`<div class="atl-angle"><span>${nom}</span><output>0°</output><div><button type="button" data-pas="-5" aria-label="${nom}, moins cinq degrés">−</button><input type="range" min="${min}" max="${max}" step="1" aria-label="${nom}" data-tete="${k}"><button type="button" data-pas="5" aria-label="${nom}, plus cinq degrés">+</button></div></div>`)
        const i = l.querySelector('input')
        i.addEventListener('input', () => { tete[k] = +i.value; ecrireTete(); scene?.orienter(tete.a, tete.b) })
        for (const b of l.querySelectorAll('[data-pas]')) b.addEventListener('click', () => { i.value = +i.value + +b.dataset.pas; i.dispatchEvent(new Event('input')) })
        legende.append(l)
      }
      ecrireTete()
    }
  }
  function ecrireTete() {
    for (const i of legende.querySelectorAll('[data-tete]')) {
      i.value = tete[i.dataset.tete]
      i.closest('.atl-angle').querySelector('output').textContent = `${Math.round(tete[i.dataset.tete])}°`
    }
  }

  function choisir(i) {
    rendu = visee = 0; enMarche = false
    actif = i; joue = !reduit
    pastilles.forEach((b, k) => b.setAttribute('aria-pressed', k === i))
    ;[...liste.children].forEach((li, k) => li.firstChild.setAttribute('aria-pressed', k === i))
    ecrireLegende(); ecrireBoutons()
    scene?.choisir(i)
  }

  function changer(k) {
    cle = k; actif = null; rendu = visee = 0; enMarche = false; etapes = []; tete = { a: 0, b: 0 }
    etiquettes.replaceChildren(); poses.clear()
    ecrireMachine(); ecrireBoutons()
    return scene?.montrer(k)
  }

  for (const b of el.querySelectorAll('[data-machine]')) b.addEventListener('click', () => b.dataset.machine !== cle && changer(b.dataset.machine))
  function mener(n, allure, tout) {
    if (actif !== null) choisir(null)
    visee = Math.max(0, Math.min(etapes.length, n))
    scene?.demonter(visee, allure, tout)
  }
  bouton.suivante.addEventListener('click', () => mener(Math.floor(Math.max(visee, rendu) + 1e-6) + 1, 0.4))
  bouton.precedente.addEventListener('click', () => mener(Math.ceil(Math.min(visee, rendu || visee) - 1e-6) - 1, 0.5))
  bouton.tout.addEventListener('click', () => (enMarche && visee === etapes.length ? scene?.arreter() : mener(etapes.length, 0.45, true)))
  bouton.rien.addEventListener('click', () => mener(0, 0.9, true))
  personne.addEventListener('click', () => comparer(personne.getAttribute('aria-pressed') !== 'true'))
  function comparer(oui) { personne.setAttribute('aria-pressed', oui); personne.textContent = oui ? 'Personne de 1,75 m' : 'Avec une personne'; scene?.silhouette(oui) }
  $('.atl-debut').addEventListener('click', () => { comparer(false); choisir(null) })
  for (const b of el.querySelectorAll('[data-tour]')) b.addEventListener('click', () => scene?.tourner(+b.dataset.tour))
  for (const b of el.querySelectorAll('[data-zoom]')) b.addEventListener('click', () => scene?.zoomer(+b.dataset.zoom))
  toile.addEventListener('keydown', (e) => {
    const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (s) { e.preventDefault(); scene?.tourner(s * 0.25) }
  })
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && actif !== null) choisir(null) })

  // Boutons et légende suivent le démontage image par image, sans réécrire ce qui n'a pas changé.
  function surFilm(v, marche) {
    rendu = v
    if (!marche) visee = v
    const neuf = `${Math.ceil(v - 1e-6)}|${v >= etapes.length}|${marche}`
    if (neuf === ligne) return
    ligne = neuf; enMarche = marche
    ecrireLegende(); ecrireBoutons()
  }
  function ecrireBoutons() {
    const n = etapes.length
    bouton.suivante.textContent = rendu > 0 || visee > 0 ? 'Étape suivante' : 'Démonter'
    bouton.tout.textContent = enMarche && visee === n ? 'Arrêter' : 'Tout démonter'
    for (const [k, non] of Object.entries({ suivante: !n || visee >= n, precedente: !(rendu > 0), tout: !n || rendu >= n, rien: !(rendu > 0) })) bouton[k].setAttribute('aria-disabled', non)
  }

  // Étiquettes au bout d'un trait fin, autour des pièces, jamais l'une sur l'autre.
  const poses = new Map()
  const directions = [...Array(12)].map((_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)])
  function surPieces(liste, L, H) {
    const pris = [], gardees = new Set(), max = L > 700 ? 12 : 5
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
      if (t.nom !== p.nom) { t.nom = t.m.textContent = p.nom; t.l = t.m.offsetWidth }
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
  function surEtat(etat, presents, liste_) {
    if (liste_) { etapes = liste_; ligne = ''; ecrireBoutons() }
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
        toile, cadre, reduit, surPoints, surEtat, surPieces, surFilm, surTete: (t) => { tete = { ...t }; ecrireTete() },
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
