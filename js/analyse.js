// "our analysis" links: a click opens a window that shows the cells of the final notebook results.ipynb (code + outputs),
// presented like the VS Code notebook editor. The data come from js/analyses.js (tools/make_analyses.py).
// The example button of the prologue (data-nb="ada") opens a small "break slide" about Ada Lovelace instead.
import { ANALYSES } from './analyses.js';
import { CANTONS } from './data.js';

// Dans le notebook, les arrondissements portent le nom de leur catégorie YouTube
const nbName = c => c === 'Film & Animation' ? 'Film and Animation' : c;
const LEGEND = `<details class="nblegend"><summary>District names in the notebook</summary><dl>` +
  CANTONS.map(c => `<div><dt>${c.name}</dt><dd>${nbName(c.cat)}</dd></div>`).join('') + `</dl></details>`;

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// fenêtre unique, créée au premier clic
let dlg = null, lastFocus = null;
function build(){
  dlg = document.createElement('div');
  dlg.className = 'nbmodal'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'nbTitle');
  dlg.innerHTML = `<div class="nbwin">
      <div class="nbbar"><span class="nbtab"><i class="nbicon"></i><span class="nbfile"></span></span><button class="nbclose" aria-label="Close">×</button></div>
      <div class="nbhead"><span class="sc">Our analysis</span><h3 id="nbTitle"></h3></div>
      <div class="nbbody"></div>
    </div>`;
  document.body.appendChild(dlg);
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.nbclose')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && dlg.classList.contains('on')) close(); });
}
function close(){ dlg.classList.remove('on'); document.documentElement.classList.remove('nbopen'); if (lastFocus) lastFocus.focus(); }

// the prologue's example button: a break slide, like the ones of our ADA lectures
const ADA = `<div class="nbada">
  <blockquote>“We may say most aptly that the Analytical Engine weaves algebraical patterns just as the Jacquard-loom weaves flowers and leaves.”<cite>Ada Lovelace, 1843</cite></blockquote>
  <p>In 1843, Ada Lovelace published what is often called the first computer program. Almost two centuries later, ADA weaves YouTube into a city.</p>
  <p class="nbnote">The other “our analysis” buttons open our notebook, with the code and the results behind each number.</p></div>`;
function openAda(){
  if (!dlg) build();
  dlg.querySelector('h3').textContent = 'Break time';
  dlg.querySelector('.nbfile').textContent = 'Break';
  dlg.querySelector('.nbbody').innerHTML = ADA;
  dlg.querySelector('.nbbody').scrollTop = 0;
  dlg.classList.add('on'); document.documentElement.classList.add('nbopen');
  dlg.querySelector('.nbclose').focus();
}

function open(key){
  if (key === 'ada') return openAda();
  const a = ANALYSES.keys[key]; if (!a) return;
  if (!dlg) build();
  dlg.querySelector('h3').textContent = a.title;
  // tab: the file the cells come from (results.ipynb, or story.html for the map of chapter IV)
  const files = [...new Set(a.cells.map(id => ANALYSES.cells[id].nb))];
  dlg.querySelector('.nbfile').textContent = files.join(' · ');
  let section = '';
  const body = dlg.querySelector('.nbbody');
  body.innerHTML = LEGEND + (a.hl ? `<p class="nbhl">Mélodie = <b>${a.hl}</b> in the notebook: its row is highlighted.</p>` : '') + a.cells.map(id => {
    const c = ANALYSES.cells[id];
    const head = c.section !== section ? `<div class="nbsec">${esc(c.section)}</div>` : '';
    section = c.section;
    const text = t => a.hl ? esc(t).split('\n').map(l => new RegExp(`\\b${a.hl}\\b`).test(l) ? `<mark>${l}</mark>` : l).join('\n') : esc(t);
    const outs = c.outputs.map(o => o.img ? `<img src="${o.img}" alt="Chart from section ${esc(c.section)}" loading="lazy">`
      : o.html ? `<div class="nbtable">${o.html}</div>` : `<pre class="nbtext">${text(o.text)}</pre>`).join('');
    return `${head}<div class="nbcell"><details><summary>Cell code</summary><pre class="nbcode">${esc(c.code)}</pre></details>` +
      (c.note ? `<p class="nbnote">${esc(c.note)}</p>` : '') + `<div class="nbout">${outs}</div></div>`;
  }).join('');
  // surligne les lignes de tableau qui concernent Mélodie (cellule égale à « Music »)
  if (a.hl) body.querySelectorAll('.nbtable tr').forEach(tr => {
    if ([...tr.children].some(td => td.textContent.trim() === a.hl)) tr.classList.add('hl');
  });
  // pas de ligne « Music » dans cette fenêtre : on retire la remarque
  if (a.hl && !body.querySelector('tr.hl, .nbtext mark')) body.querySelector('.nbhl')?.remove();
  dlg.querySelector('.nbbody').scrollTop = 0;
  dlg.classList.add('on'); document.documentElement.classList.add('nbopen');
  dlg.querySelector('.nbclose').focus();
}

// un graphique tient en entier dans la fenêtre (CSS : max-height) ; un clic l'affiche en grand, un autre le réduit
document.addEventListener('click', e => {
  const img = e.target.closest('.nbout img'); if (!img || !img.matches('.small, .big')) return;
  img.classList.toggle('big'); img.classList.toggle('small');
});
// une image est « réduite » si sa hauteur est limitée par la fenêtre (elle serait plus grande avec toute la largeur)
function markSmall(img){
  const full = Math.min(img.naturalHeight, img.naturalHeight * img.parentElement.clientWidth / img.naturalWidth);
  const small = !img.classList.contains('big') && full > img.clientHeight + 4;
  img.classList.toggle('small', small); img.title = small ? 'Click to enlarge' : '';
}
document.addEventListener('load', e => { if (e.target.matches?.('.nbout img')) markSmall(e.target); }, true);

document.addEventListener('click', e => {
  const l = e.target.closest('.nb-link'); if (!l) return;
  e.preventDefault(); lastFocus = l; open(l.dataset.nb);
});

// exemple de barre repliable dans le conseil de Robert (prologue) : s'ouvre et se referme comme les vraies barres
document.addEventListener('click', e => {
  const b = e.target.closest('.fold-demo'); if (!b) return;
  const open = b.getAttribute('aria-expanded') !== 'true';
  b.setAttribute('aria-expanded', String(open));
  document.getElementById(b.getAttribute('aria-controls')).hidden = !open;
});
