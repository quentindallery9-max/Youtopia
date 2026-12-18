// Chapitre IV : « la route vers le Centre ». Figure reprise de story.html (chapitre 4 du groupe) et redessinée
// dans le style de l'atlas : cinq anneaux concentriques = cinq classes de toute la ville, par vues cumulées
// (Faubourgs = Bottom 50 % … Centre = top 1 %). Les points animés suivent les passages d'un an décrits par la carte
// active. Pas de Three.js (simple canvas 2D) : la figure marche même sans WebGL.
import { CH4 } from './data.js';

export function initAscenseur(root){
  if (!root) return;
  const cv = root.querySelector('canvas.rings'); if (!cv) return;
  const W = 900, H = 740, S = 2, PI = Math.PI;
  const ctx = cv.getContext('2d'); cv.width = W * S; cv.height = H * S; ctx.scale(S, S);
  const base = document.createElement('canvas'); base.width = W * S; base.height = H * S;
  const g = base.getContext('2d'); g.scale(S, S);
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // couleurs de l'atlas : du Bottom 50 % (sable clair) au top 1 % (encre), comme les classes du reste du site
  const RING = ['#E6DDC9', '#D6C8A6', '#C2B48C', '#9C8350', '#3A3226'];
  const SIDE = ['#CBBFA4', '#B8A881', '#A39368', '#7A6538', '#221D16'];
  const ROOF = ['#B98A6E', '#8E9AA6', '#7F946A', '#A8832F', '#C9A24A'];
  const INK = '#1F1C17', PAPER = '#F3EEE4', RUST = '#8E2F2F', GILT = '#A8832F', ZINC = '#5E6E7D', SAGE = '#6F8A5A';
  const R = [421, 337, 249, 166, 83];
  const point = (r, a, i) => [450 + r * Math.cos(a), 401 + r * .59 * Math.sin(a) - i * 24];
  let seed = 1;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  const poly = (c, ...pts) => { g.beginPath(); for (const p of pts) g.lineTo(...p); g.closePath(); g.fillStyle = c; g.fill(); };
  const line = (c, w, ...pts) => { g.beginPath(); for (const p of pts) g.lineTo(...p); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const oval = (x, y, w, h, c, b, l = 1) => { g.beginPath(); g.ellipse(x, y, w, h, 0, 0, PI * 2);
    if (c) { g.fillStyle = c; g.fill(); } if (b) { g.lineWidth = l; g.strokeStyle = b; g.stroke(); } };

  // petite maison isométrique (murs clairs, toit à la couleur de l'anneau) ; tower = immeuble du Centre
  function house(x, y, w, h, i, tower = false){
    const d = w * .52, z = y - h;
    oval(x + 4, y, w * 1.45, d, 'rgba(31,28,23,.12)');
    poly(tower ? '#2B241A' : '#E9E1D0', [x - w, y], [x, y + d], [x, z + d], [x - w, z]);
    poly(tower ? '#3A3226' : '#D2C7B2', [x + w, y], [x, y + d], [x, z + d], [x + w, z]);
    for (const a of [-1, 1]) for (let b = 3; b < w; b += 4) for (let j = 3; j < h - 1; j += 6) {
      g.fillStyle = tower ? (rnd() < .55 ? '#E8C97A' : '#4A4033') : (rnd() < .4 ? '#5B5448' : '#BFB5A2');
      g.fillRect(x + a * b - 1, z + d - b * .52 + j, 2, tower ? 4 : 2); }
    poly(tower ? '#1F1C17' : ROOF[i], [x - w, z], [x, z - d], [x + w, z], [x, z + d]);
    if (!tower && i < 2) { poly('#8F6A55', [x - w, z], [x, z - w], [x, z + d]); poly(ROOF[i], [x + w, z], [x, z - w], [x, z + d]); }
  }

  let scene = -1, start = -1;
  function drawBase(){
    seed = 9182; g.clearRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) {
      const r = R[i], y = 401 - i * 24, sel = start === i;
      for (let h = 25; h > 0; h--) oval(450, y + h, r, r * .59, h === 23 ? '#8C8170' : SIDE[i]);
      oval(450, y, r, r * .59, RING[i], sel ? RUST : '#8C8170', sel ? 3.5 : 1);
      oval(450, y, r - 14, (r - 14) * .59, null, i === 4 ? '#4A4033' : '#F1EADB', 9);       // boulevard circulaire
      oval(450, y, r - 14, (r - 14) * .59, null, '#BFB5A2', .7);
      for (let k = 0; k < 12; k++) {                                                          // avenues vers le Centre
        const a = (k + .5) * PI / 6, p = point(r, a, i), q = point(Math.max(0, r - 100), a, i);
        line(i === 4 ? '#4A4033' : '#F1EADB', 13, p, q); line('#BFB5A2', 1, p, q);
        for (let t = 0; t < 3; t++) oval(...point(r - 13 - t * 29, a + .024, i), 1.6, 1.6, GILT);
      }
      const objs = [];
      for (let lane = 0; lane < 2; lane++) {
        const rad = r - 31 - 29 * lane, N = Math.floor(rad * 6.28 / (16 + i * 4));
        for (let n = 0; n < N; n++) {
          const a = n * 2 * PI / N; if (Math.abs(Math.cos(6 * a)) * rad < 70) continue;
          const [x, v] = point(rad + rnd() * 6, a, i);
          objs.push([x, v, rnd() < .24, 6 + i * 1.7 + rnd() * 3, 7 + i * 4 + rnd() * (7 + i * 4)]);
        }
      }
      for (const [x, v, tree, w, h] of objs.sort((a, b) => a[1] - b[1])) {
        if (tree) { oval(x, v, 6, 3, 'rgba(31,28,23,.15)'); poly('#7F946A', [x - 6, v], [x, v - 20], [x + 6, v]); poly('#5E7650', [x - 6, v], [x, v - 20], [x, v]); }
        else house(x, v, w, h, i);
      }
    }
    // le Centre : les tours des millionnaires et milliardaires, avec leurs feux dorés
    for (const [x, y, w, h] of [[410, 294, 16, 71], [487, 289, 18, 97], [450, 307, 24, 135], [418, 322, 15, 49], [482, 325, 15, 62]]) {
      house(x, y, w, h, 4, true); house(x, y - h, w * .64, 20, 4, true); line(GILT, 2, [x, y - h - 20], [x, y - h - 44]);
      g.shadowColor = '#E8C97A'; g.shadowBlur = 18; oval(x, y - h - 44, 3, 3, '#F6E3A8'); g.shadowBlur = 0;
    }
    // étiquettes des anneaux
    g.textAlign = 'center'; g.font = '600 14px "Times New Roman", Times, serif';
    for (let i = 0; i < 5; i++) {
      const y = point(R[i] - 28, PI / 2, i)[1], on = start === i;
      g.fillStyle = on ? INK : 'rgba(243,238,228,.95)'; g.strokeStyle = on ? INK : '#8C8170'; g.lineWidth = 1;
      const t = CH4.rings[i].toUpperCase() + ' · ' + CH4.bands[i], w = g.measureText(t).width + 24;   // cadre à la taille du texte
      g.beginPath(); g.roundRect(450 - w / 2, y - 14, w, 28, 3); g.fill(); g.stroke();
      g.fillStyle = on ? PAPER : INK; g.fillText(t, 450, y + 5);
    }
  }

  // un trajet animé le long d'une avenue : de l'anneau i à l'anneau j
  function route(i, j, k, c, delay){
    const a = (k + .5) * PI / 6, p = t => point(388 - 85 * t, a, t), u = REDUCED ? .6 : ((clock / 3400 + delay) % 1), t = i + (j - i) * u;
    ctx.beginPath(); ctx.moveTo(...p(i)); ctx.lineTo(...p(j)); ctx.strokeStyle = c + '88'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(...p(t)); ctx.lineTo(...p(t - (j - i) * Math.min(.09, u))); ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.stroke();
    const [x, y] = p(t); ctx.shadowColor = c; ctx.shadowBlur = 12; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 6.5, 0, PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, PI * 2); ctx.fill();
  }
  let clock = 0, last = 0;
  function paint(){
    ctx.clearRect(0, 0, W, H); ctx.drawImage(base, 0, 0, W, H);
    for (let k = 0; k < 12; k++) {
      if (scene === 1) route(0, 1, k, RUST, k * .32);                                           // Faubourgs -> Terrasses
      if (scene === 2 && [0, 1, 4, 5, 6].includes(k)) route(0, 4, k, GILT, k * .019);           // les 5 qui vont jusqu'au Centre
      if (scene === 3) route(3, 4, k, RUST, k * .23);                                           // Hauteurs -> Centre
      if (scene === 4) route(4, k === 5 ? 2 : 3, k, k === 5 ? SAGE : ZINC, k * .29);           // Centre -> Hauteurs (et Jardins)
      if (scene === 5 && k % 3 !== 2) route(0, k === 4 ? 2 : 1, k, RUST, k * .38);              // Faubourgs -> plus haut
    }
  }

  const CAPTIONS = ['Five districts, ranked by cumulative views', 'Outskirts → Terraces', 'Five journeys · Outskirts → Centre',
    'Heights → Centre · 96.3% of entries', 'Centre → Heights and Gardens', 'Outskirts → one district higher'];
  const lsub = root.querySelector('.legend .lsub');
  function setScene(n){
    if (n === scene || n < 0) return;
    scene = n; clock = 0; start = [-1, 0, 0, 4, 4, 0][n];
    if (lsub) lsub.textContent = CAPTIONS[n];
    drawBase(); paint();
  }
  const steps = [...root.querySelectorAll('.step')];
  setScene(0);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setScene(steps.indexOf(e.target)); }), {rootMargin: '-45% 0px -45% 0px'});
  steps.forEach(s => io.observe(s));

  // animation seulement quand la figure est à l'écran
  let visible = false;
  new IntersectionObserver(es => es.forEach(e => visible = e.isIntersecting)).observe(cv);
  function tick(now){
    if (visible && !REDUCED && scene > 0 && now - last > 32) { clock += Math.min(now - last, 60); last = now; paint(); }
    else if (!visible) last = now;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // la grille des 432 entrées dans le top 1 % (carte IV·4)
  const tiles = root.querySelector('.tiles');
  if (tiles) { const V = CH4.flows['All cantons'], from = V.slice(0, 4).map(r => r[4]), n = from.reduce((a, b) => a + b, 0);
    tiles.innerHTML = '<span class="near"></span>'.repeat(from[3]) + '<span></span>'.repeat(n - from[3]); }
}
