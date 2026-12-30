# Contrat entre lots (une page, IHM en français, code en anglais court)

**Direction visuelle (consigne du commanditaire : FOND SOMBRE, retro-moderne)** : lire l’en-tête de `src/tokens.css`.
Tous les fonds sont sombres (`--fond`, `--fond-2`, `--fond-3`), texte `--creme`. Ruban de bandes : `src/bandes.js` (`ribbon`, `rings`).
Pas d’étiquettes en capitales espacées au-dessus des titres, pas de point médian entre mentions, pas de flèche décorative,
pas de cartes identiques, un seul geste fort par section.
**Titres mesurés** (retour du commanditaire, « trop gros ») : h2 de section `clamp(1.7rem, 3.4vw, 3.2rem)` au plus, sur une ou
deux lignes ; seul le premier écran a un lettrage géant. Une section tient en un écran et demi au plus sur bureau.

**Public : des personnes âgées, souvent d'anciens du métier (consigne du commanditaire).** Usage évident sans apprentissage, sans
tout grossir (« ils ont de bons yeux ») : texte courant 17-18 px, jamais sous 16 px ; cibles d'au moins 44 px ; boutons nommés par un
verbe clair (« Démonter », « Remonter », « Suivant ») ; jamais de geste obligatoire (glisser, pincer, survol) sans bouton équivalent ;
une seule action principale par section, visible d'emblée, avec une phrase d'aide courte ; un bouton « Revenir au début » dès
qu'on peut se perdre ; animations lentes et interruptibles ; rien ne disparaît tout seul ; vocabulaire d'atelier, pas d'anglais.

Essai d'une section seule en dev : `/?seul=<lot>`.

Site : Vite + three 0.188 + CSS nu, aucun framework. Jetons dans `src/tokens.css` (à utiliser, ne pas en créer
d'autres couleurs). Une section = un dossier `src/<lot>/` avec `index.js` qui exporte `mount(el)` et importe son
propre `style.css`, classes préfixées par le lot (`tour-`, `atl-`, `meca-`, `lis-`). `mount` remplit `el`
(une `<section id>` déjà présente dans index.html, titre compris). Chaque lot n'écrit que dans ses fichiers.

- Lisible à 400 px de large, sans débordement horizontal. Texte ≥ 15 px, contrastes AA.
- `prefers-reduced-motion` respecté ; rendu WebGL en pause hors écran (IntersectionObserver), DPR ≤ 2.
- Son : `src/son/` seul en joue (coupé par défaut) ; les scènes émettent `dispatchEvent(new CustomEvent('machine', { detail: { source, broche, effort, clac, chute } }))`.
- Aucune ressource externe à l'exécution : tout est dans `public/`.
- URL des fichiers : `import.meta.env.BASE_URL + 'modeles/tour.glb'`.
- Écriture : phrases simples, pas de tiret cadratin, pas de slogan, vocabulaire juste d'atelier.
- Aucun chiffre ni fait historique sans source dans `docs/recherche/*.md`. Rien d'inventé.

## Modèles (glTF, Y vers le haut, mètres, sol à y=0, face opérateur vers +Z)

`public/modeles/tour.glb`, tour parallèle Cholet 435. Axe de broche parallèle à X, poupée fixe à GAUCHE (−X),
contre-pointe à droite (+X), hauteur d'axe y = 1.10. Nez du mandrin (face avant des mors) à x = 0, axe à z = 0.
Entre-pointes ≈ 1.0 m. Nœuds séparés, origine sur leur axe utile :
- `bati` (socles, banc, poupée fixe, carters : fixe)
- `broche` (mandrin 3 mors ; tourne autour de X)
- `chariot` (traînard + tablier ; se translate en X, position neutre : outil à x = 0.30)
  - `transversal` (enfant de chariot ; se translate en Z, position neutre : pointe d'outil à z = +0.06, y = 1.10)
    contient tourelle et outil ; un nœud vide `pointe_outil` à la pointe de l'outil
  - `volant_chariot` (enfant de chariot, tourne autour de Z), `volant_transversal` (enfant de chariot, tourne autour de Z)
- `contre_pointe` (translate en X)
- `vis_mere` (tourne autour de X), `barre_chariotage`
- `leviers` (boîte de vitesses et d'avances)
Pas de pièce brute dans le modèle : elle est générée par le code.

`public/modeles/fraiseuse.glb`, fraiseuse universelle H. Ernault-Somua Z1C. Opérateur vers +Z, colonne derrière.
- **Correction (photos)** : la Z1C est à BANC FIXE. `console` ne bouge pas ; c'est `coulisseau` (chariot de tête) qui
  monte et descend en Y sur la colonne. `tete_a` tourne autour de Z local, `tete_b` autour de X local (axes perpendiculaires).
- `bati` (socle + colonne), `console` (FIXE), `transversal` (enfant de console, translate en Z),
  `table` (enfant de transversal, translate en X), `volant_table`, `volant_console`, `volant_transversal`
- `coulisseau` (chariot porte-tête, translate en Y), `tete_a` (enfant ; première rotation), `tete_b` (enfant de tete_a ;
  seconde rotation), `broche` (enfant de tete_b, tourne sur son axe Y local ; nœud vide `nez_broche`)
Matériaux nommés : `peinture`, `peinture_2`, `acier`, `fonte`, `noir`, `laiton`, `rouge`, `plaque`.
Budget : ≤ 120 k triangles et ≤ 3 Mo par modèle, pas de texture (ou petites). Arêtes chanfreinées (bevel), normales propres.
