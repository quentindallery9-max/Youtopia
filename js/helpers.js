import * as THREE from 'three';




export const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const PAPER = 0xF3EEE4;
export const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
export const R = (a, b) => a + (b - a) * rng();

/* ========================== shared helpers ========================== */
export function makeRenderer(canvas, {shadows=false, alpha=false}={}) {
  const r = new THREE.WebGLRenderer({canvas, antialias:true, alpha, powerPreference:'high-performance'});
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  if (shadows) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
  return r;
}
export function visibleWatcher(el) {
  const st = {on:true};
  new IntersectionObserver(es => es.forEach(e => st.on = e.isIntersecting), {rootMargin:'100px'}).observe(el);
  return st;
}
export const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const std = (color, o={}) => new THREE.MeshStandardMaterial({color, roughness:.85, metalness:0, ...o});

