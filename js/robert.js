import * as THREE from 'three';
import { REDUCED, PAPER, rng, R, makeRenderer, visibleWatcher, tex, std } from './helpers.js';

/* ========================== ROBERT EST ========================== */
export function initRobert(){
  const host = document.getElementById('robert');
  const canvas = document.createElement('canvas'); host.appendChild(canvas);
  const renderer = makeRenderer(canvas, {alpha:true});
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(22, 150/210, .1, 50);
  cam.position.set(1.2, 2.2, 10.5); cam.lookAt(0, 1.75, 0);
  scene.add(new THREE.HemisphereLight(0xFFF6E8, 0xB9AB92, 1.4));
  const key = new THREE.DirectionalLight(0xFFE8CC, 2.3); key.position.set(-3, 5, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xFFFFFF, 1.2); rim.position.set(3, 3, -4); scene.add(rim);

  const m = (c, o={}) => new THREE.MeshStandardMaterial({color:c, roughness:.6, ...o});
  const skin = m(0xEBB596), coat = m(0x22304F, {roughness:.7}), trous = m(0x3B3732), shirt = m(0xF5F0E6),
        hat = m(0x1E1B18, {roughness:.45}), stache = m(0xD9D2C4, {roughness:.9}), gilt = m(0xC9A24A, {roughness:.3, metalness:.85}),
        eye = new THREE.MeshBasicMaterial({color:0x1A1612}), shoe = m(0x1A1714, {roughness:.35}), sash = m(0x8E2F2F);
  const S = (r, mat, p, s=[1,1,1]) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), mat); o.position.set(...p); o.scale.set(...s); return o; };
  const C = (r, l, mat, p, rz=0) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 24), mat); o.position.set(...p); o.rotation.z = rz; return o; };
  const root = new THREE.Group(); scene.add(root);
  // legs & shoes
  [-1,1].forEach(s => { root.add(C(.16, .55, trous, [s*.2, .45, 0])); root.add(S(.17, shoe, [s*.2, .1, .08], [1,.6,1.5])); });
  // frock coat
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.5, .66, 1.45, 40), coat); body.position.y = 1.35; root.add(body);
  const belly = S(.56, coat, [0, 1.4, .08], [1, 1.05, .9]); root.add(belly);
  const front = S(.3, shirt, [0, 1.78, .3], [.9, 1.1, .5]); root.add(front);
  [1.52, 1.32].forEach(y => root.add(S(.04, gilt, [0, y, .58], [1,1,.5])));
  const sashM = new THREE.Mesh(new THREE.TorusGeometry(.6, .06, 10, 40, Math.PI*.9), sash); sashM.rotation.set(0, 0, -.9); sashM.position.set(-.05, 1.45, .05); root.add(sashM);
  // arms
  const arm = s => { const sh = new THREE.Group(); sh.position.set(s*.6, 1.9, 0);
    sh.add(C(.14, .5, coat, [0, -.32, 0])); const el = new THREE.Group(); el.position.y = -.65; sh.add(el);
    el.add(C(.13, .38, coat, [0, -.25, 0])); el.add(S(.13, skin, [0, -.55, 0])); root.add(sh); return {sh, el}; };
  const aR = arm(1), aL = arm(-1);
  // rolled map in left hand
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .7, 16), m(0xEFE3C4)); scroll.rotation.z = Math.PI/2.4; scroll.position.set(0, -.58, .1); aL.el.add(scroll);
  // head
  const head = new THREE.Group(); head.position.y = 2.55; root.add(head);
  head.add(S(.48, skin, [0,0,0], [1, 1.06, .96]));
  head.add(S(.09, skin, [-.47, 0, 0])); head.add(S(.09, skin, [.47, 0, 0]));
  head.add(S(.11, m(0xE2A386), [0, -.04, .47], [1, .9, .9]));                                  // nose
  const eyes = [-1,1].map(s => { const e = S(.055, eye, [s*.17, .1, .43], [1, 1.2, .6]); head.add(e); return e; });
  head.add(new THREE.Mesh(new THREE.TorusGeometry(.11, .018, 10, 32), gilt).translateX(.17).translateY(.1).translateZ(.45));   // monocle
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.5,6), gilt); chain.position.set(.27,-.15,.4); chain.rotation.z = .3; head.add(chain);
  [-1,1].forEach(s => { const b = C(.035, .14, stache, [s*.17, .25, .43], Math.PI/2); b.rotation.y = s*.2; head.add(b); });     // brows
  const st = new THREE.Group(); st.position.set(0, -.18, .44); head.add(st);
  [-1,1].forEach(s => { const a = C(.075, .22, stache, [s*.15, 0, 0], s*1.25); st.add(a); st.add(S(.06, stache, [s*.33, .07, -.02])); });   // handlebar moustache
  head.add(S(.4, stache, [0, -.02, -.16], [1.1, .7, .8]));                                       // white hair at the back
  // bowler hat
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .05, 40), hat); brim.position.y = .4; brim.scale.z = .92; head.add(brim);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.43, 40, 20, 0, Math.PI*2, 0, Math.PI/2), hat); bowl.position.y = .42; bowl.scale.set(1, 1.05, .95); head.add(bowl);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.435, .435, .09, 40), m(0x5A2626)); band.position.y = .47; band.scale.z = .95; head.add(band);

  function resize(){ const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();

  // speech : Robert parle quand un repère [data-say] passe au milieu de l'écran
  const LINES = {
    prologue: "Welcome! I'm <i>Robert Est</i>, prefect of Youtopia. My cousin <i>West</i> runs another city, <i>Dystopiada</i>. Follow me and I'll show you around mine. Did you see the trophy on the main square? Everyone here dreams of it.",
    sommaire: "Here's the tour programme. Click a chapter and I'll take you there!",
    analyse: "Don't miss the <b>\"our analysis\"</b> buttons: they open our notebooks, with the code and results behind every number.",
    registre: "Here's my register. Remember two things: <i>subscribers</i> tell you which company you work for, <i>views</i> tell you how much you earn.",
    classes: "And our social classes. Careful: here, even the Bottom 50%, our \"common people\", already have 10,000 subscribers. The truly poor, the peasants, aren't in the census.",
    ch1: "Here's the city map. Fifteen districts, and new residents arriving every year. Do they settle everywhere, or always in the same place?",
    recensement: "My register only sees settled residents: the ones who passed 10,000 subscribers and are still around. Keep that in mind for the whole tour.",
    metier: "Here, everyone sticks to their trade: almost every video stays in its own district.",
    ch2: "Let's come down from the hill. I'll take you to <i>Mélodie</i>, our most populated district. Take a good look at who lives in the nice buildings...",
    equivalents: "24,285 residents, but as far as subscribers go, it's as if there were only 3,137. A few giants outweigh everyone else.",
    melodie: "Here's Mélodie seen from above. In the middle, the tower of the millionaires and billionaires, with the red disc on the roof. Watch it grow...",
    gini: "A Gini of 0.87! In Switzerland it's 0.33. Mélodie is far more unequal than a real country.",
    classesMel: "In Mélodie, 1% of residents pocket almost half of all salaries. The Bottom 50% share the crumbs.",
    ch3: "Mélodie, an exception? Let's go back up and compare all fifteen districts. I'll also introduce you to our <i>millionaires and billionaires</i>.",
    classesPays: "It's the same across the city: the top 1% earns more than the whole Middle 40%.",
    forest: "My map from the start, but this time it measures inequality in each district. Scroll down.",
    egalite: "None of my districts comes close to equality. Even the calmest, Escale and Mécanique, are a long way off.",
    top1: "Our biggest earners? TV channels, labels and kids' brands. 'Street-level' YouTubers are rare at the top.",
    greve: "And if they all left? What would be left... is a city that's still very unequal. Inequality is everywhere, not just at the top.",
    bilan: "My snapshot of the city is taken. Now for the real question: can you climb? My colleagues are waiting for you at the social ladder.",
    // chapitre IV (Chapter_4.ipynb + figure « la route vers le Centre »)
    ch4: "Can you change class in Youtopia? I photographed the city every September to see who moved.",
    photos: "Four snapshots of the city, from 2016 to 2019. I only count residents who show up in two snapshots in a row.",
    classes4: "Every September I redo the ranking. So you can grow... and still slip down, if the others grow faster.",
    ville4: "In a year, more than eight residents in ten keep their class. The ladder exists, but it's slow.",
    route: "Five ring districts, from poorest to richest. Scroll down and follow the moves.",
    arr4: "Only Spectacle, Ludie and Mélodie have enough residents in every class for a full matrix.",
    cohortes: "Between 2016 and 2017, the top of the city was turned upside down: from 565 residents in the top 1%, the 2016 cohort drops to 3.",
    inondation: "Newcomers at the bottom of the city: are they the ones pushing the others up? Let's check.",
    bilan4: "You can climb, but almost always one floor at a time. And even in the Centre, nothing is guaranteed.",
    // chapitre V (Chapitre_5.ipynb)
    ch5: "Around here, they keep telling you hard work pays. Does posting more really mean succeeding more? And equally for everyone?",
    suivis: "For this chapter, I follow settled residents: at least 10,000 subscribers at the start of each year.",
    c5plan: "My map again. Look where the big companies live: it's not the same everywhere!",
    publier: "In Gazette, the median resident posts about 3.5 videos a week; in Mélodie, 0.3. So let's compare everyone with their neighbours.",
    reussite: "Success isn't only about gaining subscribers. My score combines three measures, each one compared with the neighbours.",
    travail: "Jérémy built a work score: posting a lot, regularly, and without long breaks.",
    specialistes: "Sticking to your trade? With a similar number of videos, specialists have more subscribers. A link, not proof.",
    bilan5: "Working goes with more success, about equally in every class. But among those who work the most, 3 in 10 stay under 50.",
    // chapitre VI (Chapitre_6.ipynb)
    ch6: "Does changing your habits pay off? Speeding up, slowing down, or even moving to another district...",
    rythme: "I compare two blocks of twelve weeks. Speeding up, slowing down, or staying steady: who grows the most afterwards?",
    onze: "Eleven videos each, but not the same story. Does the past still matter?",
    demenager: "Some residents change their main district. Let's follow their moves on my map.",
    memeDepart: "Let's compare residents who started in the same district, with the same number of videos. Does the gap hold?",
    conclure6: "Keep this in mind: these are links, not causes.",
    bilan6: "Speeding up goes with a bit more growth, slowing down with a bit less. Moving? No way to tell.",
  };
  const bubble = document.getElementById('bubble'), say = document.getElementById('say');
  let talking = 0, current = null, muted = false, hideTimer = 0;
  let show = id => { if (muted || !LINES[id]) return; if (id === current && bubble.classList.contains('on')) return; current = id; say.innerHTML = LINES[id];
    bubble.classList.add('on'); talking = 3.2; clearTimeout(hideTimer); hideTimer = setTimeout(hide, innerWidth < 760 ? 6000 : 12000); };
  const hide = () => bubble.classList.remove('on');
  const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(e.target.dataset.say); }), {rootMargin: '-35% 0px -45% 0px'});
  document.querySelectorAll('[data-say]').forEach(h => obs.observe(h));
  const toggle = () => { if (bubble.classList.contains('on')) { hide(); muted = true; } else { muted = false; if (current) { bubble.classList.add('on'); talking = 2; } else show('prologue'); } };
  host.addEventListener('click', toggle);
  host.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  // Robert salue dès l'arrivée, sauf si sa bulle cacherait le titre : il attend alors le premier défilement
  setTimeout(() => { const c = document.querySelector('.cartouche');
    const free = !c || c.getBoundingClientRect().bottom < innerHeight - 226 - 260 || c.getBoundingClientRect().left > 300;
    if (!current && free) show('prologue');
    else addEventListener('scroll', () => { if (!current) show('prologue'); }, {once: true}); }, 1500);
  // pendant un plan 3D en plein écran, la bulle cacherait les cartes : Robert se tait
  let onStage = false;
  const stageObs = new IntersectionObserver(es => es.forEach(e => { onStage = e.isIntersecting; if (onStage) hide(); }), {threshold: .9});
  document.querySelectorAll('.stage').forEach(st => stageObs.observe(st));
  const show0 = show; show = id => { if (!onStage) show0(id); };

  const clock = new THREE.Clock(); let blinkAt = 2;
  function frame(){
    requestAnimationFrame(frame);
    const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
    talking = Math.max(0, talking - dt);
    const m = REDUCED ? 0 : 1;
    root.position.y = Math.sin(t*1.8)*.02*m;
    head.rotation.z = Math.sin(t*.8)*.05*m; head.rotation.y = .15 + Math.sin(t*.5)*.12*m;
    const on = bubble.classList.contains('on');
    // right arm: raised and gesturing while he talks, at rest otherwise
    const tz = on ? 2.3 + (talking > 0 ? Math.sin(t*7)*.25 : 0) * m : .18, ez = on ? .9 : .1;
    aR.sh.rotation.z += (tz - aR.sh.rotation.z) * Math.min(1, dt*6);
    aR.el.rotation.z += (ez - aR.el.rotation.z) * Math.min(1, dt*6);
    aL.sh.rotation.z = -.25; aL.el.rotation.z = -.9; aL.el.rotation.x = -.4;
    st.rotation.z = talking > 0 ? Math.sin(t*16)*.05*m : 0;
    if (t > blinkAt) { eyes.forEach(e => e.scale.y = .1); if (t > blinkAt + .12) { eyes.forEach(e => e.scale.y = 1.2); blinkAt = t + 2.5 + Math.random()*3; } }
    renderer.render(scene, cam);
  }
  frame();
}
