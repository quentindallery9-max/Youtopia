import * as THREE from 'three';
import { REDUCED, PAPER, makeRenderer, visibleWatcher, std } from './helpers.js';
import { CANTONS, CH6, totalPop, fr } from './data.js';
/* ========================== CANTON MAP ==========================
   Le même plan sert plusieurs fois : chapitre I (#scrolly1), chapitre III (#scrolly3), chapitre V (#scrolly5)
   et chapitre VI (#scrolly6, avec les trajets animés).
   root = la div .scrolly qui contient le plan (.stage) et les cartes (.step). */
export function initCantons(root){
  if (!root) return;
  // générateur aléatoire local et fixe : les deux plans ont exactement le même dessin
  const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
  const R = (a, b) => a + (b - a) * rng();
  const canvas = root.querySelector('canvas.map');
  const routeCanvas = root.querySelector('.route-overlay');
  const routeContext = routeCanvas?.getContext('2d');
  const labelsBox = root.querySelector('.labels');
  const renderer = makeRenderer(canvas, {shadows:true});
  renderer.setClearColor(PAPER);
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1,1,1,-1,1,500);
  scene.add(new THREE.HemisphereLight(0xFFF8EC, 0xCBBFA9, 1.45));
  const sun = new THREE.DirectionalLight(0xFFE9CC, 2.2);
  sun.position.set(-40, 80, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera, {left:-60,right:60,top:60,bottom:-60,near:10,far:200}); sun.shadow.bias = -.0005;
  scene.add(sun);

  // --- country outline + voronoi cantons (half-plane clipping, Lloyd relaxed) ---
  const outline = [];
  for (let i=0;i<96;i++){ const a = i/96*Math.PI*2;
    const r = 30*(1 + .1*Math.sin(3*a+1) + .07*Math.sin(5*a+2) + .045*Math.sin(9*a+.5));
    outline.push([Math.cos(a)*r*1.28, Math.sin(a)*r]); }
  const inside = (pt, poly) => { let c = false; for (let i=0,j=poly.length-1;i<poly.length;j=i++){ const [xi,yi]=poly[i],[xj,yj]=poly[j];
    if ((yi>pt[1]) !== (yj>pt[1]) && pt[0] < (xj-xi)*(pt[1]-yi)/(yj-yi)+xi) c = !c; } return c; };
  const clip = (poly, a, b) => { // keep points closer to a than b
    const nx = b[0]-a[0], ny = b[1]-a[1], mx = (a[0]+b[0])/2, my = (a[1]+b[1])/2;
    const f = p => (p[0]-mx)*nx + (p[1]-my)*ny; const out = [];
    for (let i=0;i<poly.length;i++){ const p = poly[i], q = poly[(i+1)%poly.length], fp = f(p), fq = f(q);
      if (fp <= 0) out.push(p);
      if ((fp < 0) !== (fq < 0)) { const t = fp/(fp-fq); out.push([p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t]); } }
    return out; };
  const centroid = poly => { let A=0,cx=0,cy=0; for (let i=0;i<poly.length;i++){ const [x0,y0]=poly[i],[x1,y1]=poly[(i+1)%poly.length]; const c=x0*y1-x1*y0; A+=c; cx+=(x0+x1)*c; cy+=(y0+y1)*c; }
    A/=2; return Math.abs(A) < 1e-6 ? poly[0] : [cx/(6*A), cy/(6*A)]; };
  let seeds = [];
  while (seeds.length < 15){ const p = [R(-36,36), R(-28,28)]; if (inside(p, outline)) seeds.push(p); }
  let cells;
  for (let it=0; it<14; it++){
    cells = seeds.map((s,i) => seeds.reduce((poly, o, j) => j===i ? poly : clip(poly, s, o), outline));
    seeds = cells.map(centroid);
  }
  // biggest cantons at the cells nearest the centre
  const order = cells.map((c,i)=>i).sort((a,b)=>Math.hypot(...seeds[a]) - Math.hypot(...seeds[b]));

  const palette = [0xD9B56A,0xC97B63,0x7FA36A,0x6E95B5,0xB58BB0,0xE0C77E,0x8FAE7C,0xC9955F,0x7FA3B8,0xD6A86E,0xA9B98A,0xC48C86,0x8EA6C4,0xBCA77A,0xB99BC0];
  const country = new THREE.Group(); scene.add(country);
  const base = new THREE.Shape(outline.map(([x,y]) => new THREE.Vector2(x, y)));
  const baseMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(base, {depth:1.2, bevelEnabled:true, bevelThickness:.3, bevelSize:.6, bevelSegments:3}),
    std(0xE4DBCB)); baseMesh.rotation.x = -Math.PI/2; baseMesh.position.y = -1.5; baseMesh.receiveShadow = true; country.add(baseMesh);
  const water = new THREE.Mesh(new THREE.CircleGeometry(140, 64), std(0xE8E1D3)); water.rotation.x = -Math.PI/2; water.position.y = -1.6; water.receiveShadow = true; scene.add(water);

  // --- petites références YouTube : une icône par arrondissement ---
  const IM = c => std(c, {roughness:.5});
  const red = IM(0xD7261E), wht = IM(0xFFFFFF), blk = IM(0x26221D), gold = IM(0xD9B04E), wood = IM(0x9B7550), blue = IM(0x3D6E9E), grn = IM(0x5E8A4A);
  const box = (w,h,d,m,x=0,y=0,z=0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), m); o.position.set(x,y,z); return o; };
  const cyl = (r1,r2,h,m,x=0,y=0,z=0,seg=24) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg), m); o.position.set(x,y,z); return o; };
  const sph = (r,m,x=0,y=0,z=0) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r,24,16), m); o.position.set(x,y,z); return o; };
  const tri = (m, s=1) => { const sh = new THREE.Shape([new THREE.Vector2(-.45*s,-.55*s), new THREE.Vector2(.6*s,0), new THREE.Vector2(-.45*s,.55*s)]);
    return new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth:.12, bevelEnabled:false}), m); };
  const note = (x, z=0) => { const g = new THREE.Group(); const h = sph(.55, blk, 0, 0, 0); h.scale.set(1.25,.85,.8); h.rotation.z = .4; g.add(h);
    g.add(box(.14, 2.4, .14, blk, .55, 1.2)); const f = box(.7, .25, .14, blk, .85, 2.25); f.rotation.z = -.5; g.add(f); g.position.set(x, 0, z); return g; };
  const ICONS = {
    'Music': () => { const g = new THREE.Group(); g.add(note(-.8)); const n2 = note(.9); n2.position.y = .5; g.add(n2); return g; },
    'Entertainment': () => { const g = new THREE.Group(); g.add(box(3, 2.1, .4, red, 0, 1.1)); const t = tri(wht, 1.1); t.position.set(0, 1.1, .2); g.add(t); return g; },
    'Gaming': () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(.75, 1.6, 6, 16), blk); b.rotation.z = Math.PI/2; b.position.y = .9; g.add(b);
      g.add(box(.6,.18,.2, wht, -.85, 1.05, .7)); g.add(box(.18,.6,.2, wht, -.85, 1.05, .7)); g.add(sph(.17, red, .8, 1.25, .65)); g.add(sph(.17, gold, 1.15, .9, .65)); return g; },
    'People & Blogs': () => { const g = new THREE.Group(); g.add(box(2.2, 1.5, 1.2, blk, 0, 1)); const l = cyl(.5,.5,.5, wht, 0, 1, .8); l.rotation.x = Math.PI/2; g.add(l); g.add(sph(.14, red, .8, 1.55, .62)); return g; },
    'Howto & Style': () => { const g = new THREE.Group(); const h = cyl(.15,.15,2.6, wood, 0, 1.3); g.add(h); g.add(box(1.5,.55,.55, IM(0x7F8C99), 0, 2.6)); g.rotation.z = -.5; return g; },
    'Education': () => { const g = new THREE.Group(); g.add(cyl(.8, .9, .7, blk, 0, .5)); const top = box(2.4, .15, 2.4, blk, 0, 1); top.rotation.y = Math.PI/4; g.add(top); g.add(cyl(.05,.05,1, gold, 1, .55, 0, 6)); g.add(sph(.15, gold, 1, .05, 0)); return g; },
    'Film and Animation': () => { const g = new THREE.Group(); g.add(box(2.4, 1.7, .3, blk, 0, .9)); const top = box(2.5, .45, .32, wht, 0, 2.05); top.rotation.z = .25; g.add(top);
      [-.8,-.2,.4,1].forEach(x => { const s2 = box(.25, .46, .34, blk, x, 2.05 + x*.25*.9); s2.rotation.z = .25; g.add(s2); }); return g; },
    'Sports': () => { const g = new THREE.Group(); g.add(sph(1.1, wht, 0, 1.1)); const r = new THREE.Mesh(new THREE.TorusGeometry(1.12, .08, 8, 40), blk); r.position.y = 1.1; g.add(r);
      const r2 = r.clone(); r2.rotation.y = Math.PI/2; g.add(r2); return g; },
    'Science & Technology': () => { const g = new THREE.Group(); g.add(sph(.32, red, 0, 1.3)); [0, Math.PI/3, -Math.PI/3].forEach(a => { const o = new THREE.Mesh(new THREE.TorusGeometry(1.2, .07, 8, 48), blue);
      o.position.y = 1.3; o.rotation.set(Math.PI/2, a, 0); o.scale.y = .4; g.add(o); }); return g; },
    'Comedy': () => { const g = new THREE.Group(); g.add(sph(1.1, gold, 0, 1.1)); g.add(sph(.15, blk, -.38, 1.4, .98)); g.add(sph(.15, blk, .38, 1.4, .98));
      const m = new THREE.Mesh(new THREE.TorusGeometry(.5, .08, 8, 24, Math.PI), blk); m.rotation.z = Math.PI; m.position.set(0, 1.05, 1); g.add(m); return g; },
    'Autos & Vehicles': () => { const g = new THREE.Group(); g.add(box(3, .7, 1.4, red, 0, .9)); g.add(box(1.6, .6, 1.3, red, -.2, 1.55));
      [-1, 1].forEach(x => [-.7, .7].forEach(z => { const w = cyl(.4,.4,.3, blk, x, .45, z); w.rotation.x = Math.PI/2; g.add(w); })); return g; },
    'News & Politics': () => { const g = new THREE.Group(); const p1 = box(2.4, .1, 1.7, wht, 0, .7); p1.rotation.x = -.5; g.add(p1);
      [.3, 0, -.3].forEach((z, i) => { const l = box(1.9, .03, .12, blk, 0, .78 + i*.14, z + .05); l.rotation.x = -.5; g.add(l); }); return g; },
    'Travel & Events': () => { const g = new THREE.Group(); g.add(box(2, 1.5, .8, IM(0x8E5A3A), 0, .9)); const h = new THREE.Mesh(new THREE.TorusGeometry(.35, .08, 8, 20, Math.PI), blk); h.position.y = 1.65; g.add(h);
      g.add(box(2.02, .12, .82, gold, 0, 1.2)); return g; },
    'Pets & Animals': () => { const g = new THREE.Group(); const pad = sph(.6, IM(0x6B4A33), 0, .5); pad.scale.set(1.2, .5, 1); g.add(pad);
      [[-.7,.7],[-.25,1.05],[.25,1.05],[.7,.7]].forEach(([x,z]) => { const t = sph(.25, IM(0x6B4A33), x, .55, -z + .1); t.scale.y = .6; g.add(t); }); return g; },
    'Nonprofits & Activism': () => { const g = new THREE.Group(); const hs = new THREE.Shape(); hs.moveTo(0, -.9); hs.bezierCurveTo(-1.4, .1, -.7, 1.1, 0, .45); hs.bezierCurveTo(.7, 1.1, 1.4, .1, 0, -.9);
      const h = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, {depth:.4, bevelEnabled:true, bevelThickness:.08, bevelSize:.08, bevelSegments:2}), red); h.position.y = 1.4; g.add(h); return g; },
  };

  const houseGeo = new THREE.BoxGeometry(.55, .5, .55); houseGeo.translate(0, .25, 0);
  const roofGeo = new THREE.ConeGeometry(.45, .4, 4); roofGeo.rotateY(Math.PI/4); roofGeo.translate(0, .7, 0);
  const houseMat = std(0xF6F1E7), roofMat = std(0x6F7D8A, {roughness:.55, metalness:.2});
  const items = [];
  order.forEach((ci, rank) => {
    const data = CANTONS[rank], poly = cells[ci], c = centroid(poly);
    const shrunk = poly.map(([x,y]) => [c[0] + (x-c[0])*.955, c[1] + (y-c[1])*.955]);
    const shape = new THREE.Shape(shrunk.map(([x,y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ExtrudeGeometry(shape, {depth:1, bevelEnabled:false});
    geo.rotateX(-Math.PI/2);
    const mat = std(palette[rank], {roughness:.8});
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true;
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({color:0x3A342C, transparent:true, opacity:.35})));
    const top = new THREE.Group();
    // little houses: one per ~900 citizens
    const n = Math.max(2, Math.round(data.pop / 900));
    const houses = new THREE.InstancedMesh(houseGeo, houseMat, n), roofs = new THREE.InstancedMesh(roofGeo, roofMat, n);
    const m4 = new THREE.Matrix4(); let k = 0, guard = 0;
    const xs = shrunk.map(p=>p[0]), ys = shrunk.map(p=>p[1]);
    while (k < n && guard++ < 5000){ const p = [R(Math.min(...xs), Math.max(...xs)), R(Math.min(...ys), Math.max(...ys))];
      const inner = shrunk.map(([x,y]) => [c[0] + (x-c[0])*.8, c[1] + (y-c[1])*.8]);
      if (!inside(p, inner)) continue; const s = R(.8, 1.25);
      m4.makeRotationY(rng()*Math.PI).scale(new THREE.Vector3(s,s,s)).setPosition(p[0], 0, -p[1]);
      houses.setMatrixAt(k, m4); roofs.setMatrixAt(k, m4); k++; }
    houses.count = roofs.count = k; houses.castShadow = roofs.castShadow = true;
    top.add(houses, roofs);
    const mk = ICONS[data.cat.replace(' & Animation', ' and Animation')];
    let icon = null;
    if (mk) { icon = mk(); icon.scale.setScalar(1.45); icon.position.set(c[0], .2, -c[1]); icon.traverse(o => { if (o.isMesh) o.castShadow = true; }); top.add(icon); }
    country.add(mesh, top);
    const label = document.createElement('span'); label.textContent = data.name; labelsBox.appendChild(label);
    items.push({data, mesh, top, mat, icon, base: new THREE.Color(palette[rank]), h: .5, target: .5, center: new THREE.Vector3(c[0], 0, -c[1]), label});
  });


  // --- steps ---
  const fmt = n => n.toLocaleString('en-US');
  const pc = v => fr(v, 0) + '%';
  const stepEls = [...root.querySelectorAll('.step')];
  const routeColors = ['#8E2F2F', '#5E6E7D', '#546644'];
  const routes = routeContext ? CH6.moves.slice(0, routeColors.length).map(([from, to, count], i) => ({
    name: `route-${i}`,
    from: items.find(item => item.data.cat === from),
    to: items.find(item => item.data.cat === to),
    count,
    color: routeColors[i],
  })) : [];
  const routeDuration = 1.65;
  let activeRoute, routeOverview, routeStart = null;
  let routeInView = false;
  const routeLegend = root.querySelector('.legend .lsub');
  const routeLabel = root.querySelector('.legend b');
  function setRoute(name) {
    const route = routes.find(route => route.name === name);
    if (!route && name !== 'route-overview') return;
    const overview = !route;
    if (activeRoute === route && routeOverview === overview) return;
    activeRoute = route;
    routeOverview = overview;
    routeStart = null;
    const highlighted = new Set((route ? [route] : routes).flatMap(route => [route.from, route.to]));
    items.forEach(item => {
      item.missing = !highlighted.has(item);
      item.target = 1.1;
      item.rankVal = highlighted.has(item) ? 2 : 0;
      item.label.textContent = item.data.name;
      item.lw = 0;
    });
    routeLabel.textContent = route ? `${route.from.data.name} → ${route.to.data.name}` : '2.76% change main district';
    routeLegend.textContent = route ? `${fmt(route.count)} observations` : '4,260 changes out of 154,181 measurable cases';
  }

  function paintRoutes(width, height, time) {
    if (!routeContext) return;
    const ctx = routeContext;
    ctx.clearRect(0, 0, width, height);
    if (activeRoute && routeInView) routeStart ??= time;
    const elapsed = routeStart === null ? 0 : time - routeStart;
    const shown = activeRoute ? [activeRoute] : routeOverview ? routes : [];
    shown.forEach(({from, to, color}, index) => {
      const x0 = from.sx, y0 = from.sy + 7, x1 = to.sx, y1 = to.sy + 7;
      const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - 27 - index * 10;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
      const angle = Math.atan2(y1 - cy, x1 - cx);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - 12 * Math.cos(angle - .46), y1 - 12 * Math.sin(angle - .46));
      ctx.lineTo(x1 - 12 * Math.cos(angle + .46), y1 - 12 * Math.sin(angle + .46));
      ctx.fill();
      if (!REDUCED && activeRoute) {
        for (let i = 0; i < 4; i++) {
          const progress = elapsed / routeDuration - i * .14;
          if (progress <= 0 || progress >= 1) continue;
          const u = 1 - progress;
          const x = u*u*x0 + 2*u*progress*cx + progress*progress*x1;
          const y = u*u*y0 + 2*u*progress*cy + progress*progress*y1;
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#F3EEE4';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    });
    if (activeRoute && !REDUCED) {
      const current = Math.round(activeRoute.count * Math.min(1, elapsed / routeDuration));
      const label = `${current} observations`;
      if (routeLegend.textContent !== label) routeLegend.textContent = label;
    }
  }
  const STEPS = {
    // chapitre I
    pop:   {key:'pop',  title:'Number of residents', sub:'the higher, the more channels', fmt: v => fmt(v)},
    subs:  {key:'subs', title:'Share of the city\'s subscribers', sub:'the higher, the bigger the residents\' status', fmt: pc},
    y2006: {key:'y06',  title:'2006 arrivals', sub:'share of channels created in 2006 that settle here', fmt: pc},
    y2018: {key:'y18',  title:'2018 arrivals', sub:'share of channels created in 2018 that settle here', fmt: pc},
    g1:    {key:'g1',   title:'Residents in the city\'s top 1%', sub:'the 1% most-subscribed residents in all of Youtopia', fmt: v => fmt(v)},
    // chapitre III
    gini:  {key:'gini', title:'Salary Gini', sub:'0 = everyone earns the same · 1 = one person earns everything', floor:.6, max:.9, fmt: v => fr(v, 2)},
    t10:   {key:'t10',  title:'Subscribers held by the top 10%', sub:'share of the district\'s subscribers in the hands of its 10% most-subscribed residents', floor:40, fmt: pc},
    top1:  {key:'top1', title:'Subscribers held by the top 1%', sub:'share of the district\'s subscribers in the hands of its most-subscribed 1%', floor:15, fmt: pc},
    apex:  {key:'apex', title:'Millionaires and billionaires', sub:'the best-paid 1% of each district', fmt: v => fmt(v)},
    lost:  {key:'lost', title:'Salaries that leave with the top 1%', sub:'if the district\'s top 1% left the city', fmt: pc},
    gini99:{key:'gini99', title:'Salary Gini without the top 1%', sub:'same scale as the "Salary Gini" step', floor:.6, max:.9, fmt: v => fr(v, 2)},
    // chapitre V (Chapitre_5.ipynb, figure de la cellule 5) : habitants suivis en 2017-18, au moins 10 000 abonnés
    c5t10: {key:'c5t10', title:'Residents in the city\'s Top 10%', sub:'share of the district\'s residents, 2017-18 · city average: 10%', fmt: pc},
    c5b50: {key:'c5b50', title:'Residents in the city\'s Bottom 50%', sub:'share of the district\'s residents, 2017-18 · city average: 50%', floor:30, fmt: pc},
  };
  function setStep(name){
    if (routes.length) { setRoute(name); return; }
    const s = STEPS[name]; if (!s) return;
    // null = valeur pas encore fournie : canton aplati et grisé
    const vals = items.map(i => i.data[s.key]).filter(v => v != null);
    const max = s.max || Math.max(...vals), lo = s.floor || 0;
    items.forEach(i => { const v = i.data[s.key]; i.missing = v == null;
      i.target = i.missing ? .3 : .6 + 22 * (v - lo) / (max - lo); });
    const nMiss = items.filter(i => i.missing).length;
    // étiquettes : nom + valeur de l'étape ; on affiche en priorité les quartiers les plus hauts
    items.forEach(i => { const v = i.data[s.key]; i.label.innerHTML = `<b>${i.data.name}</b>${v == null ? '' : '<em>' + s.fmt(v) + '</em>'}`;
      i.rankVal = v == null ? -1 : v; i.lw = 0; });
    root.querySelector('.legend b').textContent = s.title;
    root.querySelector('.legend .lsub').textContent = s.sub + (nMiss ? ` · ${nMiss} greyed-out districts: value to be added` : '');
  }
  setStep(stepEls[0].dataset.step);
  const io = new IntersectionObserver(entries => {
    const entering = entries.find(entry => entry.isIntersecting);
    if (entering) {
      routeInView = true;
      setStep(entering.target.dataset.step);
    }
  }, {rootMargin:'-45% 0px -45% 0px'});
  stepEls.forEach(s => io.observe(s));

  // --- interaction: drag to rotate, click to inspect ---
  let rot = -.35, rotT = -.35, drag = null, hover = null, selected = null;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX-r.left)/r.width*2-1, -(e.clientY-r.top)/r.height*2+1);
    ray.setFromCamera(ndc, cam); const hit = ray.intersectObjects(items.map(i=>i.mesh), false)[0]; return hit ? items.find(i => i.mesh === hit.object) : null; };
  canvas.addEventListener('pointerdown', e => { drag = {x:e.clientX, r:rotT, moved:false}; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (drag){ const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) { drag.moved = true; canvas.classList.add('drag'); } rotT = drag.r + dx*.008; }
    else { hover = pick(e); canvas.style.cursor = hover ? 'pointer' : 'grab'; }
  });
  canvas.addEventListener('pointerup', e => { canvas.classList.remove('drag'); if (drag && !drag.moved) select(pick(e)); drag = null; });
  canvas.addEventListener('pointerleave', () => hover = null);
  const info = root.querySelector('.info');
  info.querySelector('button').onclick = () => select(null);
  function select(it){
    selected = it;
    if (!it) { info.classList.remove('on'); return; }
    const d = it.data;
    info.querySelector('h3').textContent = 'District: ' + d.name;
    info.querySelector('.cat').textContent = 'YouTube category: ' + d.cat;
    info.querySelector('dl').innerHTML =
      `<dt>Residents</dt><dd>${fmt(d.pop)}</dd><dt>Share of the population</dt><dd>${fr(d.pop/totalPop*100)}%</dd>` +
      `<dt>Share of the city's subscribers</dt><dd>${fr(d.subs)}%</dd>` +
      `<dt>Arrivals 2006 / 2018</dt><dd>${fr(d.y06,1)}% / ${fr(d.y18,1)}%</dd>` +
      `<dt>Residents in the city's top 1%</dt><dd>${d.g1 == null ? '<i>to be added</i>' : fmt(d.g1)}</dd>` +
      `<dt>Subscribers held by its top 1%</dt><dd>${fr(d.top1)}%</dd>` +
      `<dt>Subscribers held by its top 10%</dt><dd>${fr(d.t10)}%</dd>` +
      `<dt>Salary Gini</dt><dd>${fr(d.gini,2)}</dd><dt>Millionaires and billionaires</dt><dd>${d.apex}</dd>` +
      `<dt>Salaries lost without them</dt><dd>${fr(d.lost)}%</dd>` +
      `<dt>Bottom 50% / Top 10% (2017-18)</dt><dd>${d.c5b50}% / ${d.c5t10}%</dd>`;
    info.classList.add('on');
  }

  function resize(){
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    if (routeContext) {
      const ratio = Math.min(2, devicePixelRatio || 1);
      routeCanvas.width = Math.round(w * ratio);
      routeCanvas.height = Math.round(h * ratio);
      routeContext.setTransform(routeCanvas.width / w, 0, 0, routeCanvas.height / h, 0, 0);
    }
    // sur grand écran, le plan est décalé vers la droite pour laisser la place aux cartes de texte à gauche
    const a = w/h, vw = w < 760 ? 100 : Math.max(125, 88*a), dx = w < 760 ? 0 : vw * .17;
    // sur téléphone, les cartes de texte sont en bas : on remonte le plan dans la moitié haute
    const dy = w < 760 ? vw/a * .17 : 0;
    cam.left = -vw/2 - dx; cam.right = vw/2 - dx; cam.top = vw/2/a - dy; cam.bottom = -vw/2/a - dy; cam.updateProjectionMatrix();
  }
  if (routes.length) root.classList.add('routes-ready');
  new ResizeObserver(resize).observe(canvas); resize();
  const vis = visibleWatcher(canvas), clock = new THREE.Clock(), hl = new THREE.Color(0xE3C98A), sel = new THREE.Color(0xC9A24A), tmp = new THREE.Vector3(), grey = new THREE.Color(0xD9D3C7);
  function frame(){
    requestAnimationFrame(frame);
    const dt = Math.min(.05, clock.getDelta()); if (!vis.on) return;
    if (!drag && !REDUCED && !routes.length) rotT += dt*.03;
    rot += (rotT - rot) * Math.min(1, dt*6);
    const el = .74, dist = 200;
    cam.position.set(Math.cos(rot)*Math.cos(el)*dist, Math.sin(el)*dist, Math.sin(rot)*Math.cos(el)*dist);
    cam.lookAt(0, 6, 0);
    const k = REDUCED ? 1 : Math.min(1, dt*3.2);
    if (routes.length) {
      cam.zoom += ((routeOverview ? .88 : 1) - cam.zoom) * k;
      cam.updateProjectionMatrix();
    }
    const W = canvas.clientWidth, H = canvas.clientHeight;
    items.forEach(it => {
      it.h += (it.target - it.h) * k;
      it.mesh.scale.y = it.h; it.top.position.y = it.h;
      if (it.icon) { it.icon.rotation.y = rot * -1 + .9; it.icon.position.y = .2 + (REDUCED ? 0 : Math.sin(clock.elapsedTime*1.5 + it.h)*.25); }
      const want = it === selected ? sel : it === hover ? hl : it.missing ? grey : it.base;
      it.mat.color.lerp(want, Math.min(1, dt*10));
      tmp.copy(it.center); tmp.y = it.h + 4.5; tmp.project(cam);
      it.sx = (tmp.x+1)/2*W; it.sy = (1-tmp.y)/2*H;
      it.label.style.left = it.sx + 'px'; it.label.style.top = it.sy + 'px';
    });
    // anti-chevauchement : les étiquettes des plus grandes valeurs passent d'abord, les autres s'effacent
    // (elles réapparaissent au survol ou au clic)
    const placed = [];
    [...items].sort((a, b) => b.rankVal - a.rankVal).forEach(it => {
      if (!it.lw) { it.lw = it.label.offsetWidth; it.lh = it.label.offsetHeight; }
      const r = {x0: it.sx - it.lw/2, x1: it.sx + it.lw/2, y0: it.sy - it.lh, y1: it.sy};
      const clash = placed.some(q => r.x0 < q.x1 + 4 && r.x1 > q.x0 - 4 && r.y0 < q.y1 + 2 && r.y1 > q.y0 - 2);
      const show = !clash || it === hover || it === selected;
      it.label.style.opacity = show ? 1 : 0; it.label.style.zIndex = show ? 2 : 1;
      if (show) placed.push(r);
    });
    renderer.render(scene, cam);
    paintRoutes(W, H, clock.elapsedTime);
  }
  frame();
}
