// Liens « notre analyse » : un clic ouvre une fenêtre qui montre les cellules du notebook (code + sorties),
// présentées comme dans l'éditeur de notebook de VS Code. Les données viennent de js/analyses.js.
import { ANALYSES } from './analyses.js';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// fenêtre unique, créée au premier clic
let dlg = null, lastFocus = null;
function build(){
  dlg = document.createElement('div');
  dlg.className = 'nbmodal'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'nbTitle');
  dlg.innerHTML = `<div class="nbwin">
      <div class="nbbar"><span class="nbtab"><i class="nbicon"></i>results.ipynb</span><button class="nbclose" aria-label="Fermer">×</button></div>
      <div class="nbhead"><span class="sc">Notre analyse</span><h3 id="nbTitle"></h3></div>
      <div class="nbbody"></div>
    </div>`;
  document.body.appendChild(dlg);
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.nbclose')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && dlg.classList.contains('on')) close(); });
}
function close(){ dlg.classList.remove('on'); document.documentElement.classList.remove('nbopen'); if (lastFocus) lastFocus.focus(); }

function open(key){
  const a = ANALYSES.keys[key]; if (!a) return;
  if (!dlg) build();
  dlg.querySelector('h3').textContent = a.title;
  let section = '';
  dlg.querySelector('.nbbody').innerHTML = a.cells.map(id => {
    const c = ANALYSES.cells[id];
    const head = c.section !== section ? `<div class="nbsec">${esc(c.section)}</div>` : '';
    section = c.section;
    const outs = c.outputs.map(o => o.img ? `<img src="${o.img}" alt="Graphique de la section ${esc(c.section)}" loading="lazy">`
      : o.html ? `<div class="nbtable">${o.html}</div>` : `<pre class="nbtext">${esc(o.text)}</pre>`).join('');
    return `${head}<div class="nbcell"><details><summary>Code de la cellule</summary><pre class="nbcode">${esc(c.code)}</pre></details>` +
      (c.note ? `<p class="nbnote">${esc(c.note)}</p>` : '') + `<div class="nbout">${outs}</div></div>`;
  }).join('');
  dlg.querySelector('.nbbody').scrollTop = 0;
  dlg.classList.add('on'); document.documentElement.classList.add('nbopen');
  dlg.querySelector('.nbclose').focus();
}

document.addEventListener('click', e => {
  const l = e.target.closest('.nb-link'); if (!l) return;
  e.preventDefault(); lastFocus = l; open(l.dataset.nb);
});
