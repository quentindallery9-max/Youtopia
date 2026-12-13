// Youtopia : données de l'histoire.
// Tous les chiffres viennent de results.ipynb (sorties du run P2). La source de chaque bloc
// est indiquée en commentaire (§ = section du notebook, "cell" = index de cellule en partant de 0).
// null = valeur pas encore disponible : le site affiche « à fournir » (voir README).

/* ========================== CANTONS ========================== */
// Colonnes :
//  pop    nombre de citoyens (chaînes)                          §2.1 cell 16
//  subs   part de la fortune nationale (abonnés), en %          §2.1 cell 16
//  y06    part des citoyens nés en 2006 qui s'installent ici, % §2.2 cell 29  (cellule d'export du 30.11)
//  y18    idem pour 2018                                        §2.2 cell 29  (cellule d'export du 30.11)
//  top1   fortune gardée par le top 1 % du canton, en %         §2.3 cell 38
//  effs   nombre effectif de citoyens / nombre de citoyens       §2.3 cell 33
//  stay   part des vidéos publiées dans le propre canton, %     §2.4 cell 45
//  gini   Gini du revenu (vues annuelles 2018)                  §4 bloc C cell 66
//  gini99 Gini du revenu sans le top 1 %                        §4 bloc C cell 66
//  lost   revenu perdu si le top 1 % part, en %                 §4 bloc C cell 66
//  t10    fortune du top 10 % [IC 95 %], en %                   §4 bloc A2 cell 59
//  apex   nombre de millionnaires et milliardaires (top 1 % du canton en revenu)     §4 bloc B cell 62
//  ageR / ageA  âge médian (ans) : reste / top 1 %           §4 bloc B cell 63
//  gpct   percentile national médian des leaders du canton      §4 bloc D cell 69
const RAW = [
  // name, cat, pop, subs, y06, y18, top1, effs, stay, gini, gini99, lost, t10, t10lo, t10hi, apex, ageR, ageA, gpct
  ["Mélodie","Music",                     24285,21.1,21.3,10.4,41.1,.129,89.0,.868,.780,45.7,78.6,77.3,79.8,222,6.2,7.1,99.7],
  ["Spectacle","Entertainment",           22951,24.0,15.1,19.8,30.7,.188,77.1,.875,.805,42.7,73.2,72.1,74.4,200,4.8,5.7,99.7],
  ["Ludie","Gaming",                      20143,12.1,11.4,16.4,30.6,.198,91.5,.826,.756,34.2,70.4,68.6,72.2,181,4.8,5.6,99.2],
  ["Confidence","People & Blogs",         18413,8.5,7.1,27.6,30.2,.221,77.3,.823,.743,36.6,68.7,67.0,70.3,148,3.9,3.0,99.0],
  ["Atelier","Howto & Style",             11875,8.2,7.3,4.4,26.7,.242,80.7,.839,.749,40.9,65.9,63.7,68.2,111,5.7,4.9,99.2],
  ["Académie","Education",                 7803,6.2,5.8,3.7,28.6,.207,78.1,.898,.798,54.6,70.8,68.2,73.5, 71,5.8,4.3,99.4],
  ["Cinémathèque","Film & Animation",      6875,4.7,4.5,6.1,30.4,.192,73.7,.878,.814,41.6,73.1,70.4,75.3, 60,5.0,4.8,99.5],
  ["Stade","Sports",                       5148,2.8,5.4,1.9,31.7,.189,89.3,.824,.743,36.7,69.9,65.3,74.3, 48,6.3,7.7,98.8],
  ["Laboratoire","Science & Technology",   4864,2.8,5.0,2.1,28.7,.225,81.5,.813,.726,36.6,69.3,66.1,71.7, 45,5.7,6.9,99.2],
  ["Farce","Comedy",                       3767,4.8,3.9,2.9,26.0,.215,65.8,.836,.781,31.6,70.7,68.2,72.7, 34,5.2,5.4,99.8],
  ["Mécanique","Autos & Vehicles",         3705,1.2,4.9,1.2,21.1,.331,86.7,.714,.664,19.4,59.0,55.8,61.7, 35,7.0,6.2,97.6],
  ["Gazette","News & Politics",            2263,2.0,2.7,1.6,23.8,.237,86.9,.846,.795,31.8,69.4,66.2,72.2, 21,6.2,8.5,99.5],
  ["Escale","Travel & Events",             1989,0.6,2.9,0.7,20.9,.333,72.7,.751,.679,26.9,59.9,55.8,63.2, 19,6.6,8.7,96.8],
  ["Ménagerie","Pets & Animals",           1292,0.7,1.3,0.8,24.1,.258,82.3,.812,.742,32.3,66.5,60.1,71.7, 12,6.2,5.2,98.9],
  ["Concorde","Nonprofits & Activism",      969,0.3,1.3,0.2,33.6,.189,76.9,.784,.689,34.6,62.2,47.2,76.3, 10,8.2,7.9,94.9],
];
// Habitants de chaque arrondissement qui font partie du top 1 % de TOUTE la ville (abonnés, fichier des chaînes :
// les len(channels)//100 = 1 364 chaînes les plus abonnées). À remplir avec la sortie de la cellule « top 1 % ville »
// (voir README). Sortie du 01.12 : 136 470 chaînes -> 1 364 dans le top 1 %, 0 sans catégorie (total vérifié = 1 364).
export const TOP1_VILLE = {n: 1364, byCat: {"Entertainment": 385, "Music": 341, "Gaming": 127, "People & Blogs": 94, "Comedy": 86,
  "Howto & Style": 82, "Education": 78, "Film and Animation": 69, "Science & Technology": 36, "News & Politics": 30, "Sports": 23,
  "Pets & Animals": 6, "Autos & Vehicles": 3, "Travel & Events": 3, "Nonprofits & Activism": 1}};
export const CANTONS = RAW.map(([name,cat,pop,subs,y06,y18,top1,effs,stay,gini,gini99,lost,t10,t10lo,t10hi,apex,ageR,ageA,gpct]) =>
  ({name,cat,pop,subs,y06,y18,top1,effs,stay,gini,gini99,lost,t10,t10lo,t10hi,apex,ageR,ageA,gpct,
    g1: TOP1_VILLE.byCat ? (TOP1_VILLE.byCat[cat] ?? TOP1_VILLE.byCat[cat.replace('&', 'and')] ?? 0) : null}));
export const byName = Object.fromEntries(CANTONS.map(c => [c.name, c]));

/* ========================== PAYS ENTIER ========================== */
export const NATION = {
  citizens: 136470, median: 42400, max: 112139463, top1Fortune: 33,   // §1.5 cell 12
  weighted: 1001840,                                                   // somme des weights, §2.1 cell 16
  shannon: 2.336, effPop: 10.34, effSubs: 9.17, simpson: .882, simpsonSubs: .859, // §2.2 cell 26
  eff06: 11.5, eff18: 8.2, born2005: 445, born2019: 1057,              // §2.2 cell 30
  top4: 62.9, top4w: 63.7,                                             // §2.1 cell 19
  sameCanton: 88.0,                                                    // §2.4 cell 42
  profiles: [["Généralistes", "< 60 %", 12.3, 52900], ["Mixtes", "60–90 %", 26.2, 60600], ["Spécialistes", "> 90 %", 61.4, 71400]], // cells 48-49
};

// Classes sociales, 2018 : parts (%) de la fortune (abonnés) et du revenu (vues annuelles) par classe.
// Pays entier = 120 866 citoyens de l'Acte 3 ; Mélodie = Music seule. Source : cellule d'export (30.11).
// Classes de la doc (v6) : bottom50 = rangs 0-50, middle40 = 50-90, upper9 = 90-99, top1 = 99-100.
// middle40 = somme des anciennes tranches 50-75 et 75-90 de l'export, chacune arrondie à 0,1 :
// à ±0,1 près, donc affichée sans décimale. Le top 0,1 % (99,9-100) n'est pas séparé dans l'export du 30.11 :
// la section 7 v2 du notebook le calcule (clés top1 = 99-99,9 et top01 = 99,9-100 dans le nouvel export).
export const CLASSES = {"fortune": {"bottom50": 4.2, "middle40": 22.7, "upper9": 40.1, "top1": 33.0}, "revenu": {"bottom50": 2.2, "middle40": 17.2, "upper9": 36.5, "top1": 44.1}};
export const CLASSES_MELODIE = {"fortune": {"bottom50": 3.4, "middle40": 18.1, "upper9": 37.9, "top1": 40.7}, "revenu": {"bottom50": 2.2, "middle40": 16.6, "upper9": 35.6, "top1": 45.7}};

// Gini dans le temps (§4 bloc A cells 54 et 56) : population entière vs panel fixe de 83 612 citoyens
export const GINI_TIME = {
  years: [2016, 2017, 2018],
  fortune: [.832, .820, .805], revenu: [.869, .865, .865],
  fortunePanel: [.833, .822, .816], revenuPanel: [.870, .874, .881],
};

// Les 10 plus gros revenus de 2018 (vues annuelles, milliards) — §4 bloc B cell 62.
// "type" = notre lecture du nom de la chaîne (pas une mesure).
export const TOP10 = [
  ["T-Series", "Mélodie", 35.15, "label musical (Inde)"],
  ["Cocomelon – Nursery Rhymes", "Académie", 29.03, "enfants"],
  ["Zee TV", "Spectacle", 22.73, "chaîne télé (Inde)"],
  ["SET India", "Spectacle", 18.04, "chaîne télé (Inde)"],
  ["ABS-CBN Entertainment", "Spectacle", 12.43, "chaîne télé (Philippines)"],
  ["SAB TV", "Spectacle", 11.86, "chaîne télé (Inde)"],
  ["Movieclips", "Cinémathèque", 9.85, "média (cinéma)"],
  ["Kids Diana Show", "Spectacle", 9.81, "enfants"],
  ["WWE", "Stade", 9.13, "entreprise de spectacle"],
  ["Zee Music Company", "Mélodie", 8.30, "label musical (Inde)"],
];
export const APEX = {n: 1217, of: 120866, mediaApex: 7.1, mediaRest: 3.9, ageApex: 5.6, ageRest: 5.3, p: .014, r: .04,
  notGlobalTop1: 276};                                                  // cells 62, 63, 69

// Générations (cohortes de création, fortune 2018) — §4 bloc D cell 69. 2007 = « 2007 ou avant ».
export const COHORTS = [[2007,.854,46671],[2008,.827,40400],[2009,.836,45057],[2010,.821,43186],[2011,.819,43171],[2012,.800,44186],
  [2013,.789,43014],[2014,.791,45057],[2015,.786,44486],[2016,.769,46486],[2017,.741,47100],[2018,.740,44943]];

// Hasard proportionnel (loi de Gibrat) et queue — §4 bloc E cells 72-73
export const NULLMODEL = {start: .833, observed: .816, lo: .943, hi: .991, xmin: 2.7, tail: 1911, alpha: 2.48, R: -3.56};

export const SWISS_GINI = .33;   // ordre de grandeur cité dans §4 bloc A cell 57

/* ========================== helpers ========================== */
export const effN = arr => { const s = arr.reduce((a,b)=>a+b,0); return Math.exp(-arr.reduce((h,v)=>{const p=v/s; return p>0?h+p*Math.log(p):h;},0)); };
export const fr = (x, d=1) => x.toFixed(d).replace('.', ',');
export const E_POP = NATION.effPop, E06 = NATION.eff06, E18 = NATION.eff18;
export const totalPop = CANTONS.reduce((a,c)=>a+c.pop,0);
export const top3 = [...CANTONS].sort((a,b)=>b.pop-a.pop).slice(0,3).reduce((a,c)=>a+c.pop,0)/totalPop;
