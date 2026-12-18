// Youtopia : données de l'histoire.
// Tous les chiffres viennent des notebooks notebooks/Histoire/Acte_1.ipynb (A1), Acte_3.ipynb (A3),
// Chapter_4.ipynb (C4), Chapitre_5.ipynb (C5) et Chapitre_6.ipynb (C6),
// vérifiés valeur par valeur contre leurs sorties. La source de chaque bloc est indiquée en commentaire
// (« A1 cell 29 » = Acte_1.ipynb, cellule 29 en partant de 0). Les cellules lancées à part pour le site
// (export du 30.11, top 1 % de la ville du 01.12) sont signalées.
// null = valeur pas encore disponible : le site affiche « à fournir » (voir README).

/* ========================== CANTONS ========================== */
// Colonnes :
//  pop    nombre d'habitants (chaînes)                          A1 1.1 cell 8
//  subs   part des abonnés de la ville, en %                    A1 1.1 cell 8
//  y06    part des habitants arrivés en 2006 qui s'installent ici, %   A1 1.3 cell 20 (valeurs exactes : export du 30.11)
//  y18    idem pour 2018                                        A1 1.3 cell 20 (valeurs exactes : export du 30.11)
//  top1   abonnés gardés par le top 1 % de l'arrondissement, %  A1 3.1 cell 34
//  effs   habitants équivalents / nombre d'habitants            A1 ch. 2 cell 29
//  stay   part des vidéos publiées dans son arrondissement, %   A1 1.4 cell 26 (colonne videos)
//  gini   Gini des salaires (vues de l'année 2018)              A3 3.5 cell 34
//  gini99 Gini des salaires sans le top 1 %                     A3 3.5 cell 34
//  lost   salaires perdus si le top 1 % part, en %              A3 3.5 cell 34
//  t10    abonnés du top 10 % [IC 95 %], en %                   A3 3.3 cell 27
//  apex   millionnaires et milliardaires (top 1 % de l'arrondissement en salaire)   A3 3.4 cell 30
//  ageR / ageA  âge médian (ans) : reste / top 1 %              A3 3.4 cell 31
//  gpct   percentile médian des leaders (ancien §4.5, plus utilisé par le site)
//  stayV  part des vues restées dans son arrondissement, %      A1 1.4 cell 26 (colonne views)
const RAW = [
  // name, cat, pop, subs, y06, y18, top1, effs, stay, gini, gini99, lost, t10, t10lo, t10hi, apex, ageR, ageA, gpct, stayV
  ["Mélodie","Music",                     24285,21.1,21.3,10.4,41.1,.129,89.0,.868,.780,45.7,78.6,77.3,79.8,222,6.2,7.1,99.7,93.2],
  ["Spectacle","Entertainment",           22951,24.0,15.1,19.8,30.7,.188,77.1,.875,.805,42.7,73.2,72.1,74.4,200,4.8,5.7,99.7,80.8],
  ["Ludie","Gaming",                      20143,12.1,11.4,16.4,30.6,.198,91.5,.826,.756,34.2,70.4,68.6,72.2,181,4.8,5.6,99.2,89.5],
  ["Confidence","People & Blogs",         18413,8.5,7.1,27.6,30.2,.221,77.3,.823,.743,36.6,68.7,67.0,70.3,148,3.9,3.0,99.0,76.8],
  ["Atelier","Howto & Style",             11875,8.2,7.3,4.4,26.7,.242,80.7,.839,.749,40.9,65.9,63.7,68.2,111,5.7,4.9,99.2,86.8],
  ["Académie","Education",                 7803,6.2,5.8,3.7,28.6,.207,78.1,.898,.798,54.6,70.8,68.2,73.5, 71,5.8,4.3,99.4,83.0],
  ["Cinémathèque","Film & Animation",      6875,4.7,4.5,6.1,30.4,.192,73.7,.878,.814,41.6,73.1,70.4,75.3, 60,5.0,4.8,99.5,80.8],
  ["Stade","Sports",                       5148,2.8,5.4,1.9,31.7,.189,89.3,.824,.743,36.7,69.9,65.3,74.3, 48,6.3,7.7,98.8,89.0],
  ["Laboratoire","Science & Technology",   4864,2.8,5.0,2.1,28.7,.225,81.5,.813,.726,36.6,69.3,66.1,71.7, 45,5.7,6.9,99.2,81.5],
  ["Farce","Comedy",                       3767,4.8,3.9,2.9,26.0,.215,65.8,.836,.781,31.6,70.7,68.2,72.7, 34,5.2,5.4,99.8,74.0],
  ["Mécanique","Autos & Vehicles",         3705,1.2,4.9,1.2,21.1,.331,86.7,.714,.664,19.4,59.0,55.8,61.7, 35,7.0,6.2,97.6,88.1],
  ["Gazette","News & Politics",            2263,2.0,2.7,1.6,23.8,.237,86.9,.846,.795,31.8,69.4,66.2,72.2, 21,6.2,8.5,99.5,81.6],
  ["Escale","Travel & Events",             1989,0.6,2.9,0.7,20.9,.333,72.7,.751,.679,26.9,59.9,55.8,63.2, 19,6.6,8.7,96.8,76.4],
  ["Ménagerie","Pets & Animals",           1292,0.7,1.3,0.8,24.1,.258,82.3,.812,.742,32.3,66.5,60.1,71.7, 12,6.2,5.2,98.9,86.1],
  ["Concorde","Nonprofits & Activism",      969,0.3,1.3,0.2,33.6,.189,76.9,.784,.689,34.6,62.2,47.2,76.3, 10,8.2,7.9,94.9,69.5],
];
// Habitants de chaque arrondissement qui font partie du top 1 % de TOUTE la ville (abonnés, fichier des chaînes :
// les len(channels)//100 = 1 364 chaînes les plus abonnées). À remplir avec la sortie de la cellule « top 1 % ville »
// (voir README). Sortie du 01.12 : 136 470 chaînes -> 1 364 dans le top 1 %, 0 sans catégorie (total vérifié = 1 364).
export const TOP1_VILLE = {n: 1364, byCat: {"Entertainment": 385, "Music": 341, "Gaming": 127, "People & Blogs": 94, "Comedy": 86,
  "Howto & Style": 82, "Education": 78, "Film and Animation": 69, "Science & Technology": 36, "News & Politics": 30, "Sports": 23,
  "Pets & Animals": 6, "Autos & Vehicles": 3, "Travel & Events": 3, "Nonprofits & Activism": 1}};
export const CANTONS = RAW.map(([name,cat,pop,subs,y06,y18,top1,effs,stay,gini,gini99,lost,t10,t10lo,t10hi,apex,ageR,ageA,gpct,stayV]) =>
  ({name,cat,pop,subs,y06,y18,top1,effs,stay,gini,gini99,lost,t10,t10lo,t10hi,apex,ageR,ageA,gpct,stayV,
    g1: TOP1_VILLE.byCat ? (TOP1_VILLE.byCat[cat] ?? TOP1_VILLE.byCat[cat.replace('&', 'and')] ?? 0) : null}));
// Habitants « équivalents » de chaque arrondissement (abonnés), arrondis à l'unité — A1 ch. 2 cell 29 (effective_channels)
export const EFF_N = {"Music": 3137, "Entertainment": 4303, "Sports": 971, "Nonprofits & Activism": 183, "Film and Animation": 1321, "Gaming": 3985, "Education": 1613, "Comedy": 812, "People & Blogs": 4072, "Science & Technology": 1092, "News & Politics": 537, "Howto & Style": 2868, "Pets & Animals": 334, "Autos & Vehicles": 1228, "Travel & Events": 662};
export const byName = Object.fromEntries(CANTONS.map(c => [c.name, c]));

/* ========================== PAYS ENTIER ========================== */
export const NATION = {
  citizens: 136470, videos: 72924794, first: 2005, last: 2019,        // A1 prologue cell 5
  shannon: 2.336, effPop: 10.34, effSubs: 9.17, simpson: .882, simpsonSubs: .859, // A1 1.2 cell 14
  eff07: 11.7, eff17: 9.5, eff18: 8.2, born2005: 445, born2019: 1057, // A1 1.3 cell 18 (texte de la cellule 19)
  top4: 62.9, top4w: 63.7,                                             // A1 1.1 cell 11
  sameCanton: 88.0,                                                    // A1 1.4 cell 24
};

// Classes sociales, 2018 : parts (%) des abonnés (fortune) et des salaires (revenu, vues de l'année) par classe.
// Ville entière = 120 866 habitants de l'Acte 3 ; Mélodie = Music seule. Calcul de A3 2.1 et 3.1 (cells 5 et 18) ;
// valeurs de la cellule d'export (30.11), même coupe par position, en attendant le Run All d'Acte_3.
// Classes de la doc (v6) : bottom50 = rangs 0-50, middle40 = 50-90, upper9 = 90-99, top1 = 99-100.
// middle40 = somme des anciennes tranches 50-75 et 75-90 de l'export, chacune arrondie à 0,1 :
// à ±0,1 près, donc affichée sans décimale. Le top 0,1 % (99,9-100) n'est pas séparé dans l'export du 30.11 :
// la section 7 v2 du notebook le calcule (clés top1 = 99-99,9 et top01 = 99,9-100 dans le nouvel export).
export const CLASSES = {"fortune": {"bottom50": 4.2, "middle40": 22.7, "upper9": 40.1, "top1": 23.2, "top01": 9.8}, "revenu": {"bottom50": 2.2, "middle40": 17.2, "upper9": 36.5, "top1": 26.8, "top01": 17.3}};
export const CLASSES_MELODIE = {"fortune": {"bottom50": 3.4, "middle40": 18.0, "upper9": 37.9, "top1": 29.9, "top01": 10.8}, "revenu": {"bottom50": 2.2, "middle40": 16.6, "upper9": 35.6, "top1": 28.6, "top01": 17.1}};

// Gini dans le temps (A3 3.2 cells 21 et 23) : population entière vs panel fixe de 83 612 habitants
export const GINI_TIME = {
  years: [2016, 2017, 2018],
  fortune: [.832, .820, .805], revenu: [.869, .865, .865],
  fortunePanel: [.833, .822, .816], revenuPanel: [.870, .874, .881],
};

// Les 10 plus gros salaires de 2018 (vues de l'année, milliards) — A3 3.4 cell 30.
// "type" = notre lecture du nom de la chaîne (pas une mesure).
export const TOP10 = [
  ["T-Series", "Mélodie", 35.2, "music label (India)"],
  ["Cocomelon – Nursery Rhymes", "Académie", 29.03, "kids"],
  ["Zee TV", "Spectacle", 22.73, "TV channel (India)"],
  ["SET India", "Spectacle", 18.04, "TV channel (India)"],
  ["ABS-CBN Entertainment", "Spectacle", 12.43, "TV channel (Philippines)"],
  ["SAB TV", "Spectacle", 11.86, "TV channel (India)"],
  ["Movieclips", "Cinémathèque", 9.85, "media (film)"],
  ["Kids Diana Show", "Spectacle", 9.81, "kids"],
  ["WWE", "Stade", 9.13, "entertainment company"],
  ["Zee Music Company", "Mélodie", 8.30, "music label (India)"],
];
export const APEX = {n: 1217, of: 120866, mediaApex: 7.0, mediaRest: 3.9, ageApex: 5.6, ageRest: 5.3, p: .014, r: .04,
  notGlobalTop1: 276};                                                  // A3 3.4 cells 30, 31 (notGlobalTop1 : ancien §4.5, plus utilisé)

export const SWISS_GINI = .33;   // ordre de grandeur cité dans A3 3.2 (texte « Ce qu'on voit »)

/* ========================== CHAPITRE IV : l'ascenseur social ========================== */
// notebooks/Histoire/Chapter_4.ipynb (C4) : premier lundi de septembre 2016 à 2019, trois passages d'un an, classes de toute la ville
// recalculées chaque septembre (rangs par vues cumulées, ou par abonnés). Chiffres imprimés par le notebook :
export const CH4 = {
  snapshots: [['2016', 58205], ['2017', 107046], ['2018', 122311], ['2019', 129868]],   // C4 cell 3 (habitants observés)
  transitions: 284116,                                                                   // C4 cell 14
  views: {stay: 84.1, up: 8.2, down: 7.7}, subs: {stay: 81.2, up: 8.8, down: 10.0},   // C4 cell 14 (texte imprimé)
  eligible: 3, lowCat: ['Gaming', 15.5], highCat: ['Entertainment', 18.2],               // C4 cell 9 et 14 (vues)
  cohort2016: {top1From: 565, top1To: 3, bottom: 28566, aboveMedian2019: 6473},           // C4 texte de la cellule 18
  crossing: {views: [31.8, 25.8], subs: [42.2, 30.9]},                                   // C4 texte de la cellule 20 : [mêmes habitants, tous les habitants observés]
  // Figure « la route vers le Centre » (story.html du chapitre 4) : nombres de passages d'un an, par vues cumulées, réunis sur 2016-2019.
  // Lignes = classe de départ, colonnes = classe un an plus tard : Bottom 50, 50-75, 75-90, 90-99, top 1 (99-100).
  // Même échantillon que le notebook : 284 116 passages, dont 142 438 partis du Bottom 50 % (C4 cell 7).
  rings: ['Outskirts', 'Terraces', 'Gardens', 'Heights', 'Centre'],
  bands: ['Bottom 50%', '50–75%', '75–90%', '90–99%', 'Top 1%'],
  flows: {
    "All cantons": [[123620, 15910, 2465, 438, 5], [13839, 49738, 6777, 570, 1], [118, 12121, 26833, 3368, 10], [0, 363, 6813, 17860, 416], [0, 0, 77, 687, 2087]],
    "Comedy": [[2743, 478, 122, 12, 1], [333, 1311, 200, 16, 0], [7, 333, 825, 133, 0], [0, 13, 202, 663, 12], [0, 0, 4, 23, 98]],
    "Education": [[8491, 787, 118, 33, 0], [960, 2891, 355, 27, 0], [2, 612, 1205, 174, 1], [0, 9, 263, 784, 20], [0, 0, 0, 28, 112]],
    "Entertainment": [[17093, 2940, 621, 140, 1], [1956, 7543, 1341, 178, 1], [26, 1824, 4698, 852, 3], [0, 50, 1172, 3998, 152], [0, 0, 15, 152, 596]],
    "Film and Animation": [[6007, 848, 129, 20, 1], [634, 2383, 379, 28, 0], [12, 571, 1237, 219, 0], [0, 21, 340, 1040, 40], [0, 0, 3, 45, 127]],
    "Gaming": [[20082, 2617, 348, 61, 0], [1923, 6694, 922, 64, 0], [11, 1649, 3771, 423, 1], [0, 60, 983, 2813, 18], [0, 0, 14, 127, 236]],
    "Howto & Style": [[13900, 1079, 139, 27, 1], [1342, 4205, 469, 40, 0], [11, 934, 2223, 218, 0], [0, 28, 382, 1163, 16], [0, 0, 4, 10, 52]],
    "Music": [[19529, 2730, 410, 60, 0], [2944, 10873, 1312, 101, 0], [21, 2830, 5965, 603, 5], [0, 67, 1660, 4032, 92], [0, 0, 13, 166, 650]],
    "News & Politics": [[1367, 272, 49, 8, 0], [251, 968, 149, 21, 0], [1, 266, 661, 95, 0], [0, 10, 187, 481, 20], [0, 0, 4, 32, 48]],
    "People & Blogs": [[18031, 2074, 306, 51, 1], [1194, 4485, 737, 47, 0], [10, 780, 2002, 303, 0], [0, 24, 327, 907, 23], [0, 0, 4, 33, 83]],
    "Science & Technology": [[4887, 549, 61, 5, 0], [598, 2064, 214, 14, 0], [3, 491, 998, 82, 0], [0, 16, 277, 500, 8], [0, 0, 5, 12, 26]],
    "Sports": [[4366, 570, 76, 8, 0], [749, 2416, 292, 18, 0], [7, 741, 1275, 124, 0], [0, 22, 384, 704, 9], [0, 0, 2, 19, 33]]
  },
};

/* ========================== CHAPITRE V : travail et réussite ========================== */
// notebooks/Histoire/Chapitre_5.ipynb (C5). Habitants suivis chaque année : au moins 10 000 abonnés au début de l'année.
// Classes de chaque arrondissement en 2017-18, en % des habitants de l'arrondissement : [Bottom 50, Middle 40, Top 10].
// Nombres écrits sur la figure de C5 cell 5 (arrondis à l'unité par le notebook : la somme peut faire 99 ou 101).
// Top 10 = Upper 9 + Next 0,9 + Top 0,1 réunis. Clés = noms des catégories dans le notebook.
export const CLASSES_C5 = {
  "Comedy": [38, 42, 20], "Entertainment": [45, 41, 13], "Howto & Style": [45, 44, 11], "Gaming": [49, 40, 11],
  "Music": [51, 39, 10], "Film and Animation": [53, 38, 9], "Education": [50, 42, 8], "News & Politics": [51, 41, 8],
  "Science & Technology": [53, 39, 8], "People & Blogs": [56, 37, 7], "Pets & Animals": [56, 38, 7], "Sports": [54, 39, 7],
  "Autos & Vehicles": [59, 37, 4], "Travel & Events": [64, 33, 3], "Nonprofits & Activism": [64, 35, 2],
  ville: [50, 40, 10],
};
CANTONS.forEach(c => { [c.c5b50, c.c5m40, c.c5t10] = CLASSES_C5[c.cat] ?? CLASSES_C5[c.cat.replace('&', 'and')]; });
export const CH5 = {
  followed: [44523, 68520, 98076],               // C5 cell 3 (observed_at_end) : 2016-17, 2017-18, 2018-19
  growthSame: [16, 72], growthNext: [10, 39],    // C5 texte des cellules 14 et 16 (figures des cellules 13 et 15) :
                                                 // croissance médiane (%), volume de 2017-18, sans vidéo visible -> plus de 7 vidéos/semaine
  years: ['2016-17', '2017-18', '2018-19'],
  classes: ['Bottom 50%', 'Middle 40%', 'Upper 9%', 'Next 0.9%', 'Top 0.1%'],
  score: [[53.7, 47.4, 42.5, 40.1, 39.1], [53.0, 48.1, 42.8, 39.7, 36.9], [51.9, 48.7, 45.9, 43.3, 44.0]],   // C5 cell 24 (une ligne par année)
  growthViews: .77, growthClass: .32, viewsClass: .24,   // C5 cell 22 (Spearman, 2017-18)
  pearsonVolGrowth: .03, spearmanVolGrowth: .28,          // C5 cell 27 (ligne imprimée, 2017-18)
  volSuccess: [.31, .32, .38], volClass: .08,             // C5 cell 27 (tableau : success_score et score_class_move)
  unscored: 19, both: [35425, 55405, 77385],              // C5 cell 31
  workSuccess: [.29, .31, .34], hardestBelow50: 30,       // C5 cell 34 (hardestBelow50 : 2017-18, en %)
  // Spécialistes / mixtes / généralistes : Acte_1.ipynb, partie « Chapitre 5 » (A1 cell 41 et texte de la cellule 42)
  profiles: [['Specialists', 'over 90%', 61.4, 71400], ['Mixed', '60 to 90%', 26.2, 60600], ['Generalists', '60% or less', 12.3, 52900]],
};

/* ========================== CHAPITRE VI : l'audace ========================== */
// notebooks/Histoire/Chapitre_6.ipynb (C6). Écarts de croissance des abonnés sur 24 semaines, en log, [estimation, IC 95 % bas, haut].
export const CH6 = {
  obs: 470183, channels: 121298,                                          // C6 texte de la cellule 5
  pooled10k: {up: [.0401, .0366, .0435], down: [-.0470, -.0493, -.0447]},  // C6 cell 8 (10k+ before cadence change, Pooled)
  pooledAll: {up: [.0538, .0489, .0588], down: [-.0498, -.0531, -.0465]},  // C6 cell 8 (All eligible, Pooled)
  // onze vidéos récentes : [groupe, vidéos d'avant (médiane), vidéos récentes (médiane), observations] — C6 cell 13
  eleven: [['Speeding up', 3, 11, 1206], ['Steady', 11, 11, 2817], ['Slowing down', 29, 11, 608]],
  sameVolume: {up: [.0245, .0213, .0278], down: [-.0281, -.0309, -.0253]}, // C6 cell 17 (valeurs écrites sur la figure)
  // changement d'arrondissement principal, 4 règles : [vidéos min., part min., estimation, bas, haut] — C6 cell 33 (figure)
  switchRules: [[5, 60, .0096, -.0033, .0225], [5, 50, .0044, -.0048, .0135], [5, 70, .0032, -.0162, .0226], [10, 60, .0029, -.0178, .0237]],
  switches: 4260, classifiable: 154181, switchPct: 2.76, switchChannels: 3977,  // C6 cell 25 + texte de la cellule 26
  // les 5 changements les plus fréquents : [de, vers, observations] — C6 cell 27
  moves: [['People & Blogs', 'Entertainment', 286], ['People & Blogs', 'Howto & Style', 157], ['Entertainment', 'Gaming', 144],
          ['Howto & Style', 'People & Blogs', 134], ['Entertainment', 'Music', 130]],
  rawStay: .2301, rawSwitch: .2664,                                        // C6 cell 29 (moyennes)
};

/* ========================== helpers ========================== */
export const effN = arr => { const s = arr.reduce((a,b)=>a+b,0); return Math.exp(-arr.reduce((h,v)=>{const p=v/s; return p>0?h+p*Math.log(p):h;},0)); };
export const fr = (x, d=1) => x.toFixed(d);
export const E_POP = NATION.effPop, E07 = NATION.eff07, E18 = NATION.eff18;
export const totalPop = CANTONS.reduce((a,c)=>a+c.pop,0);
export const top4 = [...CANTONS].sort((a,b)=>b.pop-a.pop).slice(0,4).reduce((a,c)=>a+c.pop,0)/totalPop;   // = 62,9 % (A1 cell 11)
