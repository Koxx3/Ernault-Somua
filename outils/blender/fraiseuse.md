# Fraiseuse Z1C : cinématique et démontage

Modèle : `public/modeles/fraiseuse.glb`, généré par `blender -b -t 2 -P outils/blender/fraiseuse.py`. Unités en mètres, Y vers le haut, opérateur vers +Z.

- **Architecture lue sur les photos** : banc fixe, sans console montante. La table ne fait que l'axe X. La colonne avance sur les glissières nues du banc (Z) et la tête monte sur la colonne (Y). La photo du flanc droit le montre, et `docs/recherche/machines.md` § 2 le confirme (source de forum).
- **Translations** : `table` sur X (-0,30 à +0,30), `colonne_mobile` sur Z (-0,19 à +0,06), `coulisseau` sur Y (-0,12 à +0,03). `console` et `transversal` gardent leur nom mais sont fixes. À -0,12, la pointe de fraise est au ras de la table.
- **Tête** : deux axes perpendiculaires, sans plan à 45°. `tete_a` tourne autour de son axe **Z local** (bride graduée contre le chariot de tête, -90° à +90°). `tete_b` tourne autour de son axe **X local** (bride graduée entre la cloche et le bloc de broche, -90° à +45°).
- **Repères utiles** : au repos, la broche est verticale. `tete_b` à -90° la met horizontale vers l'opérateur. `tete_a` à +90° la couche vers la droite.
- **Broche** : `broche` tourne autour de son axe **Y local**. Nœuds vides : `nez_broche` (nez) et `pointe_fraise` (bout de la fraise).
- **Volants** : `volant_table`, `volant_console` et `volant_transversal` tournent autour de leur axe **Z local**. Les photos ne disent pas quel volant du tablier commande quel axe : l'attribution est un choix.
- **Démontage** : chaque pièce porte `eclate` ([dx, dy, dz], relatif à son parent), `ordre` (0 à 1) et `nom`. Au repos, sa position est (0, 0, 0). `boite_vitesses` est un groupe : il sort de la colonne, puis ses pignons s'écartent le long des arbres.
- **Occlusion** : `COLOR_0` contient l'occlusion ambiante cuite en position neutre. Les pièces internes et la broche n'ont que leur propre ombre.
- **Reconstitution de principe** : pignons, arbres, roulements, vis, écrous, rotor et renvois coniques ne viennent d'aucun plan. Leurs nombres de dents et leurs dimensions sont inventés pour montrer le principe. Les courses ci-dessus sont celles du modèle, pas celles du constructeur.
