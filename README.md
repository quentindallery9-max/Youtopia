# Youtopia — site de la data story

Site de la data story (équipe Dataholics, ADA CS-401). Il contient l'ouverture 3D (ville avec le trophée au centre), le prologue, le chapitre I (plan des arrondissements, une icône par catégorie), le chapitre II (le quartier Mélodie en 3D : 100 immeubles, un par pour cent des habitants), le chapitre III (le plan du début repris pour les inégalités des 15 arrondissements), le chapitre IV (l'ascenseur social : plan « la route vers le Centre » en canvas 2D, repris de la figure story.html du chapitre 4, + 4 graphiques), le chapitre V (travail et réussite : plan des classes par arrondissement + 3 graphiques) et le chapitre VI (l'audace : changer de rythme, changer d'arrondissement ; plan avec les flèches des changements + 3 graphiques). **Depuis la v12, le site suit les notebooks de l'histoire** `notebooks/Histoire/Acte_1.ipynb` et `Acte_3.ipynb`, **depuis la v13** `Chapitre_5.ipynb` et `Chapitre_6.ipynb`, **et depuis la v15** `Chapter_4.ipynb` : mêmes parties, mêmes chiffres (vérifiés contre leurs sorties), textes des chapitres IV, V et VI repris de leurs commentaires (Chapter_4 et Chapitre_6 traduits de l'anglais), et les liens « notre analyse » montrent leurs cellules. Robert Est est le narrateur : il parle dans le texte (encadrés avec son portrait) et dans sa bulle (`js/robert.js`, objet `LINES`, déclenché par les attributs `data-say`).

**Vocabulaire (registre du drive)** : chaîne = habitant, catégorie = arrondissement, abonnés = taille de l'entreprise / statut, vues = salaire, top 1 % = millionnaires et milliardaires, < 10k abonnés = paysans.

**Classes sociales (doc du 08.12)** : Bottom 50 % (rangs 0–50), Middle 40 % (50–90), Upper 9 % (90–99), Top 1 % (99–99,9), Top 0,1 % (99,9–100). Le tableau du prologue reprend les chiffres de la doc (136 470 chaînes, abonnés 2019). Dans les chapitres II et III, « top 1 % » = rangs 99 à 100 réunis, et `middle40` est la somme des deux anciennes tranches 50–75 et 75–90 de l'export du 30.11 (donc affichée sans décimale). Quand Acte_3.ipynb aura été relancé (Run All), recopier ses parts des classes (cellules 2.1 et 3.1, avec `top01`) dans `CLASSES` et `CLASSES_MELODIE` (`js/data.js`), puis relancer `tools/make_analyses.py` : comme elles contiennent `top01`, le graphique III·a affiche alors la cinquième classe ; la tour de Mélodie et les textes gardent le top 1 % entier (top1 + top01).

**Les chiffres sont les vrais** (sorties de `Acte_1.ipynb`, `Acte_3.ipynb`, `Chapter_4.ipynb`, `Chapitre_5.ipynb` et `Chapitre_6.ipynb`) : chaque valeur de `js/data.js` indique son notebook et sa cellule (« A1 cell 29 » = Acte_1.ipynb, cellule 29 en partant de 0 ; C4 / C5 / C6 pour les chapitres 4, 5 et 6). Les nombres du plan du chapitre IV (`CH4.flows`) sont ceux de la figure story.html (284 116 passages, comme le notebook ; quartiers 0-50 / 50-75 / 75-90 / 90-99 / 99-100 %). Les classes par arrondissement du chapitre V (`CLASSES_C5`) et les intervalles des figures VI·b et VI·c sont les nombres écrits sur les figures des cellules C5 5, C6 17 et C6 33. Ce qui n'est dans aucun des deux notebooks vient de cellules lancées à part pour le site : les parts exactes des arrivants 2006 / 2018 et les points de la courbe de Lorenz de Mélodie (export du 30.11), le top 1 % de toute la ville (I·5, sortie du 01.12), et le tableau des classes du prologue (document de l'histoire). Sur la page, les sources sont regroupées dans la section « Sources » en bas.

**Pas repris de l'Acte 1 et de l'Acte 3** (comme dans les notebooks) : les spécialistes / généralistes (prévus pour le chapitre 5 de l'histoire, mais absents de `Chapitre_5.ipynb`), les courbes de rang (provisoires dans l'Acte 1, remplacées par la courbe de Lorenz), les cohortes et le modèle nul (sections 4.5 et 4.6 de l'ancien `results.ipynb`).

## Ce qui manque encore

Les données de la cellule d'export (`youtopia_export.json`, 30.11) sont branchées : parts 2006/2018 par canton, classes du pays et de Mélodie, courbes de Lorenz et rang-abondance (`js/curves.js`). Il reste seulement :

| Élément | Où | Comment le fournir |
|---|---|---|
| (fait le 01.12) habitants de chaque arrondissement dans le top 1 % de toute la ville | étape I·5 du plan | déjà branché dans `TOP1_VILLE.byCat` (`js/data.js`) ; pour le mettre à jour, relancer la cellule ci-dessous et recoller sa sortie. La phrase de la carte I·5 s’écrit toute seule à partir de ces chiffres. |

```python
# Youtopia : habitants de chaque arrondissement dans le top 1 % de TOUTE la ville (par abonnés)
import json
import pandas as pd
ch = pd.read_parquet("data/processed/channels.parquet", columns=["channel", "channel_category", "subs"])
top = ch.nlargest(len(ch) // 100, "subs")
print(len(ch), "chaînes ->", len(top), "dans le top 1 % ;", int(top["channel_category"].isna().sum()), "sans catégorie")
print(json.dumps({str(k): int(v) for k, v in top["channel_category"].value_counts().items()}, ensure_ascii=False))
```

## Lancer le site en local

Le site utilise des modules JavaScript : il **ne marche pas** si on ouvre `index.html` en double-cliquant (le navigateur bloque les modules en `file://`). Il faut un petit serveur local, depuis le dossier du site :

```bash
python -m http.server 8000
```

puis ouvrir http://localhost:8000 dans le navigateur. Il faut une connexion Internet : la librairie 3D (Three.js) est chargée depuis un CDN.

## Structure

```
index.html        tout le texte de la page (titres, paragraphes, encadrés, fiches du scroll)
css/style.css     le style : couleurs, police, mise en page (les variables de couleur sont en haut, dans :root)
js/nav.js         barre fixe en haut : tous les chapitres, la partie en cours, le bouton « Sommaire » (lu dans la page : titres h2, .part, cartes .step)
js/ascenseur.js   le plan du ch. IV « la route vers le Centre » (canvas 2D, sans Three.js) ; scènes = cartes de #scrolly4
js/main.js        point d'entrée 3D : lance les scènes (ville, plans des ch. I, III, V et VI, quartier Mélodie, Robert)
js/story.js       chiffres du texte + graphiques 2D (ne dépend pas de Three.js : marche même sans 3D)
js/charts.js      petits graphiques SVG dans le style de l'atlas (barres, haltères, IC, empilées, courbes, échelle)
js/data.js        les vraies données (sources notées ligne par ligne)
js/helpers.js     outils partagés par les scènes 3D (renderer, textures, matériaux)
js/city.js        la ville haussmannienne de l'ouverture
js/cantons.js     le plan en relief des arrondissements, utilisé quatre fois (#scrolly1, #scrolly3, #scrolly5, #scrolly6) ; étapes dans STEPS ; flèches du ch. VI (CH6.moves)
js/melodie.js     le quartier Mélodie (ch. II) : 100 immeubles, 4 classes (Bottom 50, Middle 40, Upper 9, Top 1), instruments, disque YouTube Music
js/robert.js      Robert Est et ses répliques (objet LINES)
js/analyse.js     les liens « notre analyse » : fenêtre façon VS Code avec le code et les sorties des notebooks
js/analyses.js    les cellules montrées par ces liens (généré, ne pas modifier à la main)
analyse/          les graphiques des notebooks (PNG) montrés par ces liens
tools/make_analyses.py  régénère js/analyses.js et analyse/ à partir de Acte_1, Acte_3, Chapitre_5, Chapitre_6 et Chapter_4 exécutés (avec sorties)
```

## Où modifier quoi

| Je veux… | Fichier |
|---|---|
| changer un texte, ajouter un chapitre ou un encadré | `index.html` |
| changer les couleurs ou la police | `css/style.css` (bloc `:root`) |
| changer un chiffre | `js/data.js` |
| changer un graphique 2D | `js/story.js` (appels `draw(...)`) |
| ajouter une étape au plan (ch. I, III, V ou VI) | `index.html` (un `<div class="step" data-step="...">` dans `#scrolly1`, `#scrolly3`, `#scrolly5` ou `#scrolly6`) + `js/cantons.js` (objet `STEPS`) |
| changer le plan du chapitre IV | `index.html` (cartes dans `#scrolly4`) + `js/ascenseur.js` (fonction `paint` : trajets de chaque scène, `CAPTIONS`) |
| ajouter une partie au sommaire | rien à faire : la barre du haut lit les `.part` et les cartes ; le sommaire du prologue (`nav.toc`) ne liste que les chapitres |
| changer le quartier Mélodie | `index.html` (cartes dans `#scrollyMel`) + `js/melodie.js` (objet `STEPS`, décor : `guitar`, `piano`, `drum`, `phones`, `note`) |
| changer ce que dit Robert Est | `js/robert.js` (objet `LINES`) ; n'importe quel élément le fait parler avec `data-say="clé"` quand il passe au milieu de l'écran |
| retoucher la ville | `js/city.js` (fonctions `building`, `museum`, `domeHall`, `garden`, `roundabout` = place du trophée) |
| changer les icônes des arrondissements | `js/cantons.js` (objet `ICONS`) |
| changer ce que montre un lien « notre analyse » | `tools/make_analyses.py` (dictionnaire `KEYS` : clé → cellules ; `"a1:29"` = Acte_1.ipynb cellule 29, `"a3:22:0"` = Acte_3.ipynb cellule 22, seulement sa sortie 0, `"c4:7"` / `"c5:24"` / `"c6:17"` = Chapter_4 / Chapitre_5 / Chapitre_6 ; `HIGHLIGHT` : fenêtres où la ligne « Music » est surlignée), puis `python tools/make_analyses.py chemin/Acte_1.ipynb chemin/Acte_3.ipynb chemin/Chapitre_5.ipynb chemin/Chapitre_6.ipynb chemin/Chapter_4.ipynb` ; dans `index.html`, le lien est `<a class="nb-link" data-nb="clé">`. Une cellule d'Acte_3 pas encore relancée (classes 2.1 et 3.1) montre son code et les parts de l'export du 30.11 (dictionnaire `FALLBACK`). |

## Brancher les vrais chiffres

Le plus simple : le notebook exporte un fichier JSON par chapitre (par exemple `data/cantons.json`), et `js/data.js` le charge avec `fetch`. En attendant, on peut recopier les valeurs à la main dans le tableau `CANTONS`.

## Règles à garder (voir le document Word, section 8)

- Chaque chapitre a au moins **un vrai graphique 2D** (Plotly ou équivalent), à côté de la 3D.
- Chaque terme du pays (fortune, classe sociale…) renvoie à la mesure exacte, dans un encadré « Méthode ».
- Si une scène 3D ne se charge pas, la page doit rester lisible (c'est déjà géré dans `main.js`).

## Mettre en ligne (GitHub Pages, « Complex Website » de la consigne)

Le site est fait de fichiers statiques avec un `index.html` à la racine : c'est le cas « Complex Website » de la consigne ADA. Il n'y a rien à compiler.

1. Sur GitHub, crée un nouveau dépôt **public** (par exemple `youtopia`). Les dépôts privés de l'organisation du cours n'ont pas toujours GitHub Pages.
2. Mets **le contenu** de ce dossier à la racine du dépôt (`index.html`, `css/`, `js/`, `img/`, `analyse/`, `.nojekyll`…), pas le dossier lui-même : `index.html` doit être directement à la racine. Le plus simple : sur la page du dépôt, « Add file » → « Upload files », glisser tous les fichiers et dossiers, puis « Commit changes ».
3. Settings → Pages → « Build and deployment » : Source = « Deploy from a branch », Branch = `main`, dossier `/ (root)`, puis « Save ».
4. Après une ou deux minutes, le site est en ligne à l'adresse `https://<nom_utilisateur>.github.io/<nom_du_dépôt>/`. Mettre ce lien dans le README du dépôt du projet, comme le demande la consigne.

Le fichier vide `.nojekyll` dit à GitHub de servir les fichiers tels quels, sans passer par Jekyll. Tous les chemins du site sont relatifs, il marche donc aussi sous `/<nom_du_dépôt>/`. Il faut Internet pour la 3D (Three.js vient d'un CDN).
