# Extrait des notebooks de l'histoire (avec sorties) les cellules montrées par les liens « notre analyse » du site.
# Notebooks : notebooks/Histoire/Acte_1.ipynb (« a1 »), Acte_3.ipynb (« a3 »), Chapitre_5.ipynb (« c5 »), Chapitre_6.ipynb (« c6 »)
# et Chapter_4.ipynb (« c4 »).
# Sortie : site/analyse/*.png (graphiques) + site/js/analyses.js (code, tableaux, textes).
# usage (depuis le dossier du site) :
#   python tools/make_analyses.py chemin/Acte_1.ipynb chemin/Acte_3.ipynb chemin/Chapitre_5.ipynb chemin/Chapitre_6.ipynb chemin/Chapter_4.ipynb
import json, base64, re, pathlib, sys

A1 = sys.argv[1] if len(sys.argv) > 1 else '../notebooks/Histoire/Acte_1.ipynb'
A3 = sys.argv[2] if len(sys.argv) > 2 else '../notebooks/Histoire/Acte_3.ipynb'
C5 = sys.argv[3] if len(sys.argv) > 3 else '../notebooks/Histoire/Chapitre_5.ipynb'
C6 = sys.argv[4] if len(sys.argv) > 4 else '../notebooks/Histoire/Chapitre_6.ipynb'
C4 = sys.argv[5] if len(sys.argv) > 5 else '../notebooks/Histoire/Chapter_4.ipynb'
SITE = pathlib.Path(__file__).resolve().parent.parent
NBS = {'a1': ('Acte_1.ipynb', 'Acte 1', json.load(open(A1, encoding='utf-8'))),
       'a3': ('Acte_3.ipynb', 'Acte 3', json.load(open(A3, encoding='utf-8'))),
       'c5': ('Chapitre_5.ipynb', 'Chapitre 5', json.load(open(C5, encoding='utf-8'))),
       'c6': ('Chapitre_6.ipynb', 'Chapitre 6', json.load(open(C6, encoding='utf-8'))),
       'c4': ('Chapter_4.ipynb', 'Chapitre 4', json.load(open(C4, encoding='utf-8')))}

KEYS = {
 # clé: (titre, cellules) ; "a1:29" = Acte_1.ipynb cellule 29 (en partant de 0) ; "a3:22:0" = Acte_3.ipynb cellule 22,
 # seulement sa sortie n° 0 ; "x_..." = cellule lancée à part pour le site (EXTRA_CELLS plus bas)
 'apercu':          ('Le registre de la ville', ['a1:5']),
 'habitants':       ('Habitants et abonnés par arrondissement', ['a1:8', 'a1:10', 'a1:11']),
 'arrivants':       ('Où s’installent les nouveaux arrivants', ['a1:20', 'x_arrivals']),
 'diversite':       ('Les arrondissements « équivalents »', ['a1:14', 'a1:18']),
 'top1_ville':      ('Où vivent les 1 % les plus abonnés de la ville ?', ['x_top1ville']),
 'maison':          ('Qui reste à la maison ?', ['a1:24', 'a1:25', 'a1:26']),
 'melodie':         ('Mélodie en chiffres', ['a1:29', 'a1:34', 'a3:34:0']),
 'classes_melodie': ('Les classes de Mélodie : abonnés et salaires', ['a3:5']),
 'apex_melodie':    ('Qui habite la tour de Mélodie ?', ['a3:30:0,1,2']),
 'equivalents':     ('Les habitants « équivalents » de Mélodie', ['a1:29']),
 'gini':            ('Le Gini des salaires, avec et sans les plus riches', ['a3:34:0', 'a3:21']),
 'lorenz':          ('La courbe de Lorenz de Mélodie', ['x_lorenz_music', 'a3:22:0']),
 'classes_ville':   ('Youtopia classe par classe', ['a3:18']),
 'temps':           ('Les mêmes habitants de 2016 à 2018', ['a3:23']),
 'gini_hab':        ('Le Gini de chaque arrondissement', ['a3:22:1', 'a3:34:0']),
 'top10':           ('La part du top 10 % dans chaque arrondissement', ['a3:27']),
 'top1_hab':        ('Le top 1 % de chaque arrondissement', ['a1:34']),
 'apex':            ('Qui sont les millionnaires et milliardaires ?', ['a3:30']),
 'greve':           ('Et si le top 1 % partait ?', ['a3:34']),
 'egalite':         ('À quelle distance de l’égalité ?', ['a1:29', 'a1:36']),
 'age':             ('L’âge du top 1 %', ['a3:31']),
 # chapitre IV : Chapter_4.ipynb ; "x_c4_route" = les nombres de la figure « la route vers le Centre » (story.html)
 'c4_donnees':      ('Quatre septembres, trois passages d’un an', ['c4:3']),
 'c4_classes':      ('Les classes de toute la ville, chaque septembre', ['c4:5']),
 'c4_matrices':     ('Toute la ville en un an', ['c4:7', 'c4:11', 'c4:14']),
 'c4_route':        ('La route vers le Centre : les nombres du plan', ['x_c4_route']),
 'c4_arrondissements': ('Par arrondissement : les trois assez peuplés', ['c4:9', 'c4:12', 'c4:13']),
 'c4_cohortes':     ('Par année de départ', ['c4:17']),
 'c4_inondation':   ('Les nouveaux venus ont-ils inondé le bas ?', ['c4:19']),
 # chapitre V : Chapitre_5.ipynb (+ spécialistes : Acte_1.ipynb, partie « Chapitre 5 »)
 'a1_specialistes': ('Chacun à son métier : spécialistes, mixtes et généralistes', ['a1:40', 'a1:41']),
 'c5_suivis':       ('Les habitants suivis chaque année', ['c5:3']),
 'c5_classes':      ('Chaque arrondissement a-t-il les mêmes classes ?', ['c5:5']),
 'c5_volume':       ('Combien publie-t-on dans chaque arrondissement ?', ['c5:11']),
 'c5_croissance':   ('Publier plus, grandir plus ? La même année, puis l’année suivante', ['c5:13', 'c5:15']),
 'c5_classes_croissance': ('Est-ce vrai pour toutes les classes ?', ['c5:17']),
 'c5_arrondissements': ('Est-ce vrai dans chaque arrondissement ?', ['c5:19']),
 'c5_mesures':      ('Les trois mesures de la réussite disent-elles la même chose ?', ['c5:22']),
 'c5_qui':          ('Qui réussit le mieux ?', ['c5:24']),
 'c5_lien':         ('Le volume va-t-il avec la réussite ?', ['c5:27', 'c5:22', 'c5:34']),
 'c5_travail':      ('Travail contre réussite', ['c5:31', 'c5:33', 'c5:34']),
 'c5_travail_classes': ('Travail et réussite, classe par classe', ['c5:37']),
 # chapitre VI : Chapitre_6.ipynb
 'c6_calendrier':   ('Les dates et les habitants suivis', ['c6:2', 'c6:4']),
 'c6_rythme':       ('Accélérer, rester stable ou ralentir', ['c6:6', 'c6:8', 'c6:10']),
 'c6_onze':         ('Onze vidéos, trois histoires', ['c6:13']),
 'c6_meme_volume':  ('Même nombre de vidéos, histoires différentes', ['c6:15', 'c6:17']),
 'c6_robustesse':   ('La comparaison est-elle solide ?', ['c6:20', 'c6:21']),
 'c6_demenagements': ('Qui change d’arrondissement principal, et vers où ?', ['c6:25', 'c6:27', 'c6:29']),
 'c6_changement':   ('Changer d’arrondissement principal : à départ égal', ['c6:31', 'c6:33']),
}
# Fenêtres sur Mélodie : la ligne « Music » est surlignée
HIGHLIGHT = {k: 'Music' for k in ('melodie', 'equivalents', 'apex_melodie', 'gini', 'lorenz', 'classes_melodie')}
def _readable_numbers(t):
    """Nombres lisibles, colonne par colonne : 3.515008e+10 -> 35,150,080,000 et 7094489634 -> 7,094,489,634.
    Une colonne n'est changée que si elle contient un grand nombre (>= 5 chiffres ou notation e+) : les années restent."""
    m = re.search(r'<tbody>(.*?)</tbody>', t)
    if not m: return t
    rows = re.findall(r'<tr>(.*?)</tr>', m.group(1))
    # les attributs (rowspan des index à plusieurs niveaux) sont gardés tels quels
    cells = [re.findall(r'<(t[hd])((?:\s[^>]*)?)>(.*?)</t[hd]>', r) for r in rows]
    big = lambda v: re.fullmatch(r'-?\d\.\d+e\+\d+|-?\d{5,}(\.0)?', v)
    cols = {j for r in cells for j, (tag, at, v) in enumerate(r) if tag == 'td' and big(v)}
    def fmt(v):
        if re.fullmatch(r'-?\d\.\d+e\+\d+', v): return f'{round(float(v)):,}'
        if re.fullmatch(r'-?\d+(\.0)?', v): return f'{int(float(v)):,}'      # 1405496.0 -> 1,405,496 (même valeur)
        return v
    new = ''.join('<tr>' + ''.join(f'<{tag}{at}>{fmt(v) if (j in cols and tag == "td") else v}</{tag}>'
                                   for j, (tag, at, v) in enumerate(r)) + '</tr>' for r in cells)
    return t[:m.start(1)] + new + t[m.end(1):]


def _transpose_one_row(t):
    """Tableau d'une seule ligne et de beaucoup de colonnes (ex. n_apex par catégorie) -> une colonne."""
    head = re.findall(r'<thead>(.*?)</thead>', t); body = re.findall(r'<tbody>(.*?)</tbody>', t)
    if len(head) != 1 or len(body) != 1: return t
    hrows = re.findall(r'<tr>(.*?)</tr>', head[0]); brows = re.findall(r'<tr>(.*?)</tr>', body[0])
    if len(hrows) != 1 or len(brows) != 1: return t
    hcells = re.findall(r'<th>(.*?)</th>', hrows[0]); bcells = re.findall(r'<t[hd]>(.*?)</t[hd]>', brows[0])
    if len(hcells) != len(bcells) or len(hcells) <= 7: return t
    rows = ''.join(f'<tr><th>{h}</th><td>{v}</td></tr>' for h, v in zip(hcells[1:], bcells[1:]))
    return f'<table><thead><tr><th>{hcells[0]}</th><th>{bcells[0]}</th></tr></thead><tbody>{rows}</tbody></table>'


def clean_table(h):
    m = re.search(r'<table.*?</table>', h, flags=re.S)
    if not m: return None
    t = m.group(0)
    t = re.sub(r'<(table|thead|tbody|tr|th|td)\b[^>]*?((?:\s(?:colspan|rowspan)="\d+")*)[^>]*>',
               lambda x: f'<{x.group(1)}{"".join(re.findall(r"\s(?:colspan|rowspan)=\"\d+\"", x.group(0)))}>', t)
    t = re.sub(r'\n\s*', '', t)
    t = _readable_numbers(t)
    return _transpose_one_row(t)


def html_table(cols, rows):
    """Petit tableau HTML (même style que les sorties pandas)."""
    th = ''.join(f'<th>{c}</th>' for c in cols)
    tr = ''.join('<tr><th>' + str(r[0]) + '</th>' + ''.join(f'<td>{v}</td>' for v in r[1:]) + '</tr>' for r in rows)
    return f'<table><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table>'



def section_of(nbkey, i):
    """Titre de la partie du notebook où se trouve la cellule : le dernier titre markdown au-dessus d'elle."""
    file, short, nb = NBS[nbkey]
    for k in range(i - 1, -1, -1):
        c = nb['cells'][k]
        if c['cell_type'] != 'markdown': continue
        heads = [l.lstrip('#').strip() for l in ''.join(c['source']).splitlines() if l.startswith('#')]
        if heads:
            h = heads[-1].replace('*', '')
            return h if h.startswith(short) else f'{short} · ' + h      # « Chapitre 5 : … » n'est pas répété
    return short


out_dir = SITE / 'analyse'
out_dir.mkdir(exist_ok=True)
for f in out_dir.glob('*.png'): f.unlink()            # on repart de zéro : seules les images utilisées restent
cells_out = {}

def notebook_cell(nbkey, i):
    file, short, nb = NBS[nbkey]
    c = nb['cells'][i]; assert c['cell_type'] == 'code', (nbkey, i)
    outs, k = [], 0
    for o in c.get('outputs', []):
        d = o.get('data', {})
        if 'image/png' in d:
            fn = f'analyse/{nbkey}_c{i}_{k}.png'; (SITE / fn).write_bytes(base64.b64decode(d['image/png'])); k += 1
            outs.append({'img': fn})
        elif 'text/html' in d:
            t = clean_table(''.join(d['text/html']))
            if t: outs.append({'html': t})
        elif o.get('output_type') == 'stream':
            outs.append({'text': ''.join(o['text']).rstrip()})
        elif 'text/plain' in d:
            outs.append({'text': ''.join(d['text/plain']).rstrip()})
        elif o.get('output_type') == 'error':
            raise SystemExit(f'erreur dans {file}, cellule {i}')
    return {'nb': file, 'section': section_of(nbkey, i), 'code': ''.join(c['source']).rstrip(), 'outputs': outs}

# Cellules lancées à part pour le site (pas dans les notebooks Acte_1 / Acte_3) : code et sortie recopiés tels quels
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
# --- Sorties des cellules hors notebook, mises en tableaux lisibles (mêmes nombres) ---
# Contenu de data/processed/youtopia_export.json (export du 30.11) et sortie du 01.12 (top 1 % de la ville)
EXPORT = {
 "y06_y18": {"Autos & Vehicles": [4.9, 1.2], "Comedy": [3.9, 2.9], "Education": [5.8, 3.7], "Entertainment": [15.1, 19.8],
             "Film and Animation": [4.5, 6.1], "Gaming": [11.4, 16.4], "Howto & Style": [7.3, 4.4], "Music": [21.3, 10.4],
             "News & Politics": [2.7, 1.6], "Nonprofits & Activism": [1.3, 0.2], "People & Blogs": [7.1, 27.6],
             "Pets & Animals": [1.3, 0.8], "Science & Technology": [5.0, 2.1], "Sports": [5.4, 1.9], "Travel & Events": [2.9, 0.7]},
 "classes_music": {"fortune": {"peuple": 3.4, "moyenne": 6.2, "bourgeoisie": 11.9, "elite": 37.9, "oligarques": 40.7},
                   "revenu": {"peuple": 2.2, "moyenne": 5.4, "bourgeoisie": 11.2, "elite": 35.6, "oligarques": 45.7}},
 "classes_pays": {"fortune": {"peuple": 4.2, "moyenne": 7.8, "bourgeoisie": 14.9, "elite": 40.1, "oligarques": 33.0},
                  "revenu": {"peuple": 2.2, "moyenne": 5.6, "bourgeoisie": 11.6, "elite": 36.5, "oligarques": 44.1}},
}
f1 = lambda v: f'{v:.1f}'

def classes_table(c):
    """Anciennes tranches (export du 30.11) regroupées dans les classes du site."""
    F, R = c['fortune'], c['revenu']
    rows = [('Bottom 50 %', 'peuple', f1(F['peuple']), f1(R['peuple'])),
            ('Middle 40 %', 'moyenne + bourgeoisie', f1(F['moyenne'] + F['bourgeoisie']), f1(R['moyenne'] + R['bourgeoisie'])),
            ('Upper 9 %', 'elite', f1(F['elite']), f1(R['elite'])),
            ('Top 1 %', 'oligarques', f1(F['oligarques']), f1(R['oligarques']))]
    return html_table(['classe (site)', 'nom dans l\'export', 'abonnés (%)', 'salaires (%)'], rows)

for key, name in (('x_classes_music', 'classes_music'), ('x_classes_pays', 'classes_pays')):
    EXTRA_CELLS[key]['outputs'].append({'html': classes_table(EXPORT[name])})
    EXTRA_CELLS[key]['note'] += ' Le tableau regroupe ces parts dans les classes du site (Middle 40 % = moyenne + bourgeoisie).'

# Courbe de Lorenz de Mélodie : parts cumulées des salaires aux limites des classes
R = EXPORT['classes_music']['revenu']
EXTRA_CELLS['x_lorenz_music'] = {
    'section': EXTRA_CELLS['x_classes_music']['section'].replace('les classes', 'la courbe de Lorenz de Mélodie'),
    'code': EXTRA_CELLS['x_classes_music']['code'],
    'note': 'Cellule d\'export pour le site, exécutée le 30 novembre (vues de 2018 à Mélodie). La courbe du site relie les points '
            'de la courbe de Lorenz écrits dans youtopia_export.json ; le tableau lit cette courbe aux limites des classes.',
    'outputs': [{'html': html_table(['habitants de Mélodie', 'part des salaires (%)'], [
        ('les 50 % les moins payés', f1(R['peuple'])),
        ('les 90 % les moins payés', f1(R['peuple'] + R['moyenne'] + R['bourgeoisie'])),
        ('les 9 % suivants (Upper 9 %)', f1(R['elite'])),
        ('le 1 % le mieux payé', f1(R['oligarques']))])}]}

# Nouveaux venus de 2006 et de 2018
y = sorted(EXPORT['y06_y18'].items(), key=lambda kv: -kv[1][1])
EXTRA_CELLS['x_arrivals'] = {
    'section': EXTRA_CELLS['x_classes_music']['section'].replace('les classes', 'les nouveaux venus'),
    'code': EXTRA_CELLS['x_classes_music']['code'],
    'note': 'Cellule d\'export pour le site, exécutée le 30 novembre : part (%) de chaque catégorie parmi les chaînes créées '
            'en 2006 et en 2018 (les données du graphique ci-dessus), écrite dans youtopia_export.json.',
    'outputs': [{'html': html_table(['channel_category', 'créées en 2006 (%)', 'créées en 2018 (%)'],
                                    [(c, f1(a), f1(b)) for c, (a, b) in y])}]}

# Chapitre IV : la figure « The road to the Capital » (story.html) n'a pas de cellule dans Chapter_4.ipynb.
# On montre ses nombres (repris dans js/data.js, CH4.flows) : la matrice de toute la ville et la ligne des Faubourgs par catégorie.
DATA_JS = (SITE / 'js/data.js').read_text(encoding='utf-8')
_flows = json.loads(re.search(r'flows: (\{.*?\n  \})', DATA_JS, re.S).group(1))
_bands = ['Bottom 50%', '50-75%', '75-90%', '90-99%', 'Top 1%']
_all = _flows['All cantons']
assert sum(map(sum, _all)) == 284116 and sum(_all[0]) == 142438
EXTRA_CELLS['x_c4_route'] = {
    'section': 'Chapitre 4 · Figure « The road to the Capital » (story.html)',
    'code': ('# Pas de cellule dans Chapter_4.ipynb : ces nombres sont ceux de la figure story.html du chapitre 4,\n'
             '# recopiés tels quels (variable de la figure, clé "All cantons" et une clé par catégorie).\n'
             '# Passages d\'un an entre deux premiers lundis de septembre (2016 -> 2019), rangs par vues cumulées,\n'
             '# cinq quartiers : 0-50 / 50-75 / 75-90 / 90-99 / 99-100 % (Faubourgs, Terrasses, Jardins, Hauteurs, Centre).'),
    'note': ('Même échantillon que le notebook : 284 116 passages, dont 142 438 partis du Bottom 50 %. Les quartiers 50-75 % et 75-90 % '
             'réunis donnent le Middle 40 % du notebook (70 925 + 42 450 = 113 375 passages), et le Centre réunit Next 0,9 % et '
             'Top 0,1 % (2 566 + 285 = 2 851).'),
    'outputs': [
        {'html': html_table(['départ \\ un an plus tard'] + _bands + ['total'],
                            [(b, *[f'{v:,}'.replace(',', ' ') for v in row], f'{sum(row):,}'.replace(',', ' ')) for b, row in zip(_bands, _all)])},
        {'html': html_table(['catégorie', 'passages partis du Bottom 50 %', 'restés', 'montés d’au moins un quartier', 'part qui monte (%)'],
                            [(c if c != 'All cantons' else 'All cantons (toute la ville)', f'{sum(m[0]):,}'.replace(',', ' '), f'{m[0][0]:,}'.replace(',', ' '), f'{sum(m[0]) - m[0][0]:,}'.replace(',', ' '),
                              f'{(sum(m[0]) - m[0][0]) / sum(m[0]) * 100:.1f}')
                             for c, m in sorted(_flows.items(), key=lambda kv: -(sum(kv[1][0]) - kv[1][0][0]) / sum(kv[1][0]))])}],
}

# Top 1 % de la ville : la ligne JSON devient un tableau
t = EXTRA_CELLS['x_top1ville']['outputs'][0]['text']
first, js_line = t.split('\n', 1)
counts = json.loads(js_line)
assert sum(counts.values()) == 1364
EXTRA_CELLS['x_top1ville']['outputs'] = [{'text': first}, {'html': html_table(
    ['channel_category', 'dans le top 1 % de la ville'], [(c, n) for c, n in counts.items()])}]
EXTRA_CELLS['x_top1ville']['note'] = 'Cellule exécutée le 1er décembre ; sa sortie (le dictionnaire imprimé) est présentée ici en tableau.'


# Cellules d'Acte_3.ipynb qui n'ont pas encore de sortie (pas encore relancées) : on montre leur code,
# et en dessous les parts calculées par la cellule d'export du 30.11 (même coupe par position, rangs 50 / 90 / 99 %).
def classes_simple(c):
    F, R = c['fortune'], c['revenu']
    rows = [('Bottom 50 %', f1(F['peuple']), f1(R['peuple'])),
            ('Middle 40 %', f1(F['moyenne'] + F['bourgeoisie']), f1(R['moyenne'] + R['bourgeoisie'])),
            ('Upper 9 %', f1(F['elite']), f1(R['elite'])),
            ('Top 1 % (rangs 99 à 100)', f1(F['oligarques']), f1(R['oligarques']))]
    return html_table(['classe', 'fortune : abonnés (%)', 'revenu : salaires (%)'], rows)
NOTE_NO_OUTPUT = ('Cette cellule n’a pas encore été relancée dans Acte_3.ipynb. Les parts ci-dessous viennent de la cellule '
                  'd’export du 30 novembre, qui fait le même calcul (habitants rangés, coupés par position aux rangs 50, 90 et 99 %). '
                  'Le Top 1 % y regroupe les rangs 99 à 100 ; le Middle 40 % est la somme de deux parts arrondies (à 0,1 près).')
FALLBACK = {'a3:5': classes_simple(EXPORT['classes_music']), 'a3:18': classes_simple(EXPORT['classes_pays'])}

for key, (title, idx) in KEYS.items():
    for spec in idx:
        if spec.startswith('x_') or spec in cells_out: continue
        nbkey, i, *sel = spec.split(':')
        cell = notebook_cell(nbkey, int(i))
        if sel:
            cell = {**cell, 'outputs': [cell['outputs'][int(j)] for j in sel[0].split(',')]}
        if not cell['outputs']:
            assert spec in FALLBACK, f'{spec} : cellule sans sortie'
            cell = {**cell, 'note': NOTE_NO_OUTPUT, 'outputs': [{'html': FALLBACK[spec]}]}
        cells_out[spec] = cell

for x in EXTRA_CELLS.values():
    x['nb'] = 'cellule pour le site'
EXTRA_CELLS = {k: v for k, v in EXTRA_CELLS.items() if k in {s for _, idx in KEYS.values() for s in idx}}
for k, (t, idx) in KEYS.items():
    for spec in idx:
        assert spec in cells_out or spec in EXTRA_CELLS, (k, spec)
keys = {k: {'title': t, 'cells': idx} for k, (t, idx) in KEYS.items()}
for k, word in HIGHLIGHT.items():
    keys[k]['hl'] = word
data = {'cells': {**cells_out, **EXTRA_CELLS}, 'keys': keys}
js = ('// Généré par tools/make_analyses.py à partir de Acte_1, Acte_3, Chapter_4, Chapitre_5 et Chapitre_6 (avec sorties) : ne pas modifier à la main.\n'
      '// Chaque lien « notre analyse » (data-nb="clé") montre les cellules listées ici, avec leur code et leurs sorties.\n'
      'export const ANALYSES = ' + json.dumps(data, ensure_ascii=False) + ';\n')
(SITE / 'js/analyses.js').write_text(js, encoding='utf-8')
size = sum(f.stat().st_size for f in out_dir.glob('*.png'))
print(len(cells_out), 'cellules des notebooks +', len(EXTRA_CELLS), 'à part,', len(KEYS), 'clés, images', round(size / 1e6, 2), 'Mo, analyses.js', round(len(js) / 1e3), 'ko')
