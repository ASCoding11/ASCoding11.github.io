"""The tenements of the Lower East Side, Chinatown, Little Italy and Nolita, house by house -> js/city/landmarks/lowereastdata.js (drawn by lowereast.js).

    python3 -B tools/landmarks/lowereast.py <folder>

What it reads from <folder> (how each was got stands in credits/lowereast.md):
  foot.json   the City's building footprints of blocks 110 to 529 (NYC Open Data 5zhs-2jue: the_geom, bin, mappluto_bbl)
  pluto.json  the City's lots there (64uk-42ks: address, year, floors, flats, kind of building)
  ct.json     {"block lot": the line on that house in the National Register's nomination of the Chinatown and Little Italy district, 2010}
  bow.json    the same for the Bowery (2013)
  cuts.json   what stands in the game by hand already (tests/cuts.js)
The outlines, heights and (where nobody wrote it down) the colours are those of our tiles. What the nominations say of a front (storeys, windows across, brick, heads,
cornice there or gone, names and years in it) goes in as it stands there; for the houses they don't cover it is worked out from the year, the width and
the floors: which family of tenement a house of that kind belongs to. The words of the nominations are not in the game, only what they say.
"""
import collections, hashlib, json, math, os, re, sys
import numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '..', '..', ''); sys.path.insert(0, H); from tile import bld
S = sys.argv[1].rstrip('/') + '/'; J = lambda f: json.load(open(S + f))
CX = [836.21795, 738.47431, -538.74791, -0.02339, -0.11085, -0.00038]; CZ = [539.17812, -409.71512, -971.04418, -0.04215, 0.0615, -0.00069]
poly = lambda c, u, v: c[0] + c[1] * u + c[2] * v + c[3] * u * u + c[4] * u * v + c[5] * v * v
world = lambda lo, la: (poly(CX, (lo + 73.98) * 100, (la - 40.75) * 100), poly(CZ, (lo + 73.98) * 100, (la - 40.75) * 100))
WEST = os.environ.get('PART') == 'west'      # the second area: West 14th to West 23rd Street, Seventh Avenue to the river (its own folder of the same files: blocks 685 to 773)
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big')

# ---- the lots
LOT = {}
for p in J('pluto.json'):
    if WEST and 'address' in p: p['address'] = re.sub(r'(\d)(ST|ND|RD|TH)\b', r'\1', p['address'])
    LOT['%s %s' % (p['block'], p['lot'])] = p
TXT = {}
for k, v in J('ct.json').items():
    b, l = k.split(' ', 1)
    for q in re.split(r'\s*[,&]\s*', l): TXT[b + ' ' + q] = v
for k, v in J('bow.json').items(): TXT.setdefault(k, v)
FG, FB = [], []
for f in J('foot.json'):
    if 'the_geom' not in f: continue
    for p in f['the_geom']['coordinates']:
        g = sg.Polygon([world(*c) for c in p[0]]).buffer(0)
        if g.area > 12: FG.append(g); FB.append('%d %d' % (int(f['mappluto_bbl'][1:6]), int(f['mappluto_bbl'][6:10])))
FT = shapely.STRtree(FG)

# ---- the streets
R = json.load(open(G + 'assets/city/roads.json')); N = np.array(R['N']).reshape(-1, 4) / 10
AREA = sg.Polygon([(1075, 3480), (1480, 3520), (2700, 3640), (2700, 5000), (1900, 5250), (1330, 5130), (1180, 4960), (1130, 4700), (1090, 4300), (1010, 4040)])
if WEST: AREA = sg.box(-1260, 1764, -8, 2452)
OUT = ('lowereastwest.js', 'lowereastwestnew.js') if WEST else ('lowereastdata.js', 'lowereastnewdata.js')
rd = lambda a: re.sub(r'^[\d\-/]+[A-Z]? ' if WEST else r'^[\d\- /]+', '', a)      # the street of an address
key = lambda s: re.sub(r'^(west|east|w|e|north|south) (?=[a-z])', '', re.sub(r'\b(street|st|avenue|av|place|pl|square|sq)\b\.?', '', s.lower())).split(',')[0].strip()
L, LK = [], []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if not (-1400 < a[0] < 100 and 1700 < a[1] < 2520 if WEST else 900 < a[0] < 2900 and 3300 < a[1] < 5500) or q[3] not in (0, 4) or q[15] >= 0: continue
    L.append(sg.LineString([a[:2], *(a[:2] + np.cumsum(np.array(q[18]).reshape(-1, 2) / 10, axis=0) if q[18] else []), b[:2]])); LK.append(key(R['names'][q[2]]))
if not WEST: L.append(sg.LineString([(1399.8, 4699), (1405.5, 4722), (1413.5, 4737), (1426, 4737), (1440, 4738.3), (1452, 4745), (1463, 4749)])); WEST or LK.append('doyers')      # paved over: no road any more, but its houses still look at it
RT = shapely.STRtree(L)
OVER = [(-736.5, 2369.5)]      # no houses but footbridges over a street (this one is part of Chelsea Market, chelsea-west.js)
B = [q for q in (bld(-630, 2110, 800) if WEST else bld(1850, 4400, 1250)) if AREA.contains(sg.Point(q[1])) and not any(np.hypot(q[1][0] - x, q[1][1] - z) < 2 for x, z in OVER)]
U = [shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) if q[4] else sg.Polygon() for q in B]; T = shapely.STRtree(U)
big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
def street(m, n, w):
    for d in range(3, 28, 2):
        p = sg.Point(m + n * d)
        if d < 16 and any(U[i].contains(p) for i in T.query(p)): return None
        c = [i for i in RT.query(p.buffer(2.2)) if L[i].distance(p) < 2.2]
        if c: return LK[min(c, key=lambda i: L[i].distance(p))]
def fronts(P, sk):
    F = []
    for j in range(len(P)):
        a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
        if l < 3: continue
        s = street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l, l)
        if s is not None: F.append((s != sk, j, l, s))
    F.sort(key=lambda f: (f[0], -f[2])); return F
ring = lambda p: np.array(sg.polygon.orient(p, 1).exterior.coords)[:-1]
CUT = [c for c in J('cuts.json') if not c[3].startswith('le') and AREA.contains(sg.Point(c[0], c[1]))]
# houses of the Villages' older rows down here whose roofs are far from the laser scan, further than the City's own model: ours take their place (lowereast.js, TAKE)
ROOFS = json.load(open(G + 'tools/photos/heights.json'))
TAKE = [(o['x'], o['z']) for o in ROOFS if re.match(r'rows\d', o['id'] or '') and o['share'] > .3 and o['share'] > o['city'] + .1 and not WEST and o['z'] > 3440 and AREA.contains(sg.Point(o['x'], o['z']))]
if os.path.exists(S + 'take.json'): TAKE = [tuple(v) for v in J('take.json')]
json.dump(TAKE, open(S + 'take.json', 'w')); taken = lambda c: any(math.hypot(c[0] - x, c[1] - z) < 1.2 for x, z in TAKE); CUT = [c for c in CUT if not (re.match(r'rows\d', c[3]) and taken(c))]
BYHAND = {'764 22', '764 23', '772 66', '718 7502'} if WEST else {'412 70'}      # lots of lowereastwesthand.js and lowereastsite.js
own = lambda c: any(math.hypot(q[0] - c[0], q[1] - c[1]) < max(q[2], 1.0) for q in CUT)
FORMS = 'tenement,brownstone,cast iron,loft,prewar,limestone,deco,postwar,project,intl,punched,glass,condo,civic,church,industrial,school,theatre,taxpayer,ribbon,concrete,hotel,rowhouse,grid,esb,chrysler,wtc,new law,arched,stores,round arch,three-part,garment,daylight,stripe,slabs,bands,panels,firehouse,decks,deco brick,grand,new loft,bay fronts'.split(',')
MATS = re.findall(r"^    '([a-z]+):", open(G + 'js/city/walls.js').read(), re.M)
OLD = {'tenement', 'brownstone', 'cast iron', 'loft', 'prewar', 'limestone', 'industrial', 'taxpayer', 'rowhouse', 'new law', 'arched', 'stores', 'round arch', 'three-part', 'daylight', 'grand', 'deco brick'}
def shade(m):
    for k, c in (('paintwhite|whitebrick|terrawhite|stuccowhite|ironwhite', 'white'), ('paintgrey|grey|zinc|concrete', 'grey'), ('dark$|black', 'dark'), ('pink', 'pink'), ('paintblue', 'blue'), ('paintgreen', 'green'), ('paintyellow', 'yellow'), ('cream|limestone|beige|travertine|marble', 'cream'), ('orange|salmon', 'orange'), ('darkred|brownred|maroon', 'deep'), ('paintred', 'barn'), ('red', 'red'), ('brownstone|^brown|darkbrown', 'brown'), ('tan|lightbrown|ochre|sand', 'tan'), ('buff', 'buff')):
        if re.search(k, m): return c
    return None
WORD = {w: i for i, w in enumerate('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen'.split())}
num = lambda s: WORD.get(s.lower()) or (int(s) if s.isdigit() else None)
CHINESE = set()      # filled below: lots whose fronts were remade in the Chinese manner

def read(t):
    """what a nomination says of a house"""
    o = {}; u = re.sub(r'\s+', ' ', t); d = re.split(r'(?i)rear tenement built|(?:three|four|five)-story\s+rear', u)[0]; low = d.lower().replace('- ', '-')
    m = re.search(r'\b(one|two|three|four|five|six|seven|eight|nine)(?:-and-a-half)?[- ]stor', low); o['st'] = num(m[1]) if m else None
    m = re.search(r'\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[- ]bays?', low); o['n'] = num(m[1]) if m else None
    y = [int(v) for v in re.findall(r'\b(1[789]\d\d)\b', d)]; o['y'] = y[-1] if y else 1820 if re.search('early 19c|e19c', low) else 1855 if 'mid' in low and '19c' in low else 1870
    for k, c in (('glazed white|white glazed|glazed brick|white brick|white terra', 'white'), ('philadelphia', 'phil'), ('gr[ea]y brick', 'greybrick'), ('orange', 'orange'), ('buff|beige|light brick', 'buff'), ('yellow', 'ochre'), ('tan brick|tan ', 'tan'), ('brown brick|calabough', 'brown'), ('harvard', 'deep'), ('red brick', 'red'), ('stucco', 'stucco'), ('brownstone[- ](?:front|faced)', 'brownstone'), ('marble', 'lime'), ('limestone[- ](?:front|faced)', 'lime')):
        if re.search(k, low): o['c'] = c; break
    o['hd'] = 'ped' if re.search(r'pediment\w* (?:window )?(?:hood|lintel|and flat window)|pediment\w* (?:cast iron|metal)', low) else 'hood' if re.search(r'arch\w* (?:\w+ ){0,3}window hood|arched hood', low) else 'cap' if re.search('window hood|metal lintel|projecting (?:stone|brownstone)', low) else 'jack' if re.search('jack arch|splayed|keystone', low) else 'round' if re.search('round[- ]arch(?:ed)? window|arch(?:ed)? window|round arches', low) else 'seg' if 'segmental' in low else 'point' if 'pointed arch' in low else 'flat' if 'lintel' in low else None
    o['cn'] = 'gone' if re.search(r'(?:missing|no|without)\W+(?:\w+ )?cornice|cornice(?:s)?\W+(?:is |are )?(?:missing|removed|replaced)|replaces cornice', low) else None
    if re.search('stepped parapet', low): o['cn'] = 'step'
    elif re.search("peaked parapet|s parapet|shaped parapet|flemish gable", low): o['cn'] = 'peak'
    elif o['cn'] is None: o['cn'] = 'arch' if re.search(r'(?:round[- ]?arch\w*|arched) pediment', low) else 'ped' if re.search(r'pediment(?:ed)? (?:metal )?cornice|pediment in|cornice with pediment', low) else 'corb' if re.search(r'corbel\w* (?:brick ?\w* )?cornice|corbelled parapet', low) else 'deep' if re.search('overhanging|deep (?:metal )?cornice', low) else 'trip' if 'tripartite' in low else 'gone' if 'parapet' in low else 'brac' if 'bracket' in low else None
    m = re.search(r'“([A-Za-z .&’\']{3,24}?)[.,]?”', d); q = m and m[1].upper().strip()
    if q and not re.search('HARVARD|PHILADELPHIA|PAGODA|CALABOUGH|ROSENDALE|BRONZE|FLATS|UNFIT|JEWEL|VINCENT|TWIN|MONETA', q): o['nm'] = re.sub('[’]', "'", re.sub('^THE ', 'THE ', q))
    m = re.search(r'“(?:[A-Za-z ]* )?(1[89]\d\d)\.?”', d); 
    if m: o['yr'] = int(m[1])
    f = ''
    for k, c in (('belt course|band', 'b'), ('quoin', 'q'), ('plaque|cartouche|mask|figure|shield|floral|caryatid|medallion|rosette', 'p'), ('corbel', 'k'), ('rusticat', 'r'), ('terracotta|terra cotta', 't'), ('ornate wrought|elaborate cast iron fire|elaborate wrought|fancy', 'w'), ('full-? ?width', 'f'), ('mansard', 'm'), ('dormer|peaked roof', 'd'), ('raised basement|stoop', 's'), ('contrasting|checker|insets|diaper', 'x')):
        if re.search(k, low): f += c
    o['f'] = f; o['town'] = bool(re.search('townhouse|rowhouse|row house|residence', low)); o['loft'] = bool(re.search('factory|loft|warehouse|stable', low)); o['chin'] = bool(re.search('chinese[- ]style|pagoda|in the chinese|/chinese|chinese architect', low))
    o['new'] = bool(re.search(r'non-?contributing|not contrib|new construction|not contrtb', low)) and not re.search('lacking|integrity', low); o['sty'] = re.sub('.*(18|19)\\d\\d', '', d)[-60:].lower()
    return o

# Checked against the nominations that name the brick (Dec 2026): readings in general were right for 28 of 72 houses in these narrow streets, those in the sun and more
# than 60% likely for 7 of 10; so only those repaint a house, and never one whose nomination says what it is.
# ---- what was measured: the walls' colour in the aerial photos (tools/looks/seen.txt)
sys.path.insert(0, G + 'tools/looks'); import seen, numpy as np
SR = list(seen.rows()); ST = shapely.STRtree([sg.Point(r[1]) for r in SR])
TINT = dict(red='red', phil='red', barn='red', orange='red', deep='red', brown='brown', brownstone='brown', buff='tan', tan='tan', ochre='tan', yellow='tan', cream='pale', lime='pale', white='white', grey='grey', greybrick='grey', dark='dark')
GROUP = ('red', 'brown', 'tan', 'pale', 'white', 'grey', 'dark'); USUAL = dict(red=.5, brown=.1, tan=.17, pale=.07, white=.08, grey=.06, dark=.02)      # (how common each is among the houses the nominations describe, roughly)
def tint(g):
    """[colour group, how likely] of the wall as photographed, or None"""
    k = [i for i in ST.query(g) if g.contains(sg.Point(SR[i][1]))]
    if not k or not (SR[k[0]][2] or SR[k[0]][3]): return None
    l = seen.loglik(SR[k[0]][2], SR[k[0]][3]); v = {}
    for i, m in enumerate(seen.NAMES):
        if m in seen.KIND and seen.KIND[m] < 7: v.setdefault(GROUP[seen.KIND[m]], []).append(l[i])
    q = {a: math.exp(np.mean(sorted(b)[-3:]) - l.max()) * USUAL[a] for a, b in v.items()}; t = sum(q.values()); a = max(q, key=q.get); return a, q[a] / t, bool(SR[k[0]][2]), q
seenC = collections.Counter()
# houses the City's lots call a church: the owner's name says Buddhist (PLUTO, `ownername`). They are old houses with a hall on the street floor (LE.TEMPLES draws it)
TEMPLE = {'235 8', '271 55', '277 13', '279 62', '281 22', '282 78', '293 7', '293 17', '299 35', '310 38'}
CHURCH = {'206 1', '470 13', '164 37', '292 8', '344 60'}      # real ones: Baxter, Broome, Mott, Forsyth and Pitt Street (lowereastchurch.js has four of them)

# ---- the tiers of every building as the laser scan of 2017 measured them: [height, outline]; so a house steps down to its wings and courts at the back
TIER = [[(float(y), sg.Polygon(p).buffer(0)) for y, p in q[4] if len(p) > 2] for q in B]; TA = [(y, g) for t in TIER for y, g in t if g.area > .5]; TT = shapely.STRtree([g for y, g in TA])
def at(pt): return max((TA[i][0] for i in TT.query(pt) if TA[i][1].contains(pt)), default=0.)     # how high it is there
def pieces(g, least=12.):     # what is wide enough to build, without slivers
    g = g.buffer(.3, join_style=2).buffer(-.9, join_style=2).buffer(.6, join_style=2); return [p for p in getattr(g, 'geoms', [g]) if p.area >= least]
def plain(p, most=16):
    for d in (.35, .7, 1.2):
        a = ring(sg.Polygon(p.exterior).simplify(d))
        if len(a) <= most: return a
    return ring(p.minimum_rotated_rectangle)
def steps(tier, whole, a, b):
    """[height at the street, the outline that has it, [[from, to, outline] ...] of the rest], or None: it is as high all over"""
    e = b - a; l = float(np.hypot(*e)); n = np.array([-e[1], e[0]]) / l; m = (a + b) / 2
    if not whole.buffer(.3).contains(sg.Point(m + n * .8)): n = -n
    strip = sg.Polygon([a + e / l * .3, b - e / l * .3, b - e / l * .3 + n * 5, a + e / l * .3 + n * 5]); near = [(g.intersection(strip).area, y) for y, g in tier]
    if sum(v for v, y in near) < 5: return None
    y0 = max(near, key=lambda q: sum(v for v, y in near if abs(y - q[1]) < 1.3))[1]; w = [(v, y) for v, y in near if abs(y - y0) < 1.3]; hf = sum(v * y for v, y in w) / sum(v for v, y in w)
    same = [g for y, g in tier if y > hf - 1.6]; M = pieces(shapely.union_all([g.buffer(.06) for g in same]), 18.)
    if not M: return None
    M = max(M, key=lambda g: g.intersection(strip).area); rest = []
    for lo, hi in [q for q in ((2.4, 5.5), (5.5, 9), (9, 13), (13, 17), (17, 21), (21, 26), (26, 34)) if q[0] < hf - 1.6] + [(hf + 1.6, hf + 4), (hf + 4, 60)]:
        t = [(y, g) for y, g in tier if lo <= y < hi and (y < hf - 1.6 or lo > hf)]
        if not t: continue
        U1 = shapely.union_all([g.buffer(.06) for y, g in t])
        for g in pieces(U1.intersection(M) if min(y for y, g in t) > hf else U1.difference(M)):
            q = [(y, k.intersection(g).area) for y, k in t]; y = sum(v * r for v, r in q) / max(.01, sum(r for v, r in q))
            if y > hf + 9 and g.area > 60: return None         # (a tower that stands back: not one of these houses)
            rest.append([hf if y > hf else 0, y, g])
    return hf, M, rest
HOUSE = []; WALLS = []; STOOP = J('stoops.json') if WEST and os.path.exists(S + 'stoops.json') else {}
SK = []      # what this leaves over goes to the second half, at the end: what is newer, larger or public
out = []; why = collections.Counter(); used = set()
for i, q in enumerate(B):
    if U[i].is_empty or U[i].area < 22: why['tiny'] += 1; SK.append((i, 'tiny')); continue
    if own(q[1]): why['made'] += 1; SK.append((i, 'made')); continue
    c = U[i].representative_point(); hit = [k for k in FT.query(U[i]) if FG[k].intersection(U[i]).area > .45 * U[i].area]
    lot = FB[max(hit, key=lambda k: FG[k].intersection(U[i]).area)] if hit else None; p = LOT.get(lot) or {}; I = q[5]; form = FORMS[int(I[0])]; mat = MATS[int(I[1]) - 8] if I[1] >= 8 else ''
    if lot in BYHAND: why['by hand'] += 1; continue
    f = read(TXT[lot]) if lot in TXT else None; hm = float(q[6][0]); year = int(p.get('yearbuilt') or 0)
    if f and f['new']: why['new, by the nomination'] += 1; SK.append((i, 'new, by the nomination')); continue
    # a tenement with a temple or a synagogue in it is a church to the City's list, and would be drawn as one tall blind window
    pray = lot in TEMPLE or form == 'church' and float(p.get('numfloors') or 0) >= 3 and U[i].area < 420 and hm > 12 and lot not in CHURCH
    if pray: form = 'tenement'
    if form not in OLD and not (f and form not in ('church', 'school', 'theatre', 'civic', 'firehouse')) or re.search('glass|metal|panel', mat): why['form ' + form] += 1; SK.append((i, 'form ' + form)); continue
    if not pray and not f and (year > 1945 or p.get('bldgclass', 'C')[0] in 'MWYPQEGU'): why['late or public'] += 1; SK.append((i, 'late or public')); continue
    addr = (p.get('address') or 'house %d' % c.x).title().replace(' Street', '').replace(' Avenue', ' Av'); sk = key(rd(p.get('address') or ''))
    full = big(U[i]); P = ring(full.simplify(.5)); F = fronts(P, sk)
    if (not F or F[0][0]) or len(P) > 24:
        r = full.minimum_rotated_rectangle
        if full.area > .8 * r.area: P2 = ring(r); F2 = fronts(P2, sk); P, F = (P2, F2) if F2 else (P, F)
    if not F: why['no front'] += 1; SK.append((i, 'no front')); continue
    if len(P) > 24: why['shape'] += 1; SK.append((i, 'shape')); continue
    more = []; k0 = steps(TIER[i], U[i], P[F[0][1]], P[(F[0][1] + 1) % len(P)])
    if k0:
        P1 = plain(k0[1], 20); m0 = (P[F[0][1]] + P[(F[0][1] + 1) % len(P)]) / 2; F1 = fronts(P1, sk); F1 = [v for v in F1 if v[3] == F[0][3]] and F1
        near = [v for v in F1 or [] if v[3] == F[0][3] and v[2] > F[0][2] * .7 and np.hypot(*((P1[v[1]] + P1[(v[1] + 1) % len(P1)]) / 2 - m0)) < 2.5]
        if near: hm, P, F, more = k0[0], P1, [near[0]] + [v for v in F1 if v is not near[0]], k0[2]; seenC['stepped'] += bool(more)
        else:       # its outline lost the front: a plain block behind the front, as deep as the part that has this height
            a0, b0 = P[F[0][1]], P[(F[0][1] + 1) % len(P)]; e0 = (b0 - a0) / max(.1, np.hypot(*(b0 - a0))); n0 = np.array([-e0[1], e0[0]]); n0 = n0 if U[i].buffer(.3).contains(sg.Point((a0 + b0) / 2 + n0 * .8)) else -n0
            best = max(((lambda R: (R.intersection(k0[1]).area * 2 - R.area - .5 * R.difference(U[i]).area, d, R))(sg.Polygon([a0, b0, b0 + n0 * d, a0 + n0 * d])) for d in np.arange(3, 45, 1.)), key=lambda q: q[0]); R = best[2]
            if best[0] > .45 * k0[1].area:
                P1 = ring(R); F1 = [v for v in fronts(P1, sk) or [] if v[3] == F[0][3]]; F1 = sorted(F1, key=lambda v: np.hypot(*((P1[v[1]] + P1[(v[1] + 1) % len(P1)]) / 2 - m0)))
                if F1 and np.hypot(*((P1[F1[0][1]] + P1[(F1[0][1] + 1) % len(P1)]) / 2 - m0)) < .5: hm, P, F, more = k0[0], P1, F1[:1] + [v for v in fronts(P1, sk) if v[1] != F1[0][1]], [[y0, y1, q] for y0, y1, g in k0[2] for q in pieces(g.intersection(R) if y0 else g.difference(R))]; seenC['squared off'] += 1
                else: hm = k0[0] if abs(k0[0] - hm) > 1.5 else hm; seenC['front lost'] += 1
            else: hm = k0[0] if abs(k0[0] - hm) > 1.5 else hm; seenC['front lost'] += 1
    if not 6.5 < hm < 34: why['height'] += 1; SK.append((i, 'height')); continue
    w = F[0][2]
    if w > 46 or w < 3.2: why['wide' if w > 46 else 'narrow'] += 1; SK.append((i, 'wide' if w > 46 else 'narrow')); continue
    h = hsh(addr + str(int(c.x))); D = lambda *a: a[(h >> 4) % len(a)]; g = 3.7; e = {}
    fl = int(f['st']) if f and f['st'] else int(I[6]) if 1 <= I[6] < 12 else int(float(p.get('numfloors') or 0)) or 5
    fhs = (hm - 1.0 - g) / max(1, fl - 1)
    if not 2.55 < fhs < 4.6: fl = max(1, round((hm - 1.0 - g) / 3.15) + 1)
    # (the storeys the laser scan counts, tools/photos/scan.py, were right for 6 in 10 of the houses whose nomination says how many; the City's lots for 9 in 10. So: the lots.)
    if not f:       # by its year, its floors and its width: which family it belongs to. (1900 and 1910 stand for 'we don't know' in the City's list)
        vague = year in (0, 1900, 1910, 1915, 1920); y = year if not vague and year > 1790 else 0
        if not y: y = 1905 if fl >= 6 and w > 10 else D(1885, 1890, 1895, 1899) if fl >= 6 else D(1869, 1875, 1882, 1888, 1873, 1893) if fl == 5 else D(1845, 1855, 1865) if fl == 4 else D(1832, 1845, 1925)
        f = dict(st=fl, n=None, y=y, hd=None, cn=None, f='', town=fl <= 4 and w < 8.4 and y < 1860, loft=form in ('loft', 'industrial', 'daylight', 'three-part', 'stores') and w > 7, chin=False, sty='')
    y = f['y']; loft = f['loft']; town = f['town'] and fl <= 4
    fam = 'town' if town else 'loft' if loft else 'pre' if y < 1880 else 'old' if y < 1901 else 'law' if y < 1917 else 'mod'
    n = f['n'] or max(2, round((w - .6) / (2.9 if loft else 2.45 if town else 1.85 if fam in ('pre', 'old') else 2.1)))
    n = min(max(n, 1), 24)
    if not .95 < (w - .6) / n < 5.2: n = max(1, round((w - .6) / 1.9))
    if town and w > 5.6: n = 3 if w < 8.4 else n
    if f['n'] and F[0][0] is False and w / n < 1.2: n = max(2, round((w - .6) / 1.7))
    cc = f.get('c'); cm = shade(mat)
    if cc == 'stucco': cc = D('grey', 'cream', 'white', 'pink', 'tan')
    if not cc: cc = cm if cm and not (cm in ('cream', 'grey') and fam in ('pre', 'old', 'town') and h % 3) else {'town': D('red', 'phil', 'orange', 'white', 'barn', 'red'), 'pre': D('red', 'phil', 'deep', 'red', 'orange', 'barn', 'white', 'cream', 'red'), 'old': D('red', 'orange', 'buff', 'deep', 'tan', 'phil', 'red', 'ochre'), 'law': D('buff', 'red', 'tan', 'white', 'deep', 'orange'), 'loft': D('red', 'deep', 'buff', 'grey'), 'mod': D('buff', 'tan', 'ochre', 'greybrick')}[fam]
    t = tint(U[i])
    if t and not f.get('c'):
        mine = TINT.get(cc, 'red'); seenC['colour seen'] += 1
        if t[0] != mine and t[2] and t[1] > .6: cc = {'red': D('red', 'phil', 'red', 'deep', 'orange'), 'brown': 'brown', 'tan': D('buff', 'tan', 'buff', 'ochre'), 'pale': D('cream', 'lime'), 'white': 'white', 'grey': 'grey', 'dark': 'brown'}[t[0]]; seenC['colour changed'] += 1; seenC[mine + ' -> ' + t[0]] += 1
    elif t: seenC['said and seen alike' if t[0] == TINT.get(cc) else 'said, seen otherwise'] += 1
    hd = f['hd'] or {'town': D('flat', 'flat', 'cap'), 'pre': D('cap', 'flat', 'ped', 'hood', 'flat', 'cap'), 'old': D('seg', 'round', 'flat', 'jack', 'band', 'cap'), 'law': D('jack', 'jack', 'flat', 'band', 'seg'), 'loft': D('flat', 'seg', 'band'), 'mod': D('none', 'flat', 'none')}[fam]
    cn = f['cn'] or {'town': D('simp', 'dent', 'simp'), 'pre': D('brac', 'brac', 'arch', 'gone', 'brac', 'simp', 'ped'), 'old': D('trip', 'ped', 'gone', 'trip', 'sun', 'brac', 'deep', 'arch'), 'law': D('deep', 'gone', 'trip', 'deep', 'gone', 'step'), 'loft': D('brac', 'simp', 'corb'), 'mod': D('step', 'peak', 'gone')}[fam]
    fx = f['f']
    if lot not in TXT:
        fx += {'town': D('', 'd', '', 'd'), 'pre': '', 'old': D('bp', 'b', 'pt', 'bq', 'r', 'k'), 'law': D('q', 'bq', 'x', 'pt', 'r', 'b'), 'loft': '', 'mod': D('x', '')}[fam]
    if town and 'd' in fx and (hm > 12.5 or w > 8.6): fx = fx.replace('d', '')
    if 'd' in fx and hm > 13: fx = fx.replace('d', '')
    if f['chin']: fx += 'c'
    if WEST and not loft and w < 9.6 and fl <= 6 and p.get('bldgclass', 'C')[0] in 'ABCSR':      # Chelsea's private houses: with their stoops, as the laser scan found them (lowereaststoops.py)
        a, b = P[F[0][1]], P[(F[0][1] + 1) % len(P)]; WALLS.append(['%s|%d' % (addr, c.x), *[round(float(v), 2) for v in (*b, *a)]]); q1 = STOOP.get(WALLS[-1][0]); real = 1800 < year < 1899
        bh = q1[0] if q1 else 0; shop = float(p.get('retailarea') or 0) > 0 and bh < .9
        if (town or bh >= .9 or real and year < 1888 and fl <= 5) and not (fl >= 5 and w > 8.7) and not (shop and fl > 4):
            t = ('fed' if year < 1833 else 'greek' if year < 1851 else 'ital' if year < 1872 else 'neo' if year < 1885 else 'queen') if real else 'ital' if bh > 2.05 or mat.startswith('brownstone') else D('greek', 'greek', 'ital') if hm < 14 else D('ital', 'neo', 'ital')
            c1 = cc if cc not in ('phil', 'barn', 'ochre', 'greybrick') else {'phil': 'red', 'barn': 'deep', 'ochre': 'tan', 'greybrick': 'grey'}[cc]; bh = 0 if shop else round(min(bh, 2.9), 2) if bh >= .5 else .3
            hc = {'fed': .4, 'greek': .75, 'ital': 1, 'neo': 1, 'queen': 1.1}[t]; n1 = 2 if w < 5.2 else 3 if w < 8.4 else 4; s1 = max(1, round((hm - hc - (3.7 if shop else bh)) / 3.15)) + (1 if shop else 0)
            side = (q1[1] > .5) if q1 and q1[0] >= .5 else hsh(F[0][3] + str(lot and lot.split()[0])) % 2; di = n1 // 2 if q1 and q1[0] >= .5 and .4 < q1[1] < .6 else n1 - 1 if side else 0
            sd = []
            for v in F[1:3]:
                if v[2] < 26: sd += [v[1], max(1, round((v[2] - .5) / 3))]
            HOUSE.append(dict(c=(c.x, c.y), s=F[0][3], blk=lot and lot.split()[0], w=n1 * s1, r=[addr, round(float(q[1][0]), 1), round(float(q[1][1]), 1), [round(float(v), 1) for a in P for v in a], round(hm, 1), c1, t, n1, s1, bh, di, int(shop) + (4 if s1 >= 5 and bh < .9 else 0) + (16 if t == 'greek' and h % 4 == 0 and not shop else 0), [F[0][1], *sd], round(q1[3], 1) if q1 and bh >= .5 and q1[3] >= 2.6 else 0]))
            seenC['private house, ' + ('stoop' if bh >= .9 else 'low step' if bh >= .5 else 'shop' if shop else 'no stoop seen' if q1 else 'not looked at')] += 1; continue
    if fl >= 3 and not (loft and h % 2) and not ('d' in fx): fx += 'e'          # fire stairs on the front
    nm = f.get('nm')
    trim = D('stone', 'cream', 'brown', 'stone', 'paint') if fam in ('pre', 'town') else D('terra', 'cream', 'stone', 'brown') if fam == 'old' else D('stone', 'cream', 'lime', 'terra')
    sides = [F[0][1]]
    for s in F[1:5]:
        if s[2] < 60: sides += [s[1], max(1, round((s[2] - .6) / 2.5))]
    rear = []
    for j in range(len(P)):
        if j in sides[::2] and j == sides[0] or j in sides[1::2]: continue
        a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
        if l < 3: continue
        v = np.array([(b - a)[1], -(b - a)[0]]) / l; pt = sg.Point((a + b) / 2 + v * 1.5)
        if at(pt) < hm - 6: rear.append(j)
    if more:      # wings and courts at the back, houses on the roof: [from, to, outline, sides one can see]
        e['b'] = []
        for y0, y1, g in sorted(more, key=lambda q: -q[2].area)[:5]:
            Q1 = plain(g, 12); see = []
            for j in range(len(Q1)):
                a, b = Q1[j], Q1[(j + 1) % len(Q1)]; l = float(np.hypot(*(b - a)))
                if l > 2.6 and at(sg.Point((a + b) / 2 + np.array([(b - a)[1], -(b - a)[0]]) / l * 1.5)) < y1 - 4: see.append(j)
            e['b'].append([round(float(y0), 1), round(float(y1), 1), [round(float(v), 1) for a in Q1 for v in a], see])
    if nm: e['nm'] = nm
    if f.get('yr'): e['yr'] = f['yr']
    out.append(dict(i=i, c=(c.x, c.y), s=F[0][3], blk=lot and lot.split()[0], w=n * fl, known=lot in TXT, r=[addr, round(float(q[1][0]), 1), round(float(q[1][1]), 1), [round(float(v), 1) for a in P for v in a], round(hm, 1), cc, fam, n, fl, 0, n // 2, 1, sides, hd, cn, fx, trim, y, rear, e]))
print(len(B), 'buildings,', len(out), 'houses,', sum(o['known'] for o in out), 'of them described in a nomination; left out:', dict(why))
GR = collections.defaultdict(list)
for o in out: GR[(int(o['r'][1] // 256), int(o['r'][2] // 256), o['s'], o['blk'])].append(o)
Q = []
for g in GR.values():
    v = np.array([o['c'] for o in g]); d = np.ptp(v, axis=0); g.sort(key=lambda o: o['c'][0 if d[0] > d[1] else 1]); cur = []; w = 0
    for o in g:
        if cur and (len(cur) == 7 or w + o['w'] > 165 or abs(o['c'][0] - cur[-1]['c'][0]) + abs(o['c'][1] - cur[-1]['c'][1]) > 40): Q.append(cur); cur = []; w = 0
        cur.append(o); w += o['w']
    if cur: Q.append(cur)
if WEST:
    json.dump(WALLS, open(S + 'walls.json', 'w')); GH = collections.defaultdict(list); QH = []
    for o in HOUSE: GH[(int(o['r'][1] // 256), int(o['r'][2] // 256), o['s'], o['blk'], int(o['c'][0] // 64), int(o['c'][1] // 64))].append(o)
    for g in GH.values():
        v = np.array([o['c'] for o in g]); d = np.ptp(v, axis=0); g.sort(key=lambda o: o['c'][0 if d[0] > d[1] else 1]); QH += [g[i:i + 6] for i in range(0, len(g), 6)]
    f = open(G + 'js/city/landmarks/lowereaststoopsdata.js', 'w'); f.write("/* Made by tools/landmarks/lowereast.py (PART=west) from the City's lots and 3D model; the stoops from the laser scan of 2017 (lowereaststoops.py). Don't edit. */\n(function () {\n  'use strict';\n  // [address, x, z of its cut, outline, height, wall, kind, windows, storeys, stoop, door, flags (1 shop, 4 fire stairs, 16 shutters), [front side, another side, its windows ..], how far out a deep stoop reaches]\n  RP.LowerEast.HOUSES = [\n" + ',\n'.join('    [' + ',\n    '.join(json.dumps(o['r'], separators=(',', ':')) for o in g) + ']' for g in QH) + '\n  ];\n})();\n'); f.close(); print(len(HOUSE), 'private houses in', len(QH), 'groups; walls to look at:', len(WALLS))
got = [[o['r'][1], o['r'][2]] for o in out if taken(o['r'][1:3])]; print('taken over from the older rows:', len(got), 'of', len(TAKE), [o['r'][0] for o in out if taken(o['r'][1:3])])
f = open(G + 'js/city/landmarks/' + OUT[0], 'w')
for o in out:   # 120 Eleventh Avenue: its corner turret stands over the sidewalk, and the outline reached on to the road (the lead's correction of c04e51cd)
    if o['r'][0] == '120 11 Av':
        for g in [o['r'][3]] + [b[2] for b in o['r'][19].get('b', [])]: g[::2] = [max(x, -1045.8) for x in g[::2]]
HEAD = '\n  RP.LowerEast.ROWS.push(\n' if WEST else '\n  RP.LowerEast = { ROWS: [\n'; TAIL = '\n  );\n})();\n' if WEST else '\n  ], TAKE: ' + json.dumps(got) + ' };      // TAKE: houses taken over from the older rows\n})();\n'
f.write("/* Made by tools/landmarks/lowereast.py from the City's lots and 3D model and the National Register's nominations. Don't edit: hand corrections stand in lowereast.js (LE.FIX). */\n(function () {\n  'use strict';\n  // [address, x, z of its cut, outline, height, wall, family, windows, storeys, 0, 0, 1, [front side, another side, its windows ..], window heads, cornice, extras, trim, year, sides on the yard, { nm: name in the cornice, yr: year in it }]" + HEAD + ',\n'.join('    [' + ',\n    '.join(json.dumps(o['r'], separators=(',', ':')) for o in g) + ']' for g in Q) + TAIL); f.close()
for k in (5, 6, 13, 14, 16): print(collections.Counter(o['r'][k] for o in out).most_common())

shape = lambda a: sg.Polygon(np.array(a).reshape(-1, 2)).buffer(0)
def miss():      # how much of each house's ground is more than 2 m off the scan, seen from above
    r = []
    for o in out:
        P = [(o['r'][4], shape(o['r'][3]))] + [(b[1], shape(b[2])) for b in o['r'][19].get('b', [])]; P.sort(key=lambda q: -q[0]); seen = sg.Polygon(); tot = good = 0
        see = []
        for y, g in P: see.append((y, g.difference(seen))); seen = seen.union(g)
        for y, g in TIER[o['i']]: tot += g.area; good += sum(v.intersection(g).area for h, v in see if abs(h - y) <= 2)
        r.append(1 - good / max(tot, 1))
    return np.array(r)
k = miss(); print('of the houses\' ground', round(100 * k.mean()), '% is over 2 m off the scan; houses with more than a third off:', int((k > .33).sum())); print('worst:', [(o['r'][0], round(float(v), 2), o['r'][4], [(round(y, 1), round(g.area)) for y, g in TIER[o['i']]]) for v, o in sorted(zip(k, out), key=lambda q: -q[0])[:12]])
print(dict(seenC)); print(len(Q), 'groups', os.path.getsize(G + 'js/city/landmarks/' + OUT[0]) // 1024, 'KB');

# ---------------------------------------------------------------- what is newer, larger or public -> lowereastnewdata.js (drawn by lowereastnew.js)
# Outline, setbacks, storeys and wall: our tiles (laser scan of 2017, material as photographed). Kind and year: the City's lots. Names of schools, firehouses, the police station and the museums:
# the City's register of its facilities (NYC Open Data ji82-xba5), by lot.
import plans
ESTATE = {'323 1', '111 100', '356 1', '253 1', '260 1', '260 75', '255 1', '338 1', '256 1', '258 1', '357 1'}      # the City's estates and Knickerbocker Village: ordinary walls suit them (tools/city/fixes/lowereast.json)
PUBLIC = {'309 1': 'PUBLIC SCHOOL 42', '301 3': 'M.S. 131', '273 1': 'PUBLIC SCHOOL 2', '408 30': 'SEWARD PARK CAMPUS', '289 1': 'PUBLIC SCHOOL 124', '269 41': 'UNIVERSITY NEIGHBORHOOD', '279 40': 'PUBLIC SCHOOL 1', '245 7': 'PUBLIC SCHOOL 184', '111 160': 'PUBLIC SCHOOL 126', '236 38': 'PUBLIC SCHOOL 130',
          '259 44': 'UNIVERSITY NEIGHBORHOOD HIGH SCHOOL', '343 1': 'PUBLIC SCHOOL 142', '354 80': '145 STANTON STREET', '288 15': 'PUBLIC SCHOOL 134', '422 72': 'CASCADES HIGH SCHOOL', '344 1': 'PUBLIC SCHOOL 140', '355 1': 'PUBLIC SCHOOL 20', '300 30': 'ENGINE 9  LADDER 6', '342 60': 'ENGINE 15  LADDER 18',
          '495 7': 'LADDER 20', '201 20': '5TH PRECINCT', '270 32': 'GOUVERNEUR HEALTH', '414 51': 'TENEMENT MUSEUM', '200 1': '70 MULBERRY STREET', '236 7504': 'ITALIAN AMERICAN MUSEUM',
          '744 24': 'PUBLIC SCHOOL 11', '742 7': 'BAYARD RUSTIN CAMPUS', '741 10': 'N.Y.C. LAB SCHOOL', '767 68': 'LIBERTY HIGH SCHOOL', '769 55': '10TH PRECINCT'}
WALL = {m[0]: m[1:] for m in re.findall(r"^    '(\w+): (\w+) \| (#\w+) \| (#\w+)", open(G + 'js/city/walls.js').read(), re.M)}
SHINY = set('bronze bronzelight blackglass blackmetal greyglass aluminium steel whitemetal champagne greenglass seagreen blueglass deepblue paleglass clearglass silvermirror bluemirror goldglass copperglass paneldark panelgrey panelwhite zinc'.split())
flat = lambda P: [round(float(v), 1) for p in P for v in p]; CUTS = J('cuts.json'); new = []; no = collections.Counter()
for i, w in SK:
    if w in ('made', 'tiny'): continue
    q = B[i]; hit = [k for k in FT.query(U[i]) if FG[k].intersection(U[i]).area > .45 * U[i].area]; lot = FB[max(hit, key=lambda k: FG[k].intersection(U[i]).area)] if hit else None
    p = LOT.get(lot) or {}; I = q[5]; form = FORMS[int(I[0])]; mat = MATS[int(I[1]) - 8] if I[1] >= 8 else 'red'; year = int(p.get('yearbuilt') or 0); cl = p.get('bldgclass') or ' '; hm = float(q[6][0])
    if any(U[i].distance(sg.Point(c[0], c[1])) < 1 and not re.match(r'lenew|le\d|rows', c[3]) for c in CUTS): no['made by hand'] += 1; continue
    if lot in ESTATE: no['estate'] += 1; continue
    holy = form == 'church' or cl[0] == 'M' and lot not in TEMPLE
    if holy and (any(math.hypot(c[0] - q[1][0], c[1] - q[1][1]) < 2.5 for c in J('cuts.json') if not re.match(r'lenew|le\d', c[3])) or lot in ('164 37', '164 44')): no['a church made by hand, or Downtown\'s'] += 1; continue
    if hm < 3.2 or hm > 99: no['too low or a tower'] += 1; continue
    lv = plans.plan(dict(roofs=[(float(y), r) for y, r in q[4]]), .9, 3.0, 20); TI = [[round(y0, 1), round(y1, 1), ring(r)] for y0, y1, P in lv for r in P if len(r.exterior.coords) < 60]
    T0 = [t for t in TI if t[0] == 0]
    if not T0: no['no outline'] += 1; continue
    T0 = max(T0, key=lambda t: sg.Polygon(t[2]).area); TI = [T0] + [t for t in TI if t is not T0]; sk = key(rd(p.get('address') or '')); F = [v for v in fronts(T0[2], sk) if v[2] > 3.4][:16]
    if not F: no['no street'] += 1; continue
    top = max(t[1] for t in TI); fl = int(I[6]) or 1; g = float(I[5]) / 10 or 3.8; st = float(I[4]) / 50 + 2
    kind = 'pray' if holy else 'fire' if lot in ('300 30', '342 60', '495 7') else 'school' if cl[0] == 'W' and hm > 6 else 'shop' if fl <= 2 and hm < 10.5 and cl[0] in 'KOSVCD YTQ' else 'garage' if cl[0] in 'GE' and hm < 15 or cl[0] == 'U' else 'hotel' if cl[0] == 'H' and year > 1960 else \
        'glass' if mat in SHINY and year > 1945 else 'pre' if 0 < year < 1946 or form in ('grand', 'new law', 'three-part', 'prewar', 'garment', 'loft') else 'post' if year < 1984 or cl[:2] in ('D3', 'D4') and year < 1980 else 'bay' if year < 2003 else 'new'
    if kind == 'shop' and hm > 8.5 and fl > 1 and year < 1946 and cl[0] in 'CD': kind = 'pre'
    new.append([(p.get('address') or 'house %d' % q[1][0]).title().replace(' Street', '').replace(' Avenue', ' Av'), round(float(q[1][0]), 1), round(float(q[1][1]), 1), flat(T0[2]), T0[1], mat, kind, fl, [v[1] for v in F], round(st, 2), round(g, 1), year, [[t[0], t[1], flat(t[2])] for t in TI[1:]], PUBLIC.get(lot, '')])
for o in new:   # two houses at the High Line where the tiles take crowns of trees over the deck for walls; the laser scan has nothing over the deck at 509 West 20th, and at 450 West 17th the low roof ends at z 2244
    if o[0] == '509 West 20': o[12] = [t for t in o[12] if t[0] < 8.6]
    if o[0] == '450 West 17':
        o[12] = [t for t in o[12] if not (t[0] < 7 and all(-810 <= x <= -801 for x in t[2][::2]) and all(2255 <= z <= 2280 for z in t[2][1::2]))]
        for t in o[12]:
            if t[0] > 7: continue
            for i in range(0, len(t[2]), 2):
                x, z = t[2][i:i + 2]
                if x < -806 and 2254 < z < 2258 or abs(x + 801.5) < .1 and abs(z - 2257.8) < .1: t[2][i + 1] = 2244
new.sort(key=lambda o: (o[1] // 128, o[2] // 128)); used = sorted({o[5] for o in new}); f = open(G + 'js/city/landmarks/' + OUT[1], 'w')
f.write("/* Made by tools/landmarks/lowereast.py (its second half) from the City's 3D model, lots and register of facilities, the laser scan and the aerial photos. Don't edit. */\n(function () {\n  'use strict';\n  // [address, x, z of its cut, outline at the street, its height, wall, kind, storeys, street sides (the main one first), storey, street floor, year, [[from, to, outline] ...] above and beside, public name]\n"
        + ("  Object.assign(RP.LowerEast.WALLS, " if WEST else "  RP.LowerEast.WALLS = ") + json.dumps({m: [re.search('brick|stucco|stone', WALL[m][0] + 'stone')[0], WALL[m][1], WALL[m][2]] for m in used}, separators=(',', ':')) + (");\n  RP.LowerEast.NEW.push(\n" if WEST else ";\n  RP.LowerEast.NEW = [\n") + ',\n'.join('    ' + json.dumps(o, separators=(',', ':')) for o in new) + ("\n  );\n})();\n" if WEST else "\n  ];\n})();\n")); f.close()
print('newer, larger, public:', len(new), collections.Counter(o[6] for o in new), 'left:', dict(no), os.path.getsize(G + 'js/city/landmarks/' + OUT[1]) // 1024, 'KB')
