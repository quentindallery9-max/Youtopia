// Point d'entrée de la 3D : lance les scènes (ville, plans des arrondissements, quartier Mélodie, Robert Est).
import { initCity } from './city.js';
import { initCantons } from './cantons.js';
import { initMelodie } from './melodie.js';
import { initRobert } from './robert.js';

// Les chiffres du texte et les graphiques 2D sont dans story.js (chargé à part, sans Three.js).
// Chaque scène est indépendante : si l'une plante (pas de WebGL...), le texte reste lisible.
const $ = id => document.getElementById(id);
for (const [name, init] of [
  ['ville', initCity],
  ['plan du chapitre I', () => initCantons($('scrolly1'))],
  ['quartier Mélodie', () => initMelodie($('scrollyMel'))],
  ['plan du chapitre III', () => initCantons($('scrolly3'))],
  ['plan du chapitre V', () => initCantons($('scrolly5'))],
  ['plan du chapitre VI', () => initCantons($('scrolly6'))],
  ['Robert Est', initRobert],
]) {
  try { init(); } catch (e) { console.error('Scène ' + name + ' non chargée :', e); }
}
