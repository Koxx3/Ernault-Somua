/* Une machine par entrée. Cotes en millimètres, sources dans docs/recherche/gamme.md et machines.md.
   box : [x0, largeur, hauteur] du dessin ; approx : encombrement non sourcé, ou sources en désaccord. */
export const machines = [
  {
    id: 'ern28', kind: 'tour', name: 'Tour Ernault', type: 'Tour parallèle', tone: 'fonte', box: [-30, 2370, 1340], approx: true,
    when: 'Photographié en 1928 à l\'Institut électromécanique.',
    text: 'Les engrenages, les volants et la vis restent à découvert. Le banc et les pieds sont en fonte, et les pièces en mouvement passent à portée de main.',
    facts: [],
    note: 'Modèle et cotes inconnus : dessin d\'après la photo et un tour Ernault ancien.',
    photo: { file: 'tour-parallele-ernault-institut-electromecanique.jpg', w: 1280, h: 964, alt: 'Deux élèves devant un tour parallèle Ernault dans un atelier, en 1928', credit: 'Agence Meurisse, 1928, domaine public', url: 'https://commons.wikimedia.org/wiki/File:Institut_Electrom%C3%A9canique_-_%C3%A9l%C3%A8ve_au_tour_parall%C3%A8le_Ernault_-_btv1b9040055c.jpg' },
    sources: [['Photo de 1928, Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Institut_Electrom%C3%A9canique_-_%C3%A9l%C3%A8ve_au_tour_parall%C3%A8le_Ernault_-_btv1b9040055c.jpg']],
  },
  {
    id: 'hn200', kind: 'tour', name: 'HN 200', type: 'Tour parallèle', tone: 'vert', box: [-40, 2360, 1330],
    when: 'H. Ernault-Batignolles. Fiche technique datée de 1954.',
    text: 'Le long bac recueille les copeaux et l\'huile sur toute la longueur, entre deux socles séparés. Le HN 250 reprend le même dessin avec 250 mm de hauteur de pointes.',
    facts: [['Hauteur de pointes', '200 mm'], ['Diamètre au-dessus du banc', '410 mm'], ['Diamètre dans le rompu', '610 mm'], ['Broche', '18 vitesses, 32 à 1600 tr/min'], ['Alésage de broche', '41 mm'], ['Moteur', '7 ch'], ['Longueur', '1267 mm, plus l\'entre-pointes']],
    note: 'Dessiné avec 1 m entre pointes et 1230 mm de haut.',
    sources: [['Fiche du Bureau des temps élémentaires, 1954 (usinages.com)', 'https://www.usinages.com/threads/h-ernault-batignolles-hn-200.141796/']],
  },
  {
    id: 'fh1', kind: 'fraiseuse', name: 'Somua FH1', type: 'Fraiseuse à console', tone: 'gris', box: [-110, 1420, 1790], approx: true,
    when: 'Vendue sous la marque Somua seule.',
    text: 'La table monte et descend avec sa console, le long de glissières verticales. La broche horizontale sort de la colonne, sous la tête verticale que montre le dessin.',
    facts: [['Broche horizontale', 'cône SA 45'], ['Moteur', '5 ch']],
    note: 'Chiffres donnés par des propriétaires. Encombrement non trouvé : proportions prises sur photos.',
    sources: [['Discussion sur la FH1, usinages.com', 'https://www.usinages.com/threads/fraiseuse-somua-fh1-table-bloquee.77214/'], ['Photos d\'une FH1, usinages.com', 'https://www.usinages.com/threads/une-nouvelle-somua-fh1.92425/']],
  },
  {
    id: 'ac280', kind: 'tour', name: 'AC 280', type: 'Petit tour parallèle', tone: 'creme', box: [-20, 1620, 1270],
    when: 'Vu sous les marques Ernault-Batignolles et Ernault-Somua.',
    text: 'Le socle est un caisson plein, et non deux pieds. Sur certains exemplaires, des soufflets protègent le banc et la vis des copeaux.',
    facts: [['Hauteur de pointes', '140 mm'], ['Entre-pointes', '500 mm'], ['Diamètre au-dessus du banc', '280 mm'], ['Broche', '18 vitesses, jusqu\'à 2500 tr/min'], ['Moteur', '4 ch'], ['Encombrement', '1580 × 635 × 1190 mm'], ['Poids', '900 à 1050 kg selon les annonces']],
    sources: [['Annonce CPMO', 'https://www.cpmo.fr/fr/tour-a-charioter-fileter-occasion/506-tour-a-charioter-fileter-ernault-batignolles-ac-280-occasion.html'], ['Annonce Machines Service', 'http://www.machines-service.fr/stock/id0000540_fr.php'], ['Fiche Exapro', 'https://www.exapro.com/sp/ernaultsomua-ac280-15961/']],
  },
  {
    id: 'c435', kind: 'tour', name: 'Cholet 435', type: 'Tour parallèle', tone: 'celadon', box: [-10, 2700, 1420],
    when: 'H. Ernault-Somua. Exemplaire de 1980.',
    text: 'Vitesses et avances se choisissent sur la face de la poupée, avec deux leviers en V et une série de boutons. La même famille compte aussi les Cholet 350, 550 et 660.',
    facts: [['Hauteur de pointes', '200 mm'], ['Entre-pointes', '1000 mm'], ['Diamètre au-dessus du chariot', '230 mm'], ['Broche', '18 vitesses, 32 à 1600 tr/min'], ['Moteur', '10 ch'], ['Encombrement', '2670 × 840 × 1400 mm'], ['Poids', '1760 kg, tableau des poids Cholet']],
    note: 'Année et encombrement relevés sur un exemplaire, vitesses et moteur sur un autre.',
    sources: [['Annonce Exapro, machine de 1980', 'https://www.exapro.com/ernault-somua-cholet-435-hh5-p260428229/'], ['Annonce Vamo', 'https://www.vamo.fr/details-tour+a+metaux+occasion+ernault+cholet+435-156.html'], ['Tableau des poids, usinages.com', 'https://www.usinages.com/threads/tour-ernault-somua-hn-350-400-500.60532/']],
  },
  {
    id: 'j730', kind: 'tour', name: 'Jupiter 730', type: 'Tour de grande capacité', tone: 'vert', box: [40, 3745, 1800],
    when: 'H. Ernault-Somua, usine de Moulins.',
    text: 'Le plateau à quatre mors indépendants serre aussi des pièces qui ne sont pas rondes. Le banc est rompu près de la broche, ce qui laisse passer des diamètres plus grands.',
    facts: [['Entre-pointes', '1500 mm'], ['Diamètre au-dessus du banc', '730 mm'], ['Diamètre dans le rompu', '860 mm'], ['Alésage de broche', '76 mm'], ['Broche', '32 à 1600 tr/min'], ['Puissance de broche', '15 kW'], ['Encombrement', '3745 × 1500 × 1800 mm']],
    sources: [['Annonce Aptint', 'https://www.aptint.com/fr/machines-outil-occasion/tours-paralleles/ernault-jupiter-730-730-x-1500-mm_8461'], ['Historique de Somab, Moulins', 'https://www.somab.fr/pages/historique-hes-ernault-somua/']],
  },
  {
    id: 'z1c', kind: 'fraiseuse', name: 'Z1C', type: 'Fraiseuse universelle', tone: 'celadon', box: [-210, 1790, 1590], approx: true,
    when: 'H. Ernault-Somua. Exemplaire de 1969.',
    text: 'La table reste à hauteur constante : c\'est la tête qui monte et descend sur la colonne, derrière. Cette tête s\'oriente dans deux plans, pour présenter la fraise de biais.',
    facts: [['Table', '1200 × 300 mm'], ['Course en longueur', '710 mm'], ['Course verticale', '400 mm'], ['Broche', '12 vitesses, 40 à 2000 tr/min, cône ISO 40'], ['Puissance de broche', '2,2 kW'], ['Poids', '1350 kg']],
    note: 'Les annonces se contredisent sur l\'encombrement : la table de 1200 mm a servi d\'étalon.',
    sources: [['Annonce Kraffter', 'https://www.krafftermachinetools.fr/machines/detail/148/ernault-somua-z1c/'], ['Annonce Machineseeker, machine de 1969', 'https://www.machineseeker.fr/ernault-somua-z1c/i-20804767']],
  },
  {
    id: 'z3cl', kind: 'fraiseuse', name: 'Z3 CL', type: 'Fraiseuse à banc fixe', tone: 'olive', box: [-70, 2720, 1610],
    when: 'H. Ernault-Somua.',
    text: 'La table de deux mètres glisse sur un banc qui ne monte ni ne descend. Le coffret jaune, au bout de son bras, met les commandes près de l\'opérateur.',
    facts: [['Table', '2000 × 370 mm'], ['Course en longueur', '1600 mm'], ['Course transversale', '320 mm'], ['Course verticale', '440 mm'], ['Broche', '32 à 1600 tr/min'], ['Encombrement', '2700 × 1700 × 1600 mm'], ['Poids', '2500 kg']],
    sources: [['Annonce GMO', 'https://www.gmo.fr/machine-occasion/863/fraiseuse-ernault-somua-z3cl']],
  },
  {
    id: 'cnhes', kind: 'cn', name: 'Machine HES', type: 'Commande numérique', tone: 'ocre', box: [40, 3030, 2000], approx: true,
    when: 'H. Ernault-Somua, au lycée Albert-Claveille de Périgueux.',
    text: 'Un carénage fermé remplace les volants et les leviers. L\'écran, le clavier et l\'arrêt d\'urgence sont réunis en façade, à côté de la porte.',
    facts: [],
    note: 'Modèle non identifié : dessin d\'après la photo.',
    photo: { file: 'machine-cn-hes-lycee-albert-claveille.jpg', w: 1200, h: 913, alt: 'Machine à commande numérique H. Ernault-Somua ocre et noire dans un atelier de lycée', credit: 'Cjp24, CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Lyc%C3%A9e_Albert-Claveille_08.jpg' },
    sources: [['Photo, Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Lyc%C3%A9e_Albert-Claveille_08.jpg']],
  },
  {
    id: 'hes32', kind: 'cn', name: 'HES 32', type: 'Tour à commande numérique', tone: 'blanc', box: [-10, 4360, 2270],
    when: 'Marque Ernault-Toyoda, après la reprise par Toyoda en 1985.',
    text: 'La tourelle porte douze outils et présente le suivant toute seule. Un convoyeur sort les copeaux par la droite.',
    facts: [['Broche', '200 à 4000 tr/min'], ['Puissance de broche', '22 kW'], ['Alésage de broche', '79,5 mm'], ['Tourelle', '12 postes, VDI 40'], ['Commande', 'NUM'], ['Encombrement', '4355 × 2280 × 2270 mm'], ['Poids', '6500 kg']],
    sources: [['Annonce Aptint', 'https://www.aptint.com/en/used-second-hand-machinery/cnc-lathes/ernault-toyoda-hes-32-cnc_5942'], ['Historique de Somab', 'https://www.somab.fr/pages/historique-hes-ernault-somua/']],
  },
];

export const kinds = [['tout', 'Toutes'], ['tour', 'Tours'], ['fraiseuse', 'Fraiseuses'], ['cn', 'Commande numérique']];
