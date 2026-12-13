# Extrait du notebook (avec sorties) les cellules montrées par les liens « notre analyse » du site.
# Sortie : site/analyse/*.png (graphiques) + site/js/analyses.js (code, tableaux, textes).
import json, base64, re, html, pathlib
import sys
# usage (depuis le dossier du site) : python tools/make_analyses.py chemin/vers/results.ipynb
NB = sys.argv[1] if len(sys.argv) > 1 else 'results.ipynb'
SITE = pathlib.Path(__file__).resolve().parent.parent
nb = json.load(open(NB, encoding='utf-8'))

SECTION = {}
for cells, name in [((12,), '1.5 A first look at the channels'), ((16, 18, 19), '2.1 Channels and subscribers per category'),
                    ((22, 26, 29), '2.2 Diversity between categories'), ((33, 36, 38), '2.3 Diversity within a category'),
                    ((41, 42, 47, 48), '2.4 Diversity within a channel (niche)'), ((54, 55, 56), '4.1 How concentrated is attention?'),
                    ((59,), '4.2 Is it the same in every habitat?'), ((62, 63), '4.3 Who are the apex predators?'),
                    ((66,), '4.4 What if the top disappeared?')]:
    for c in cells: SECTION[c] = name

KEYS = {
 'apercu':       ('Un premier regard sur les habitants', [12]),
 'habitants':    ('Habitants et abonnés par arrondissement', [16, 18, 19]),
 'arrivants':    ('Où s’installent les nouveaux arrivants', [29]),
 'diversite':    ('Les arrondissements « équivalents »', [19, 26, 29]),
 'specialistes': ('Chacun à son métier : spécialistes et généralistes', [42, 47, 48]),
 'melodie':      ('Mélodie en chiffres', [33, 38, 54]),
 'rang':         ('Courbes rang-abondance', [36, 38]),
 'gini':         ('Le Gini des salaires, avec et sans les plus riches', [54, 66]),
 'lorenz':       ('Les courbes de Lorenz', [55]),
 'temps':        ('Les mêmes habitants de 2016 à 2018', [56]),
 'gini_hab':     ('Le Gini de chaque arrondissement', [55, 54]),
 'top10':        ('La part du top 10 % dans chaque arrondissement', [59]),
 'apex':         ('Qui sont les millionnaires et milliardaires ?', [62]),
 'greve':        ('Et si le top 1 % partait ?', [66]),
 'age':          ('L’âge du top 1 %', [63]),
}

def clean_table(h):
    m = re.search(r'<table.*?</table>', h, flags=re.S)
    if not m: return None
    t = m.group(0)
    t = re.sub(r'<(table|thead|tbody|tr|th|td)\b[^>]*?((?:\s(?:colspan|rowspan)="\d+")*)[^>]*>',
               lambda x: f'<{x.group(1)}{"".join(re.findall(r"\s(?:colspan|rowspan)=\"\d+\"", x.group(0)))}>', t)
    t = re.sub(r'\n\s*', '', t)
    return t

(SITE / 'analyse').mkdir(exist_ok=True)
cells_out = {}
for key, (title, idx) in KEYS.items():
    for i in idx:
        if i in cells_out: continue
        c = nb['cells'][i]; assert c['cell_type'] == 'code', i
        outs, k = [], 0
        for o in c.get('outputs', []):
            d = o.get('data', {})
            if 'image/png' in d:
                fn = f'analyse/c{i}_{k}.png'; (SITE / fn).write_bytes(base64.b64decode(d['image/png'])); k += 1
                outs.append({'img': fn})
            elif 'text/html' in d:
                t = clean_table(''.join(d['text/html']))
                if t: outs.append({'html': t})
            elif o.get('output_type') == 'stream':
                outs.append({'text': ''.join(o['text']).rstrip()})
            elif 'text/plain' in d:
                outs.append({'text': ''.join(d['text/plain']).rstrip()})
            elif o.get('output_type') == 'error':
                raise SystemExit(f'erreur dans la cellule {i}')
        assert outs, f'cellule {i} sans sortie'
        cells_out[i] = {'section': SECTION[i], 'code': ''.join(c['source']).rstrip(), 'outputs': outs}


# Cellules lancées hors de results.ipynb (export pour le site) : code et sortie recopiés tels quels
EXTRA_CELLS = {
 "x_top1ville": {
  "section": "Cellule ajoutée pour le site : le top 1 % de la ville",
  "code": "# Youtopia : habitants de chaque arrondissement dans le top 1 % de TOUTE la ville (par abonnés)\nimport json\nimport pandas as pd\nch = pd.read_parquet(\"data/processed/channels.parquet\", columns=[\"channel\", \"channel_category\", \"subs\"])\ntop = ch.nlargest(len(ch) // 100, \"subs\")\nprint(len(ch), \"chaînes ->\", len(top), \"dans le top 1 % ;\", int(top[\"channel_category\"].isna().sum()), \"sans catégorie\")\nprint(json.dumps({str(k): int(v) for k, v in top[\"channel_category\"].value_counts().items()}, ensure_ascii=False))",
  "note": "Cellule exécutée le 1er décembre ; sa sortie est recopiée telle quelle.",
  "outputs": [
   {
    "text": "136470 chaînes -> 1364 dans le top 1 % ; 0 sans catégorie\n{\"Entertainment\": 385, \"Music\": 341, \"Gaming\": 127, \"People & Blogs\": 94, \"Comedy\": 86, \"Howto & Style\": 82, \"Education\": 78, \"Film and Animation\": 69, \"Science & Technology\": 36, \"News & Politics\": 30, \"Sports\": 23, \"Pets & Animals\": 6, \"Autos & Vehicles\": 3, \"Travel & Events\": 3, \"Nonprofits & Activism\": 1}"
   }
  ]
 },
 "x_classes_music": {
  "section": "Cellule d'export pour le site : les classes",
  "code": "# Export pour le site Youtopia (cellule autonome) -> data/processed/youtopia_export.json\nimport json\nimport numpy as np\nimport pandas as pd\nfrom src.analysis.diversity import rank_abundance\nfrom src.analysis import act3 as a3\n\n# --- données ---\nchannels = pd.read_parquet(\"data/processed/channels.parquet\")\nsnap = a3.load_or_build_snapshots(\"data/processed/snap_yearly.parquet\")\nYEAR = 2018\n\n# --- parts des catégories chez les chaînes créées chaque année (comme §2.2) ---\nyear = channels[\"join_date\"].dt.year\nby_year = channels.groupby([year, \"channel_category\"]).size().unstack(fill_value=0)\nshares = by_year.div(by_year.sum(axis=1), axis=0)\n\n# --- rang-abondance (comme §2.3) ---\nra = rank_abundance(channels)\n\ndef class_shares(x):\n    \"\"\"Parts (%) du total par classe : 0-50, 50-75, 75-90, 90-99, top 1 %.\"\"\"\n    x = np.sort(np.asarray(x, dtype=float))\n    n, tot = len(x), x.sum()\n    idx = [int(round(c * n)) for c in [0, .5, .75, .9, .99, 1]]\n    keys = [\"peuple\", \"moyenne\", \"bourgeoisie\", \"elite\", \"oligarques\"]\n    return {k: round(float(x[idx[i]:idx[i + 1]].sum() / tot * 100), 1) for i, k in enumerate(keys)}\n\ns18 = snap[snap[\"year\"] == YEAR]\nmusic = s18[s18[\"category\"] == \"Music\"]\n\n# Lorenz de Music (vues), ~400 points\np, L = a3.lorenz_curve(music[\"views_year\"])\nstep = max(1, len(p) // 400)\n\n# Rang-abondance par catégorie, ~300 points chacune\nrank = {}\nfor cat, g in ra.groupby(\"channel_category\", observed=True):\n    g = g.sort_values(\"rank_share\")\n    k = max(1, len(g) // 300)\n    rank[str(cat)] = {\"rank_share\": g[\"rank_share\"].iloc[::k].round(5).tolist(),\n                      \"subs\": g[\"subs\"].iloc[::k].astype(float).tolist()}\n\nout = {\n    \"y06_y18\": {str(c): {\"2006\": round(float(shares.loc[2006, c] * 100), 1),\n                         \"2018\": round(float(shares.loc[2018, c] * 100), 1)} for c in shares.columns},\n    \"classes_pays\": {\"fortune\": class_shares(s18[\"subs\"]), \"revenu\": class_shares(s18[\"views_year\"])},\n    \"classes_music\": {\"fortune\": class_shares(music[\"subs\"]), \"revenu\": class_shares(music[\"views_year\"])},\n    \"lorenz_music\": {\"p\": np.round(p[::step], 4).tolist(), \"L\": np.round(L[::step], 4).tolist()},\n    \"rank_abundance\": rank,\n}\nwith open(\"data/processed/youtopia_export.json\", \"w\") as f:\n    json.dump(out, f)\nprint(\"OK :\", {k: len(v) for k, v in out.items()})",
  "note": "Cellule d'export pour le site, exécutée le 30 novembre. Les parts par classe (en %) sont écrites dans le fichier youtopia_export.json, ci-dessous. Noms des classes à l'époque : peuple = Bottom 50 %, moyenne + bourgeoisie = Middle 40 %, elite = Upper 9 %, oligarques = Top 1 %.",
  "outputs": [
   {
    "text": "data/processed/youtopia_export.json  →  \"classes_music\"\n{\"fortune\": {\"peuple\": 3.4, \"moyenne\": 6.2, \"bourgeoisie\": 11.9, \"elite\": 37.9, \"oligarques\": 40.7},\n \"revenu\": {\"peuple\": 2.2, \"moyenne\": 5.4, \"bourgeoisie\": 11.2, \"elite\": 35.6, \"oligarques\": 45.7}}"
   }
  ]
 },
 "x_classes_pays": {
  "section": "Cellule d'export pour le site : les classes",
  "code": "# Export pour le site Youtopia (cellule autonome) -> data/processed/youtopia_export.json\nimport json\nimport numpy as np\nimport pandas as pd\nfrom src.analysis.diversity import rank_abundance\nfrom src.analysis import act3 as a3\n\n# --- données ---\nchannels = pd.read_parquet(\"data/processed/channels.parquet\")\nsnap = a3.load_or_build_snapshots(\"data/processed/snap_yearly.parquet\")\nYEAR = 2018\n\n# --- parts des catégories chez les chaînes créées chaque année (comme §2.2) ---\nyear = channels[\"join_date\"].dt.year\nby_year = channels.groupby([year, \"channel_category\"]).size().unstack(fill_value=0)\nshares = by_year.div(by_year.sum(axis=1), axis=0)\n\n# --- rang-abondance (comme §2.3) ---\nra = rank_abundance(channels)\n\ndef class_shares(x):\n    \"\"\"Parts (%) du total par classe : 0-50, 50-75, 75-90, 90-99, top 1 %.\"\"\"\n    x = np.sort(np.asarray(x, dtype=float))\n    n, tot = len(x), x.sum()\n    idx = [int(round(c * n)) for c in [0, .5, .75, .9, .99, 1]]\n    keys = [\"peuple\", \"moyenne\", \"bourgeoisie\", \"elite\", \"oligarques\"]\n    return {k: round(float(x[idx[i]:idx[i + 1]].sum() / tot * 100), 1) for i, k in enumerate(keys)}\n\ns18 = snap[snap[\"year\"] == YEAR]\nmusic = s18[s18[\"category\"] == \"Music\"]\n\n# Lorenz de Music (vues), ~400 points\np, L = a3.lorenz_curve(music[\"views_year\"])\nstep = max(1, len(p) // 400)\n\n# Rang-abondance par catégorie, ~300 points chacune\nrank = {}\nfor cat, g in ra.groupby(\"channel_category\", observed=True):\n    g = g.sort_values(\"rank_share\")\n    k = max(1, len(g) // 300)\n    rank[str(cat)] = {\"rank_share\": g[\"rank_share\"].iloc[::k].round(5).tolist(),\n                      \"subs\": g[\"subs\"].iloc[::k].astype(float).tolist()}\n\nout = {\n    \"y06_y18\": {str(c): {\"2006\": round(float(shares.loc[2006, c] * 100), 1),\n                         \"2018\": round(float(shares.loc[2018, c] * 100), 1)} for c in shares.columns},\n    \"classes_pays\": {\"fortune\": class_shares(s18[\"subs\"]), \"revenu\": class_shares(s18[\"views_year\"])},\n    \"classes_music\": {\"fortune\": class_shares(music[\"subs\"]), \"revenu\": class_shares(music[\"views_year\"])},\n    \"lorenz_music\": {\"p\": np.round(p[::step], 4).tolist(), \"L\": np.round(L[::step], 4).tolist()},\n    \"rank_abundance\": rank,\n}\nwith open(\"data/processed/youtopia_export.json\", \"w\") as f:\n    json.dump(out, f)\nprint(\"OK :\", {k: len(v) for k, v in out.items()})",
  "note": "Cellule d'export pour le site, exécutée le 30 novembre. Les parts par classe (en %) sont écrites dans le fichier youtopia_export.json, ci-dessous. Noms des classes à l'époque : peuple = Bottom 50 %, moyenne + bourgeoisie = Middle 40 %, elite = Upper 9 %, oligarques = Top 1 %.",
  "outputs": [
   {
    "text": "data/processed/youtopia_export.json  →  \"classes_pays\"\n{\"fortune\": {\"peuple\": 4.2, \"moyenne\": 7.8, \"bourgeoisie\": 14.9, \"elite\": 40.1, \"oligarques\": 33.0},\n \"revenu\": {\"peuple\": 2.2, \"moyenne\": 5.6, \"bourgeoisie\": 11.6, \"elite\": 36.5, \"oligarques\": 44.1}}"
   }
  ]
 }
}
EXTRA_KEYS = {
 "top1_ville": [
  "Où vivent les 1 % les plus abonnés de la ville ?",
  [
   "x_top1ville"
  ]
 ],
 "classes_melodie": [
  "Les classes de Mélodie : abonnés et salaires",
  [
   "x_classes_music"
  ]
 ],
 "classes_ville": [
  "Youtopia classe par classe",
  [
   "x_classes_pays"
  ]
 ]
}
data = {'cells': {**{str(i): v for i, v in cells_out.items()}, **EXTRA_CELLS},
        'keys': {**{k: {'title': t, 'cells': [str(i) for i in idx]} for k, (t, idx) in KEYS.items()},
                 **{k: {'title': t, 'cells': c} for k, (t, c) in EXTRA_KEYS.items()}}}
js = ('// Généré par tools/make_analyses.py à partir de results.ipynb (avec sorties) : ne pas modifier à la main.\n'
      '// Chaque lien « notre analyse » (data-nb="clé") montre les cellules listées ici, avec leur code et leurs sorties.\n'
      'export const ANALYSES = ' + json.dumps(data, ensure_ascii=False) + ';\n')
(SITE / 'js/analyses.js').write_text(js, encoding='utf-8')
size = sum(f.stat().st_size for f in (SITE / 'analyse').glob('*.png'))
print(len(cells_out), 'cellules,', len(KEYS), 'clés, images', round(size / 1e6, 2), 'Mo, analyses.js', round(len(js) / 1e3), 'ko')
