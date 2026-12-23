"""SoHo west of the middle of Broadway: what the landmark commission's two reports say of each house (storeys, bays on each street, material, columns or pilasters, arches,
pediment ...), joined to register.json and to our outlines -> js/city/landmarks/sohofronts.js, for chelsea-soho.js to draw.
  python3 -B chelsea-soho.py <folder> [show]     the folder holds soho.txt and ext.txt: pdftotext -layout of https://s-media.nyc.gov/agencies/lpc/lp/0768.pdf and 2362.pdf
and made.txt: Q=low AREA=soho ALL=1 MANY=600 node tests/play.js tests/register.js > made.txt (what a landmark by hand has is left out, the iron groups of the Villages too).
RUN IT AGAIN WHEN THE TILES CHANGE."""
import json, re, sys, os, collections, hashlib, subprocess, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', 'city'), os.path.join(H, 'villages')]
import iron; from tile import bld
IN = sys.argv[1]; G0 = os.path.join(H, '..', '..'); STREETS = 'Broadway|Broome|Canal|Crosby|Grand|Greene|Howard|Mercer|Prince|Spring|West Broadway|West Houston|Wooster|Thompson'
def nums(a):   # '104-110 Greene Street (aka 123-125 Mercer Street)' -> [(street, 104, 110), (street, 123, 125)]
    out = []
    for m in re.finditer(r'((?:\d+(?:\s*-\s*\d+)?(?:\s*(?:;|,|and|&)\s*)?)+)\s*(West Broadway|West Houston|W\. ?Houston|%s)\b' % STREETS, a):
        s = 'West Houston' if 'Houston' in m[2] else m[2]
        for r in re.findall(r'(\d+)(?:\s*-\s*(\d+))?', m[1]):
            lo = int(r[0]); hi = int(r[1] or lo); hi = int(str(lo)[:len(str(lo)) - len(str(hi))] + str(hi)) if hi < lo else hi; out.append((s, lo, hi))
    return out
def clean(t):   # the scanner's slips: 'bui I ding', 'pi !asters', 'I ine'
    t = re.sub(r'\bbui\s?[IlL1]\s?ding', 'building', t); t = re.sub(r'pi\s?[!lI]\s?[ladIl]?\s?asters?', 'pilaster', t); t = re.sub(r'-\s*\n\s*', '', t); return re.sub(r'\s+', ' ', t)
# ------------------------------------------------------------------ the report of 1973
T = open(IN + '/soho.txt', errors='replace').read().replace('\f', '\n').split('\n'); head = re.compile(r'^\W*(WEST BROADWAY|WEST HOUSTON|BROADWAY|BROOME|CANAL|CROSBY|GRAND|GREENE|HOWARD|MERCER|PRINCE|SPRING|WOOSTER)(?: STREET)?\W*(?:\(?\s*con[t\'].*)?$', re.I)
at = []; cur = None
for l in T:
    m = head.match(l.strip())
    if m and l.strip()[:3].isupper(): cur = m[1].title()
    at.append(cur)
R = []; tok = re.compile(r"(?:(?<=\s{2})|^)[\s.·,'’§]*(?:#|§|11(?=1\d\d\b))\s?'?\s?([\dIlO][\dIlO]*(?:\s?[-,/]\s?[\dIlO]+)*)")
hits = [(n, m.start(1), m[1]) for n, l in enumerate(T) for m in tok.finditer(l.replace("''#", ' #'))]
for a, (n, x, v) in enumerate(hits):
    row = [h[1] for h in hits if abs(h[0] - n) < 3 and abs(h[1] - x) > 14]; left = not any(q < x for q in row) and x < 30; right = min((q for q in row if q > x), default=0) if left else 0
    end = min([h[0] for h in hits if h[0] > n + 1 and (abs(h[1] - x) < 15)] + [n + 26]); buf = []
    for l in T[n:end]:
        if re.search(r'SH-?C[Il]', l): break
        if left:
            cut = right - 3 if right else 200; g = [q for q in re.finditer(r'\s{2,}', l) if abs(q.end() - cut) < 9]; buf.append(l[:min(g, key=lambda q: abs(q.end() - cut)).start()] if g else l[:cut])
        else:
            cut = x - 3; g = [q for q in re.finditer(r'\s{2,}', l) if abs(q.end() - cut) < 9]; buf.append(l[min(g, key=lambda q: abs(q.end() - cut)).end():] if g else l[cut:])
    v = [int(q) for q in re.findall(r'\d+', v.translate(iron.FIX))]
    if not v or not v[0]: continue
    hi = v[-1]; hi = int(str(v[0])[:max(0, len(str(v[0])) - len(str(hi)))] + str(hi)) if hi < v[0] else hi; hi = hi if hi - v[0] < 60 else v[0]; u = clean('\n'.join(buf)).replace(' I ', ' 1 ')
    q = re.search(r'\b(\d+|[lI])\s?st[ao0·9]\s?r\s?[a-z0-9·]*', u, re.I); bs = [(int(q2[1].translate(iron.FIX)), 'Broadway' if q2[2] and 'way' in q2[2] else (q2[2] or '').title()) for q2 in re.finditer(r'\b(\d+|[lI])\s?bays?(?:\s*(?:each\s*)?(?:on|\()\s*(B.way|[A-Z][a-z]+))?', u)]
    fc = re.search(r'Fa\s?[cg]\s?a\s?d\s?e?\s*[:;.]?(.*?)(?=\d+\s?st[ao0]r|\d+ bays|Comm|$)', u, re.I)
    R.append(dict(s=at[n], lo=v[0], hi=max(hi, v[0]), st=int(q[1].translate(iron.FIX)) if q else None, bays=bs, fac=fc[1].strip(' .') if fc else '', txt=u, gone=bool(re.search('parking lot|vacant lot', u, re.I))))
# the paragraphs: 'No. 23-25 is a striking five-story ...'
P = []; i = 0
while i < len(T):
    m = re.match(r'^\s{2,}Nos?\.\s*(\d+)(?:\s*[-,&]\s*(\d+))?', T[i])
    if m:
        j = i + 1; buf = [T[i]]
        while j < len(T) and j < i + 45 and not re.match(r'^\s{2,}Nos?\.\s*\d', T[j]) and not re.match(r'^\s*\W*\d{3}\s?-\s?\d+', T[j]) and not re.match(r'^(West|East|North|South) Side', T[j].strip()): buf.append(T[j]); j += 1
        lo = int(m[1]); hi = int(m[2] or lo); hi = int(str(lo)[:len(str(lo)) - len(str(hi))] + str(hi)) if hi < lo else hi; P.append(dict(s=at[i], lo=lo, hi=hi, txt=clean('\n'.join(buf)))); i = j
    else: i += 1
# ------------------------------------------------------------------ the report of 2010
X = []; E = open(IN + '/ext.txt', errors='replace').read().replace('\f', '\n')
HX = list(re.finditer(r'\n([^\n]*\d[^\n]*(?:\n[^\n]*)?)\nBorough of Manhattan Tax (?:Map|Block)[^\n]*\n', E))
for k, m in enumerate(HX):
    a = nums(clean(m[1])); body = E[m.end():HX[k + 1].start() if k + 1 < len(HX) else len(E)]; f = re.search(r'Features?:(.*?)\n\s*\n(?:History|Site)', body, re.S) or re.search(r'Features?:(.{0,2500})', body, re.S); q = re.search(r'Stories:\s*(\d+)', body); mat = re.search(r'Structure/Material:\s*(.*?)\n\s*\n', body, re.S)
    y = re.search(r'Date of construction:[^\n]*?(1[789]\d\d|20\d\d)', body)
    if a: X.append(dict(a=a, st=int(q[1]) if q else None, fac=clean(mat[1]) if mat else '', txt=clean(f[1]) if f else '', y=int(y[1]) if y else None))
def hit(a, r): return r['s'] == a[0] and r['lo'] <= a[2] and r['hi'] >= a[1] and (r['lo'] - a[1]) % 2 == 0
J = json.load(open(os.path.join(H, 'register.json'))); W = J['words']; rows = [r for r in J['rows'] if 'SoHo' in str(W[r[2]] if r[2] else '') and r[0] < 890 and 3600 < r[1] < 4420]
OUT = []; c = collections.Counter()
for r in rows:
    A = nums(r[4]); o = dict(row=r, addr=r[4], a=A, st=None, bays=[], fac='', txt='', gone=False)
    for a in A:
        for q in R:
            if hit(a, q):
                o['st'] = o['st'] or q['st']; o['fac'] = o['fac'] or q['fac']; o['gone'] |= q['gone']
                for n, s in q['bays']: o['bays'].append((n, 'Broadway' if 'way' in s else s or q['s']))
        for q in P:
            if hit(a, q): o['txt'] += ' ' + q['txt']
        for q in X:
            if any(b[0] == a[0] and b[1] <= a[2] and b[2] >= a[1] and (b[1] - a[1]) % 2 == 0 for b in q['a']):
                o['st'] = q['st'] or o['st']; o['fac'] = q['fac'] or o['fac']; o['txt'] = q['txt']; o['ext'] = 1; NUM = dict(one=1, two=2, three=3, four=4, five=5, six=6, seven=7, eight=8, nine=9, ten=10, twelve=12)
                for n in re.findall(r'\b(%s|\d+)(?:-| )bays?\b' % '|'.join(NUM), q['txt'], re.I)[:1]: o['bays'].append((NUM.get(n.lower()) or int(n), a[0]))
    c['st'] += bool(o['st']); c['bays'] += bool(o['bays']); c['txt'] += bool(o['txt']); c['gone'] += o['gone']; c['none'] += not (o['st'] or o['txt']); OUT.append(o)
print(len(R), 'records', len(P), 'paragraphs', len(X), 'in the extension;', len(rows), 'of the register;', dict(c))
if 'show' in sys.argv:
    for o in OUT: print(o['addr'][:62], '|', W[o['row'][7]] if isinstance(o['row'][7], int) else o['row'][7], '|', o['row'][5], '| H', o['row'][10], '|', o['st'], o['bays'], '|', o['fac'][:50], '|', len(o['txt']), 'GONE' if o['gone'] else '')

# ------------------------------------------------------------------ outlines, street sides, looks
made = {tuple(map(float, l.split(' | ')[0].split(','))) for l in open(IN + '/made.txt') if re.match(r'^[\d.]+,[\d.]+ \|', l) and re.search(r'm2 \| (?!soho)', l)}
RD = json.load(open(os.path.join(G0, 'assets', 'city', 'roads.json'))); N = np.array(RD['N']).reshape(-1, 4) / 10; L = []
for q in RD['E']:
    a, b = N[q[0]], N[q[1]]
    if 400 < a[0] < 1300 and 3400 < a[1] < 4600 and isinstance(q[2], int) and 0 <= q[2] < len(RD['names']): L.append((sg.LineString([a[:2], b[:2]]), RD['names'][q[2]]))
RT = shapely.STRtree([l for l, n in L]); B = bld(760, 4000, 800); big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
U = [shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) for q in B]; T2 = shapely.STRtree(U); K = {(round(float(q[1][0]), 1), round(float(q[1][1]), 1)): i for i, q in enumerate(B)}
def street(m, n, near=3):
    for d in (3, 6, 9, 12, 15, 18):
        p = sg.Point(m + n * d)
        if near <= d < 15 and any(U[i].contains(p) for i in T2.query(p)): return None
        for i in RT.query(p.buffer(2.2)):
            if L[i][0].distance(p) < 2.2: return re.sub(r' (Street|St)$', '', L[i][1])
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big'); out = []; why = collections.Counter(); seen = set(); how = collections.Counter()
PAINT = ['cream'] * 5 + ['white'] * 5 + ['grey'] * 4 + ['tan'] * 2 + ['sand'] * 2 + ['blue'] * 2 + ['olive', 'red', 'dark']
for o in OUT:
    r = o['row']; key = (r[0], r[1]); i = K.get(key)
    if key in made or i in seen: why['by hand or twice'] += 1; continue
    if i is None: why['not found'] += 1; continue
    P = np.array(sg.polygon.orient(big(U[i]).simplify(.5), 1).exterior.coords)[:-1]; h = float(B[i][6][0]); low = min((float(y) for y, p in B[i][4] if len(p) > 2 and sg.Polygon(p).area > .25 * U[i].area), default=h); h = low if low > 11 else h
    if h < 3.4 or len(P) > 40: why['height or shape'] += 1; print('shape:', r[4][:50], h, len(P)); continue
    F = []
    for near in (3, 7):
        for j in range(len(P)):
            a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
            if l > 3 and (s := street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l, near)): F.append((j, s, l))
        if F: break
    if not F: why['no front'] += 1; print('no front:', r[4][:50]); continue
    seen.add(i); q = hsh(o['addr']); mat = str(W[r[7]] if r[7] else ''); st = str(W[r[6]] if r[6] else ''); kind = str(W[r[8]] if r[8] else ''); m = re.search(r'1[789]\d\d|20\d\d', r[5]); y = int(m[0]) if m else 1990; t = o['txt'].lower()
    new = y > 1935 or re.search('Parking|Vacant|Lot$', kind) or not mat; ns = o['st'] if o['st'] and 3.1 < (h - 1) / o['st'] < 6.4 and not new else max(1, round((h - 1.6) / (4.3 if y < 1905 else 4)))
    fe = []; name = {'W Broadway': 'West Broadway', 'W Houston': 'West Houston'}
    for j, s, l in F:
        c = [n for n, z in o['bays'] if name.get(s, s).startswith(z) or z.startswith(s)] + [n for n, z in o['bays']] if not o.get('ext') else [n for n, z in o['bays']]
        c = [n for n in c if n and 1.7 < (l - .8) / n < 3.9]; how['bays told' if c else 'bays from the width'] += 1; fe += [j, c[0] if c else max(1, round((l - .8) / 2.6))]
    iron_ = 'Cast Iron' in mat or re.match(r'\W*iron', o['fac'], re.I) and not new; col = PAINT[q % len(PAINT)]; x = {}
    if new: kd, c, tt = 'l', ['grey', 'red', 'buff', 'deep'][q % 4], 'plain'
    elif iron_:
        kd, c = 'i', col; pil, clm, arc = t.count('pilaster'), t.count('column') + t.count('colonnette'), len(re.findall(r'round-arch|arched window|venetian|semi-circular|arcade', t))
        tt = 's' if 'sperm' in t or 'two-story ar' in t else 'v' if arc and y < 1876 or re.search('venetian', t) else 'w' if y > 1887 and (F[0][2] - .8) / fe[1] > 2.2 and ns > 4 and fe[1] % 3 == 0 else 'p' if (pil and not clm) or (not t and y > 1877) or 'neo-Grec' in st and y > 1876 else 'c'
        if tt == 'c' and not t and y < 1862: tt = 's' if ns > 4 and q % 2 else 'v'
    elif y > 1884 and (h > 27 or ns > 6) or h > 33: kd = 'l'; c = 'lime' if re.search('Limestone|Granite|Stone', mat) else 'buff' if re.search('Buff|Yellow|Tan', mat) else ['red', 'deep', 'buff', 'tan', 'red'][q % 5]; tt = 'gothic' if 'Goth' in st else 'round' if re.search('Roman|Queen|Grec', st) or y < 1894 else 'beaux'
    else:
        kd = 'm'; c = 'marble' if 'Marble' in mat else 'lime' if re.search('Limestone|Granite|Stone', mat) and 'Brown' not in mat else 'brown' if 'Brown' in mat else 'white' if 'Stucco' in mat else ['red', 'deep', 'paint', 'orange', 'white', 'red', 'deep', 'paint', 'red'][q % 9]
        tt = 'a' if re.search(r'round-arch|arched window|semi-circular', t) else 's' if 'segmental' in t or not t and 1852 < y < 1880 and q % 3 else 'f'; x['p'] = col
    if 'pediment' in t and y > 1855 and kd != 'l' and ns > 3: x['ped'] = 1; x['y'] = y
    if 'corinthian' in t: x['cor'] = 1
    if re.search('quoin|rusticat', t): x['q'] = 1
    if kd != 'l' and ns > 2 and (('fire escape' in t) or q % 100 < 42): x['esc'] = 1
    if kd != 'l' and re.search('Greene|Mercer|Wooster', F[0][1]) and q % 5 < 3: x['pl'] = 1 + q % 2
    if re.search('urn|finial', t) or kd == 'i' and y < 1880 and q % 4 == 0: x['urn'] = 1
    lv = collections.defaultdict(list)
    for yy, p in B[i][4]:
        if len(p) > 2 and yy > h + 1.8 and sg.Polygon(p).area > 12: lv[round(float(yy))].append(sg.Polygon(p).buffer(.06))
    up = sorted(((big(shapely.union_all(v)).area, y0, big(shapely.union_all(v)).simplify(.4)) for y0, v in lv.items()), key=lambda t: -t[0])[:3]; up = [[y0, [round(float(v), 1) for p in list(sg.polygon.orient(g0, 1).exterior.coords)[:-1] for v in p]] for ar, y0, g0 in up if len(g0.exterior.coords) < 20]
    out.append(dict(c=(float(P[:, 0].mean()), float(P[:, 1].mean())), k=tuple(int(v) for v in B[i][7][:2]), r=[re.sub(r' Street|\s*\(.*', '', r[4])[:36], r[0], r[1], [round(float(v), 1) for p in P for v in p], round(h, 1), kd, c, tt, ns, fe, x, up])); how[kd + ' ' + tt] += 1
G = collections.defaultdict(list)
for o in out: G[(o['k'], int(o['c'][0] // 64), int(o['c'][1] // 64))].append(o)
Q = [g[i:i + 4] for g in G.values() for i in range(0, len(g), 4)]; OF = os.path.join(G0, 'js', 'city', 'landmarks', 'sohofronts.js')
with open(OF, 'w') as f:
    f.write("/* Made by tools/landmarks/chelsea-soho.py from the landmark commission's two reports on SoHo and the City's 3D model. Don't edit. */\n(function () {\n  'use strict';\n  // [address, middle x, z, outline, height, i iron / m masonry / l loft, colour, kind of front, storeys, [side, bays, ...], extras (p paint of the street floor, ped pediment, y year, esc fire stairs, pl loading platform, urn, q quoins, cor), what stands higher]\n  RP.Villages.SOHO = [\n" + ',\n'.join('    [' + ',\n     '.join(json.dumps(o['r'], separators=(',', ':')) for o in g) + ']' for g in Q) + '\n  ];\n})();\n')
print(len(out), 'built in', len(Q), 'groups;', os.path.getsize(OF), 'bytes; left out', dict(why)); print(dict(how))
