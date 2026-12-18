// Chiffres du texte + graphiques 2D. Ce module ne dépend PAS de Three.js :
// si la 3D ne charge pas (pas d'Internet, pas de WebGL), le texte et les graphiques restent là.
// Vocabulaire (registre du drive) : chaîne = habitant, catégorie = arrondissement,
// abonnés = fortune / statut social, vues = salaire.
import { CANTONS, NATION, CLASSES, CLASSES_MELODIE, GINI_TIME, SWISS_GINI, TOP10, TOP1_VILLE, EFF_N, CH4, CH5, CH6, byName, totalPop, top4, fr } from './data.js';
import { C, hbar, dumbbell, forest, stacked, line, scale, lorenz, shift, ci, heat, pct } from './charts.js';
import { initAscenseur } from './ascenseur.js';
import { initNav } from './nav.js';
import { LORENZ_MELODIE } from './curves.js';

const $ = id => document.getElementById(id);
const set = (id, html) => { const n = $(id); if (n) n.innerHTML = html; };
const nf = n => Math.round(n).toLocaleString('en-US');

/* ---------- chiffres du chapitre I ---------- */
set('fEff', fr(NATION.effPop) + '<small>&thinsp;/&thinsp;15</small>');
set('fCohort', fr(NATION.eff07) + ' <small>→</small> ' + fr(NATION.eff18));
set('fTop', Math.round(top4 * 100) + '%');

// I·5 : la phrase est écrite à partir des données (TOP1_VILLE dans data.js), pour ne jamais être fausse
if (TOP1_VILLE.byCat) {
  const g = [...CANTONS].sort((a, b) => b.g1 - a.g1), last = g[g.length - 1];
  const L = byName['Ludie'], F = byName['Farce'];
  set('g1Txt', `${g[0].name} (${g[0].g1}) and ${g[1].name} (${g[1].g1}) have by far the most. ` +
    `Ludie, the third most populated district, has only ${L.g1}, barely more than Farce (${F.g1}), ` +
    `which is over ${Math.floor(L.pop / F.pop)} times smaller. ${last.name} has ${last.g1 === 1 ? 'just one' : 'only ' + last.g1}.`);
} else set('g1Txt', '<i class="prov">(numbers to be added: see README)</i>');

const sortBy = (k, dir = -1) => [...CANTONS].sort((a, b) => dir * (a[k] - b[k]));
const draw = (id, fn, opts) => { const n = $(id); if (n) try { fn(n, opts); } catch (e) { console.error('Graphique ' + id, e); } };
// classes de la doc ; middle40 est une somme de deux valeurs arrondies : affichée sans décimale (dec: 0)
// si l'export contient top01 (99,9-100), il est ajouté comme cinquième classe et top1 devient 99-99,9
const hasTop01 = CLASSES.fortune.top01 != null;
const CLASS_KEYS = [{key: 'bottom50', name: 'Bottom 50%', range: 'ranks 0–50'}, {key: 'middle40', name: 'Middle 40%', range: 'ranks 50–90'},
  {key: 'upper9', name: 'Upper 9%', range: 'ranks 90–99'}, {key: 'top1', name: hasTop01 ? 'Next 0.9%' : 'Top 1%', range: hasTop01 ? 'ranks 99–99.9' : 'ranks 99–100'},
  ...(hasTop01 ? [{key: 'top01', name: 'Top 0.1%', range: 'ranks 99.9–100'}] : [])];

/* ---------- Chapitre I ---------- */
draw('chPopSubs', hbar, {
  rows: sortBy('pop').map(c => ({label: c.name, values: [c.pop / totalPop * 100, c.subs], c})),
  series: [{name: 'share of residents', color: C.zinc}, {name: 'share of subscribers', color: C.gilt}],
  domain: [0, 25], ticks: [0, 5, 10, 15, 20, 25], f: v => pct(v, v < 10 ? 1 : 0),
  tipf: r => `<b>${r.label}</b> · ${r.c.cat}<br>${nf(r.c.pop)} residents (${pct(r.values[0], 1)})<br>${pct(r.c.subs, 1)} of the city's subscribers`,
});
// I·6 : part des vidéos (et de leurs vues) restées dans l'arrondissement de l'habitant (Acte 1, 1.4)
draw('chStay', dumbbell, {
  rows: sortBy('stay', 1).map(c => ({label: c.name, a: c.stay, b: c.stayV, hi: c.name === 'Mélodie'})),
  names: ['share of videos', 'share of views'], colors: [C.ink2, C.rust],
  domain: [60, 100], ticks: [60, 70, 80, 90, 100], f: v => pct(v, 0),
});

/* ---------- Chapitre II : Mélodie ---------- */
draw('chGiniScale', scale, {marks: [
  {label: 'Switzerland (incomes)', v: SWISS_GINI, color: C.sage},
  {label: 'Mécanique, the most equal', v: byName['Mécanique'].gini, color: C.zinc},
  {label: 'Mélodie without the richest', v: byName['Mélodie'].gini99, color: '#C0605A'},
  {label: 'All of Youtopia', v: .865, color: C.ink},
  {label: 'Mélodie', v: byName['Mélodie'].gini, color: C.rust},
  {label: 'Académie, the most unequal', v: byName['Académie'].gini, color: C.gilt},
], band: [byName['Mélodie'].gini99, byName['Mélodie'].gini, `Mélodie: ${fr(byName['Mélodie'].gini, 3)} with everyone, ${fr(byName['Mélodie'].gini99, 3)} without its top 1%`]});
// points aux limites des classes : l'infobulle reprend les parts exactes de CLASSES_MELODIE (même source que le texte II·3)
const MR = CLASSES_MELODIE.revenu, mTop = MR.top1 + (MR.top01 ?? 0);   // top 1 % entier (rangs 99-100)
draw('chLorenz', lorenz, {p: LORENZ_MELODIE.p, L: LORENZ_MELODIE.L, name: 'Mélodie', cuts: [
  {q: .5, bottom: MR.bottom50, top: 100 - MR.bottom50},
  {q: .9, bottom: MR.bottom50 + MR.middle40, top: MR.upper9 + mTop, dec: 0},   // sommes de valeurs arrondies : sans décimale
  {q: .99, bottom: 100 - mTop, top: mTop}]});
draw('chClassesMel', stacked, {
  rows: [{label: 'Subscribers', parts: CLASSES_MELODIE.fortune}, {label: 'Salary', parts: CLASSES_MELODIE.revenu}], keys: CLASS_KEYS,
});

/* ---------- Chapitre III : dézoom ---------- */
draw('chClasses', stacked, {
  rows: [{label: 'Subscribers', parts: CLASSES.fortune}, {label: 'Salary', parts: CLASSES.revenu}], keys: CLASS_KEYS,
});
// évolution 2016 -> 2018 des mêmes 83 612 habitants : une flèche par mesure (plus lisible que quatre courbes)
const last = GINI_TIME.years.length - 1;
draw('chTime', shift, {years: [GINI_TIME.years[0], GINI_TIME.years[last]], rows: [
  {label: 'Subscribers', verdict: 'more equal', a: GINI_TIME.fortunePanel[0], b: GINI_TIME.fortunePanel[last], color: C.zinc},
  {label: 'Salaries', verdict: 'more concentrated', a: GINI_TIME.revenuPanel[0], b: GINI_TIME.revenuPanel[last], color: C.rust},
]});
draw('chForest', forest, {
  rows: sortBy('t10', 1).map(c => ({label: c.name, v: c.t10, lo: c.t10lo, hi: c.t10hi})),
  domain: [40, 85], ticks: [40, 50, 60, 70, 80], ref: 50, refLabel: 'half',
});
// III·8 : habitants « équivalents » en part du vrai nombre (Acte 1, chapitre 3, 3.2)
const effN = c => EFF_N[c.cat] ?? EFF_N[c.cat.replace('&', 'and')];
draw('chEq', hbar, {
  rows: sortBy('effs', 1).map(c => ({label: c.name, values: [c.effs * 100], hi: c.name === 'Mélodie', c})),
  series: [{name: 'equivalent residents, as % of the real number', color: C.zinc, hiColor: C.rust}],
  domain: [0, 100], ticks: [0, 25, 50, 75, 100], f: v => pct(v, 0),
  tipf: r => `<b>${r.label}</b> · ${r.c.cat}<br>${nf(r.c.pop)} residents, but spread like ${nf(effN(r.c))} residents of the same size<br>i.e. ${pct(r.values[0], 0)} of the real number`,
});
draw('chAge', dumbbell, {
  rows: sortBy('ageA').map(c => ({label: c.name, a: c.ageR, b: c.ageA})),
  names: ['median age of the other residents', 'median age of the top 1%'], colors: [C.ink2, C.gilt],
  domain: [2, 10], ticks: [2, 4, 6, 8, 10], f: v => fr(v) + ' years',
});
draw('chGini99', dumbbell, {
  rows: sortBy('gini').map(c => ({label: c.name, a: c.gini99, b: c.gini, lost: c.lost})),
  names: ['without its top 1%', 'with everyone'], colors: [C.ink2, C.rust],
  domain: [.6, .95], ticks: [.6, .7, .8, .9], f: v => v.toFixed(2),
  note: r => `salaries that leave with the top 1%: ${pct(r.lost)}`,
});

// nom d'arrondissement d'une catégorie YouTube (« Film and Animation » accepté pour « Film & Animation »)
const nameOf = cat => (CANTONS.find(c => c.cat === cat || c.cat.replace('&', 'and') === cat) || {name: cat}).name;
/* ---------- Chapitre IV : l'ascenseur social (Chapter_4.ipynb + figure story.html) ---------- */
// le plan « la route vers le Centre » : canvas 2D, pas de Three.js (marche même sans WebGL)
try { initAscenseur($('scrolly4')); } catch (e) { console.error('Plan du chapitre IV', e); }
// IV·a : rester / monter / descendre en un an, avec les cinq classes de toute la ville (C4 cell 14)
draw('chStay4', stacked, {
  rows: [{label: 'Salary', parts: CH4.views}, {label: 'Subscribers', parts: CH4.subs}],
  keys: [{key: 'down', name: 'go down'}, {key: 'stay', name: 'stay in their class'}, {key: 'up', name: 'go up'}],
  colors: {down: C.zinc, stay: '#D6C8A6', up: C.rust}, dark: ['down', 'up'], labelMin: 30,
});
// IV·b : la matrice du plan (passages d'un an, vues cumulées, cinq quartiers), en parts de chaque ligne
const F4 = CH4.flows['All cantons'], ringLab = CH4.rings.map((r, i) => `${r} (${CH4.bands[i].replace(' %', '\u00a0%')})`);
draw('chMatrix4', heat, {
  rows: ringLab, rowsNarrow: CH4.rings, cols: CH4.rings, N: F4, P: F4.map(r => { const n = r.reduce((a, b) => a + b, 0); return r.map(v => v / n); }),
  rowTitle: 'starting district', colTitle: 'district a year later',
});
// IV·c : part des passages partis des Faubourgs qui montent d'au moins un quartier, par arrondissement (données du plan)
const climb = Object.entries(CH4.flows).map(([cat, M]) => { const n = M[0].reduce((a, b) => a + b, 0);
  return {label: cat === 'All cantons' ? 'Whole city' : nameOf(cat), cat, n, up: (n - M[0][0]) / n * 100}; }).sort((a, b) => b.up - a.up);
draw('chClimb4', hbar, {
  rows: climb.map(r => ({label: r.label, values: [r.up], hi: r.cat === 'All cantons', r})),
  series: [{name: 'move up at least one district', color: C.rust, hiColor: C.ink}],
  domain: [0, 20], ticks: [0, 5, 10, 15, 20], f: v => pct(v, Number.isInteger(v) ? 0 : 1),
  tipf: x => `<b>${x.label}</b>${x.r.cat === 'All cantons' ? '' : ' · ' + x.r.cat}<br>${pct(x.r.up, 1)} move up at least one district<br>out of ${nf(x.r.n)} transitions starting in the Outskirts`,
});
// IV·d : part du Bottom 50 % de 2016 passée au-dessus de la médiane d'ici 2019 (C4 texte de la cellule 20)
draw('chCross4', hbar, {
  rows: [{label: 'Salary (views)', values: [CH4.crossing.views[1], CH4.crossing.views[0]]}, {label: 'Subscribers', values: [CH4.crossing.subs[1], CH4.crossing.subs[0]]}],
  series: [{name: 'among all residents observed', color: C.zinc}, {name: 'among the same residents every year', color: C.rust}],
  domain: [0, 50], ticks: [0, 10, 20, 30, 40, 50], f: v => pct(v, Number.isInteger(v) ? 0 : 1), showValues: true,
});

/* ---------- Chapitre V : travail et réussite (Chapitre_5.ipynb) ---------- */
// V·a : croissance médiane des abonnés, volume de 2017-18 : sans vidéo visible -> plus de 7 vidéos par semaine (C5, textes 2.2 et 2.3)
draw('chGrow', dumbbell, {
  rows: [{label: 'same year', a: CH5.growthSame[0], b: CH5.growthSame[1]}, {label: 'following year', a: CH5.growthNext[0], b: CH5.growthNext[1]}],
  names: ['no visible video', 'more than 7 videos a week'], colors: [C.ink2, C.gilt],
  domain: [0, 80], ticks: [0, 20, 40, 60, 80], f: v => (v ? '+' : '') + v + '%',
  note: r => `gap: ${r.b - r.a} points`,
});
// V·b : note de réussite moyenne par classe, trois années (C5 cell 24)
draw('chScore', hbar, {
  rows: CH5.classes.map((k, j) => ({label: k, values: CH5.score.map(y => y[j])})),
  series: [{name: '2016-17', color: C.rule}, {name: '2017-18', color: C.gilt}, {name: '2018-19', color: C.ink2}],
  domain: [0, 60], ticks: [0, 10, 20, 30, 40, 50, 60], f: v => String(v),
  tipf: (r, k) => `<b>${r.label}</b>, ${CH5.years[k]}<br>average success score: ${fr(r.values[k], 1)} out of 100`,
});
// V·c : force des liens en 2017-18, corrélations (C5 cells 22, 27 et 34)
draw('chLinks', scale, {lo: '0 = no link', hi: '1 = same ranking', dec: 2, marks: [
  {label: 'Growth and views per subscriber', v: CH5.growthViews, color: C.ink},
  {label: 'Volume and success', v: CH5.volSuccess[1], color: C.rust},
  {label: 'Work and success', v: CH5.workSuccess[1], color: C.gilt},
  {label: 'Volume and growth (Spearman)', v: CH5.spearmanVolGrowth, color: C.sage},
  {label: 'Volume and class change', v: CH5.volClass, color: C.ink2},
  {label: 'Volume and growth (Pearson)', v: CH5.pearsonVolGrowth, color: C.zinc, note: 'thrown off by a few extreme values'},
]});

// V·d : spécialistes, mixtes, généralistes (Acte_1.ipynb, cellules 41 et 42) : abonnés médians dans le groupe qui publie le plus
draw('chSpecial', hbar, {
  rows: CH5.profiles.map(([label, range, share, med]) => ({label, values: [med], range, share})),
  series: [{name: 'median subscribers', color: C.gilt}],
  domain: [0, 80000], ticks: [0, 20000, 40000, 60000, 80000], f: v => nf(v),
  tipf: r => `<b>${r.label}</b> (${r.range} of videos in the main district)<br>${nf(r.values[0])} median subscribers, among those who post the most<br>share of residents: ${pct(r.share, 1)}`,
});

/* ---------- Chapitre VI : l'audace (Chapitre_6.ipynb) ---------- */
const sg = (v, d = 4) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
// VI·a : onze vidéos récentes, trois histoires (C6 cell 13)
draw('chEleven', dumbbell, {
  rows: CH6.eleven.map(([g, a, b, n]) => ({label: g, a, b, n})),
  names: ['12 earlier weeks (median)', '12 recent weeks'], colors: [C.ink2, C.gilt],
  domain: [0, 30], ticks: [0, 5, 10, 15, 20, 25, 30], f: v => String(v),
  note: r => `${nf(r.n)} observations`,
});
// VI·b : même nombre de vidéos, histoires différentes (C6 cell 17)
draw('chSame', ci, {
  rows: [{label: 'Speeding up', v: CH6.sameVolume.up[0], lo: CH6.sameVolume.up[1], hi: CH6.sameVolume.up[2], color: C.sage},
         {label: 'Slowing down', v: CH6.sameVolume.down[0], lo: CH6.sameVolume.down[1], hi: CH6.sameVolume.down[2], color: C.rust}],
  domain: [-.04, .04], ticks: [-.04, -.02, 0, .02, .04], f: v => sg(v), tf: v => v ? sg(v, 2) : '0',
  left: 'grows less than steady residents', right: 'grows more', lw: 110,
});
// VI·c : changer d'arrondissement principal, quatre règles (C6 cell 33)
draw('chSwitch', ci, {
  rows: CH6.switchRules.map(([n, sh, v, lo, hi], i) => ({label: `${n} videos, ${sh}%`, v, lo, hi, bold: i === 0, color: i === 0 ? C.gilt : C.zinc})),
  domain: [-.02, .03], ticks: [-.02, -.01, 0, .01, .02, .03], f: v => sg(v), tf: v => v ? sg(v, 2) : '0',
  left: 'grows less', right: 'grows more', lw: 130,
});
const mv = $('moves');
if (mv) mv.innerHTML = CH6.moves.map(([a, b, n]) => `<tr><td>${nameOf(a)} → ${nameOf(b)}</td><td>${nf(n)}</td></tr>`).join('');

/* ---------- palmarès des 10 plus gros salaires ---------- */
const tb = $('top10');
if (tb) tb.innerHTML = TOP10.map(([n, cant, v, type], i) =>
  `<tr><td>${i + 1}</td><td>${n}</td><td>${cant}</td><td class="v">${fr(v, 1)} bn</td><td class="t">${type}</td></tr>`).join('');

/* ---------- barre de repérage (chapitre et partie en cours) + sommaire ---------- */
try { initNav(); } catch (e) { console.error('Barre du sommaire', e); }
