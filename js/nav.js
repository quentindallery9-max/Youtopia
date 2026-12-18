// Barre de repérage en haut de l'écran, pour savoir à tout moment où l'on est dans l'histoire.
// - tous les chapitres sont toujours visibles (Prologue, I … VI) ; le chapitre en cours est surligné ;
// - à droite, la partie en cours (« IV · 5  Les Faubourgs : la plupart restent chez eux ») ;
// - un fil sous la barre avance avec la lecture du chapitre ;
// - le bouton « Sommaire » ouvre la liste de tous les chapitres et de toutes leurs parties (liens cliquables).
// Tout est lu dans la page (titres h2, parties .part et cartes .step) : la barre reste juste si on ajoute une partie.
// Elle est cachée sur la grande carte du début, et ne dépend pas de Three.js.

const ROMAN = {prologue: 'Prologue', ch1: 'I', ch2: 'II', ch3: 'III', ch4: 'IV', ch5: 'V', ch6: 'VI', verdict: 'Verdict'};
// label of a chapter in the bar and the panel: "Chapter IV", or "Prologue" / "Verdict" as they are
const label = c => /^[IVX]+$/.test(c.short) ? 'Chapter ' + c.short : c.short;
const clean = t => t.replace(/\s+/g, ' ').trim();
const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = t => t.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

export function initNav(){
  const hero = document.getElementById('top');
  // chapitres : sections dont l'id est connu (le prologue, ch1 … ch6)
  const chapters = [...document.querySelectorAll('section[id]')].filter(s => ROMAN[s.id]).map(sec => {
    const h2 = sec.querySelector('.chapter-head h2');
    const ch = {id: sec.id, el: sec, short: ROMAN[sec.id], title: h2 ? clean(h2.textContent) : ROMAN[sec.id], parts: []};
    // parties : titres .part (sc + h3) et cartes des plans (sc + h4), dans l'ordre de la page
    sec.querySelectorAll('.part, .step .card').forEach(p => {
      const sc = p.querySelector('.sc'), h = p.querySelector('h3, h4'); if (!sc || !h) return;
      const target = p.closest('.step') || p;            // pour une carte, on vise l'étape entière (la carte est au milieu)
      if (!target.id) target.id = sec.id + '-' + slug(sc.textContent);
      ch.parts.push({el: target, num: clean(sc.textContent), title: clean(h.textContent), id: target.id});
    });
    return ch;
  });
  if (!chapters.length) return;
  const sources = document.getElementById('sources');

  // ---- la barre ----
  const bar = document.createElement('nav');
  bar.className = 'navbar'; bar.setAttribute('aria-label', 'Where am I in the story?');
  bar.innerHTML = `<button class="navtoc" aria-expanded="false" aria-controls="navpanel"><span class="burger" aria-hidden="true"></span>Contents</button>
    <ol class="navchaps">${chapters.map(c => `<li><a href="#${c.id}" data-ch="${c.id}" title="${esc(/^[IVX]+$/.test(c.short) ? 'Chapter ' + c.short + ' · ' + c.title : c.title)}">${c.short}</a></li>`).join('')}</ol>
    <a class="navpart" href="#"><span class="pn"></span><span class="pt"></span></a>
    <span class="navprog" aria-hidden="true"><i></i></span>`;
  document.body.appendChild(bar);

  // ---- le sommaire déroulant : tous les chapitres et leurs parties ----
  const panel = document.createElement('div');
  panel.className = 'navpanel'; panel.id = 'navpanel'; panel.hidden = true;
  panel.innerHTML = `<ol>${chapters.map(c => `<li class="pc" data-ch="${c.id}"><a href="#${c.id}" class="pch"><span class="sc">${label(c)}</span>${esc(c.title)}</a>` +
    (c.parts.length ? `<ol>${c.parts.map(p => `<li><a href="#${p.id}" data-part="${p.id}"><span class="pn">${esc(p.num)}</span>${esc(p.title)}</a></li>`).join('')}</ol>` : '') + '</li>').join('')}` +
    (sources ? `<li class="pc"><a href="#sources" class="pch"><span class="sc">End</span>Sources</a></li>` : '') + '</ol>';
  document.body.appendChild(panel);

  const btn = bar.querySelector('.navtoc');
  const open = on => { panel.hidden = !on; btn.setAttribute('aria-expanded', on); bar.classList.toggle('open', on);
    // la partie en cours au milieu de la liste (sans scrollIntoView, qui ferait aussi bouger la page sur téléphone)
    const cur = on && (panel.querySelector('a[data-part].on') || panel.querySelector('.pc.on > a'));
    if (cur) panel.scrollTop = Math.max(0, cur.offsetTop - panel.clientHeight / 2); };
  btn.addEventListener('click', () => open(panel.hidden));
  panel.addEventListener('click', e => { if (e.target.closest('a')) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });
  document.addEventListener('click', e => { if (!panel.hidden && !e.target.closest('.navpanel, .navbar')) open(false); });

  // ---- où en est-on ? ----
  const chapLinks = [...bar.querySelectorAll('.navchaps a')], partLink = bar.querySelector('.navpart'),
        pn = partLink.querySelector('.pn'), pt = partLink.querySelector('.pt'), prog = bar.querySelector('.navprog i');
  let curCh = null, curPart = null, ticking = false;
  function update(){
    ticking = false;
    const vh = innerHeight, line = vh * .4;
    bar.classList.toggle('on', !hero || hero.getBoundingClientRect().bottom < 60);
    let ch = null;
    for (const c of chapters) if (c.el.getBoundingClientRect().top < line) ch = c;
    if (sources && sources.getBoundingClientRect().top < line) ch = null;          // dans les sources : plus de chapitre en cours
    let part = null;
    if (ch) for (const p of ch.parts) if (p.el.getBoundingClientRect().top < line) part = p;
    if (ch !== curCh) {
      curCh = ch;
      chapLinks.forEach(a => a.classList.toggle('on', !!ch && a.dataset.ch === ch.id));
      panel.querySelectorAll('.pc').forEach(li => li.classList.toggle('on', !!ch && li.dataset.ch === ch.id));
    }
    if (part !== curPart) {
      curPart = part;
      if (part) { pn.textContent = part.num; pt.textContent = part.title; partLink.href = '#' + part.id; }
      else if (ch) { pn.textContent = label(ch); pt.textContent = ch.title; partLink.href = '#' + ch.id; }
      else { pn.textContent = ''; pt.textContent = sources ? 'Sources' : ''; partLink.href = '#sources'; }
      panel.querySelectorAll('a[data-part]').forEach(a => a.classList.toggle('on', !!part && a.dataset.part === part.id));
    }
    // fil de lecture : avancement dans le chapitre en cours
    if (ch) { const r = ch.el.getBoundingClientRect(), f = Math.min(1, Math.max(0, (line - r.top) / r.height));
      prog.style.transform = `scaleX(${f.toFixed(4)})`; } else prog.style.transform = 'scaleX(0)';
  }
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, {passive: true}); addEventListener('resize', ask);
  update();
}
