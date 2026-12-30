# Bande son de l'atelier : sources, licences, montage

Relevé du 30 décembre 2026. Les fiches des sons retenus décrivent des enregistrements ; aucune ne mentionne de synthèse. La seule chose
calculée est la réverbération légère de l'atelier, ajoutée à l'écoute. Les licences ont été lues sur la page de chaque son.

## Sons retenus

| Fichier (`public/sons/`) | Ce qu'on entend | Auteur | Licence | Page |
|---|---|---|---|---|
| `tour.mp3` (boucle, 30 s), `arret.mp3` | Vieux tour Atlas à courroies, des années 1940 selon l'auteur, broche à vide, puis coupure et ralentissement | KeyKrusher | **CC BY 4.0** | https://freesound.org/people/KeyKrusher/sounds/160545/ |
| `copeau.mp3` (boucle, 20 s), `demarrage.mp3` | Tour Atlas qui tourne de l'acier avec un outil émoussé ; démarrage du moteur à induction | rocdonald | CC0 1.0 | https://freesound.org/people/rocdonald/sounds/530768/ |
| `fraiseuse.mp3` (boucle, 9 s) | **Perceuse à colonne** qui perce de l'acier. Elle tient lieu de fraiseuse : aucune vraie fraiseuse libre n'a été trouvée | MattRuthSound | **CC BY 4.0** | https://freesound.org/people/MattRuthSound/sounds/382952/ |
| `atelier.mp3` (boucle, 32 s, stéréo) | Atelier de poutres en acier : meules, soudage, machines au loin | jodybruchon | CC0 1.0 | https://freesound.org/people/jodybruchon/sounds/475217/ |
| `usine.mp3` (boucle, 36 s, stéréo) | Grande halle d'usine, pont roulant, moteurs électriques | craigsmith | CC0 1.0 | https://freesound.org/people/craigsmith/sounds/438133/ |
| `clac-1`, `clac-2`, `clac-3` | Leviers d'un vieux tracteur Fordson Major (gaz, starter, vitesses), prise de 1993 | YleArkisto (Yle, Finlande) | **CC BY 4.0** | https://freesound.org/people/YleArkisto/sounds/333999/ |
| `clac-4` | Levier métallique de taille moyenne que l'on bascule | timgormly | CC0 1.0 | https://freesound.org/people/timgormly/sounds/151271/ |
| `chute-1` à `chute-4` | Fil d'acier dur, court et tordu, lâché sur un sol froid (tient lieu de copeau) | MeanRaccoon | CC0 1.0 | https://freesound.org/people/MeanRaccoon/sounds/829694/ |
| `chute-5` | Barre en tôle d'acier qui tombe | Joseph Sardin, BigSoundBank | CC0 1.0 | https://bigsoundbank.com/falling-sheet-steel-bar-3-s1773.html |
| `chute-6` | Idem | Joseph Sardin, BigSoundBank | CC0 1.0 | https://bigsoundbank.com/falling-sheet-steel-bar-5-s1775.html |

Ces machines ne sont pas des Ernault-Somua. Aucun enregistrement libre d'une machine de la marque n'a été trouvé pendant
cette recherche, qui a été courte. Le site ne doit donc pas présenter ces sons comme ceux des tours de Lisieux.

## Mentions obligatoires

La licence CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/deed.fr) demande de nommer l'auteur, de donner le lien et
la licence, et de signaler les modifications. Texte proposé pour la section des sources :

> Sons : « lathe atlas 6inch idling » par KeyKrusher, « Drillpress running, drilling hole in metal » par MattRuthSound
> et « Lever sounds of an old tractor » par YleArkisto (Freesound, CC BY 4.0),
> extraits coupés, filtrés et mis en boucle. Autres enregistrements : rocdonald, jodybruchon, craigsmith,
> timgormly, MeanRaccoon (Freesound, CC0) et Joseph Sardin (BigSoundBank, CC0).

`src/son/index.js` exporte la même liste sous le nom `CREDITS`.

## Écartés

- Freesound 765968 (« Milling Machine ») : la description dit « Milling machine running », mais l'étiquette « Synthetic » laisse craindre un son fabriqué.
- Freesound 94127 (« Clank1 ») : la fiche ne dit pas ce qui a été enregistré.
- Freesound 783832, 783833 et 783835 (« Milling Machine motor », « Milling Machine cutting metal », « Lathe motor sound ») :
  CC0, mais la fiche dit « Synthesized sound ».
- Freesound 385943 (« Ambience, Machine Factory, A ») : ambiance fabriquée à partir de bruits d'imprimante.
- BigSoundBank 3062 et 3063 (« Industrial switch ») : fiche « created on a computer ». 3061, de la même série : fiche non lue.
- BigSoundBank 0779 (« Metal grinding ») : c'est une casserole dans un évier.
- Freesound 624285 (tour et marteau) : coups de marteau saturés sur presque toute la prise.
- BigSoundBank 0749, 0503, 0502, 0504 : vraies usines, mais traitement de surface de l'aluminium. Gardés en réserve.
- Wikimedia Commons : rien d'utile sur les mots cherchés (tour, atelier, usine, fraiseuse).

## Origine des fichiers

Les fichiers de Freesound sont les versions d'écoute MP3 en haute qualité, servies sans compte par le site. L'original
demande une inscription, qui n'a pas été faite. La licence porte sur l'œuvre. La prise 475217 a été téléchargée
en partie (205 s sur 675 s), ce qui suffit à l'extrait. Les fichiers de BigSoundBank sont les MP3 du site.

## Montage

- Outil : ffmpeg et numpy ; scripts et originaux hors du dépôt, dans `~/.cache/somua-t/son/`.
- Extraits (début dans la source) : atelier 146 s, usine 63 s, tour 4 s, copeau 50 s, perceuse 0,35 s, démarrage 7,85 s, arrêt 41,3 s.
- Boucles : dérives lentes de niveau égalisées, fondu croisé d'environ 1,5 s à puissance constante. Chaque boucle est prolongée de
  0,25 s à chaque bout, et le lecteur boucle à l'intérieur : le bourrage du MP3 ne crée donc pas de trou.
- Coupe : aigus adoucis au-dessus de 3,8 kHz. Graves inutiles filtrés et crêtes rares adoucies partout.
- Poids total : 1,60 Mo, chargé seulement quand le visiteur active le son.

## Contrôle

Les spectrogrammes, les niveaux et les raccords ont été regardés en image. Écart entre échantillons au raccord inférieur au 99,9e centile
du reste de la boucle, pour les cinq boucles. **Personne n'a encore écouté le résultat** : le mélange, la hauteur des clacs et le
réalisme sont à juger à l'oreille.
