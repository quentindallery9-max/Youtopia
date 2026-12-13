// Chiffres du texte + graphiques 2D. Ce module ne dépend PAS de Three.js :
// si la 3D ne charge pas (pas d'Internet, pas de WebGL), le texte et les graphiques restent là.
// Vocabulaire (registre du drive) : chaîne = habitant, catégorie = arrondissement,
// abonnés = taille de l'entreprise / statut, vues = salaire.
import { CANTONS, NATION, CLASSES, CLASSES_MELODIE, GINI_TIME, SWISS_GINI, TOP10, TOP1_VILLE, byName, totalPop, top3, fr } from './data.js';
import { C, hbar, dumbbell, forest, stacked, line, scale, lorenz, rankAbundance, shift, pct } from './charts.js';
import { LORENZ_MELODIE, RANK } from './curves.js';

const $ = id => document.getElementById(id);
const set = (id, html) => { const n = $(id); if (n) n.innerHTML = html; };
const nf = n => Math.round(n).toLocaleString('fr-CH');

/* ---------- chiffres du chapitre I ---------- */
set('e2006', fr(NATION.eff06));
set('e2018', fr(NATION.eff18));
set('fEff', fr(NATION.effPop) + '<small>&thinsp;/&thinsp;15</small>');
set('fCohort', fr(NATION.eff06) + ' <small>→</small> ' + fr(NATION.eff18));
set('fTop', Math.round(top3 * 100) + ' %');

// I·5 : la phrase est écrite à partir des données (TOP1_VILLE dans data.js), pour ne jamais être fausse
if (TOP1_VILLE.byCat) {
  const g = [...CANTONS].sort((a, b) => b.g1 - a.g1), last = g[g.length - 1];
  const L = byName['Ludie'], F = byName['Farce'];
  set('g1Txt', `${g[0].name} (${g[0].g1}) et ${g[1].name} (${g[1].g1}) en accueillent de loin le plus. ` +
    `Ludie, pourtant le troisième arrondissement le plus peuplé, n'en a que ${L.g1}, à peine plus que Farce (${F.g1}), ` +
    `plus de ${Math.floor(L.pop / F.pop)} fois plus petit. ${last.name} n'en compte ${last.g1 === 1 ? 'qu’un seul' : 'que ' + last.g1}.`);
} else set('g1Txt', '<i class="prov">(chiffres à fournir : voir README)</i>');

const sortBy = (k, dir = -1) => [...CANTONS].sort((a, b) => dir * (a[k] - b[k]));
const draw = (id, fn, opts) => { const n = $(id); if (n) try { fn(n, opts); } catch (e) { console.error('Graphique ' + id, e); } };
// classes de la doc ; middle40 est une somme de deux valeurs arrondies : affichée sans décimale (dec: 0)
// si l'export contient top01 (99,9-100), il est ajouté comme cinquième classe et top1 devient 99-99,9
const hasTop01 = CLASSES.fortune.top01 != null;
const CLASS_KEYS = [{key: 'bottom50', name: 'Bottom 50 %', range: 'rangs 0–50'}, {key: 'middle40', name: 'Middle 40 %', range: 'rangs 50–90', dec: 0},
  {key: 'upper9', name: 'Upper 9 %', range: 'rangs 90–99'}, {key: 'top1', name: 'Top 1 %', range: hasTop01 ? 'rangs 99–99,9' : 'rangs 99–100'},
  ...(hasTop01 ? [{key: 'top01', name: 'Top 0,1 %', range: 'rangs 99,9–100'}] : [])];
const catToName = Object.fromEntries(CANTONS.map(c => [c.cat, c.name]));

/* ---------- Chapitre I ---------- */
draw('chPopSubs', hbar, {
  rows: sortBy('pop').map(c => ({label: c.name, values: [c.pop / totalPop * 100, c.subs], c})),
  series: [{name: 'part des habitants', color: C.zinc}, {name: 'part des abonnés', color: C.gilt}],
  domain: [0, 25], ticks: [0, 5, 10, 15, 20, 25], f: v => pct(v, v < 10 ? 1 : 0),
  tipf: r => `<b>${r.label}</b> · ${r.c.cat}<br>${nf(r.c.pop)} habitants (${pct(r.values[0], 1)})<br>${pct(r.c.subs, 1)} des abonnés du pays`,
});
draw('chProfiles', hbar, {
  rows: NATION.profiles.map(([n, s, share, med]) => ({label: n, values: [med], hi: n === 'Spécialistes', share, s})),
  series: [{name: 'abonnés médians', color: C.sage, hiColor: C.gilt}],
  domain: [0, 80000], ticks: [0, 20000, 40000, 60000, 80000], f: v => (v / 1000).toFixed(v % 1000 ? 1 : 0).replace('.', ',') + ' k',
  tipf: r => `<b>${r.label}</b> (${r.s} des vidéos dans leur arrondissement)<br>${pct(r.share)} des habitants<br>médiane : ${nf(r.values[0])} abonnés (les plus actifs)`,
});

/* ---------- Chapitre II : Mélodie ---------- */
draw('chRank', rankAbundance, {curves: RANK, hi: {'Music': C.rust, 'Travel & Events': C.zinc}, labelOf: n => catToName[n] || n});
draw('chGiniScale', scale, {marks: [
  {label: 'Suisse (revenus)', v: SWISS_GINI, color: C.sage},
  {label: 'Mécanique, le plus égal', v: byName['Mécanique'].gini, color: C.zinc},
  {label: 'Mélodie sans les plus riches', v: byName['Mélodie'].gini99, color: '#C0605A'},
  {label: 'Youtopia entière', v: .865, color: C.ink},
  {label: 'Mélodie', v: byName['Mélodie'].gini, color: C.rust},
  {label: 'Académie, le plus inégal', v: byName['Académie'].gini, color: C.gilt},
], band: [byName['Mélodie'].gini99, byName['Mélodie'].gini, `Mélodie : ${fr(byName['Mélodie'].gini, 3)} avec tout le monde, ${fr(byName['Mélodie'].gini99, 3)} sans son top 1 %`]});
// points aux limites des classes : l'infobulle reprend les parts exactes de CLASSES_MELODIE (même source que le texte II·3)
const MR = CLASSES_MELODIE.revenu, mTop = MR.top1 + (MR.top01 ?? 0);   // top 1 % entier (rangs 99-100)
draw('chLorenz', lorenz, {p: LORENZ_MELODIE.p, L: LORENZ_MELODIE.L, name: 'Mélodie', cuts: [
  {q: .5, bottom: MR.bottom50, top: 100 - MR.bottom50},
  {q: .9, bottom: MR.bottom50 + MR.middle40, top: MR.upper9 + mTop, dec: 0},   // sommes de valeurs arrondies : sans décimale
  {q: .99, bottom: 100 - mTop, top: mTop}]});
draw('chClassesMel', stacked, {
  rows: [{label: 'Abonnés', parts: CLASSES_MELODIE.fortune}, {label: 'Salaire', parts: CLASSES_MELODIE.revenu}], keys: CLASS_KEYS,
});

/* ---------- Chapitre III : dézoom ---------- */
draw('chClasses', stacked, {
  rows: [{label: 'Abonnés', parts: CLASSES.fortune}, {label: 'Salaire', parts: CLASSES.revenu}], keys: CLASS_KEYS,
});
// évolution 2016 -> 2018 des mêmes 83 612 habitants : une flèche par mesure (plus lisible que quatre courbes)
const last = GINI_TIME.years.length - 1;
draw('chTime', shift, {years: [GINI_TIME.years[0], GINI_TIME.years[last]], rows: [
  {label: 'Abonnés', verdict: 'plus égaux', a: GINI_TIME.fortunePanel[0], b: GINI_TIME.fortunePanel[last], color: C.zinc},
  {label: 'Salaires', verdict: 'plus concentrés', a: GINI_TIME.revenuPanel[0], b: GINI_TIME.revenuPanel[last], color: C.rust},
]});
draw('chForest', forest, {
  rows: sortBy('t10', 1).map(c => ({label: c.name, v: c.t10, lo: c.t10lo, hi: c.t10hi})),
  domain: [40, 85], ticks: [40, 50, 60, 70, 80], ref: 50, refLabel: 'la moitié',
});
draw('chAge', dumbbell, {
  rows: sortBy('ageA').map(c => ({label: c.name, a: c.ageR, b: c.ageA})),
  names: ['âge médian des autres habitants', 'âge médian du top 1 %'], colors: [C.ink2, C.gilt],
  domain: [2, 10], ticks: [2, 4, 6, 8, 10], f: v => fr(v) + ' ans',
});
draw('chGini99', dumbbell, {
  rows: sortBy('gini').map(c => ({label: c.name, a: c.gini99, b: c.gini, lost: c.lost})),
  names: ['sans son top 1 %', 'avec tout le monde'], colors: [C.ink2, C.rust],
  domain: [.6, .95], ticks: [.6, .7, .8, .9], f: v => v.toFixed(2).replace('.', ','),
  note: r => `salaires qui partent avec le top 1 % : ${pct(r.lost)}`,
});

/* ---------- palmarès des 10 plus gros salaires ---------- */
const tb = $('top10');
if (tb) tb.innerHTML = TOP10.map(([n, cant, v, type], i) =>
  `<tr><td>${i + 1}</td><td>${n}</td><td>${cant}</td><td class="v">${fr(v, 1)} Md</td><td class="t">${type}</td></tr>`).join('');
