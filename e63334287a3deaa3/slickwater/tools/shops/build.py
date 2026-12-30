#!/usr/bin/env python3
"""assets/city/shops.bin: which shops every building front has, in order, of what kind and with which of our signs.

  python3 -B tools/shops/build.py <work folder> [report]       (README.md says what must be in the folder)

Only the kind, the place and the size of a shop come from the data; no name does. A front with no shop in the data gets none, unless its tile says there
is one (then what is usual in that neighbourhood)."""
import sys, os, json, math, re, struct, gzip, collections, random
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE + '/../..'
sys.path[:0] = [HERE, HERE + '/../city']
from common import wll
from kinds import K, BYCAT, BYCUI, WIDE, THIN, TYPICAL, FOCUS, STREET
W = sys.argv[1]; CELL = 1.55
def h(*a):
    v = 2166136261
    for x in a: v = ((v ^ (int(x) & 0xffffffff)) * 16777619) & 0xffffffff; v ^= v >> 15
    return ((v * 2654435761) & 0xffffffff) / 2 ** 32
# ---------------------------------------------------------------- street names, one way of writing them
WORD = dict(street='st', avenue='av', ave='av', place='pl', square='sq', road='rd', boulevard='blvd', east='e', west='w', north='n', south='s', first='1', second='2', third='3', fourth='4', fifth='5', sixth='6', seventh='7', eighth='8', ninth='9', tenth='10', eleventh='11', twelfth='12', americas='6av', saint='st', lane='ln', drive='dr', plaza='plz', terrace='ter', parkway='pkwy', court='ct', alley='aly')
def norm(s):
    s = re.sub(r"[.,']", '', (s or '').lower()); s = re.sub(r'\b(ste|suite|fl|floor|frnt|front|rm|room|apt|unit|bsmt|store|lbby|lobby|ph|#).*$', '', s); s = re.sub(r'(\d+)(st|nd|rd|th)\b', r'\1', s)
    s = re.sub(r'(ave|avenue|av) of (the )?americas?', '6 av', s); s = re.sub(r'\b(mac dougal|macdougal)\b', 'macdougal', s); s = re.sub(r'\bst marks\b', 'stmarks', s).replace('saint marks', 'stmarks'); s = re.sub(r'\b(adam clayton powell|frederick douglass|malcolm x|lenox)\b.*', lambda m: dict(adam='7 av', fred='8 av', malc='6 av', leno='6 av')[m[0][:4]], s)
    w = [WORD.get(x, x) for x in s.split()]
    if w and w[-1] in ('n', 's', 'e', 'w') and len(w) > 2: w = w[:-1]
    return ''.join(w)
def address(a):
    m = re.match(r'\s*(\d+)(?:\s*-\s*\d+)?[a-zA-Z]?\s+(.*)', a or ''); return (int(m[1]), norm(m[2])) if m else (0, norm(a))
UP = re.compile(r'\b(ste|suite|fl|floor|rm|room|apt|unit|ph)\b|#', re.I)
# ---------------------------------------------------------------- the fronts
D = json.load(open(W + '/fronts.json')); NAMES = [norm(n) for n in D['names']]; RAW = D['names']
class Front: pass
FR = []
for r in D['F']:
    f = Front(); (f.tx, f.tz, f.b, f.x0, f.z0, f.x1, f.z1, f.L, f.wf, f.form, f.bf, f.gh, f.H, f.st, f.sd, f.seed, f.nf, f.tint) = r; f.gh /= 10; f.x, f.z = (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2; f.name = NAMES[f.st] if f.st >= 0 else ''; f.raw = RAW[f.st] if f.st >= 0 else ''
    f.flag = bool(f.bf & 1 and f.wf & 16); f.stoop = bool(f.bf & 128); l = math.hypot(f.x1 - f.x0, f.z1 - f.z0) or 1; f.dx, f.dz = (f.x1 - f.x0) / l, (f.z1 - f.z0) / l; f.nx, f.nz = f.dz, -f.dx; f.cand = []; f.reg = []; FR.append(f)
HID = {id(FR[i]) for i in D.get('hidden', [])}   # (behind another building: no shops, and no known place goes there)
GR = collections.defaultdict(list)
for f in FR:
    if id(f) in HID: continue
    for k in {(int((f.x0 + (f.x1 - f.x0) * q) // 30), int((f.z0 + (f.z1 - f.z0) * q) // 30)) for q in np.linspace(0, 1, 2 + int(f.L // 15))}: GR[k].append(f)
def nearest(x, z, st, R1=34, R2=13):
    best, bd = None, 1e9; seen = set(); N = 1 if R1 < 40 else 2
    for i in range(int(x // 30) - N, int(x // 30) + N + 1):
        for j in range(int(z // 30) - N, int(z // 30) + N + 1):
            for f in GR.get((i, j), ()):
                if id(f) in seen: continue
                seen.add(id(f)); t = min(max((x - f.x0) * f.dx + (z - f.z0) * f.dz, 0), f.L); px, pz = x - f.x0 - f.dx * t, z - f.z0 - f.dz * t; d = math.hypot(px, pz); same = bool(st) and f.name == st
                if d > (R1 if same else R2): continue
                w = d + (0 if same else 22 if st else 4) + (6 if f.stoop else 0) + (8 if px * f.nx + pz * f.nz < -18 else 0) + (3 if not f.flag else 0) + (7 if f.L < 3.5 else 0) + (6 if not f.wf & 1 else 0)
                if w < bd: best, bd = (f, t), w
    return best
# ---------------------------------------------------------------- what stands there
def load(n): return json.load(open(W + '/dl/' + n))
def word(s): return re.sub(r'[^a-z0-9]', '', re.sub(r'\b(the|inc|llc|corp|nyc|new york|restaurant|cafe|bar|pizza|deli|co)\b', '', (s or '').lower()))
lost = collections.Counter(); used = collections.Counter()
for r in load('rest.json'):
    la, lo = float(r.get('latitude') or 0), float(r.get('longitude') or 0)
    if la < 1 or not r.get('cuisine_description'): lost['restaurants without a place or a cuisine'] += 1; continue
    x, z = map(float, wll(lo, la)); q = nearest(x, z, norm(r.get('street')))
    if not q: lost['restaurants with no front'] += 1; continue
    k = BYCUI.get(r['cuisine_description'], 'american'); nm = (r.get('dba') or '').lower()
    for w, kk in (('pizza', 'pizza'), ('deli', 'deli'), ('bagel', 'bagel'), ('diner', 'diner'), ('pub', 'pub'), ('tavern', 'pub'), (' bar', 'bar'), ('ramen', 'ramen'), ('tea', 'bubbletea') if k == 'coffee' else ('zzzz', ''), ('hotel', 'hotel'), ('halal', 'halal')):
        if w in nm and k in ('american', 'coffee', 'ramen', 'sushi', 'sandwich', 'chinese'): k = kk; break
    if k == 'american' and h(int(r['camis'])) < 0.28: k = 'bar'
    q[0].cand.append((3.0, k, q[1], word(r['dba']), 'r', address(r['building'] + ' x')[0])); used['restaurants'] += 1
for r in load('ovt.json'):
    k = BYCAT.get((r.get('taxonomy') or {}).get('primary'))
    if not k or r.get('operating_status') == 'permanently_closed' or (r.get('confidence') or 0) < 0.55: continue
    a = (r['addresses'] or [{}])[0].get('freeform'); b = r['bbox']; x, z = map(float, wll((b['xmin'] + b['xmax']) / 2, (b['ymin'] + b['ymax']) / 2)); no, st = address(a); q = nearest(x, z, st)
    if not q: lost['Overture places with no front'] += 1; continue
    up = bool(UP.search(a or '')); w = r['confidence'] * 1.6 - K[k][3] * 0.8 - (1.4 if up else 0) + (0.4 if r.get('brand') else 0)
    q[0].cand.append((w, k, q[1], word((r.get('names') or {}).get('primary')), 'u' if up else 'o', no)); used['Overture places'] += 1
# the City's list of sidewalk cafes (tools/streets/dining.py: x, z on the building line, yaw, 1 = in the road, width, length): behind the tables is a place to eat
FOOD = {'rest', 'cafe', 'bar', 'pizza', 'diner', 'chinese', 'korean', 'sushi', 'fast', 'indian', 'bakery', 'roast', 'juice', 'deli'}; DINE = next((p for p in (ROOT + '/assets/streets/dining.json', W + '/streets/dining.json') if os.path.exists(p)), None)
if DINE:
    P6 = json.load(open(DINE))['P']
    for i in range(0, len(P6), 6):
        if P6[i + 3] == 1: continue
        q = nearest(P6[i] / 10, P6[i + 1] / 10, None)
        if not q: lost['sidewalk cafes with no front'] += 1; continue
        f, at = q; near = [j for j, c in enumerate(f.cand) if K[c[1]][0] in FOOD and c[4] != 'u' and abs(c[2] - at) < 7]
        if near: j = max(near, key=lambda j: f.cand[j][0] - abs(f.cand[j][2] - at) * 0.2); f.cand[j] = (4.0,) + tuple(f.cand[j][1:]); used['sidewalk cafes, the restaurant known'] += 1
        else: f.cand.append((3.5, 'american', at, '', 'r', None)); used['sidewalk cafes, a restaurant put behind'] += 1
# what the lists have wrong or lack: byhand.json, [[x, z on the building line, kind, why], ...]. It goes before everything else there
for x, z, k, why in json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/byhand.json')):
    q = nearest(x, z, None); q[0].cand = [c for c in q[0].cand if not (abs(c[2] - q[1]) < 4 and c[4] != 'r')] + [(4.5, k, q[1], '', 'r', 1)]; used['put in by hand'] += 1
BYNO = {(f.name, c[5]): (f, c[2]) for f in FR for c in f.cand if c[5]}
for r in load('store.json'):
    if 'latitude' not in r: continue
    x, z = map(float, wll(float(r['longitude']), float(r['latitude']))); st = norm(r.get('property_street')); no = address((r.get('property_number') or '') + ' x')[0]; q = nearest(x, z, st) or BYNO.get((st, no)) or (nearest(x, z, st, 62, 0) if st else None)   # (its place is the middle of the lot)
    if q: q[0].reg.append((int(r['reporting_year']), r.get('vacant_on_12_31') == 'YES', address((r.get('property_number') or '') + ' x')[0])); used['register rows'] += 1
    else: lost['register rows with no front'] += 1
# ---------------------------------------------------------------- neighbourhoods
def box(x, z, la0, la1, lo0, lo1): return la0 <= z <= la1 and lo0 <= x <= lo1
from pyproj import Transformer
_b = Transformer.from_crs(2263, 4326, always_xy=True); A = math.radians(29.009); SA, CA = math.sin(A), math.cos(A)
X = np.array([f.x for f in FR]); Z = np.array([f.z for f in FR]); dx = X * CA - Z * SA; dy = -X * SA - Z * CA; LON, LAT = _b.transform(988250.0 + dx / 0.3048, 215400.0 + dy / 0.3048)
def inside(la, lo, P):
    c = False
    for (a, b), (d, e) in zip(P, P[1:] + P[:1]):
        if (a > la) != (d > la) and lo < (e - b) * (la - a) / (d - a) + b: c = not c
    return c
P = {'ct': [(40.7190, -73.9988), (40.7186, -73.9940), (40.7160, -73.9915), (40.7128, -73.9925), (40.7122, -73.9985), (40.7150, -74.0008), (40.7178, -74.0003)],
 'soho': [(40.7282, -74.0030), (40.7252, -73.9958), (40.7189, -74.0012), (40.7225, -74.0060)], 'nolita': [(40.7250, -73.9957), (40.7238, -73.9925), (40.7192, -73.9950), (40.7203, -73.9988)], 'trib': [(40.7252, -74.0110), (40.7190, -74.0012), (40.7135, -74.0060), (40.7155, -74.0130)],
 'les': [(40.7236, -73.9925), (40.7218, -73.9835), (40.7195, -73.9750), (40.7100, -73.9780), (40.7120, -73.9925), (40.7180, -73.9945)], 'eastv': [(40.7345, -73.9905), (40.7285, -73.9735), (40.7218, -73.9760), (40.7238, -73.9925), (40.7295, -73.9915)],
 'vil': [(40.7395, -74.0060), (40.7345, -73.9905), (40.7293, -73.9915), (40.7252, -73.9958), (40.7285, -74.0085), (40.7365, -74.0100)], 'meat': [(40.7425, -74.0090), (40.7413, -74.0045), (40.7388, -74.0042), (40.7383, -74.0100)],
 'chelsea': [(40.7530, -74.0080), (40.7475, -73.9940), (40.7380, -74.0000), (40.7425, -74.0110)], 'gram': [(40.7435, -73.9860), (40.7385, -73.9745), (40.7295, -73.9790), (40.7350, -73.9910)], 'nomad': [(40.7485, -73.9900), (40.7460, -73.9840), (40.7405, -73.9880), (40.7428, -73.9935)],
 'garment': [(40.7570, -73.9935), (40.7535, -73.9855), (40.7488, -73.9890), (40.7522, -73.9972)], 'tsq': [(40.7625, -73.9870), (40.7598, -73.9810), (40.7545, -73.9850), (40.7568, -73.9905)], 'hk': [(40.7720, -73.9940), (40.7675, -73.9835), (40.7560, -73.9910), (40.7600, -74.0030)],
 'fidi': [(40.7135, -74.0170), (40.7115, -73.9990), (40.7050, -74.0010), (40.7000, -74.0160)], 'mid': [(40.7650, -73.9830), (40.7580, -73.9590), (40.7470, -73.9670), (40.7480, -73.9895)], 'ues': [(40.7645, -73.9730), (40.7980, -73.9490), (40.7820, -73.9400), (40.7580, -73.9570)],
 'uws': [(40.8000, -73.9720), (40.7680, -73.9960), (40.7685, -73.9810), (40.8005, -73.9580), (40.8150, -73.9680)], 'har': [(40.8000, -73.9500), (40.8150, -73.9690), (40.8800, -73.9330), (40.8000, -73.9200)]}
def num(n):
    m = re.fullmatch(r'([ew])(\d+)st', n); return (m[1], int(m[2])) if m else (None, 0)
def area(f, la, lo):
    n = f.name; e, k = num(n); a = []
    if inside(la, lo, P['ct']): a.append('ct')
    if n == 'canalst' and -74.0035 < lo < -73.9945: a = ['can', 'ct'] if lo > -74.0012 else ['can']
    if n == 'mulberryst' and 40.7178 < la < 40.7215 or n == 'grandst' and -73.9985 < lo < -73.9960: a = ['li']
    if n == 'bowery' and 40.7172 < la < 40.7240: a = ['bow'] + a
    if e == 'w' and k == 32 and lo > -73.9885: a.append('kt')
    if e == 'w' and k == 47 and lo > -73.9815: a.append('j47')
    if n in ('stmarkspl', 'stmarksplace'): a.append('stm')
    if e == 'e' and k == 6 and -73.9895 < lo < -73.9855: a.append('curry')
    if n == 'lexingtonav' and 40.7405 < la < 40.7446: a.append('curryhill')
    if e == 'w' and k == 28 and -73.9945 < lo < -73.9895: a.append('flo')
    if n == '5av' and 40.7480 < la < 40.7640: a.append('fifth')
    if n == 'madisonav' and 40.7570 < la < 40.7820 or n == '5av' and la > 40.7600 and la < 40.77: a.append('mad')
    if n == 'broadway' and 40.7437 < la < 40.7480 or e == 'w' and 26 <= k <= 30 and -73.9905 < lo < -73.9870: a.append('whole')
    if n == '11av' and 40.7470 < la < 40.7560 or e == 'w' and 24 <= k <= 29 and lo < -74.0040: a.append('cars')
    if k == 34: a.append('34')
    for q in ('soho', 'nolita', 'les', 'eastv', 'meat', 'vil', 'trib', 'chelsea', 'garment', 'tsq', 'nomad', 'gram', 'hk', 'fidi', 'mid', 'ues', 'uws', 'har'):
        if inside(la, lo, P[q]) and 'can' not in a: a.append(q); break
    return a or ['*']
AREAS = 'ct can li bow kt j47 stm curry curryhill flo fifth mad 34 soho nolita les eastv meat vil trib chelsea garment tsq nomad gram hk fidi mid ues uws har whole cars'.split()
# ---------------------------------------------------------------- the signs
S = json.load(open(W + '/signs/signs.json')); SF, ST = S['flat'], S['tall']; BYKIND = collections.defaultdict(list); TALL = collections.defaultdict(list)
for i, s in enumerate(SF):
    for k in s['kinds']:
        if k not in K: sys.exit('no such kind: ' + k)
        BYKIND[k].append(i)
for i, s in enumerate(ST):
    for k in s['kinds']: TALL[k].append(i)
NEAR = collections.defaultdict(list)   # sign: where it hangs already
LIKE = dict(bodega='deli', bookshop='books', cbakery='bakery', sneakers='shoes', perfume='cosmetics', viet='chinese', ramen='sushi', wine='bar', pub='bar', club='bar', thrift='vintage', stationer='books', hotdog='burger', donut='bagel')
DEAR = {'soho', 'nolita', 'fifth', 'mad', 'vil', 'trib', 'gram', 'meat'}; PLAIN = {'les', 'eastv', 'stm', 'chelsea', 'mid', 'fidi', 'nomad'}   # their names pass anywhere when the rest are taken
def fits(s, ar): return 'any' in ar or any(a in ar for a in s['areas']) or '*' in s['areas'] or bool((DEAR if DEAR & set(ar) or 'mid' in ar or 'ues' in ar else PLAIN) & set(s['areas']))
def sign(k, ar, x, z, seed):
    best, bw = 0, -1e9; seen = BYKIND[k] + (BYKIND[LIKE[k]] if k in LIKE else [])
    if not any(fits(SF[i], ar) for i in seen): seen = BYKIND[k] or [i for i, s in enumerate(SF) if any(q in K and K[q][0] == K[k][0] for q in s['kinds'])] or [0]; ar = ar + ['any']   # (a trade whose names all belong to other neighbourhoods borrows them)
    for i in seen:
        s = SF[i]; own = any(a in ar for a in s['areas'])
        if not fits(s, ar): continue
        chain = s['words'] in CHAIN; d = min([math.hypot(x - a, z - b) for a, b in NEAR[i]] or [9e3]); lim = 260 if chain else 420
        w = h(seed, i) * 2.2 + (2.6 if own and '*' not in s['areas'] else 0) + (1.0 if chain and k in ('coffee', 'pharmacy', 'bank', 'phone') and d > 260 else 0) - (9 * (1 - d / lim) if d < lim else 0) - 0.02 * len(NEAR[i]) - (0.8 if i not in BYKIND[k] else 0) - (1.6 if not own and '*' not in s['areas'] else 0) - (30 if d < 60 else 0)
        if w > bw: best, bw = i, w
    NEAR[best].append((x, z)); return best
def close(k, i, x, z): return len(NEAR[i]) > 1 and SF[i]['words'] not in GENERIC and min(math.hypot(x - a, z - b) for a, b in NEAR[i][:-1]) < 60
GENERIC = {s['words'] for s in SF if s['words'].upper() == s['words']}   # PIZZA may hang next to PIZZA
CHAIN = {s['words'] for s in SF if sum(q['words'] == s['words'] for q in SF) > 1}
# ---------------------------------------------------------------- front by front
OUT = collections.defaultdict(list); stat = collections.Counter(); kinds = collections.Counter(); LOOKS = [l.split()[0] for l in re.search(r"KINDS = \[(.*?)\]\.map", open(ROOT + '/js/city/shopfront.js').read(), re.S)[1].replace("'", '').replace(',', '').split('\n') if l.strip()]
def look(k): return LOOKS.index(k)
BUSY = set('whole curryhill hk stm chelsea gram ct can li kt j47 stm curry flo soho nolita tsq fifth mad 34 eastv les vil garment bow'.split())
# streets where every ground floor is a shop, whatever the data has missed
LONOF = {id(f): LON[i] for i, f in enumerate(FR)}
CLOTH = {'w35st', 'w36st', 'w37st', 'w38st', 'w39st'}
CIVIC = SCHOOL = frozenset()   # churches, schools, firehouses and police stations (civic_fetch.py): no shops, but where the City's register of storefronts knows some, or one that you can walk into
if os.path.exists(W + '/civ/civic.json'):
    from shapely import STRtree, Point, Polygon
    _p = [Polygon([tuple(map(float, wll(*c))) for c in g]).buffer(1.2) for k, g in json.load(open(W + '/civ/civic.json'))]; _t = STRtree(_p)
    _k = [k for k, g in json.load(open(W + '/civ/civic.json'))]; _h = [(id(f), {_k[j][0] for j in _t.query(Point(f.x, f.z), predicate='within')}) for f in FR]; CIVIC = {i for i, k in _h if k}; SCHOOL = {i for i, k in _h if k == {'W'}}
def always(f, ar, la):
    a = set(ar); return 'garment' in a and f.name in CLOTH and f.L < 60 or 'curry' in a and f.nz < -0.5 and not f.stoop or f.name == 'broadway' and 40.7185 < la < 40.7480 or 'soho' in a and f.name in ('princest', 'springst', 'wbroadway', 'greenest', 'woosterst', 'mercerst', 'broomest', 'grandst') or a & {'can', 'j47', 'li'} != set() or f.name in ('mottst', 'baxterst', 'bayardst', 'elizabethst') and 'ct' in a or f.name == '5av' and 40.7365 < la < 40.7640 or f.name in ('8av', '9av') and 40.7530 < la < 40.7665 or f.name == '2av' and 40.7220 < la < 40.7345 or a & {'whole', 'curryhill'} != set() or 'cars' in a and h(round(f.x), round(f.z), 77) < 0.4 or f.name in ('stmarkspl', 'delanceyst') or f.name == 'orchardst' and 'les' in a or f.name in ('w14st', 'e14st', 'w34st', 'w23st', 'e23st') and -74.0010 < LONOF.get(id(f), 0) < -73.9840
BIG = {'14st', '23st', 'delanceyst', 'orchardst'}
def street(f): n = re.sub(r'^[we](?=\d)', '', f.name); return n if n in STREET and not {'ct', 'can', 'li', 'curry', 'curryhill', 'kt', 'har', 'stm', 'meat', 'cars', 'ues'} & set(f.ar) else ''
def civic(f): return id(f) in CIVIC and not f.reg and not any(abs((x - f.x) * f.nx + (z - f.z) * f.nz) < 1.5 and abs((x - f.x) * f.dx + (z - f.z) * f.dz) < f.L / 2 + 1 for x, z, *_ in ROOMS)
ROOMS = [q for l in json.loads(re.search(r'RP\.CORNERS = (\{.*\});?', open(ROOT + '/js/rooms/corners.js').read())[1]).values() for q in l]
# the flower district: under the florists' boards hung by hand (js/city/landmarks/chelsea-street.js, FLO; the same numbers are in js/city/shops.js, FLOWERS) every shop is a florist
FLOWERS = {-1: [(59.5, 135.1), (151.1, 166.2), (177.3, 207.6)], 1: [(45.3, 89), (112.9, 127.6), (143.5, 182.6), (184.8, 190.5)]}
def flowers(f): return f.name == 'w28st' and any(a < f.x < b for a, b in FLOWERS[-1 if f.z < 1354 else 1])
def typical(f): return ['florist'] if flowers(f) else (STREET.get(street(f)) or next((TYPICAL[a] for a in f.ar if a in TYPICAL), TYPICAL['*'])).split()
# the foot of a glass tower (a street floor of floors.py under more than 130 m): a wide lobby and a few large shops, no row of small ones. --towers deals them anew
TOWER = [((q[0] + q[2]) / 2, (q[1] + q[3]) / 2) for q in json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/floors.json')) if q[5] > 130]
def tower(f): return any(math.hypot(f.x - x, f.z - z) < 3 for x, z in TOWER)
def lay(f, i):
    ar = area(f, LAT[i], LON[i]); sd = h(round(f.x * 4), round(f.z * 4), 7); seed = int(sd * 1e9); f.ar = ar; typ = typical(f)
    if f.stoop or f.L < 2.6 or f.gh < 2.5 or id(f) in HID: return None
    yr = max([r[0] for r in f.reg] or [0]); rows = [r for r in f.reg if r[0] == yr]; nr = len(rows); vac = sum(r[1] for r in rows); foc = next((FOCUS[a] for a in ar if a in FOCUS), set()); dear = {'soho', 'nolita', 'fifth', 'mad'} & set(ar); row = 'curry' in ar and f.nz < -0.5; c = sorted([tuple(q[:1]) + ('boutique',) + tuple(q[2:]) if dear and q[1] in ('dollar', 'wholesale') or 'mad' in ar and q[1] == 'clothes' else tuple(q[:1]) + ('indian',) + tuple(q[2:]) if row and K[q[1]][0] in ('rest', 'chinese', 'fast', 'sushi') and h(round(q[2]), sd, 41) < 0.75 else q for q in f.cand], key=lambda q: -q[0] - (0.6 if q[1] in foc else 0)); got = []; up = []
    cloth = 'garment' in ar and f.name in CLOTH   # the blocks of fabric, buttons and showrooms
    trim = f.name in ('w37st', 'w38st', 'w39st') and 'mid' in ar and 300 < f.x < 560   # ribbon, beads and buttons between Fifth and Sixth
    if trim: typ = 'trims fabric trims deli trims sandwich'.split(); c = sorted([q[:1] + ('trims' if h(seed, j, 31) < 0.6 else 'fabric',) + q[2:] if q[1] in ('clothes', 'boutique', 'gallery', 'souvenir', 'furniture', 'shoes', 'wholesale') else q for j, q in enumerate(c)], key=lambda q: -q[0] - (0.5 if K[q[1]][0] == 'fabric' else 0))
    if cloth: typ = 'fabric trims wholesale fabric trims tailor deli fabric'.split(); c = [q[:1] + (['fabric', 'trims', 'wholesale', 'fabric'][int(h(seed, j, 31) * 4)],) + q[2:] if q[1] in ('clothes', 'boutique', 'gallery', 'souvenir', 'bookshop', 'books', 'furniture', 'shoes', 'sneakers') and h(seed, j, 30) < 0.75 else q for j, q in enumerate(c)]
    if flowers(f): typ = ['florist']; c = [q[:1] + ('florist',) + q[2:] for q in c]
    if 'ct' in ar: c = [q[:1] + ('chinese',) + q[2:] if q[1] == 'korean' else q for q in c]   # (Chinatown as people know it)
    for q in c:
        if any((q[3] and g[3] and (q[3] in g[3] or g[3] in q[3])) or (q[4] != 'r' and K[g[1]][0] == K[q[1]][0] and abs(g[2] - q[2]) < 6 and q[1] != 'jewelry') for g in got): continue
        if q[4] == 'u' or K[q[1]][3] == 2 or q[0] < 0.7: up.append(q); continue
        got.append(q)
    room = f.L - (1.55 if f.L < 11 and f.nf > 2 and f.L > 5.5 else 0)
    if not nr and not f.flag and not always(f, ar, LAT[i]) and not [q for q in got if q[0] > 1.05]: return None
    f.civ = civic(f) and not (id(f) in SCHOOL and len([q for q in got if q[0] > 1.05]) >= max(3, f.L / 20))   # (a university lets shops along an avenue: three places that are known for certain say so)
    if f.civ: stat['churches, schools, firehouses, police: no shops'] += 1; nc = max(1, round(f.L / CELL)); return ([('none', nc, None)] if nc < 3 else [('none', nc // 2, None), ('lobby' if nc > 5 else 'door', 2 if nc > 5 else 1, None), ('none', nc - nc // 2 - (2 if nc > 5 else 1), None)]), [], seed
    if f.L > 25 and not nr and not got and not up and 'tsq' not in ar:   # a long front where no list knows a single shop is a school, an office or a housing block: its doors and plain wall
        nc = max(2, round(f.L / CELL)); d = min(nc - 1, 3 if f.L < 45 else 4); l = (nc - d) // 2; stat['long fronts without shops'] += 1
        return [q for q in (('none', l, None), ('lobby', d, None), ('none', nc - d - l, None)) if q[1]], [], seed
    most = max(1, int(room / 3.0)); n = nr if nr else min(len(got), max(1, round(f.L / 6.5))) or 1
    if nr and len(got) > n: n = min(len(got), n + 1 if f.L / (n + 1) > 4.5 else n)   # (the register misses some)
    if f.name == 'stmarkspl':   # (from Third to Second Avenue every old house has a shop half a flight up and another half a flight down: side by side here. Past Second they are homes)
        if f.L < 25 and not nr and not got: return [('door', 1, None), ('none', max(1, round(f.L / CELL) - 1), None)], [], seed
        while n < len(got) and got[n][0] > 1.05 and f.L / (n + 1) > 3.4: n += 1
    while n < len(got) and (got[n][4] == 'r' and f.L / (n + 1) > 4.4 or got[n][0] > 1.2 and f.L / (n + 1) > 5.4): n += 1   # (nor does it stop a place that is known for certain, where the house is wide enough: an avenue's shops are 4 to 6 m wide)
    if {'ct', 'can', 'j47', 'curryhill', 'whole'} & set(ar): n = max(n, min(int(room / 5.0), len(got)))
    if street(f) in BIG and always(f, ar, LAT[i]) and not f.flag: n = max(n, round(room / 8))   # (the big crosstown streets: more shops than the lists of restaurants know of)
    n = min(n, most)
    if tower(f): n = max(1, min(n, round(f.L / 11))); typ = 'bank clothes pharmacy coffee sandwich cosmetics coffee'.split(); got = [q for q in got if K[q[1]][0] not in ('barber', 'nails', 'tailor', 'laundry', 'hardware', 'cleaner', 'phone', 'smoke', 'dollar')]
    live = got[:n]
    # what is missing: empty shops as the register has them, then upstairs trades that may well be downstairs, then what is usual here
    e = 0
    while len(live) < n:
        q = h(seed, len(live), 3)
        if e < vac and not ('cars' in ar and q < 0.7): live.append((0, 'empty', q * f.L, '', 'e', 0)); e += 1; stat['empty'] += 1; continue
        if up and q < 0.6: live.append(up.pop(0)); continue
        live.append((0, typ[int(h(seed, len(live), 5) * len(typ))], q * f.L, '', 't', 0)); stat['usual for the street'] += 1
    live.sort(key=lambda q: q[2]); nc = max(1, round(f.L / CELL)); free = nc; door = 0
    if f.nf > 2 and nc >= 4 and f.L < 13: door = 1
    elif f.nf > 4 and f.L >= 13: door = 2 if f.L < 22 else 3 if f.L < 45 else 4
    if 'j47' in ar and f.L < 13: door = 0
    want = [min(WIDE.get(K[q[1]][0], 6.5), THIN.get(K[q[1]][0], 99)) if not f.L < 11 else 5 for q in live]; room = nc - door; k = room * CELL / sum(want); w = [max(2, x * min(k, 2 if tower(f) else 1.25) / CELL) for x in want]; w = [int(x) for x in w]; left = room - sum(w)
    while left < 0:
        i2 = w.index(max(w)); w[i2] -= 1; left += 1
        if max(w) <= 1: break
    if left < 0: w = w[:nc - door]; live = live[:len(w)]; left = nc - door - sum(w)
    if k < 1.3 or f.L < 14:   # share what is left
        for j in range(left): w[int(h(seed, j, 9) * len(w))] += 1
        left = 0
    if left > 3 and (f.flag or always(f, ar, LAT[i])) and BUSY & set(ar):   # a shopping street has no blank walls: wider shops, then more of what is usual
        for j in range(len(w)):
            g = min(left, int(w[j] * 0.7)); w[j] += g; left -= g
        while left > 2:
            g = min(left, 3 + int(h(seed, left, 21) * 2)); w.append(g); left -= g; live.append((0, typ[int(h(seed, left, 5) * len(typ))], 0, '', 't', 0)); stat['usual for the street'] += 1
        for j in range(left): w[j % len(w)] += 1
        left = 0
    # order: shops, the way up to the flats (at one end of a small house, in the middle of a big one), plain wall between
    out = []; items = [(q[1], x, q) for q, x in zip(live, w)]
    at = 0 if door and h(seed, 11) < 0.5 else len(items)
    if door > 1: at = (len(items) + 1) // 2
    gap = left // max(1, len(items)) if left else 0
    for j, (kk, x, q) in enumerate(items):
        if door and j == at: out.append(('door' if door == 1 else 'lobby', door, None))
        out.append((kk, x, q))
        if gap: out.append(('none', gap, None)); left -= gap
    if door and at >= len(items): out.append(('door' if door == 1 else 'lobby', door, None))
    if left > 0: out.append(('none', left, None))
    if flowers(f): out = [q if q[0] in ('door', 'lobby', 'none') else ('florist',) + q[1:] for q in out]
    ups = [q[1] for q in up if K[q[1]][3] or q[4] == 'u'][:4]
    return out, ups, seed
SQ = [((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, math.hypot(q[2] - q[0], q[3] - q[1])) for q in json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/square.json'))]
def square(f): return any(math.hypot(f.x - x, f.z - z) + abs(f.L - L) * .5 < 2.4 for x, z, L in SQ)   # (as S.near of shopfront.js finds it)
def grand(f, q, i):
    """Times Square's street floors (square.py) are 5 to 9 m high, so their shops are few and wide: who is known to be there, the offices' doors, and no more invented ones than one in 13 m"""
    l = [list(r) for r in q[0]]; nc = sum(r[1] for r in l); way = [r for r in l if r[0] in ('lobby', 'garage', 'hotel', 'theatre') and (r[0] == 'lobby' or r[2])][:3]
    shop = [r for r in l if r not in way and r[2] and r[2][4] in 'rou' and r[0] not in ('none', 'door', 'empty')]; k = nc * CELL - sum(r[1] for r in way) * CELL
    fill = [r for r in l if r not in way and r not in shop and r[0] not in ('door', 'none')]; most = max(1, int(k / 5.5)); shop = sorted(shop, key=lambda r: -r[2][0])[:most]; need = max(0, round(k / 13) - len(shop))
    for j, r in enumerate(fill[:need]): r[0] = GRAND[int(h(q[2], j, 41) * len(GRAND))]; r[2] = (0, r[0], 0, '', 't', 0)
    keep = [r for r in l if any(r is s for s in way + shop + fill[:need])]
    if not keep: return q
    grow = [r for r in keep if not (r[0] == 'lobby' or r[0] == 'garage')] or keep; left = nc - sum(r[1] for r in keep)
    while left > 0: r = min(grow, key=lambda r: r[1] / min(WIDE.get(K[r[0]][0], 8), 14)); r[1] += 1; left -= 1
    return [tuple(r) for r in keep], q[1], q[2]
GRAND = 'souvenir clothes candy sneakers burger coffee cosmetics toys menswear electronics pharmacy bakery bank souvenir american'.split()
def before(n):
    """the shops that are in the game now (assets/city/shops.bin), so that they keep their names and trades when the tiles are made again: {30 m square: [front, …]}, a front
    being [x, z, length, [(look, cells, sign), …] from its left end, trades upstairs, taken, (tile, its place in the tile)]. --again=w38st:300:560,14st deals those streets anew (from x to x). Empty with --new, or when the looks or the sheet of signs have changed (a few signs renamed in their own places are no change)."""
    p = ROOT + '/assets/city/shops.bin'; G = collections.defaultdict(list)
    if '--new' in sys.argv or not os.path.exists(p): return G
    b = gzip.open(p).read(); m = struct.unpack_from('<I', b, 0)[0]; J = json.loads(b[4:4 + m]); o = 4 + m; o += -o & 3; t = struct.unpack_from('<I', b, o)[0]; o += 4
    if J['looks'] != json.loads(json.dumps(LOOKS)) or len(J['signs']) != len(SF) or sum(q[0] != r['words'] for q, r in zip(J['signs'], SF)) > 9 or J['kinds'] != list(K): print('other looks, signs or kinds than in the game now: every shop is dealt anew'); return G
    for _ in range(t):
        tx, tz, k = struct.unpack_from('<bbH', b, o); o += 4
        for slot in range(k):
            x, z, L, _a, _b, c, u = struct.unpack_from('<hhHBBBB', b, o); o += 10; rec = [struct.unpack_from('<BBH', b, o + 4 * j) for j in range(c)]; o += 4 * c; up = [J['kinds'][q] for q in b[o:o + u]]; o += u
            x, z = tx * 256 + 128 + x / 8, tz * 256 + 128 + z / 8; G[int(x // 30), int(z // 30)].append([x, z, L / 8, rec, up, False, (tx, tz, slot)])
    return G
def round_about(G, x, z, r=1): return [q for i in range(-r, r + 1) for j in range(-r, r + 1) for q in G.get((int(x // 30) + i, int(z // 30) + j), ())]
def main():
    total = 0; order = sorted(range(len(FR)), key=lambda i: h(i, 77)); res = {}
    OF = [{look(K[k][0]) for k in s['kinds'] if k in K} for s in SF]; WAS = before(0); lays = {i: grand(FR[i], q, i) if square(FR[i]) else q for i in order for q in [lay(FR[i], i)] if q}; pairs = []; kept = 0; names = 0; SLOT = {}
    AGAIN = [(a + '::').split(':')[:3] for s in sys.argv if s.startswith('--again=') for a in s[8:].split(',')]; AGAIN = [(a, float(b or -1e9), float(c or 1e9)) for a, b, c in AGAIN]
    PACK = {k: re.findall(r"'(\w+)'", l) for k, l in re.findall(r"(\w+): \[\[([^\]]*)\]", re.search(r'const PACKS = \{(.*?)\};', open(ROOT + '/tools/rooms/sites.js').read(), re.S)[1])}; PACK = {k: [q for q in l if q in LOOKS] for k, l in PACK.items()}; assert all(PACK.values()), PACK   # which shops an inside may stand for: the rooms' own list
    CORN = [q + [PACK[k]] for k, l in json.loads(re.search(r'RP\.CORNERS = (\{.*\});?', open(ROOT + '/js/rooms/corners.js').read())[1]).items() for q in l]   # the shops you can walk into stand where these were dealt: they stay
    def corner(f): return any(abs((x - f.x) * f.nx + (z - f.z) * f.nz) < 1.5 and abs((x - f.x) * f.dx + (z - f.z) * f.dz) < f.L / 2 + 1 for x, z, *_ in CORN)
    for i in lays:   # a front that stands where one stood (the tiles may be made again half a metre further on) keeps everything
        for o in round_about(WAS, FR[i].x, FR[i].z):
            d = math.hypot(o[0] - FR[i].x, o[1] - FR[i].z) + abs(o[2] - FR[i].L)
            if d < 1.6 and not getattr(FR[i], 'civ', False) and not ('--towers' in sys.argv and tower(FR[i])) and (not any(FR[i].name == a and b < FR[i].x < c for a, b, c in AGAIN) or corner(FR[i])) and (not square(FR[i]) or [r[1] for r in o[3]] == [r[1] for r in lays[i][0]][::-1]): pairs.append((d, i, o))   # (Times Square's follow `grand`)
    for d, i, o in sorted(pairs, key=lambda q: q[:2]):
        if o[5] or i in res: continue
        f = FR[i]; o[5] = True; SLOT[i] = o[6]; res[i] = (o[3], o[4]); kept += 1; u = 0; n = sum(r[1] for r in o[3])
        for j, (lk, w, sg) in enumerate(o[3]):
            t = f.L * (1 - (u + w / 2) / n); u += w
            for x, z, _, ok in CORN:   # it has an inside (js/rooms/corner.js): then its front is of that trade
                if abs((x - f.x) * f.nx + (z - f.z) * f.nz) < 1.5 and abs((x - f.x0) * f.dx + (z - f.z0) * f.dz - t) < f.L * w / n / 2 + 0.1 and LOOKS[lk] not in ok + ['none', 'door'] and w < 12: lk = LOOKS.index(ok[0]); sg = next(m + 1 for m, q in enumerate(OF) if lk not in q); stat['of the trade of its inside'] += 1
            if sg and lk not in OF[sg - 1]:   # a name that belongs to another trade (the list of names has changed): a right one
                k2 = [k for k in lays[i][0] if k[0] in K and look(K[k[0]][0]) == lk][:1]; k2 = k2[0][0] if k2 else [k for k in K if look(K[k][0]) == lk and BYKIND[k]][0]; sg = sign(k2, f.ar, f.x0 + f.dx * t, f.z0 + f.dz * t, h(i, j)) + 1; o[3][j] = (lk, w, sg); NEAR[sg - 1].pop(); stat['another trade\'s name, mended'] += 1
            if sg: NEAR[sg - 1].append((f.x0 + f.dx * t, f.z0 + f.dz * t)); total += 1
    def was(f, t, lk):   # the name of the shop of this look that was here, on a front that has been cut or moved
        x, z = f.x0 + f.dx * t, f.z0 + f.dz * t; best = (4.0, 0)
        for o in round_about(WAS, x, z, 2):
            a, c = o[0] - x, o[1] - z
            if o[5] or abs(a * f.nx + c * f.nz) > 3: continue
            u = 0; n = sum(r[1] for r in o[3]) or 1
            for r in o[3]:
                at = a * f.dx + c * f.dz + o[2] * (.5 - (u + r[1] / 2) / n); u += r[1]
                if r[2] and r[0] == lk and lk in OF[r[2] - 1] and abs(at) < best[0]: best = (abs(at), r[2])
        return best[1]
    for i in order:
        if i not in lays or i in res: continue
        f = FR[i]; q = lays[i]
        rec = []; u = 0
        for kk, w, src in q[0]:
            sg = 0
            if kk in ('none', 'door', 'lobby'): lk = look(kk)
            else: t = (u + w / 2) * CELL; sg = sign(kk, f.ar, f.x0 + f.dx * t, f.z0 + f.dz * t, q[2] + u) + 1; lk = look(K[kk][0]); kinds[kk] += 1; total += 1
            if sg and rec and rec[-1][2] == sg and rec[-1][1] + w < 250: rec[-1] = (lk, rec[-1][1] + w, sg); u += w; NEAR[sg - 1].pop(); total -= 1; continue   # twice in a row is one wide shop
            if sg and kk not in ('empty',) and close(kk, sg - 1, f.x0 + f.dx * t, f.z0 + f.dz * t):   # the same name down the block: something else that is usual here
                typ = typical(f); x, z = f.x0 + f.dx * t, f.z0 + f.dz * t; NEAR[sg - 1].pop()
                for n in range(6):
                    k2 = typ[int(h(q[2], u, 31 + n) * len(typ))]; s2 = sign(k2, f.ar, x, z, q[2] + u + n)
                    if not close(k2, s2, x, z): sg = s2 + 1; lk = look(K[k2][0]); stat['another trade, the name was next door'] += 1; break
                    NEAR[s2].pop()
                else: NEAR[sg - 1].append((x, z))
            old = sg and was(f, t, lk)
            if old and old != sg: NEAR[sg - 1].pop(); sg = old; NEAR[sg - 1].append((f.x0 + f.dx * t, f.z0 + f.dz * t)); names += 1
            u += w
            while w > 250: rec.append((lk, 250, sg)); w -= 250
            rec.append((lk, w, sg))
        # signs that stand out or hang upstairs: the tall ones of the trades here, and trades one flight up
        res[i] = (rec[::-1], q[1])   # (here everything is measured from x0, which is a front's RIGHT end as you stand before it; the game lays the shops out from the left)
    # a garage needs a way in that a car fits through: it takes the room from the widest shop beside it, or goes; and a house of 5 m with nothing but a garage door is a house again
    GAR = look('garage')
    for i, (rec, up) in res.items():
        f = FR[i]; n = sum(r[1] for r in rec)
        if square(f) or not any(r[0] == GAR for r in rec): continue
        l = [list(r) for r in rec]; w = f.L / n; need = math.ceil(2.9 / w)
        if len(l) == 1:
            if f.L < 5.2: res[i] = ([(look('none'), n, 0)], up); stat['house fronts that were only a garage door'] += 1
            continue
        for j in range(len(l) - 1, -1, -1):
            if l[j][0] != GAR or l[j][1] >= need or len(l) < 2: continue
            b = max((m for m in (j - 1, j + 1) if 0 <= m < len(l)), key=lambda m: l[m][1]); more = need - l[j][1]
            if l[b][1] - more >= 3: l[b][1] -= more; l[j][1] = need; stat['garages made wide enough'] += 1
            elif l[b][1] + l[j][1] <= 250: l[b][1] += l[j][1]; del l[j]; stat['garages too narrow, gone'] += 1
        res[i] = ([tuple(r) for r in l], up)
    # the game throws its dice (colours, awnings, gates) by a front's place in its tile: who was there keeps it, the new ones fill the holes, then the last ones do
    T = collections.defaultdict(list)
    for i in sorted(res): T[FR[i].tx, FR[i].tz].append(i)
    for k, l in T.items():
        row = {SLOT[i][2]: i for i in l if i in SLOT and SLOT[i][:2] == k}; new = [i for i in l if i not in row.values()]
        for j in range(len(l)):
            if j not in row: row[j] = new.pop(0) if new else row.pop(max(row))
        OUT[k] = [(FR[row[j]],) + res[row[j]] for j in range(len(l))]
    J = dict(looks=LOOKS, areas=AREAS, cell=CELL, signs=[[s['words'], s['style'], s['col'], s['w'], 1 if s['small'] else 0, s.get('sq', -1)] for s in SF], tall=[[s['kinds'], s['areas'], s['style'], s['col'], s['w']] for s in ST], kinds=list(K), ups={k: [i for i in BYKIND[k] if '*' in SF[i]['areas']] for k in K if K[k][3]}, own={a: {k: l for k in K if K[k][3] for l in [[i for i in BYKIND[k] if a in SF[i]['areas']]] if l} for a in ('kt', 'ct', 'li', 'stm', 'curry', 'j47')})
    J['trade'] = {k: l for k in LOOKS for l in [[i for i, s in enumerate(SF) if 0 < s['w'] < 420 and any(q in K and look(K[q][0]) == LOOKS.index(k) for q in s['kinds']) and ('*' in s['areas'] or DEAR & set(s['areas']))][:24]] if l}   # names for the shops behind hand-made windows (shops.js, OWN)
    J['bays'] = [q[:14] for q in json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/bays.json'))] if os.path.exists(os.path.dirname(os.path.abspath(__file__)) + '/bays.json') else []   # (bays.py: windows between the piers of hand-made buildings; shops.js, OWN)
    J['bays'] += [q[:14] for q in json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/panes.json'))] if os.path.exists(os.path.dirname(os.path.abspath(__file__)) + '/panes.json') else []   # (panes.py: the windows of hand-made buildings that were still black, by the buildings' own files)
    J['floors'] = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/floors.json'))   # (floors.py: hand-made buildings that get a street floor)
    J['floors'] += json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/square.json'))   # (square.py: Times Square's)
    b = bytearray(); head = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); b += struct.pack('<I', len(head)) + head; b += b'\0' * (-len(b) % 4); keys = list(K)
    b += struct.pack('<I', len(OUT)); nf = 0
    # a tile: i8 x, i8 z, u16 fronts; a front: i16 x2 the middle (1/8 m from the tile's), u16 length (1/8 m), u8 x2 its areas, u8 shops, u8 trades upstairs; a shop: u8 look, u8 cells, u16 sign (0 none)
    for (tx, tz), l in sorted(OUT.items()):
        b += struct.pack('<bbH', tx, tz, len(l))
        for f, rec, ups in l:
            a = [AREAS.index(q) + 1 for q in f.ar if q in AREAS][:2] + [0, 0]; b += struct.pack('<hhHBBBB', round((f.x - tx * 256 - 128) * 8), round((f.z - tz * 256 - 128) * 8), round(f.L * 8), a[0], a[1], len(rec), len(ups)); nf += 1
            for r in rec: b += struct.pack('<BBH', *r)
            for u in ups: b += struct.pack('<B', keys.index(u))
    p = ROOT + '/assets/city/shops.bin'; open(p, 'wb').write(gzip.compress(bytes(b), 9, mtime=0))
    print(kept, 'fronts as they were,', len(res) - kept, 'dealt anew, where', names, 'shops got their old name back')
    print(total, 'shops on', nf, 'fronts;', len(b) // 1024, 'KB,', os.path.getsize(p) // 1024, 'KB packed'); print(dict(used), dict(lost), dict(stat)); print('flagged fronts that got none:', sum(1 for i, f in enumerate(FR) if f.flag and i not in res), 'of', sum(f.flag for f in FR)); print(kinds.most_common(140)); print('signs never used:', [SF[i]['words'] for i in range(len(SF)) if not NEAR[i]][:40]); print('most used:', sorted(((len(NEAR[i]), SF[i]['words']) for i in range(len(SF))), reverse=True)[:12])
    if len([a for a in sys.argv if a[:2] != '--']) > 2:
        for i in sorted(res, key=lambda i: FR[i].x + FR[i].z):
            f = FR[i]
            if sys.argv[2] in f.name and inside(LAT[i], LON[i], [(40.76, -74.03), (40.76, -73.93), (40.70, -73.93), (40.70, -74.03)]): print(f.raw, round(f.x), round(f.z), f.L, f.ar, [(LOOKS[r[0]], r[1], SF[r[2] - 1]['words'] if r[2] else '') for r in res[i][0]], res[i][1])
if __name__ == '__main__': main()
