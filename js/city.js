import * as THREE from 'three';
import { REDUCED, PAPER, rng, R, makeRenderer, visibleWatcher, tex, std } from './helpers.js';

/* ========================== HERO CITY ========================== */
export function initCity(){
  const canvas = document.getElementById('city');
  const renderer = makeRenderer(canvas, {shadows:true});
  renderer.setClearColor(PAPER);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PAPER, 230, 330);
  const cam = new THREE.OrthographicCamera(-1,1,1,-1,1,600);

  scene.add(new THREE.HemisphereLight(0xFFF7EA, 0xC9BCA6, 1.35));
  const sun = new THREE.DirectionalLight(0xFFE6C4, 2.6);
  sun.position.set(-60, 90, 45); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left:-90, right:90, top:90, bottom:-90, near:10, far:260});
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun);

  /* --- textures --- */
  const facade = tex(128, 512, (g, w, h) => {
    g.fillStyle = '#EDE4D2'; g.fillRect(0,0,w,h);
    for (let i=0;i<1400;i++){ g.fillStyle=`rgba(${120+rng()*40},${100+rng()*30},${70},${rng()*.05})`; g.fillRect(rng()*w, rng()*h, 2, 2); }
    const fl = h/6;
    g.strokeStyle = 'rgba(150,130,100,.35)'; g.lineWidth = 1;
    for (let y=fl; y<h; y+=fl/4){ g.beginPath(); g.moveTo(0,h-y); g.lineTo(w,h-y); g.stroke(); }
    // ground floor shop: arched opening
    g.fillStyle = '#3D3A35'; g.beginPath(); g.moveTo(26,h); g.lineTo(26,h-fl*.62); g.arc(64,h-fl*.62,38,Math.PI,0); g.lineTo(102,h); g.fill();
    g.fillStyle = 'rgba(255,214,150,.35)'; g.fillRect(32,h-fl*.55,64,fl*.5);
    g.fillStyle = '#D9CDB6'; g.fillRect(0,h-fl-6,w,8);           // string course
    // windows floors 1..5
    for (let f=1; f<6; f++){
      const y0 = h - fl*(f+1) + fl*.18, wh = f===5 ? fl*.5 : fl*.66;
      g.fillStyle = '#E3D8C2'; g.fillRect(36, y0-6, 56, wh+10);  // frame
      g.fillStyle = '#56606B'; g.fillRect(42, y0, 44, wh);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(42, y0, 44, wh*.35);
      g.strokeStyle = '#E3D8C2'; g.lineWidth = 3; g.beginPath(); g.moveTo(64,y0); g.lineTo(64,y0+wh); g.stroke();
      if (f===1 || f===4){ // wrought iron balcony
        g.fillStyle = '#26231F'; g.fillRect(0, y0+wh-2, w, 3); g.fillRect(0, y0+wh*.62, w, 2);
        for (let x=2; x<w; x+=7) g.fillRect(x, y0+wh*.62, 1.4, wh*.38);
        g.fillStyle = '#CFC2A8'; g.fillRect(0, y0+wh+1, w, 5);
      }
      if (f===1){ g.fillStyle = '#D6CAB1'; g.beginPath(); g.moveTo(32,y0-8); g.lineTo(64,y0-22); g.lineTo(96,y0-8); g.fill(); }
    }
    g.fillStyle = '#D2C5AA'; g.fillRect(0, 0, w, 10);               // cornice
  });
  const paving = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#F4EFE6'; g.fillRect(0,0,w,h);
    const n = 8, s = w/n;
    for (let i=0;i<n;i++) for (let j=0;j<n;j++){ g.fillStyle = (i+j)%2 ? '#EFE8DC' : '#F6F2EA'; g.fillRect(i*s, j*s, s, s); }
    g.strokeStyle = '#DCD2C0'; g.lineWidth = 1.2;
    for (let i=0;i<=n;i++){ g.beginPath(); g.moveTo(i*s,0); g.lineTo(i*s,h); g.stroke(); g.beginPath(); g.moveTo(0,i*s); g.lineTo(w,i*s); g.stroke(); }
  });
  paving.wrapS = paving.wrapT = THREE.RepeatWrapping;
  const facadeMats = new Map();
  const facadeMat = bays => {
    if (!facadeMats.has(bays)) { const t = facade.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(bays, 1);
      facadeMats.set(bays, std(0xffffff, {map:t, roughness:.9})); }
    return facadeMats.get(bays);
  };
  const M = {
    zinc: std(0x6F7D8A, {roughness:.55, metalness:.25}),
    stone: std(0xEFE8DB), marble: std(0xF7F3EB, {roughness:.6}),
    street: std(0xD8CFBF, {roughness:.95}),
    pave: std(0xffffff, {map:paving, roughness:.9}),
    grass: std(0x95A97A), hedge: std(0x6F8A5A), leaf: std(0x86A06D), leaf2: std(0x9AB27E),
    trunk: std(0x7A6650), chimney: std(0xB9A08A), gilt: std(0xD8B460, {roughness:.35, metalness:.35}),
    water: std(0xBCD3D2, {roughness:.15, metalness:.1}), gravel: std(0xE6DCC8), dark: std(0x2B2824),
  };
  const shadowed = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
  const edgeMat = new THREE.LineBasicMaterial({color:0x3A342C, transparent:true, opacity:.18});
  const withEdges = mesh => { mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 20), edgeMat)); return mesh; };

  const world = new THREE.Group(); scene.add(world);

  // ground: streets + base
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M.street);
  ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; world.add(ground);

  const B = 11, S = 4.4, P = B + S, N = 4;   // block, street, pitch, half-count
  const unitBox = new THREE.BoxGeometry(1,1,1);
  const mansard = new THREE.CylinderGeometry(Math.SQRT1_2*0.74, Math.SQRT1_2, 1, 4, 1); mansard.rotateY(Math.PI/4);

  function building(x, z, w, d, rotY, floors) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
    const h = floors * 0.78;
    const bays = Math.max(1, Math.round(w / 1.55)), bd = Math.max(1, Math.round(d / 1.55));
    const body = new THREE.Mesh(unitBox, [facadeMat(bd), facadeMat(bd), M.stone, M.stone, facadeMat(bays), facadeMat(bays)]);
    body.scale.set(w, h, d); body.position.y = h/2; g.add(withEdges(body));
    const roof = new THREE.Mesh(mansard, M.zinc); roof.scale.set(w, 1.5, d); roof.position.y = h + .75; g.add(roof);
    const nC = rng() < .55 ? 1 : 0;
    for (let i=0;i<nC;i++){ const c = new THREE.Mesh(unitBox, M.chimney); c.scale.set(.35, .7, .55); c.position.set(R(-w/3, w/3), h + 1.7, R(-d/4, d/4)); g.add(c); }
    for (let i=0;i<bays;i++){ const dm = new THREE.Mesh(unitBox, M.stone); dm.scale.set(.5, .55, .4); dm.position.set(-w/2 + (i+.5)*w/bays, h + .55, d/2 - .2); g.add(dm); }
    return shadowed(g);
  }

  function perimeterBlock(cx, cz) {
    const g = new THREE.Group();
    const side = (len, place) => { let t = 0; while (t < len - 1.5) { let w = Math.min(R(3.2, 5), len - t); if (len - t - w < 2.4) w = len - t; place(t + w/2, w); t += w; } };
    const d = 3.4, fl = () => 5 + Math.floor(rng()*3);
    side(B, (t, w) => g.add(building(cx - B/2 + t, cz + B/2 - d/2, w, d, 0, fl())));
    side(B, (t, w) => g.add(building(cx + B/2 - t, cz - B/2 + d/2, w, d, Math.PI, fl())));
    side(B - 2*d, (t, w) => g.add(building(cx + B/2 - d/2, cz + B/2 - d - t, w, d, Math.PI/2, fl())));
    side(B - 2*d, (t, w) => g.add(building(cx - B/2 + d/2, cz - B/2 + d + t, w, d, -Math.PI/2, fl())));
    const yard = new THREE.Mesh(unitBox, M.grass); yard.scale.set(B - 2*d, .2, B - 2*d); yard.position.set(cx, .1, cz); yard.receiveShadow = true; g.add(yard);
    return g;
  }
  function pavedPlot(cx, cz, w=B, d=B) {
    const m = new THREE.Mesh(unitBox, M.pave); m.scale.set(w+1.6, .18, d+1.6); m.position.set(cx, .09, cz); m.receiveShadow = true;
    const t = m.material.map; return m;
  }

  // trees (instanced)
  const treePts = [];
  const trunkGeo = new THREE.CylinderGeometry(.12, .16, 1.4, 6); trunkGeo.translate(0, .7, 0);
  const crownGeo = new THREE.SphereGeometry(1, 16, 12);

  // --- special plots ---
  function roundabout(cx, cz) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz);
    const disc = (r, h, m, y=0) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), m); o.position.y = y + h/2; o.receiveShadow = true; o.castShadow = h > .3; g.add(o); return o; };
    disc(8.4, .16, M.pave);
    disc(5.6, .3, M.grass);
    disc(4.9, .32, M.gravel);
    disc(3.2, .34, M.grass);
    for (let a=0; a<Math.PI*2; a+=Math.PI/2){ const p = new THREE.Mesh(unitBox, M.gravel); p.scale.set(.8,.35,5.6); p.position.set(Math.sin(a)*4.2,.17,Math.cos(a)*4.2); p.rotation.y = a; g.add(p); }
    // --- le trophée de Youtopia (référence au « bouton de lecture » remis aux créateurs) ---
    disc(2.6, .9, M.marble); disc(2.2, 1.5, M.stone, .9);
    const trophy = new THREE.Group(); trophy.position.y = 2.4; g.add(trophy);
    const plate = new THREE.Shape(); const pw = 3.4, ph = 4.4, rr = .7;
    plate.moveTo(-pw/2 + rr, -ph/2); plate.lineTo(pw/2 - rr, -ph/2); plate.quadraticCurveTo(pw/2, -ph/2, pw/2, -ph/2 + rr);
    plate.lineTo(pw/2, ph/2 - rr); plate.quadraticCurveTo(pw/2, ph/2, pw/2 - rr, ph/2); plate.lineTo(-pw/2 + rr, ph/2);
    plate.quadraticCurveTo(-pw/2, ph/2, -pw/2, ph/2 - rr); plate.lineTo(-pw/2, -ph/2 + rr); plate.quadraticCurveTo(-pw/2, -ph/2, -pw/2 + rr, -ph/2);
    const gold = std(0xE8C35A, {roughness:.35, metalness:.25, emissive:0x3A2A05});
    const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(plate, {depth:.5, bevelEnabled:true, bevelThickness:.12, bevelSize:.12, bevelSegments:3}), gold);
    frame.position.set(0, ph/2 + .4, -.25); trophy.add(frame);
    const btn = new THREE.Shape(); const bw = 2.2, bh = 1.55, br = .45;
    btn.moveTo(-bw/2 + br, -bh/2); btn.lineTo(bw/2 - br, -bh/2); btn.quadraticCurveTo(bw/2, -bh/2, bw/2, -bh/2 + br); btn.lineTo(bw/2, bh/2 - br);
    btn.quadraticCurveTo(bw/2, bh/2, bw/2 - br, bh/2); btn.lineTo(-bw/2 + br, bh/2); btn.quadraticCurveTo(-bw/2, bh/2, -bw/2, bh/2 - br);
    btn.lineTo(-bw/2, -bh/2 + br); btn.quadraticCurveTo(-bw/2, -bh/2, -bw/2 + br, -bh/2);
    const red = std(0xD7261E, {roughness:.35}), white = std(0xFFFFFF, {roughness:.4});
    [1, -1].forEach(side => {     // bouton visible des deux côtés
      const b = new THREE.Mesh(new THREE.ExtrudeGeometry(btn, {depth:.16, bevelEnabled:false}), red); b.position.set(0, ph/2 + .65, side > 0 ? .37 : -.53); trophy.add(b);
      const tri = new THREE.Shape([new THREE.Vector2(-.32*side, -.42), new THREE.Vector2(.5*side, 0), new THREE.Vector2(-.32*side, .42)]);
      const t = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, {depth:.06, bevelEnabled:false}), white); t.position.set(0, ph/2 + .65, side > 0 ? .53 : -.59); trophy.add(t);
    });
    const foot = new THREE.Mesh(new THREE.BoxGeometry(4.2, .6, 1.6), M.dark); foot.position.y = .3; trophy.add(foot);
    trophy.scale.setScalar(2.1); trophy.userData.spin = true; g.userData.trophy = trophy;
    for (let i=0;i<14;i++){ const a = i/14*Math.PI*2; treePts.push([cx + Math.cos(a)*7.6, cz + Math.sin(a)*7.6, .8]); }
    return shadowed(g);
  }
  function museum(cx, cz) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz);
    g.add(pavedPlot(0, 0));
    const W = 9.4, D = 7;
    [0,1,2].forEach(i => { const s = new THREE.Mesh(unitBox, M.marble); s.scale.set(W + 1.6 - i*.5, .3, D + 1.6 - i*.5); s.position.y = .3 + i*.3; g.add(withEdges(s)); });
    const colGeo = new THREE.CylinderGeometry(.24, .28, 4.4, 20); const top = 1.05;
    const cols = [];
    for (let i=0;i<8;i++){ const x = -W/2 + .5 + i*(W-1)/7; cols.push([x, D/2 - .5], [x, -D/2 + .5]); }
    for (let j=1;j<5;j++){ const z = -D/2 + .5 + j*(D-1)/5; cols.push([-W/2 + .5, z], [W/2 - .5, z]); }
    cols.forEach(([x,z]) => { const c = new THREE.Mesh(colGeo, M.marble); c.position.set(x, top + 2.2, z); g.add(c); });
    const cella = new THREE.Mesh(unitBox, M.stone); cella.scale.set(W - 2.4, 4.4, D - 2.4); cella.position.y = top + 2.2; g.add(cella);
    const ent = new THREE.Mesh(unitBox, M.marble); ent.scale.set(W, .9, D); ent.position.y = top + 4.85; g.add(withEdges(ent));
    const tri = new THREE.Shape([new THREE.Vector2(-D/2, 0), new THREE.Vector2(D/2, 0), new THREE.Vector2(0, 1.7)]);
    const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, {depth:W, bevelEnabled:false}), M.marble);
    ped.rotation.y = Math.PI/2; ped.position.set(-W/2, top + 5.3, 0); g.add(withEdges(ped));
    return shadowed(g);
  }
  function domeHall(cx, cz) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz);
    g.add(pavedPlot(0, 0));
    const base = new THREE.Mesh(unitBox, [facadeMat(5), facadeMat(5), M.stone, M.stone, facadeMat(6), facadeMat(6)]); base.scale.set(9, 5.4, 8); base.position.y = 2.7; g.add(withEdges(base));
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 2.6, 40), M.stone); drum.position.y = 6.7; g.add(drum);
    for (let i=0;i<16;i++){ const a = i/16*Math.PI*2; const c = new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,2.4,8), M.marble); c.position.set(Math.cos(a)*2.95, 6.7, Math.sin(a)*2.95); g.add(c); }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.7, 48, 24, 0, Math.PI*2, 0, Math.PI/2), M.gilt); dome.scale.y = 1.25; dome.position.y = 8; g.add(dome);
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(.45, .55, 1.2, 16), M.stone); lan.position.y = 11.8; g.add(lan);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(.3, 1.2, 16), M.gilt); sp.position.y = 13; g.add(sp);
    return shadowed(g);
  }
  function garden(cx, cz) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz);
    const gr = new THREE.Mesh(unitBox, M.gravel); gr.scale.set(B + 1.6, .16, B + 1.6); gr.position.y = .08; gr.receiveShadow = true; g.add(gr);
    [[-2.9,-2.9],[2.9,-2.9],[-2.9,2.9],[2.9,2.9]].forEach(([x,z]) => {
      const p = new THREE.Mesh(unitBox, M.grass); p.scale.set(4, .3, 4); p.position.set(x, .2, z); p.receiveShadow = true; g.add(p);
      const hd = new THREE.Mesh(unitBox, M.hedge); hd.scale.set(4.2, .55, .35); [[0,2],[0,-2]].forEach(([dx,dz]) => { const h2 = hd.clone(); h2.position.set(x+dx, .45, z+dz); g.add(h2); });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(.45, 1.6, 16), M.hedge); cone.position.set(x, 1.1, z); g.add(cone);
    });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, .4, 40), M.marble); basin.position.y = .3; g.add(basin);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .42, 40), M.water); w.position.y = .32; g.add(w);
    for (let i=-1;i<=1;i+=2) for (let k=0;k<5;k++) treePts.push([cx + i*6.4, cz - 5 + k*2.5, 1]);
    return shadowed(g);
  }

  // --- lay out the city ---
  let trophyRef = null;
  const special = {'0,0':roundabout, '0,-2':museum, '2,-1':domeHall, '-2,1':garden, '2,2':garden, '-1,-3':museum};
  for (let i=-N;i<=N;i++) for (let j=-N;j<=N;j++){
    const cx = i*P, cz = j*P, f = special[`${i},${j}`];
    if (f) { const o = f(cx, cz); if (o.userData.trophy) trophyRef = o.userData.trophy; world.add(o); continue; }
    world.add(pavedPlot(cx, cz));
    world.add(perimeterBlock(cx, cz));
  }
  // boulevard trees along the two central avenues
  for (let k=-N*P; k<=N*P; k+=3.1){
    if (Math.abs(k) < 9.5) continue;
    treePts.push([k, P/2 - S/2 + .5, .75], [k, -P/2 + S/2 - .5, .75], [P/2 - S/2 + .5, k, .75], [-P/2 + S/2 - .5, k, .75]);
  }
  const trunks = new THREE.InstancedMesh(trunkGeo, M.trunk, treePts.length);
  const crowns = new THREE.InstancedMesh(crownGeo, M.leaf, treePts.length);
  const tm = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  treePts.forEach(([x,z,s], i) => {
    tm.compose(v.set(x, 0, z), q.identity(), sc.set(s, s, s)); trunks.setMatrixAt(i, tm);
    tm.compose(v.set(x, 1.9*s, z), q.identity(), sc.set(s*1.05, s*1.15, s*1.05)); crowns.setMatrixAt(i, tm);
    crowns.setColorAt(i, new THREE.Color(rng() < .5 ? 0x86A06D : 0x9AB27E));
  });
  [trunks, crowns].forEach(m => { m.castShadow = true; m.receiveShadow = true; world.add(m); });

  // --- traffic ---
  const carCols = [0x1F2A44, 0x7A2E2E, 0x2F4A3A, 0xE8DFC9, 0x24211D, 0x8A7048];
  const carBody = new THREE.BoxGeometry(1.7, .5, .8), carTop = new THREE.BoxGeometry(.9, .42, .72);
  const cars = [];
  const lines = []; for (let i=-N-1;i<=N;i++) lines.push((i+.5)*P);
  for (let n=0; n<46; n++){
    const g = new THREE.Group();
    const m = std(carCols[n % carCols.length], {roughness:.4, metalness:.3});
    const b = new THREE.Mesh(carBody, m); b.position.y = .45; g.add(b);
    const t = new THREE.Mesh(carTop, m); t.position.set(-.1, .9, 0); g.add(t);
    shadowed(g); world.add(g);
    const along = rng() < .5 ? 'x' : 'z', line = lines[Math.floor(rng()*lines.length)];
    const dir = rng() < .5 ? 1 : -1;
    cars.push({g, along, line: line + dir*1.05, dir, t: R(-N*P, N*P), speed: R(5, 9)});
  }
  const ring = [];
  for (let n=0; n<7; n++){
    const g = new THREE.Group(); const m = std(carCols[(n+2) % carCols.length], {roughness:.4, metalness:.3});
    const b = new THREE.Mesh(carBody, m); b.position.y = .45; g.add(b); const t = new THREE.Mesh(carTop, m); t.position.set(-.1,.9,0); g.add(t);
    shadowed(g); world.add(g); ring.push({g, a: n/7*Math.PI*2});
  }
  const E = N*P + P/2;
  const onRing = (x, z) => Math.hypot(x, z) < 10.5;

  // --- pedestrians (instanced) ---
  const NP = 170;
  const bodyGeo = new THREE.CapsuleGeometry(.17, .5, 4, 10); bodyGeo.translate(0, .45, 0);
  const headGeo = new THREE.SphereGeometry(.15, 12, 10); headGeo.translate(0, 1.02, 0);
  const bodies = new THREE.InstancedMesh(bodyGeo, std(0xffffff, {roughness:.8}), NP);
  const heads = new THREE.InstancedMesh(headGeo, std(0xE2B999), NP);
  const peds = [];
  const coats = [0x2B3245, 0x6E2F2F, 0xD8CDB7, 0x3E4A3A, 0x1F1C17, 0x8C7A5B, 0x5E6E7D];
  for (let n=0; n<NP; n++){
    let x, z;
    if (n < 40) { const a = rng()*Math.PI*2, r = R(6.1, 8); x = Math.cos(a)*r; z = Math.sin(a)*r; }
    else { const i = Math.floor(R(-N, N+1)), j = Math.floor(R(-N, N+1)); const s = rng() < .5 ? 1 : -1;
      if (rng() < .5){ x = i*P + R(-B/2, B/2); z = j*P + s*(B/2 + .55); } else { z = j*P + R(-B/2, B/2); x = i*P + s*(B/2 + .55); } }
    const ang = rng()*Math.PI*2;
    peds.push({x, z, ox:x, oz:z, ang, sp:R(.5,1.1), ph:rng()*6, r:R(1.5,4)});
    bodies.setColorAt(n, new THREE.Color(coats[n % coats.length]));
  }
  bodies.castShadow = heads.castShadow = true; world.add(bodies, heads);

  // --- camera / resize ---
  let viewW = 110;
  function resize(){
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    viewW = w < 700 ? 80 : 118;
    const a = w / h; cam.left = -viewW/2; cam.right = viewW/2; cam.top = viewW/2/a; cam.bottom = -viewW/2/a; cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();

  let mx = 0, my = 0;
  addEventListener('pointermove', e => { mx = e.clientX/innerWidth - .5; my = e.clientY/innerHeight - .5; });
  const vis = visibleWatcher(canvas);
  const clock = new THREE.Clock();
  let az = 0.78;
  function frame(){
    requestAnimationFrame(frame);
    const dt = Math.min(.05, clock.getDelta());
    if (!vis.on) return;
    const t = clock.elapsedTime;
    const scrollK = Math.min(1, scrollY / (canvas.clientHeight || 1));
    if (!REDUCED) az += dt * .018;
    const el = .62 + scrollK*.25 - my*.04, dist = 220;
    const target = new THREE.Vector3(-10 - scrollK*4, 0, 14 + scrollK*10);
    cam.position.set(target.x + Math.cos(az + mx*.08)*Math.cos(el)*dist, Math.sin(el)*dist, target.z + Math.sin(az + mx*.08)*Math.cos(el)*dist);
    cam.lookAt(target);
    cam.zoom = 1 + scrollK*.35; cam.updateProjectionMatrix();

    if (!REDUCED){
      for (const c of cars){
        c.t += c.speed*dt*c.dir; if (c.t > E) c.t = -E; if (c.t < -E) c.t = E;
        const x = c.along === 'x' ? c.t : c.line, z = c.along === 'x' ? c.line : c.t;
        c.g.visible = !onRing(x, z);
        c.g.position.set(x, 0, z); c.g.rotation.y = c.along === 'x' ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? -Math.PI/2 : Math.PI/2);
      }
      if (trophyRef) trophyRef.rotation.y = .6 + Math.sin(t*.35)*.5;
      for (const c of ring){ c.a += dt*.45; c.g.position.set(Math.cos(c.a)*7.1, .18, Math.sin(c.a)*7.1); c.g.rotation.y = -c.a - Math.PI/2; }
      peds.forEach((p, n) => {
        const a = p.ph + t*p.sp*.25;
        p.x = p.ox + Math.cos(a)*p.r*.5; p.z = p.oz + Math.sin(a*1.3)*p.r*.25;
        const bob = Math.abs(Math.sin(t*6 + p.ph))*.05;
        tm.compose(v.set(p.x, bob, p.z), q.setFromAxisAngle(v.set(0,1,0).clone(), -a), sc.set(1,1,1));
        bodies.setMatrixAt(n, tm); heads.setMatrixAt(n, tm);
      });
      bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, cam);
  }
  // initial pedestrian placement (also used with reduced motion)
  peds.forEach((p, n) => { tm.compose(v.set(p.x, 0, p.z), q.identity(), sc.set(1,1,1)); bodies.setMatrixAt(n, tm); heads.setMatrixAt(n, tm); });
  cars.forEach(c => { const x = c.along === 'x' ? c.t : c.line, z = c.along === 'x' ? c.line : c.t; c.g.position.set(x, 0, z); c.g.visible = !onRing(x,z); c.g.rotation.y = c.along === 'x' ? 0 : Math.PI/2; });
  ring.forEach(c => c.g.position.set(Math.cos(c.a)*7.1, .18, Math.sin(c.a)*7.1));
  frame();
}
