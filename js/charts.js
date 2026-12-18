// Petits graphiques 2D en SVG, dans le style de l'atlas (pas de librairie externe).
// Chaque fonction dessine dans un <div> et se redessine quand sa largeur change.
// Survol (ou toucher) d'un élément = info-bulle (attribut data-tip).

export const C = {
  ink:'#1F1C17', ink2:'#5B5448', rule:'#BFB5A2', paper:'#F3EEE4', paper2:'#EAE3D5',
  gilt:'#A8832F', zinc:'#5E6E7D', sage:'#7F946A', rust:'#8E2F2F', sand:'#D8C49A',
};
// Classes sociales : du Bottom 50 % (clair) au top 1 % (encre) ; top 0,1 % en or
export const CLASS_COLORS = {bottom50:'#E1D7C1', middle40:'#C4B28A', upper9:'#8C733F', top1:'#2B241A', top01:'#B8902F'};

const NS = 'http://www.w3.org/2000/svg';
const fmt1 = x => x.toFixed(1);
export const pct = (x, d=0) => x.toFixed(d) + '%';

/* ---------- tooltip ---------- */
const tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip);
function bindTips(svg){
  const show = (e, t) => { tip.innerHTML = t; tip.classList.add('on');
    const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8), y = e.clientY - tip.offsetHeight - 12;
    tip.style.left = x + 'px'; tip.style.top = (y < 8 ? e.clientY + 18 : y) + 'px'; };
  svg.addEventListener('pointermove', e => { const t = e.target.closest('[data-tip]'); t ? show(e, t.dataset.tip) : tip.classList.remove('on'); });
  svg.addEventListener('pointerleave', () => tip.classList.remove('on'));
}

/* ---------- svg helpers ---------- */
function el(tag, attrs={}, parent){ const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
function text(parent, x, y, s, o={}){ const t = el('text', {x, y, 'font-size': o.size || 14, fill: o.fill || C.ink, 'text-anchor': o.anchor || 'start',
  'font-style': o.italic ? 'italic' : 'normal', 'dominant-baseline': o.base || 'middle', ...(o.attrs||{})}, parent); t.textContent = s; return t; }
function frame(host, height){
  host.innerHTML = ''; const W = Math.max(280, host.clientWidth);
  const svg = el('svg', {width: W, height, viewBox: `0 0 ${W} ${height}`, role:'img', 'font-family':'Times New Roman, Times, serif'}, host);
  if (host.dataset.label) svg.setAttribute('aria-label', host.dataset.label);
  bindTips(svg); return {svg, W, narrow: W < 520};
}
function responsive(host, draw){ draw(); let w = host.clientWidth; new ResizeObserver(() => { if (Math.abs(host.clientWidth - w) > 4) { w = host.clientWidth; draw(); } }).observe(host); }
function legend(svg, items, x, y, maxX = Infinity){ let cx = x; items.forEach(([name, color, kind]) => {
  if (cx > x && cx + 40 + name.length * 6.5 > maxX) { cx = x; y += 18; }
  if (kind === 'dot') el('circle', {cx: cx + 6, cy: y, r: 5, fill: color}, svg);
  else if (kind === 'ring') el('circle', {cx: cx + 6, cy: y, r: 5, fill: C.paper, stroke: color, 'stroke-width': 1.6}, svg);
  else if (kind === 'line' || kind === 'dash') { el('line', {x1: cx, x2: cx + 16, y1: y, y2: y, stroke: color, 'stroke-width': 2, 'stroke-dasharray': kind === 'dash' ? '4 3' : ''}, svg); cx += 4; }
  else el('rect', {x: cx, y: y - 6, width: 12, height: 12, fill: color}, svg);
  const t = text(svg, cx + 18, y, name, {size: 13, fill: C.ink2}); cx += 30 + t.getComputedTextLength(); }); return y; }
function xAxis(svg, x0, x1, y, domain, ticks, f){ const [a, b] = domain, X = v => x0 + (v - a) / (b - a) * (x1 - x0);
  ticks.forEach(v => { el('line', {x1: X(v), x2: X(v), y1: 24, y2: y, stroke: C.rule, 'stroke-width': .6, 'stroke-dasharray': '2 3'}, svg);
    text(svg, X(v), y + 12, f(v), {size: 12, fill: C.ink2, anchor: 'middle'}); }); return X; }

/* ---------- 1. barres horizontales groupées ---------- */
// rows: [{label, values:[..], hi}] ; series: [{name,color}] ; domain [0,max]
// showValues : écrire la valeur au bout de chaque barre (par défaut seulement s'il n'y a qu'une série)
export function hbar(host, {rows, series, domain, ticks, f = v => pct(v), tipf, showValues}){
  responsive(host, () => {
    const per = series.length, bh = per > 1 ? 9 : 13, gap = per > 1 ? 10 : 8, rowH = per * bh + gap;
    const {svg, W, narrow} = frame(host, 44 + rows.length * rowH + 26);
    const lw = narrow ? 92 : 128, x0 = lw + 8, x1 = W - 46;
    if (per > 1) legend(svg, series.map(s => [s.name, s.color]), x0, 12);
    const X = xAxis(svg, x0, x1, 40 + rows.length * rowH, domain, ticks, f);
    rows.forEach((r, i) => { const y = 40 + i * rowH;
      text(svg, lw, y + per * bh / 2, r.label, {size: narrow ? 12.5 : 14, anchor: 'end', attrs: {'font-weight': r.hi ? 700 : 400}});
      r.values.forEach((v, k) => { if (v == null) return; const s = series[k];
        el('rect', {x: x0, y: y + k * bh, width: Math.max(1, X(v) - x0), height: bh - 1.5, fill: r.hi && s.hiColor ? s.hiColor : s.color,
          'data-tip': tipf ? tipf(r, k) : `<b>${r.label}</b><br>${s.name}: ${f(v)}`}, svg);
        if (showValues ?? per === 1) text(svg, X(v) + 4, y + k * bh + bh / 2 - .5, f(v), {size: 11.5, fill: C.ink2}); }); });
  });
}

/* ---------- 2. haltères (deux valeurs par ligne) ---------- */
export function dumbbell(host, {rows, names, colors, domain, ticks, f = v => fmt1(v), note}){
  responsive(host, () => {
    const rowH = 24, {svg, W, narrow} = frame(host, 44 + rows.length * rowH + 26);
    const lw = narrow ? 92 : 128, x0 = lw + 10, x1 = W - 16;
    legend(svg, [[names[0], colors[0], 'ring'], [names[1], colors[1], 'dot']], narrow ? 8 : x0, 12, W - 4);
    const X = xAxis(svg, x0, x1, 40 + rows.length * rowH, domain, ticks, f);
    rows.forEach((r, i) => { const y = 40 + i * rowH + rowH / 2;
      const g = el('g', {'data-tip': `<b>${r.label}</b><br>${names[0]}: ${f(r.a)}<br>${names[1]}: ${f(r.b)}${note ? '<br>' + note(r) : ''}`}, svg);
      el('rect', {x: 0, y: y - rowH / 2, width: W, height: rowH, fill: 'transparent'}, g);
      text(g, lw, y, r.label, {size: narrow ? 12.5 : 14, anchor: 'end', attrs: {'font-weight': r.hi ? 700 : 400}});
      el('line', {x1: X(r.a), x2: X(r.b), y1: y, y2: y, stroke: C.ink2, 'stroke-width': 1.4}, g);
      el('circle', {cx: X(r.a), cy: y, r: 5, fill: C.paper, stroke: colors[0], 'stroke-width': 1.8}, g);
      el('circle', {cx: X(r.b), cy: y, r: 5, fill: colors[1]}, g); });
  });
}

/* ---------- 3. intervalles de confiance (forest plot) ---------- */
export function forest(host, {rows, domain, ticks, ref, refLabel, f = v => pct(v)}){
  responsive(host, () => {
    const rowH = 24, {svg, W, narrow} = frame(host, 30 + rows.length * rowH + 26);
    const lw = narrow ? 92 : 128, x0 = lw + 10, x1 = W - 16, yb = 26 + rows.length * rowH;
    const X = xAxis(svg, x0, x1, yb, domain, ticks, f);
    if (ref != null) { el('line', {x1: X(ref), x2: X(ref), y1: 14, y2: yb, stroke: C.rust, 'stroke-width': 1.2}, svg);
      text(svg, X(ref) + 5, 14, refLabel, {size: 12, fill: C.rust, italic: true}); }
    rows.forEach((r, i) => { const y = 26 + i * rowH + rowH / 2, bad = r.lo <= ref;
      const g = el('g', {'data-tip': `<b>${r.label}</b><br>${f(r.v)} [${f(r.lo)}, ${f(r.hi)}]`}, svg);
      el('rect', {x: 0, y: y - rowH / 2, width: W, height: rowH, fill: 'transparent'}, g);
      text(g, lw, y, r.label, {size: narrow ? 12.5 : 14, anchor: 'end', fill: bad ? C.rust : C.ink});
      el('line', {x1: X(r.lo), x2: X(r.hi), y1: y, y2: y, stroke: bad ? C.rust : C.ink2, 'stroke-width': 2}, g);
      el('rect', {x: X(r.v) - 4.5, y: y - 4.5, width: 9, height: 9, fill: bad ? C.rust : C.ink, transform: `rotate(45 ${X(r.v)} ${y})`}, g); });
  });
}

/* ---------- 4. barres empilées à 100 % (classes sociales) ---------- */
// rows: [{label, parts:{key:value|null}}] ; keys: [{key,name}]
// colors / dark : couleurs des parts et parts sombres (texte clair) ; par défaut, les classes sociales
// labelMin : largeur (px) au-delà de laquelle l'étiquette garde ses décimales
export function stacked(host, {rows, keys, missingText = 'to be computed', colors = CLASS_COLORS, dark = ['upper9', 'top1', 'top01'], labelMin = 50}){
  responsive(host, () => {
    const rowH = 48, {svg, W, narrow} = frame(host, (host.clientWidth < 520 ? 58 : 38) + rows.length * rowH);
    const lw = narrow ? 70 : 110, x0 = lw + 10, x1 = W - 10;
    let lx = x0, ly = 12; keys.forEach(k => { const t = k.name; if (lx + 30 + t.length * 7 > W) { lx = x0; ly += 18; }
      el('rect', {x: lx, y: ly - 6, width: 12, height: 12, fill: colors[k.key]}, svg); const tt = text(svg, lx + 18, ly, t, {size: 13, fill: C.ink2}); lx += 32 + tt.getComputedTextLength(); });
    const top = ly + 22;
    rows.forEach((r, i) => { const y = top + i * rowH; let x = x0;
      text(svg, lw, y + 17, r.label, {size: narrow ? 13 : 15, anchor: 'end', italic: true});
      const known = keys.filter(k => r.parts[k.key] != null), unknown = keys.filter(k => r.parts[k.key] == null);
      const rest = 100 - known.reduce((a, k) => a + r.parts[k.key], 0);
      keys.forEach(k => { const v = r.parts[k.key];
        if (v == null) { if (k !== unknown[0]) return;
          const w = rest / 100 * (x1 - x0);
          el('rect', {x, y, width: w, height: 34, fill: 'url(#hatch)', stroke: C.rule, 'data-tip': `${unknown.map(u => u.name).join(', ')}: ${missingText}`}, svg);
          text(svg, x + w / 2, y + 17, `${unknown.length} classes ${missingText}`, {size: 12.5, fill: C.ink2, anchor: 'middle', italic: true});
          x += w; return; }
        const w = v / 100 * (x1 - x0), isDark = dark.includes(k.key), dec = k.dec ?? 1;
        el('rect', {x, y, width: w, height: 34, fill: colors[k.key], stroke: C.paper, 'stroke-width': 1,
          'data-tip': `<b>${k.name}</b>${k.range ? ' (' + k.range + ')' : ''}<br>${r.label}: ${pct(v, dec)}`}, svg);
        if (w > 34) text(svg, x + w / 2, y + 17, pct(v, w > labelMin ? dec : 0), {size: 13, anchor: 'middle', fill: isDark ? C.paper : C.ink});
        x += w; }); });
    const defs = el('defs', {}, svg), pat = el('pattern', {id: 'hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)'}, defs);
    el('rect', {width: 6, height: 6, fill: C.paper2}, pat); el('line', {x1: 0, y1: 0, x2: 0, y2: 6, stroke: C.rule, 'stroke-width': 2}, pat);
  });
}

/* ---------- 5. courbes ---------- */
export function line(host, {x, series, domain, ticks, f = v => fmt1(v), xf = v => v, height = 280}){
  responsive(host, () => {
    const nw = host.clientWidth < 520, H = height + (nw ? 18 * Math.ceil(series.length / 2) : 0);
    const {svg, W, narrow} = frame(host, H), x0 = 46, x1 = W - (narrow ? 14 : 110), y0 = H - 30;
    const y1 = legend(svg, series.map(s => [s.name, s.color, s.dash ? 'dash' : 'line']), nw ? 8 : x0, 12, W - 4) + 28;
    const [a, b] = domain, Y = v => y0 - (v - a) / (b - a) * (y0 - y1), X = i => x0 + i / (x.length - 1) * (x1 - x0);
    ticks.forEach(v => { el('line', {x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: C.rule, 'stroke-width': .6, 'stroke-dasharray': '2 3'}, svg);
      text(svg, x0 - 6, Y(v), f(v), {size: 12, fill: C.ink2, anchor: 'end'}); });
    x.forEach((v, i) => { if (x.length < 8 || i % 2 === 0 || i === x.length - 1) text(svg, X(i), y0 + 16, xf(v), {size: 12, fill: C.ink2, anchor: 'middle'}); });
    series.forEach(s => {
      el('path', {d: s.values.map((v, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(v)).join(''), fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-dasharray': s.dash || ''}, svg);
      s.values.forEach((v, i) => el('circle', {cx: X(i), cy: Y(v), r: 4.5, fill: s.dash ? C.paper : s.color, stroke: s.color, 'stroke-width': 1.6,
        'data-tip': `<b>${s.name}</b><br>${xf(x[i])}: ${f(v)}`}, svg));
      if (!narrow) text(svg, X(x.length - 1) + 10, Y(s.values.at(-1)), s.end || '', {size: 13, fill: s.color, italic: true}); });
  });
}

/* ---------- 6. échelle 0–1 avec repères (Gini) ---------- */
// lo / hi : textes des deux bouts de l'échelle ; dec : décimales affichées (Gini : 3, corrélations : 2)
export function scale(host, {marks, domain = [0, 1], ticks = [0, .2, .4, .6, .8, 1], band, lo = '0 = everyone earns the same', hi = '1 = one resident earns everything', dec = 3}){
  responsive(host, () => {
    const {svg, W, narrow} = frame(host, 50 + marks.length * 30), x0 = 16, x1 = W - 16, yb = 40;
    const [a, b] = domain, X = v => x0 + (v - a) / (b - a) * (x1 - x0);
    el('line', {x1: x0, x2: x1, y1: yb, y2: yb, stroke: C.ink, 'stroke-width': 1}, svg);
    ticks.forEach(v => { el('line', {x1: X(v), x2: X(v), y1: yb - 5, y2: yb + 5, stroke: C.ink}, svg);
      text(svg, X(v), yb - 14, fmt1(v * 10) === '10.0' ? '1' : String(v), {size: 12, fill: C.ink2, anchor: 'middle'}); });
    text(svg, x0, 10, lo, {size: 12, fill: C.ink2, italic: true});
    text(svg, x1, 10, hi, {size: 12, fill: C.ink2, italic: true, anchor: 'end'});
    if (band) el('rect', {x: X(band[0]), y: yb - 3, width: X(band[1]) - X(band[0]), height: 6, fill: C.rust, opacity: .55, 'data-tip': band[2]}, svg);
    marks.forEach((m, i) => { const y = yb + 26 + i * 30, xm = X(m.v), right = xm > (x0 + x1) / 2;
      const g = el('g', {'data-tip': `<b>${m.label}</b>: ${m.v.toFixed(dec)}${m.note ? '<br>' + m.note : ''}`}, svg);
      el('line', {x1: xm, x2: xm, y1: yb, y2: y, stroke: m.color, 'stroke-width': 1, 'stroke-dasharray': '2 2'}, g);
      el('circle', {cx: xm, cy: yb, r: 5, fill: m.color}, g);
      // halo couleur papier autour du texte : les pointillés des autres repères ne le traversent pas
      text(g, right ? xm - 8 : xm + 8, y, `${m.label} · ${m.v.toFixed(narrow ? Math.min(2, dec) : dec)}`, {size: narrow ? 12.5 : 14, anchor: right ? 'end' : 'start', fill: m.color,
        attrs: {stroke: C.paper, 'stroke-width': 4, 'paint-order': 'stroke', 'stroke-linejoin': 'round'}}); });
  });
}

/* ---------- 7. courbe de Lorenz ---------- */
// p, L : tableaux de 0 à 1 ; cuts : rangs des classes à marquer (ex. [.5,.9,.99] ou [{q, bottom, top, dec}])
export function lorenz(host, {p, L, cuts = [], color = C.rust, name = ''}){
  responsive(host, () => {
    const {svg, W, narrow} = frame(host, Math.min(460, Math.max(300, host.clientWidth * .72)));
    const H = +svg.getAttribute('height'), x0 = 46, x1 = W - 14, y0 = H - 34, y1 = 14;
    const X = v => x0 + v * (x1 - x0), Y = v => y0 - v * (y0 - y1);
    [0, .25, .5, .75, 1].forEach(v => {
      el('line', {x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: C.rule, 'stroke-width': .6, 'stroke-dasharray': '2 3'}, svg);
      text(svg, x0 - 6, Y(v), pct(v * 100), {size: 12, fill: C.ink2, anchor: 'end'});
      text(svg, X(v), y0 + 16, pct(v * 100), {size: 12, fill: C.ink2, anchor: 'middle'}); });
    text(svg, (x0 + x1) / 2, H - 4, 'share of residents, from lowest to highest paid', {size: 12.5, fill: C.ink2, anchor: 'middle', italic: true});
    const curve = p.map((v, i) => (i ? 'L' : 'M') + X(v) + ' ' + Y(L[i])).join('');
    el('path', {d: curve + 'Z', fill: color, opacity: .12}, svg);   // aire entre la courbe et la diagonale
    el('line', {x1: X(0), y1: Y(0), x2: X(1), y2: Y(1), stroke: C.ink, 'stroke-width': 1, 'stroke-dasharray': '5 4'}, svg);
    text(svg, X(.58), Y(.58) - 10, 'perfect equality', {size: 13, italic: true, fill: C.ink, attrs: {transform: `rotate(${-Math.atan2(y0 - y1, x1 - x0) * 180 / Math.PI} ${X(.58)} ${Y(.58) - 10})`}});
    el('path', {d: curve, fill: 'none', stroke: color, 'stroke-width': 2.4}, svg);
    if (!narrow) text(svg, X(.8), Y(L[p.findIndex(v => v >= .8)]) + 16, name, {size: 13.5, italic: true, fill: color});
    // L à un rang q : interpolation linéaire entre les points échantillonnés (la courbe n'a que ~400 points)
    const at = q => { const i = p.findIndex(v => v >= q - 1e-9); if (i <= 0) return L[Math.max(i, 0)];
      return L[i - 1] + (q - p[i - 1]) / (p[i] - p[i - 1]) * (L[i] - L[i - 1]); };
    // cut = rang q, ou {q, bottom, top, dec} pour afficher les parts exactes des classes (%) dans l'infobulle
    cuts.forEach(c => { const cut = typeof c === 'number' ? {q: c} : c, q = cut.q, v = at(q), d = cut.dec ?? 1;
      const lo = cut.bottom ?? v * 100, hi = cut.top ?? 100 - v * 100;
      el('line', {x1: X(q), x2: X(q), y1: Y(v), y2: y0, stroke: C.ink2, 'stroke-width': .8}, svg);
      el('circle', {cx: X(q), cy: Y(v), r: 4.5, fill: color, 'data-tip': `The <b>${pct(q * 100)}</b> lowest-paid earn <b>${pct(lo, d)}</b> of salaries<br>(the ${pct(100 - q * 100)} best-paid: ${pct(hi, d)})`}, svg); });
    // zones de survol tous les 2 %
    for (let q = .02; q < 1; q += .02) { const v = at(q);
      el('rect', {x: X(q - .01), y: y1, width: X(.02) - X(0), height: y0 - y1, fill: 'transparent',
        'data-tip': `The ${pct(q * 100)} lowest-paid: ${pct(v * 100, 1)} of salaries`}, svg); }
  });
}

/* ---------- 8. courbes rang-abondance (axe vertical log) ---------- */
// curves: {nom: {rank_share:[], subs:[]}} ; hi: {nom: couleur}
export function rankAbundance(host, {curves, hi = {}, labelOf = n => n}){
  responsive(host, () => {
    const {svg, W, narrow} = frame(host, 380), H = 380, x0 = 52, x1 = W - (narrow ? 14 : 96), y0 = H - 34, y1 = 30;
    const lo = 4, up = Math.log10(1.3e8), X = v => x0 + v * (x1 - x0), Y = v => y0 - (Math.log10(v) - lo) / (up - lo) * (y0 - y1);
    legend(svg, Object.entries(hi).map(([n, c]) => [labelOf(n), c, 'line']).concat([['other districts', C.rule, 'line']]), x0, 10, W - 4);
    [1e4, 1e5, 1e6, 1e7, 1e8].forEach(v => { el('line', {x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: C.rule, 'stroke-width': .6, 'stroke-dasharray': '2 3'}, svg);
      text(svg, x0 - 6, Y(v), v >= 1e6 ? (v / 1e6) + ' M' : (v / 1e3) + ' k', {size: 12, fill: C.ink2, anchor: 'end'}); });
    [0, .25, .5, .75, 1].forEach(v => text(svg, X(v), y0 + 16, pct(v * 100), {size: 12, fill: C.ink2, anchor: 'middle'}));
    text(svg, (x0 + x1) / 2, H - 2, 'rank in the district (0% = most subscribed)', {size: 12.5, fill: C.ink2, anchor: 'middle', italic: true});
    const names = Object.keys(curves).sort((a, b) => (a in hi) - (b in hi));
    names.forEach(n => { const c = curves[n], col = hi[n] || C.rule;
      const d = c.rank_share.map((v, i) => (i ? 'L' : 'M') + X(v) + ' ' + Y(Math.max(1e4, c.subs[i]))).join('');
      el('path', {d, fill: 'none', stroke: col, 'stroke-width': hi[n] ? 2.4 : 1.1, 'data-tip': `<b>${labelOf(n)}</b><br>the richest: ${Math.round(c.subs[0]).toLocaleString('en-US')} subscribers`}, svg);
      el('path', {d, fill: 'none', stroke: 'transparent', 'stroke-width': 9, 'data-tip': `<b>${labelOf(n)}</b><br>the richest: ${Math.round(c.subs[0]).toLocaleString('en-US')} subscribers`}, svg);
      if (hi[n] && !narrow) { const k = c.rank_share.findIndex(v => v >= .04); text(svg, X(c.rank_share[k]) + 8, Y(c.subs[k]) - 8, labelOf(n), {size: 13.5, italic: true, fill: col}); } });
  });
}

/* ---------- 9. avant → après (une flèche par ligne) ---------- */
// rows: [{label, verdict, a, b, color}] ; a = valeur de départ (années[0]), b = valeur d'arrivée (années[1])
export function shift(host, {rows, years = [2016, 2018], domain = [.8, .9], ticks = [.8, .82, .84, .86, .88, .9], left = 'more equal', right = 'more concentrated'}){
  responsive(host, () => {
    const rowH = 84, {svg, W, narrow} = frame(host, 40 + rows.length * rowH + 30);
    const lw = narrow ? 96 : 150, x0 = lw + 18, x1 = W - 18, [d0, d1] = domain, X = v => x0 + (v - d0) / (d1 - d0) * (x1 - x0);
    const f3 = v => v.toFixed(3);
    // sens de lecture
    text(svg, x0, 14, '← ' + left, {size: 12.5, fill: C.ink2, italic: true});
    text(svg, x1, 14, right + ' →', {size: 12.5, fill: C.ink2, italic: true, anchor: 'end'});
    const defs = el('defs', {}, svg);
    rows.forEach((r, i) => {
      const y = 40 + i * rowH + rowH / 2, xa = X(r.a), xb = X(r.b), up = r.b > r.a;
      const mk = el('marker', {id: `arw${i}`, viewBox: '0 0 10 10', refX: 1, refY: 5, markerWidth: 13, markerHeight: 13, markerUnits: 'userSpaceOnUse', orient: 'auto'}, defs);
      el('path', {d: 'M0 0 L10 5 L0 10 z', fill: r.color}, mk);
      text(svg, lw, y - 10, r.label, {size: narrow ? 15 : 17, anchor: 'end', italic: true});
      text(svg, lw, y + 12, (up ? '↗ ' : '↘ ') + r.verdict, {size: narrow ? 12.5 : 14, anchor: 'end', fill: r.color});
      el('line', {x1: x0, x2: x1, y1: y, y2: y, stroke: C.rule, 'stroke-width': 1}, svg);
      const g = el('g', {'data-tip': `<b>${r.label}</b> (same residents)<br>Gini ${years[0]}: ${f3(r.a)}<br>Gini ${years[1]}: ${f3(r.b)}`}, svg);
      el('line', {x1: xa + (up ? 6 : -6), x2: xb + (up ? -12 : 12), y1: y, y2: y, stroke: r.color, 'stroke-width': 3.5, 'marker-end': `url(#arw${i})`}, g);
      el('circle', {cx: xa, cy: y, r: 6, fill: C.paper, stroke: r.color, 'stroke-width': 2}, g);
      el('rect', {x: Math.min(xa, xb) - 10, y: y - 30, width: Math.abs(xb - xa) + 20, height: 60, fill: 'transparent'}, g);
      text(svg, xa, y - 20, `${years[0]} · ${f3(r.a)}`, {size: 13, anchor: 'middle', fill: C.ink2});
      text(svg, xb, y + 22, `${years[1]} · ${f3(r.b)}`, {size: 13.5, anchor: 'middle', fill: r.color, attrs: {'font-weight': 'bold'}});
    });
    const ya = 40 + rows.length * rowH + 6;
    el('line', {x1: x0, x2: x1, y1: ya, y2: ya, stroke: C.ink, 'stroke-width': 1}, svg);
    ticks.forEach(v => { el('line', {x1: X(v), x2: X(v), y1: ya, y2: ya + 5, stroke: C.ink}, svg);
      text(svg, X(v), ya + 16, v.toFixed(2), {size: 12, fill: C.ink2, anchor: 'middle'}); });
    if (!narrow) text(svg, x0 - 22, ya + 16, 'Gini', {size: 12, fill: C.ink2, anchor: 'end', italic: true});
  });
}

/* ---------- 9. écarts estimés autour de 0, avec intervalle de confiance (chapitre VI) ---------- */
// rows: [{label, v, lo, hi, color, bold}] ; domain contient 0 ; f = format des valeurs, tf = format des graduations
// left / right : ce que veut dire un point à gauche / à droite de 0
export function ci(host, {rows, domain, ticks, f, tf = f, left = '', right = '', lw: lwWide = 150}){
  responsive(host, () => {
    const rowH = 32, {svg, W, narrow} = frame(host, 50 + rows.length * rowH + 26);
    const lw = narrow ? 100 : lwWide, x0 = lw + 14, x1 = W - (narrow ? 24 : 190), yb = 44 + rows.length * rowH;
    const X = xAxis(svg, x0, x1, yb, domain, ticks, tf);
    el('line', {x1: X(0), x2: X(0), y1: 22, y2: yb, stroke: C.ink, 'stroke-width': 1.2}, svg);
    if (left) text(svg, X(0) - 6, 12, left, {size: 12, fill: C.ink2, italic: true, anchor: 'end'});
    if (right) text(svg, X(0) + 6, 12, right, {size: 12, fill: C.ink2, italic: true});
    if (!narrow) text(svg, W - 4, 30, 'estimate [95% CI]', {size: 12, fill: C.ink2, anchor: 'end', italic: true});
    rows.forEach((r, i) => { const y = 44 + i * rowH + rowH / 2, zero = r.lo <= 0 && r.hi >= 0, col = r.color || (zero ? C.zinc : C.ink);
      const g = el('g', {'data-tip': `<b>${r.label}</b><br>${f(r.v)} [${f(r.lo)}, ${f(r.hi)}]<br>${zero ? 'the interval contains 0: no conclusion' : 'the interval does not contain 0'}`}, svg);
      el('rect', {x: 0, y: y - rowH / 2, width: W, height: rowH, fill: 'transparent'}, g);
      text(g, lw, y, r.label, {size: narrow ? 12.5 : 14, anchor: 'end', attrs: {'font-weight': r.bold ? 700 : 400}});
      el('line', {x1: X(r.lo), x2: X(r.hi), y1: y, y2: y, stroke: col, 'stroke-width': 2.4}, g);
      el('circle', {cx: X(r.v), cy: y, r: 5.5, fill: col, stroke: C.paper, 'stroke-width': 1.2}, g);
      if (!narrow) text(g, W - 4, y, `${f(r.v)} [${f(r.lo)}, ${f(r.hi)}]`, {size: 12.5, fill: C.ink2, anchor: 'end'}); });
  });
}

/* ---------- 10. matrice de passage (chapitre IV) ---------- */
// rows / cols : étiquettes ; P : parts par ligne (0-1) ; N : effectifs ; rowTitle / colTitle : titres des axes
// rowsNarrow : étiquettes de lignes plus courtes pour les petits écrans
export function heat(host, {rows, rowsNarrow = rows, cols, P, N, rowTitle = '', colTitle = ''}){
  responsive(host, () => {
    const cellH = 42, {svg, W, narrow} = frame(host, 64 + rows.length * cellH + 8);
    const lw = narrow ? 70 : 150, x0 = lw + 8, cw = (W - x0 - 4) / cols.length, y0 = 54, RL = narrow ? rowsNarrow : rows;
    const lerp = (a, b, t) => Math.round(a + (b - a) * t);
    const col = v => { const t = Math.pow(v, .6), A = [243, 238, 228], B = [43, 36, 26]; return `rgb(${A.map((a, i) => lerp(a, B[i], t)).join(',')})`; };
    text(svg, x0 + cw * cols.length / 2, 12, colTitle, {size: 12.5, fill: C.ink2, italic: true, anchor: 'middle'});
    text(svg, lw, y0 - 14, rowTitle, {size: 12.5, fill: C.ink2, italic: true, anchor: 'end'});
    cols.forEach((c, j) => text(svg, x0 + cw * (j + .5), 34, c, {size: narrow ? 11 : 13, fill: C.ink2, anchor: 'middle'}));
    RL.forEach((r, i) => { const y = y0 + i * cellH;
      text(svg, lw, y + cellH / 2, r, {size: narrow ? 12 : 14, anchor: 'end'});
      cols.forEach((c, j) => { const v = P[i][j], x = x0 + j * cw;
        el('rect', {x: x + 1, y: y + 1, width: cw - 2, height: cellH - 2, fill: col(v), stroke: i === j ? C.rust : 'none', 'stroke-width': i === j ? 1.5 : 0,
          'data-tip': `<b>${r} → ${c}</b><br>${pct(v * 100, 1)} of transitions starting from ${r}<br>${N[i][j].toLocaleString('en-US')} transitions out of ${N[i].reduce((a, b) => a + b, 0).toLocaleString('en-US')}`}, svg);
        // 0 seulement si aucun passage ; une part non nulle sous 0,1 % s'écrit « < 0,1 % »
        const s = N[i][j] === 0 ? '0' : v * 100 < .05 ? '< 0.1%' : pct(v * 100, 1);
        text(svg, x + cw / 2, y + cellH / 2, s, {size: narrow ? 10.5 : 13.5, anchor: 'middle', fill: v > .45 ? C.paper : C.ink, attrs: {'pointer-events': 'none'}}); }); });
  });
}
