# Modèle du tour Cholet 435 (`tour.py` vers `public/modeles/tour.glb`)

Lancer : `blender -b -t 2 -P outils/blender/tour.py` (`SANS_AO=1` pour sauter l'occlusion). Environ une minute.

## Ce qui est prouvé, ce qui est reconstitué
- **Extérieur** : formes et disposition relevées à l'œil sur les photos. Cotes estimées, sauf la largeur du banc (312 mm)
  et le fourreau (72 mm), tirés de `docs/recherche/machines.md`.
- **Intérieur : reconstitution de principe.** La chaîne vient de la notice (`docs/recherche/boite.md`) : moteur, baladeur
  double 31/21, arbre intermédiaire 37/32/41, baladeur triple 46/51/42, poulies de 155 et 134 mm, six courroies,
  41/112 puis 43/63 (1/4) ou 14/82 (1/16), clabot de volée.
  Les nombres de dents sont exacts. Modules, largeurs, position des arbres, flasques, fourchettes, roulements,
  moteur, accouplement et graissage sont inventés pour que l'ensemble tienne et s'engrène.
- **Extrapolés** : chapeau du palier avant (il permet de sortir la broche par le haut), porte latérale, armoire électrique,
  câbles, dosseret, découpage des tôles. Les textes des plaques sont simulés par des traits.

## Vue éclatée
Chaque nœud porte trois propriétés (`userData` dans three.js) :
- `eclate` = [dx, dy, dz] en mètres, relatif au parent : les vecteurs s'ajoutent le long de la hiérarchie ;
- `ordre` = départ dans la séquence, de 0 à 1 ;
- `nom` = nom d'atelier.

Règles à garder à l'exécution :
- même durée de mouvement pour toutes les pièces ; `broche`, `poupee`, `banc` et `palier_av` partent ensemble ;
- les pièces de la broche et du harnais s'écartent sur leur axe après être sorties du carter (`ordre` plus grand que leur groupe) ;
- vis-mère, barres, palier, boîte des avances et tablier avancent ensemble, car les barres traversent le tablier.

Simplifications : les courroies sortent à travers la tôle du haut du socle ; les pièces du groupe `broche` tournent avec lui.
En volée, sur la vraie machine, la poulie tourne librement autour de la broche quand le clabot est ouvert.

## Occlusion par sommet (`COLOR_0`)
Le chariot et la contre-poupée n'assombrissent pas le bâti qu'ils quittent. Mandrin, volants, vis-mère et pièces internes
sont cuits seuls. Normales sur 16 bits (`KHR_mesh_quantization`, lue d'origine par `GLTFLoader`).
