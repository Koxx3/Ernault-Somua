# Contrat entre lots (une page, IHM en français, code en anglais court)

Site : Vite + three 0.188 + CSS nu, aucun framework. Jetons dans `src/tokens.css` (à utiliser, ne pas en créer
d'autres couleurs). Une section = un dossier `src/<lot>/` avec `index.js` qui exporte `mount(el)` et importe son
propre `style.css`, classes préfixées par le lot (`tour-`, `atl-`, `meca-`, `lis-`). `mount` remplit `el`
(une `<section id>` déjà présente dans index.html, titre compris). Chaque lot n'écrit que dans ses fichiers.

- Lisible à 400 px de large, sans débordement horizontal. Texte ≥ 15 px, contrastes AA.
- `prefers-reduced-motion` respecté ; rendu WebGL en pause hors écran (IntersectionObserver), DPR ≤ 2.
- Aucun son. Aucune ressource externe à l'exécution : tout est dans `public/`.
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
- `bati` (socle + colonne), `console` (translate en Y), `transversal` (enfant de console, translate en Z),
  `table` (enfant de transversal, translate en X), `volant_table`, `volant_console`, `volant_transversal`
- `coulisseau` (bélier porte-tête, translate en Z), `tete_a` (enfant ; première rotation), `tete_b` (enfant de tete_a ;
  seconde rotation), `broche` (enfant de tete_b, tourne sur son axe Y local ; nœud vide `nez_broche`)
Matériaux nommés : `peinture`, `peinture_2`, `acier`, `fonte`, `noir`, `laiton`, `rouge`, `plaque`.
Budget : ≤ 120 k triangles et ≤ 3 Mo par modèle, pas de texture (ou petites). Arêtes chanfreinées (bevel), normales propres.
