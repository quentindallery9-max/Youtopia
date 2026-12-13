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
    prologue: "Bienvenue ! Je suis <i>Robert Est</i>, préfet de Youtopia. Mon cousin <i>West</i>, lui, s'occupe d'une autre ville : <i>Dystopiada</i>. Suivez-moi, je vous fais visiter la mienne. Vous avez vu le trophée sur la grand-place ? Tout le monde ici en rêve.",
    registre: "Voici mon registre. Retenez deux choses : les <i>abonnés</i> disent dans quelle entreprise vous travaillez, les <i>vues</i> disent combien vous gagnez.",
    classes: "Et nos classes sociales. Attention : chez nous, même le Bottom 50&nbsp;%, notre « peuple », a déjà 10&nbsp;000 abonnés. Les vrais pauvres, les paysans, ne sont pas recensés.",
    ch1: "Voici le plan de la ville. Quinze arrondissements, et des habitants qui arrivent chaque année. S'installent-ils partout, ou toujours au même endroit ?",
    specialistes: "Ici, chacun reste dans son métier. Et ceux qui ne font qu'une seule chose s'en sortent plutôt mieux… du moins en apparence.",
    ch2: "Descendons de la colline. Je vous emmène à <i>Mélodie</i>, notre quartier le plus peuplé. Regardez bien qui habite les beaux immeubles…",
    rang: "Quelques multinationales, et des milliers de petites boîtes. C'est la même silhouette dans tous mes quartiers.",
    melodie: "Voici Mélodie vue d'en haut. Au centre, la tour des millionnaires et milliardaires, avec le disque rouge sur le toit. Regardez-la grandir…",
    gini: "Un Gini de 0,87 ! En Suisse, c'est 0,33. Mélodie est bien plus inégale qu'un vrai pays.",
    classesMel: "À Mélodie, 1 % des habitants empoche presque la moitié des salaires. Le Bottom 50&nbsp;% se partage les miettes.",
    ch3: "Mélodie, une exception ? Remontons et comparons les quinze arrondissements. Je vous présenterai aussi nos <i>millionnaires et milliardaires</i>.",
    classesPays: "Dans toute la ville, c'est pareil : le top 1&nbsp;% gagne plus que tout le Middle 40&nbsp;%.",
    forest: "Mon plan du début, mais cette fois il mesure l'inégalité de chaque quartier. Faites défiler.",
    top1: "Nos plus gros salaires ? Des chaînes télé, des labels et des marques pour enfants. Les YouTubeurs « de la rue » sont rares au sommet.",
    greve: "Et s'ils partaient tous ? Il resterait… une ville toujours très inégale. L'inégalité est partout, pas seulement au sommet.",
    bilan: "Ma photo de la ville est prise. Reste la vraie question : peut-on grimper ? Mes collègues vous attendent à l'ascenseur social.",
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
