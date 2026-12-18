import * as THREE from 'three';
import { REDUCED, PAPER, makeRenderer, visibleWatcher, std } from './helpers.js';
import { CLASSES_MELODIE, byName, fr } from './data.js';

/* ========================== QUARTIER MÉLODIE (chapitre II) ==========================
   Le quartier est dessiné en 4 anneaux, un par classe sociale : le Top 1 % au centre, puis l'Upper 9 %, le Middle 40 %
   et le Bottom 50 % en périphérie. La SURFACE de chaque anneau est proportionnelle à son nombre d'habitants
   (rayons R·√0,01, R·√0,10, R·√0,50, R) : le centre fait 1 % de la surface, le Bottom 50 % la moitié.
   Les immeubles posés sur les anneaux sont un décor (tailles variées) : ce n'est pas leur taille qui compte, c'est l'anneau.
   La HAUTEUR d'un anneau change à chaque étape (data-step des cartes) :
     pop    tous à la même hauteur
     subs   part des abonnés de Mélodie détenue par la classe   (CLASSES_MELODIE.fortune)
     sal    part des salaires = vues annuelles 2018             (CLASSES_MELODIE.revenu)
     top    idem, le centre est mis en avant
   Les parts viennent de Youtopia.ipynb, section 2.2 (22 147 habitants de Music suivis en 2018). */
const CL = [
  {key:'bottom50', name:'Bottom 50%', range:'0–50%',   n:50, color:0xE6DCC6, r0:Math.sqrt(.50), r1:1},
  {key:'middle40', name:'Middle 40%', range:'50–90%',  n:40, color:0xC4AA74, r0:Math.sqrt(.10), r1:Math.sqrt(.50)},
  {key:'upper9',   name:'Upper 9%',   range:'90–99%',  n:9,  color:0x7E6533, r0:Math.sqrt(.01), r1:Math.sqrt(.10)},
  {key:'top1',     name:'Top 1%',     range:'99–100%', n:1,  color:0x2B241A, r0:0,              r1:Math.sqrt(.01)},
];
// part d'une classe ; le centre = top 1 % entier (rangs 99-100) : Next 0,9 % + Top 0,1 %
const part = (parts, key) => key === 'top1' ? parts.top1 + (parts.top01 ?? 0) : parts[key];
const RAD = 27;             // rayon du quartier
const U = .72;              // unités de hauteur par point de pourcentage détenu par la classe
const FLAT = 1.4;           // hauteur commune à l'étape « habitants »
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);   // hasard reproductible, propre à ce plan

export function initMelodie(root){
  if (!root) return;
  const canvas = root.querySelector('canvas.map');
  const renderer = makeRenderer(canvas, {shadows:true});
  renderer.setClearColor(PAPER);
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 500);
  scene.add(new THREE.HemisphereLight(0xFFF8EC, 0xCBBFA9, 1.45));
  const sun = new THREE.DirectionalLight(0xFFE9CC, 2.2);
  sun.position.set(-40, 80, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left:-50, right:50, top:50, bottom:-50, near:10, far:220}); sun.shadow.bias = -.0005;
  scene.add(sun);

  const M = (c, o={}) => std(c, {roughness:.55, ...o});
  const red = M(0xD7261E), wht = M(0xFFFFFF), blk = M(0x26221D), wood = M(0xA0703F), dark = M(0x5C3A1E), gold = M(0xD9B04E, {metalness:.2, emissive:0x2A1E04});
  const box = (w, h, d, m, x=0, y=0, z=0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; return o; };
  const cyl = (r1, r2, h, m, x=0, y=0, z=0, seg=32) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); o.castShadow = true; return o; };
  const sph = (r, m, x=0, y=0, z=0) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); o.position.set(x, y, z); o.castShadow = true; return o; };

  // --- sol du quartier ---
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(30, 31, 1.2, 96), M(0xD9B56A, {roughness:.85}));
  ground.position.y = -.6; ground.receiveShadow = true; scene.add(ground);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(160, 64), M(0xE8E1D3, {roughness:.9})); sea.rotation.x = -Math.PI/2; sea.position.y = -1.25; sea.receiveShadow = true; scene.add(sea);

  // --- les 4 anneaux (socles) et leurs immeubles ---
  const lineMat = new THREE.LineBasicMaterial({color:0x3A342C, transparent:true, opacity:.5});
  const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, .5, 0);
  const bEdges = new THREE.EdgesGeometry(bGeo);
  const GAP = .45;                                   // rue entre deux anneaux
  const pickables = [];
  CL.forEach(c => {
    c.mat = M(c.color, {roughness:.75}); c.base = new THREE.Color(c.color);
    const ri = c.r0 * RAD + (c.r0 ? GAP : 0), ro = c.r1 * RAD - GAP;
    const shape = new THREE.Shape(); shape.absarc(0, 0, ro, 0, Math.PI * 2, false);
    if (ri > 0) { const hole = new THREE.Path(); hole.absarc(0, 0, ri, 0, Math.PI * 2, true); shape.holes.push(hole); }
    const g = new THREE.ExtrudeGeometry(shape, {depth:1, bevelEnabled:false, curveSegments:72}); g.rotateX(-Math.PI / 2);
    const plinth = new THREE.Mesh(g, c.mat); plinth.castShadow = plinth.receiveShadow = true; plinth.userData.cls = c;
    plinth.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), lineMat));
    scene.add(plinth); pickables.push(plinth);
    c.plinth = plinth; c.h = FLAT; c.target = FLAT;
    // immeubles de tailles variées, posés sur le socle (décor : chaque anneau garde la même hauteur pour tous ses habitants)
    c.top = new THREE.Group(); scene.add(c.top);
    const bMat = M(new THREE.Color(c.color).lerp(new THREE.Color(0xFFFFFF), c.key === 'top1' ? .12 : .35).getHex(), {roughness:.7});
    const add = (x, z, w, d, h, rot) => { const m = new THREE.Mesh(bGeo, bMat); m.scale.set(w, h, d); m.position.set(x, 0, z); m.rotation.y = rot;
      m.castShadow = m.receiveShadow = true; m.add(new THREE.LineSegments(bEdges, lineMat)); m.userData.cls = c; c.top.add(m); pickables.push(m); };
    if (c.key === 'top1') { add(-.75, .2, 1.5, 1.5, 4.2, .3); add(.95, -.3, 1.1, 1.1, 2.2, .3); return; }   // une tour et un immeuble plus petit
    const rows = Math.max(1, Math.round((ro - ri) / 3.4));
    for (let k = 0; k < rows; k++){
      const r = ri + (ro - ri) * (k + .5) / rows, n = Math.floor(2 * Math.PI * r / 3.9);
      for (let i = 0; i < n; i++){
        if (rnd() < .22) continue;                                     // quelques places libres
        const a = (i + rnd() * .3) / n * Math.PI * 2 + k * .4;
        const w = .9 + rnd() * 1.1, d = .9 + rnd() * .9, h = .7 + rnd() * (c.key === 'bottom50' ? 1.4 : 2.6);
        add(Math.cos(a) * r, Math.sin(a) * r, w, d, h, -a);
      }
    }
  });
  const TOP = CL.find(c => c.key === 'top1');

  // --- références musique / YouTube Music ---
  // disque rouge façon YouTube Music, posé sur le toit de la tour
  const ytm = new THREE.Group();
  const disc = cyl(1.9, 1.9, .32, red); disc.rotation.x = Math.PI/2; ytm.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, .13, 12, 48), wht); ring.position.z = .2; ytm.add(ring);
  const playS = new THREE.Shape([new THREE.Vector2(-.38, -.48), new THREE.Vector2(.55, 0), new THREE.Vector2(-.38, .48)]);
  const play = new THREE.Mesh(new THREE.ExtrudeGeometry(playS, {depth:.1, bevelEnabled:false}), wht); play.position.z = .18; ytm.add(play);
  const play2 = play.clone(); play2.rotation.y = Math.PI; play2.position.z = -.18; ytm.add(play2);
  const ring2 = ring.clone(); ring2.position.z = -.2; ytm.add(ring2);
  ytm.add(cyl(.12, .12, 1.4, gold, 0, -2.4, 0, 12));
  scene.add(ytm);

  const deco = new THREE.Group(); scene.add(deco);
  const at = (o, ang, r = 33, s = 1) => { o.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r); o.scale.setScalar(s); deco.add(o); return o; };
  // guitare
  const guitar = () => { const g = new THREE.Group(), b = new THREE.Group(); b.add(cyl(1.6, 1.6, .55, wood, 0, 0, 0)); b.add(cyl(1.25, 1.25, .55, wood, 0, 0, -2.2));
    b.add(cyl(.5, .5, .58, blk, 0, 0, -1.2)); b.add(box(.55, .6, 4.6, dark, 0, 0, -4.9)); b.add(box(.85, .62, 1.1, blk, 0, 0, -7.6));
    b.rotation.x = -Math.PI/2 + .25; b.position.y = 1.8; g.add(b); return g; };
  // piano droit
  const piano = () => { const g = new THREE.Group(); g.add(box(6, 3.2, 1.8, blk, 0, 1.6)); g.add(box(6, .35, 1.1, wht, 0, 1.8, 1.4));
    for (let i = 0; i < 10; i++) if (![2, 6, 9].includes(i)) g.add(box(.26, .22, .65, blk, -2.7 + i * .6 + .3, 2.05, 1.2));
    g.add(box(6.2, .25, 2, blk, 0, 3.3)); return g; };
  // tambour
  const drum = () => { const g = new THREE.Group(); g.add(cyl(1.5, 1.5, 1.7, red, 0, .85)); g.add(cyl(1.52, 1.52, .12, wht, 0, 1.72)); g.add(cyl(1.55, 1.55, .15, gold, 0, .08));
    [-.5, .5].forEach(x => { const s = cyl(.07, .07, 2.6, wood, x, 2.4, 0, 8); s.rotation.z = x * .9; g.add(s); }); return g; };
  // casque audio
  const phones = () => { const g = new THREE.Group(); const arc = new THREE.Mesh(new THREE.TorusGeometry(1.5, .18, 12, 40, Math.PI), blk); arc.position.y = 1.9; g.add(arc);
    [-1.5, 1.5].forEach(x => { const e = cyl(.7, .7, .55, red, x, 1.7); e.rotation.z = Math.PI/2; g.add(e); }); return g; };
  // note de musique
  const note = () => { const g = new THREE.Group(); const h = sph(.6, blk); h.scale.set(1.25, .85, .8); h.rotation.z = .4; g.add(h);
    g.add(box(.15, 2.6, .15, blk, .6, 1.3)); const f = box(.75, .26, .15, blk, .92, 2.45); f.rotation.z = -.5; g.add(f); return g; };
  at(guitar(), .5, 35, 1.7); at(piano(), 2.2, 36, 1.5); at(drum(), 3.7, 35, 1.7); at(phones(), 5.1, 35, 1.7);
  const notes = [];
  for (let i = 0; i < 9; i++){ const n = note(); const a = i / 9 * Math.PI * 2 + .2, r = i % 2 ? 29 : 36;
    n.position.set(Math.cos(a) * r, 5 + (i % 3) * 2.5, Math.sin(a) * r); n.userData.y0 = n.position.y; n.userData.ph = i; n.scale.setScalar(1.3 + (i % 3) * .35); deco.add(n); notes.push(n); }

  // --- étiquette du centre (HTML) ---
  const labelsBox = root.querySelector('.labels');
  const towerLabel = document.createElement('span'); labelsBox.appendChild(towerLabel);

  // --- légende des classes (HTML) ---
  const keyBox = root.querySelector('.classkey');
  keyBox.innerHTML = CL.slice().reverse().map(c => `<li data-k="${c.key}"><i style="background:#${c.color.toString(16).padStart(6, '0')}"></i>` +
    `<span class="nm">${c.name} <small>· ranks ${c.range}</small></span><b></b></li>`).join('');

  const pc = v => fr(v, 0) + '%';
  const STEPS = {
    pop:   {title:'Residents', sub:'ring size = number of residents · 22,147 residents tracked in 2018', v: () => null, f: c => c.n + '% of residents'},
    subs:  {title:'Share of the district\'s subscribers', sub:'residents ranked by subscribers · ring height = share held by the class', v: c => part(CLASSES_MELODIE.fortune, c.key), f: c => pc(part(CLASSES_MELODIE.fortune, c.key)) + ' of subscribers'},
    sal:   {title:'Share of the district\'s salaries', sub:'residents ranked by salary (views from Oct. 2018 to Sept. 2019) · ring height = share of salaries', v: c => part(CLASSES_MELODIE.revenu, c.key), f: c => pc(part(CLASSES_MELODIE.revenu, c.key)) + ' of salaries'},
    top:   {title:'The millionaires and billionaires', sub:'Mélodie\'s best-paid 1%, in the centre', v: c => part(CLASSES_MELODIE.revenu, c.key), f: c => pc(part(CLASSES_MELODIE.revenu, c.key)) + ' of salaries'},
    greve: {title:'If the top 1% left', sub:'the centre empties: its salaries leave the district', v: c => c.key === 'top1' ? 0 : part(CLASSES_MELODIE.revenu, c.key),
            f: c => c.key === 'top1' ? pc(byName['Mélodie'].lost) + ' of salaries leave' : pc(part(CLASSES_MELODIE.revenu, c.key)) + ' of salaries'},
  };
  let step = 'pop';
  function setStep(name){
    const s = STEPS[name]; if (!s) return; step = name;
    CL.forEach(c => { const v = s.v(c); c.target = v == null ? FLAT : Math.max(.15, U * v); });
    root.querySelector('.legend b').textContent = s.title;
    root.querySelector('.legend .lsub').textContent = s.sub;
    keyBox.querySelectorAll('li').forEach(li => { const c = CL.find(x => x.key === li.dataset.k); li.querySelector('b').textContent = s.f(c); });
    towerLabel.innerHTML = name === 'pop' ? '<b>Top 1%</b><em>1% of residents</em>'
      : name === 'greve' ? `<b>Empty centre</b><em>−${pc(byName['Mélodie'].lost)} of salaries</em>`
      : name === 'top' ? '<b>222 millionaires and billionaires</b><em>T-Series, Zee Music, Wave Music…</em>'
      : `<b>Top 1%</b><em>${pc(s.v(TOP))} ${name === 'subs' ? 'of subscribers' : 'of salaries'}</em>`;
  }
  const stepEls = [...root.querySelectorAll('.step')];
  setStep(stepEls[0].dataset.step);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setStep(e.target.dataset.step); }), {rootMargin:'-45% 0px -45% 0px'});
  stepEls.forEach(s => io.observe(s));

  // --- interaction : glisser pour tourner, survoler / cliquer un anneau pour sa classe ---
  let rot = .9, rotT = .9, drag = null, hover = null, selected = null;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, cam); const hit = ray.intersectObjects(pickables, false)[0]; return hit ? hit.object.userData.cls : null; };
  canvas.addEventListener('pointerdown', e => { drag = {x:e.clientX, r:rotT, moved:false}; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (drag){ const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) { drag.moved = true; canvas.classList.add('drag'); } rotT = drag.r + dx * .008; }
    else { hover = pick(e); canvas.style.cursor = hover ? 'pointer' : 'grab'; }
  });
  canvas.addEventListener('pointerup', e => { canvas.classList.remove('drag'); if (drag && !drag.moved) select(pick(e)); drag = null; });
  canvas.addEventListener('pointerleave', () => hover = null);
  keyBox.addEventListener('pointerover', e => { const li = e.target.closest('li'); hover = li ? CL.find(c => c.key === li.dataset.k) : null; });
  keyBox.addEventListener('pointerleave', () => hover = null);
  keyBox.addEventListener('click', e => { const li = e.target.closest('li'); if (li) select(CL.find(c => c.key === li.dataset.k)); });
  const info = root.querySelector('.info');
  info.querySelector('button').onclick = () => select(null);
  function select(c){
    selected = c;
    if (!c) { info.classList.remove('on'); return; }
    const F = part(CLASSES_MELODIE.fortune, c.key), V = part(CLASSES_MELODIE.revenu, c.key);
    info.querySelector('h3').textContent = c.name;
    info.querySelector('.cat').textContent = `Ranks ${c.range} of Mélodie's residents`;
    info.querySelector('dl').innerHTML =
      `<dt>Share of residents (size of the ring)</dt><dd>${c.n}%</dd>` +
      `<dt>Share of subscribers (ranked by subscribers)</dt><dd>${fr(F, 1)}%</dd>` +
      `<dt>Share of salaries (ranked by salary)</dt><dd>${fr(V, 1)}%</dd>`;
    info.classList.add('on');
  }

  function resize(){
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    const a = w / h, vw = w < 760 ? 96 : Math.max(112, 80 * a), dx = w < 760 ? 0 : vw * .1;
    const dy = w < 760 ? vw/a * .1 : 0;
    cam.left = -vw/2 - dx; cam.right = vw/2 - dx; cam.top = vw/2/a - dy; cam.bottom = -vw/2/a - dy; cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();
  const vis = visibleWatcher(canvas), clock = new THREE.Clock(), tmp = new THREE.Vector3(), hl = new THREE.Color(0xE3C98A);
  function frame(){
    requestAnimationFrame(frame);
    const dt = Math.min(.05, clock.getDelta()); if (!vis.on) return;
    const t = clock.elapsedTime;
    if (!drag && !REDUCED) rotT += dt * .03;
    rot += (rotT - rot) * Math.min(1, dt * 6);
    const el = .62, dist = 200;
    cam.position.set(Math.cos(rot) * Math.cos(el) * dist, Math.sin(el) * dist, Math.sin(rot) * Math.cos(el) * dist);
    cam.lookAt(0, 12, 0);
    const k = REDUCED ? 1 : Math.min(1, dt * 3);
    CL.forEach(c => { c.h += (c.target - c.h) * k; c.plinth.scale.y = Math.max(.001, c.h); c.top.position.y = c.h;
      const want = c === selected || c === hover ? hl : c.base; c.mat.color.lerp(want, Math.min(1, dt * 10)); });
    keyBox.querySelectorAll('li').forEach(li => li.classList.toggle('on', !!(hover && hover.key === li.dataset.k) || !!(selected && selected.key === li.dataset.k)));
    // disque YouTube Music au-dessus du centre, il tourne doucement
    ytm.position.set(0, TOP.h + 7.6, 0); ytm.rotation.y = REDUCED ? rot : t * .6;
    notes.forEach(n => { n.position.y = n.userData.y0 + (REDUCED ? 0 : Math.sin(t * 1.3 + n.userData.ph) * .8); n.rotation.y = t * .4 + n.userData.ph; });
    const W = canvas.clientWidth, H = canvas.clientHeight;
    tmp.set(0, TOP.h + 11, 0).project(cam);
    towerLabel.style.left = (tmp.x + 1) / 2 * W + 'px'; towerLabel.style.top = (1 - tmp.y) / 2 * H + 'px';
    renderer.render(scene, cam);
  }
  frame();
}
