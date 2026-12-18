# Builds the "our analysis" windows of the website from the final notebook Youtopia.ipynb (with its outputs).
# Output: analyse/*.png (charts) + js/analyses.js (code, tables, texts).
# Usage, from the website folder:
#   python tools/make_analyses.py path/to/Youtopia.ipynb
import json, base64, re, pathlib, sys

NB_PATH = sys.argv[1] if len(sys.argv) > 1 else '../Youtopia.ipynb'
SITE = pathlib.Path(__file__).resolve().parent.parent
NB = json.load(open(NB_PATH, encoding='utf-8'))
FILE = 'Youtopia.ipynb'

# key: (window title, cells); "y:36" = cell 36 of Youtopia.ipynb (counting from 0); "y:80:0" = only its output no. 0;
# "x_..." = cell whose output comes from an earlier run (see RECORDED below)
KEYS = {
 'apercu':          ('The city register', ['y:5']),
 'habitants':       ('Residents and subscribers by district', ['y:10', 'y:12', 'y:13']),
 'arrivants':       ('Where newcomers settle', ['y:24', 'y:26']),
 'diversite':       ('"Equivalent" districts', ['y:18', 'y:22']),
 'top1_ville':      ("Where do the city's 1% most-subscribed residents live?", ['y:15']),
 'maison':          ('Who stays at home?', ['y:30', 'y:31', 'y:32']),
 'melodie':         ('Mélodie in numbers', ['y:36', 'y:68', 'y:80:0']),
 'classes_melodie': ("Mélodie's classes: subscribers and salaries", ['y:43']),
 'apex_melodie':    ("Who lives at the centre of Mélodie?", ['y:46']),
 'equivalents':     ('Mélodie\'s "equivalent" residents', ['y:36']),
 'gini':            ('The salary Gini, with and without the richest', ['y:49', 'y:54', 'y:80:0']),
 'lorenz':          ("Mélodie's Lorenz curve", ['y:51', 'y:50']),
 'classes_ville':   ('Youtopia class by class', ['y:57']),
 'gini_hab':        ("Each district's Gini", ['y:61:1', 'y:80:0']),
 'top10':           ("The top 10%'s share in each district", ['y:73']),
 'top1_hab':        ('The top 1% of each district', ['y:68']),
 'apex':            ('Who are the millionaires and billionaires?', ['y:76']),
 'greve':           ('What if the top 1% left?', ['y:80']),
 'egalite':         ('How far from equality?', ['y:36', 'y:70']),
 'age':             ('The age of the top 1%', ['y:77']),
 # chapter IV
 'c4_donnees':      ('Four Septembers, three one-year transitions', ['y:84']),
 'c4_classes':      ('The citywide classes, every September', ['y:86']),
 'c4_matrices':     ('The whole city in one year', ['y:88', 'y:92', 'y:95']),
 'c4_route':        ("The road to the Centre: the map's numbers", ['x_c4_route']),
 'c4_arrondissements': ('By district: the three populated enough', ['y:90', 'y:93', 'y:94']),
 'c4_cohortes':     ('By starting year', ['y:98']),
 'c4_inondation':   ('Did newcomers flood the bottom?', ['y:100']),
 # chapter V
 'c5_suivis':       ('Residents tracked each year', ['y:104']),
 'c5_classes':      ('Does every district have the same classes?', ['y:106']),
 'c5_volume':       ('How much do people post in each district?', ['y:112']),
 'c5_croissance':   ('Post more, grow more? The same year, then the following year', ['y:114', 'y:116']),
 'c5_classes_croissance': ('Does it hold for every class?', ['y:118']),
 'c5_arrondissements': ('Does it hold in every district?', ['y:120']),
 'c5_mesures':      ('Do the three success measures say the same thing?', ['y:123']),
 'c5_qui':          ('Who does best?', ['y:125']),
 'c5_lien':         ('Does volume go with success?', ['y:128', 'y:123']),
 'c5_score_travail': ('The work score', ['y:132']),
 'c5_travail':      ('Work versus success', ['y:134', 'y:135']),
 'c5_travail_classes': ('Work and success, class by class', ['y:138']),
 'a1_specialistes': ('Sticking to one trade: specialists, mixed and generalists', ['y:149', 'y:150']),
 # chapter VI
 'c6_calendrier':   ('Dates and residents tracked', ['y:155', 'y:157']),
 'c6_rythme':       ('Speeding up, staying steady or slowing down', ['y:159', 'y:161', 'y:163']),
 'c6_onze':         ('Eleven videos, three stories', ['y:166']),
 'c6_meme_volume':  ('Same number of videos, different stories', ['y:168', 'y:170']),
 'c6_robustesse':   ('Is the comparison robust?', ['y:173', 'y:174']),
 'c6_demenagements': ('Who changes main district, and where to?', ['y:178', 'y:180', 'y:182']),
 'c6_changement':   ('Changing main district: from the same starting point', ['y:184', 'y:186']),
}
# Windows about Mélodie: the "Music" row is highlighted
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



def section_of(i):
    """Part of the notebook where the cell sits: the last markdown heading above it, prefixed by its chapter."""
    head, chap = None, None
    for k in range(i - 1, -1, -1):
        c = NB['cells'][k]
        if c['cell_type'] != 'markdown': continue
        lines = [l for l in ''.join(c['source']).splitlines() if re.match(r'#+ ', l)]
        for l in reversed(lines):
            level, text = len(l) - len(l.lstrip('#')), l.lstrip('#').strip().replace('*', '')
            if head is None: head = (level, text)
            if level == 1: chap = text; break
        if chap: break
    if not head: return FILE
    if head[0] == 1 or not chap: return head[1]
    return chap.split(':')[0] + ' · ' + head[1]


out_dir = SITE / 'analyse'
out_dir.mkdir(exist_ok=True)
for f in out_dir.glob('*.png'): f.unlink()            # start from scratch: only the images in use remain
cells_out = {}

def notebook_cell(i):
    c = NB['cells'][i]; assert c['cell_type'] == 'code', i
    outs, k = [], 0
    for o in c.get('outputs', []):
        d = o.get('data', {})
        if 'image/png' in d:
            fn = f'analyse/y_c{i}_{k}.png'; (SITE / fn).write_bytes(base64.b64decode(d['image/png'])); k += 1
            outs.append({'img': fn})
        elif 'text/html' in d:
            t = clean_table(''.join(d['text/html']))
            if t: outs.append({'html': t})
        elif o.get('output_type') == 'stream':
            t = ''.join(o['text']).rstrip()
            if 'Warning' in t and 'ipykernel' in t: continue           # pandas warnings: not useful for the reader
            outs.append({'text': t})
        elif 'text/plain' in d:
            t = ''.join(d['text/plain']).rstrip()
            if t.startswith('<pandas.io.formats.style.Styler'): continue
            outs.append({'text': t})
        elif o.get('output_type') == 'error':
            raise SystemExit(f'error in cell {i}')
    return {'nb': FILE, 'section': section_of(i), 'code': ''.join(c['source']).rstrip(), 'outputs': outs}

# --- Cells added to the notebook for the website, not run yet: their output comes from an earlier run of the same calculation ---
DATA_JS = (SITE / 'js/data.js').read_text(encoding='utf-8')
TOP1_CITY = {"Entertainment": 385, "Music": 341, "Gaming": 127, "People & Blogs": 94, "Comedy": 86, "Howto & Style": 82,
             "Education": 78, "Film and Animation": 69, "Science & Technology": 36, "News & Politics": 30, "Sports": 23,
             "Pets & Animals": 6, "Autos & Vehicles": 3, "Travel & Events": 3, "Nonprofits & Activism": 1}
assert sum(TOP1_CITY.values()) == 1364
ARRIVALS = {"Autos & Vehicles": [4.9, 1.2], "Comedy": [3.9, 2.9], "Education": [5.8, 3.7], "Entertainment": [15.1, 19.8],
            "Film and Animation": [4.5, 6.1], "Gaming": [11.4, 16.4], "Howto & Style": [7.3, 4.4], "Music": [21.3, 10.4],
            "News & Politics": [2.7, 1.6], "Nonprofits & Activism": [1.3, 0.2], "People & Blogs": [7.1, 27.6],
            "Pets & Animals": [1.3, 0.8], "Science & Technology": [5.0, 2.1], "Sports": [5.4, 1.9], "Travel & Events": [2.9, 0.7]}
MUSIC_SALARY = json.loads(re.search(r'CLASSES_MELODIE = (\{.*?\});', DATA_JS).group(1))['revenu']
f1 = lambda v: f'{v:.1f}'
RECORDED = {
 15: {'note': 'This cell was added to the notebook for the website. The output below comes from our run of the same calculation '
              '(1 December), shown as a table.',
      'outputs': [{'text': "1,364 channels in the city's top 1%, 0 without category"},
                  {'html': html_table(['channel_category', "in the city's top 1%"], list(TOP1_CITY.items()))}]},
 26: {'note': 'This cell was added to the notebook for the website. The output below comes from our run of the same calculation '
              '(30 November): share (%) of each category among the channels created in 2006 and in 2018.',
      'outputs': [{'html': html_table(['channel_category', '2006', '2018'],
                                      [(c, f1(a), f1(b)) for c, (a, b) in sorted(ARRIVALS.items(), key=lambda kv: -kv[1][1])])}]},
 51: {'note': 'This cell was added to the notebook for the website. The points of the Lorenz curve at 50, 90 and 99% are the '
              'cumulative class shares of section 2.2 (same ranking by yearly views): they are shown below.',
      'outputs': [{'html': html_table(['lowest-paid channels of Music', 'share of the yearly views (%)'], [
          ('50%', f1(MUSIC_SALARY['bottom50'])),
          ('90%', f1(MUSIC_SALARY['bottom50'] + MUSIC_SALARY['middle40'])),
          ('99%', f1(100 - MUSIC_SALARY['top1'] - MUSIC_SALARY['top01']))])}]},
}

# Chapter IV: the "road to the Centre" figure (story.html of chapter 4) has no cell in the notebook.
_flows = json.loads(re.search(r'flows: (\{.*?\n  \})', DATA_JS, re.S).group(1))
_bands = ['Bottom 50%', '50-75%', '75-90%', '90-99%', 'Top 1%']
_all = _flows['All cantons']
assert sum(map(sum, _all)) == 284116 and sum(_all[0]) == 142438
EXTRA_CELLS = {'x_c4_route': {
    'nb': 'story.html', 'section': 'Chapter 4 · The interactive figure "The road to the Capital" (story.html)',
    'code': ('# No cell in the notebook: these numbers come from the interactive figure story.html of chapter 4,\n'
             '# copied as they are (the figure\'s variable, key "All cantons" and one key per category).\n'
             '# One-year transitions between two first Mondays of September (2016 -> 2019), ranked by cumulative views,\n'
             '# five districts: 0-50 / 50-75 / 75-90 / 90-99 / 99-100% (Outskirts, Terraces, Gardens, Heights, Centre).'),
    'note': ('Same sample as the notebook: 284,116 transitions, 142,438 of them starting in the Bottom 50%. The 50-75% and 75-90% '
             'districts together give the notebook\'s Middle 40%, and the Centre combines the Next 0.9% and the Top 0.1%.'),
    'outputs': [
        {'html': html_table(['start \\ a year later'] + _bands + ['total'],
                            [(b, *[f'{v:,}' for v in row], f'{sum(row):,}') for b, row in zip(_bands, _all)])},
        {'html': html_table(['category', 'transitions from the Bottom 50%', 'stayed', 'moved up at least one district', 'share moving up (%)'],
                            [(c if c != 'All cantons' else 'Whole city', f'{sum(m[0]):,}', f'{m[0][0]:,}', f'{sum(m[0]) - m[0][0]:,}',
                              f'{(sum(m[0]) - m[0][0]) / sum(m[0]) * 100:.1f}')
                             for c, m in sorted(_flows.items(), key=lambda kv: -(sum(kv[1][0]) - kv[1][0][0]) / sum(kv[1][0]))])}],
}}

for key, (title, idx) in KEYS.items():
    for spec in idx:
        if spec.startswith('x_') or spec in cells_out: continue
        _, i, *sel = spec.split(':')
        cell = notebook_cell(int(i))
        if sel:
            cell = {**cell, 'outputs': [cell['outputs'][int(j)] for j in sel[0].split(',')]}
        if int(i) in RECORDED:
            assert not cell['outputs'], spec
            cell = {**cell, **RECORDED[int(i)]}
        assert cell['outputs'], f'{spec}: cell without output'
        cells_out[spec] = cell

for k, (t, idx) in KEYS.items():
    for spec in idx:
        assert spec in cells_out or spec in EXTRA_CELLS, (k, spec)
keys = {k: {'title': t, 'cells': idx} for k, (t, idx) in KEYS.items()}
for k, word in HIGHLIGHT.items():
    keys[k]['hl'] = word
data = {'cells': {**cells_out, **EXTRA_CELLS}, 'keys': keys}
js = ('// Generated by tools/make_analyses.py from Youtopia.ipynb (with outputs): do not edit by hand.\n'
      '// Each "our analysis" link (data-nb="key") shows the cells listed here, with their code and outputs.\n'
      'export const ANALYSES = ' + json.dumps(data, ensure_ascii=False) + ';\n')
(SITE / 'js/analyses.js').write_text(js, encoding='utf-8')
size = sum(f.stat().st_size for f in out_dir.glob('*.png'))
print(len(cells_out), 'notebook cells +', len(EXTRA_CELLS), 'other,', len(KEYS), 'keys, images', round(size / 1e6, 2), 'MB, analyses.js', round(len(js) / 1e3), 'kB')
