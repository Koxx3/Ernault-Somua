/* Contours en pixels du cadre commun (1920 x 1280, WMTS z18) : 1947 et 1972 relevés à la main sur la photo,
   ensuite emprise du bâtiment BATIMENT0000000201316359 de la BD TOPO (lue dans site.json). */
export const FACTORY = 'BATIMENT0000000201316359';
export const TRACED = {
  1947: [[812, 671], [1030, 500], [1097, 573], [932, 721], [884, 761], [808, 692]],
  1972: [[880, 635], [1112, 432], [1160, 408], [1250, 404], [1284, 440], [1244, 478], [940, 722], [835, 800], [772, 738]],
};

export const EPOCHS = [
  { y: 1947, date: '11 juin 1947', layer: '1950-1965', text: "Les toits font le tour d'une cour, sur environ 4 800 m². La rue est bordée de jardins et de vergers. À cette date, Somua n'a pas encore absorbé Noël Ernault." },
  { y: 1972, date: '11 juillet 1972', layer: '1965-1980', text: "Le bâtiment a presque doublé : environ 9 200 m². De longues nefs parallèles filent vers le nord-est, et un second hall est apparu au sud-ouest." },
  { y: 1984, date: '13 juin 1984', layer: '1980-1995', text: "Les nefs couvrent maintenant aussi l'extrémité sud-ouest. Le second hall a été élargi." },
  { y: 2005, date: '17 juillet 2005', layer: '2000-2005', text: "Une toiture neuve percée de lanterneaux couvre l'extrémité sud-ouest. Des remorques stationnent le long du mur, côté rue." },
  { y: 2026, date: '22 mai 2026', layer: 'la plus récente', text: "Le bâtiment est toujours debout, avec la même emprise d'environ 9 300 m². Les arbres ont gagné le talus de la voie ferrée." },
];

const S = {
  worms: ['note Worms, 1945', 'https://www.wormsetcie.com/fr/archives/1945/19451208de-worms-et-cienote-sur-noel-ernault'],
  norois: ['Norois, 1972', 'https://www.persee.fr/doc/noroi_0029-182x_1972_num_73_1_3237'],
  wlis: ['Wikipédia', 'https://fr.wikipedia.org/wiki/Bombardement_de_Lisieux'],
  aab: ['Anciens de Cholet', 'https://www.aab-cholet.fr/index.php?option=com_content&view=article&id=3&Itemid=116'],
  shlS: ['Société historique de Lisieux', 'https://www.societehistoriquedelisieux.fr/?s=somua'],
  shlE: ['Société historique de Lisieux', 'https://www.societehistoriquedelisieux.fr/?s=ernault'],
  eveil: ["index des photos de L'Éveil", 'https://www.societehistoriquedelisieux.fr/archives-photos-du-journal-leveil/'],
  gambin: ['dossier Gambin, lu en résumé', 'https://patrimoine.auvergnerhonealpes.fr/dossier/IA74003501'],
  maitron: ['Maitron', 'https://maitron.fr/bailleul-michel/'],
  biblio: ['bibliographie lexovienne', 'https://www.societehistoriquedelisieux.fr/bibliographie-lisieux/'],
};

export const STORY = [
  { name: 'Noël Ernault', when: 'de 1939 à 1953', color: 'var(--b1)', facts: [
    ['Fin 1938', "Noël Ernault fonde à Paris une société de machines-outils. « Quelques mois après sa constitution, elle acquit une usine à Lisieux en vue de fabriquer elle-même des tours. »", S.worms],
    ['Octobre 1939', "Le ministère de l'Armement lui commande des tours à obus.", S.worms],
    ['Mars 1940', "« Les premiers tours sortirent en mars 1940. » L'atelier tourne avec des machines d'occasion, que la société remet elle-même en état.", S.worms],
    ['Juin 1944', "Lisieux est bombardée. Près des trois quarts de la ville sont détruits, plus de 800 personnes meurent.", S.wlis],
    ['1945', "Un prototype de tour revolver semi-automatique est prêt en mai. « Sinistrée à Lisieux », la société s'installe aussi à La Couronne, près d'Angoulême.", S.norois],
  ] },
  { name: 'Somua', when: 'de 1953 à 1962', color: 'var(--b3)', facts: [
    ['1953', "Somua, qui construit des camions, des autobus et des machines-outils, absorbe Noël Ernault.", S.norois],
  ] },
  { name: 'H. Ernault-Somua', when: 'à partir de 1962', color: 'var(--minium)', facts: [
    ['1962', "Somua s'unit à H. Ernault-Batignolles. Lisieux est l'une des six usines du nouveau groupe, avec Cholet, Moulins, Montzeron, Paris et Saint-Denis.", S.aab],
    ['Février 1966', "Une vue générale de l'usine est photographiée. Le cliché est conservé dans le fonds Sturler.", S.shlS],
    ['Octobre 1971', "La revue Entreprise normande range l'usine parmi les « entreprises dynamiques ».", S.biblio],
    ['1975 et 1976', "L'usine a son équipe de football, son prix, puis son rallye promenade au printemps 1976.", S.eveil],
    ['Automne 1976', "Les ouvriers se battent pour leur emploi. La CFDT distribue un tract le 28 octobre, la CGT organise des portes ouvertes en novembre.", S.gambin],
    ['Décembre 1979', "Michel Bailleul, ajusteur à l'usine, est élu conseiller prud'homal.", S.maitron],
    ['1980', "Un plan de l'usine est dressé au 1/200.", S.shlE],
  ] },
];
