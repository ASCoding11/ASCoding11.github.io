# What each building looks like, floor by floor: form and material (looks.pkl), storeys, which fronts have shops, stoops, fire escapes, roofs and what stands on them
# -> bt/<cell>.pkl.   python3 -B style2.py [cell ...]     after stage2d.py, roofcol.py and tools/looks/looks.py
import sys, collections, time, os, re
from multiprocessing import Pool
from common import *
from shapely import STRtree
NM = 'tenement brownstone castiron loft prewar limestone deco postwar project intl punched glass condo civic church industrial school theatre taxpayer ribbon concrete hotel rowhouse grid esb chrysler wtc newlaw arched stores roundarch threepart garment daylight stripe slabs bands panels firehouse decks decobrick grand newloft bays'.split(); IX = {n: i for i, n in enumerate(NM)}
SJ = json.load(open('styles.json')); STY = SJ['styles']; MAT = SJ['mats']; MI = {m['name']: i for i, m in enumerate(MAT)}
FH = dict({n: 3.1 for n in NM}, castiron=4.1, loft=3.8, limestone=3.75, deco=3.6, intl=3.75, punched=3.8, glass=3.9, civic=4.4, church=5, industrial=4.1, school=4.0, theatre=5, taxpayer=4, ribbon=3.7, concrete=3.7, grid=4.75, esb=3.66, chrysler=3.75, wtc=4.0, stores=3.5, roundarch=3.9, threepart=3.9, garment=3.7, daylight=4.0, stripe=3.8, slabs=3.2, bands=3.8, panels=3.7, firehouse=4.2, decks=3.1, decobrick=3.4, grand=3.3, newloft=3.7, bays=2.85, postwar=2.9, project=2.75, hotel=3.0, tenement=3.05, brownstone=3.2, rowhouse=2.95, prewar=3.1, condo=3.2)
GH = dict({n: 4.2 for n in NM}, tenement=3.9, brownstone=3.6, castiron=5.0, loft=5.0, prewar=4.2, limestone=5.6, deco=5.6, postwar=3.8, project=3.0, intl=6.0, punched=6.0, glass=5.6, condo=4.2, civic=5.0, church=5, industrial=5.0, school=4.2, theatre=5.5, taxpayer=4.3, ribbon=5.0, concrete=4.8, hotel=4.8, rowhouse=3.4, grid=9, esb=9, chrysler=8, wtc=20, newlaw=3.9, arched=3.9, stores=4.4, roundarch=5.0, threepart=5.6, garment=5.0, daylight=5.0, stripe=5.6, slabs=4.2, bands=5.0, panels=5.2, firehouse=4.6, decks=3.2, decobrick=4.4, grand=4.4, newloft=4.8, bays=4.0)
CORN = set('tenement brownstone castiron loft prewar limestone civic rowhouse school newlaw arched stores roundarch threepart garment grand firehouse'.split())
HOMES = set('tenement brownstone rowhouse newlaw arched'.split()); ESC = dict(tenement=.82, newlaw=.75, arched=.6, castiron=.45, stores=.45, roundarch=.35)
TANK = set('castiron loft prewar limestone deco newlaw arched stores roundarch threepart garment daylight decobrick grand tenement'.split())
NOSHOP = set('project church civic school wtc grid firehouse'.split()); RISE = dict(brownstone=1.55, rowhouse=.95, tenement=.36, newlaw=.36, arched=.36); NEED = dict(brownstone=4.5, rowhouse=3.7, tenement=2.5, newlaw=2.5, arched=2.5)
def hsh(i, k=0):
    v = ((int(i) * 2654435761 + k * 40503 * 7919) & 0xffffffff); v ^= v >> 15; v = (v * 2246822519) & 0xffffffff; v ^= v >> 13; return ((v * 3266489917) & 0xffffffff) / 4294967296
def h11(p):                                                    # the walls' own dice (js/city/facade.js)
    f = np.float32; p = f(p) * f(.1031); p = p - np.floor(p); p = p * (p + f(33.33)); p = p * (p + p); return float(p - np.floor(p))
# towers newer than the 3D survey, as far as nobody has built them by hand: (x, z) near the middle and tiers [(scale, up to height)]
PICK = [(599, 5626, [(1, 68), (.86, 329)]), (610, 5704, [(1, 20), (.9, 298)]), (-124, -1015, [(1, 98), (.62, 300), (.55, 392), (.44, 440), (.3, 472)]), (783, 191, [(1, 40), (.90, 120), (.80, 205), (.68, 280), (.52, 345), (.34, 392), (.05, 427)]),
        (-898, 1054, [(1, 60), (.92, 150), (.84, 240), (.74, 320), (.5, 365), (.28, 387)]), (-893, 923, [(1, 52), (.84, 150), (.70, 230), (.52, 308)]), (-888, 830, [(1, 42), (.86, 130), (.76, 220), (.66, 314)]), (335, -684, [(1, 60), (.82, 150), (.62, 235), (.34, 320)]), (-120, -1086, [(1, 56), (.72, 130), (.62, 220), (.50, 300), (.36, 370), (.2, 435)]),
        (-616, 998, [(1, 30), (.95, 304)]), (-610, 1082, [(1, 30), (.95, 275)]), (548, 129, [(1, 48), (.8, 150), (.66, 281)]), (684, 5342, [(1, 60), (.8, 200), (.6, 280)]), (-1026, 1148, [(1, 276)]), (618, 5853, [(1, 40), (.8, 274)]), (695, 1153, [(1, 38), (.7, 245)]), (1112, -380, [(1, 40), (.82, 244)])]
# older buildings whose footprint is still in the records though a newer one stands there (dup.py)
DROP = {502669, 723696, 368055, 458336, 570348, 1257096, 368900, 554047, 312998, 1290694, 996752, 522883, 777219}
# ---- street names, the same way in all the City's tables
ORD = dict(FIRST='1', SECOND='2', THIRD='3', FOURTH='4', FIFTH='5', SIXTH='6', SEVENTH='7', EIGHTH='8', NINTH='9', TENTH='10', ELEVENTH='11', TWELFTH='12')
def norm(s):
    s = ' ' + re.sub(r'[^A-Z0-9 ]', ' ', (s or '').upper()) + ' '; s = re.sub(r' (\d+)(ST|ND|RD|TH) ', r' \1 ', s)
    for a, b in ORD.items(): s = s.replace(' ' + a + ' ', ' ' + b + ' ')
    for a, b in (('STREET', 'ST'), ('AVENUE', 'AVE'), ('AV', 'AVE'), ('WEST', 'W'), ('EAST', 'E'), ('NORTH', 'N'), ('SOUTH', 'S'), ('PLACE', 'PL'), ('SQUARE', 'SQ'), ('BOULEVARD', 'BLVD'), ('DRIVE', 'DR'), ('SAINT', 'ST'), ('PARKWAY', 'PKWY'), ('LANE', 'LN'), ('PLAZA', 'PLZ'), ('TERRACE', 'TER'), ('ROAD', 'RD')): s = s.replace(' ' + a + ' ', ' ' + b + ' ')
    s = re.sub(r'\s+', ' ', s).strip(); return 'AVE OF THE AMERICAS' if s.startswith(('AVE OF THE AM', 'AVE OF AM')) or s == '6 AVE' else 'MALCOLM X BLVD' if s == 'LENOX AVE' else s
def same(a, b): return bool(a and b) and (a == b or a.startswith(b + ' ') or b.startswith(a + ' '))
def yr(p):
    try: return int(float(p.get('yearbuilt') or 0))
    except: return 0
def load():
    global LK, GE, GT, Y, RT, COOL, SHOPS, POI, PT
    LK = pickle.load(open('looks.pkl', 'rb')); D = pickle.load(open('net.pkl', 'rb')); GE = [e for e in D['E'] if e['c'] == 'g' and e['rw'] in (1, 2, 3)]; GT = STRtree([sg.LineString(e['l']) for e in GE])
    for e in GE: e['nn'] = norm(e['name'])
    Y = pickle.load(open('layers.pkl', 'rb')); RT = STRtree(Y['road']); COOL = collections.defaultdict(list)
    for r in rows('cooling.ndjson'):
        if r.get('the_geom'): COOL[str(r.get('bin') or '').split('.')[0]].append(r['the_geom'])
    global TK, TT; TK = np.load('tanks.npy') if os.path.exists('tanks.npy') else np.zeros((0, 10)); TT = STRtree(shapely.points(TK[:, 0], TK[:, 1])) if len(TK) else None
    # every storefront the City knows of: {number of the building: {street: how many}}, restaurants (street unknown) and the shops on the open map
    SHOPS = collections.defaultdict(collections.Counter)
    for r in json.load(open('../nyc2/reg/store.json')):
        if r.get('bin') and not str(r['bin']).endswith('000000'): SHOPS[str(r['bin'])][norm(r.get('property_street'))] += 1
    for r in json.load(open('../nyc2/reg/rest.json')):
        if r.get('bin') and not str(r['bin']).endswith('000000'): SHOPS[str(r['bin'])]['?'] += 1
    KIND = set('restaurant cafe fast_food bar pub bank pharmacy ice_cream nightclub'.split()); POI = []
    for p in rows('../nyc2/osm_pois.ndjson'):
        t = p['t']; lv = str(t.get('level', '0'))
        if (t.get('shop') or t.get('amenity') in KIND) and lv in ('0', '', '0;1', '1;0') and t.get('indoor') != 'yes': POI.append((p['lon'], p['lat']))
    a = np.array(POI); x, z = wll(a[:, 0], a[:, 1]); POI = shapely.points(x, z); PT = STRtree(POI)
def runs(W):
    """the walls in an order in which a straight front, cut up by what stands behind it, is one line of walls after another"""
    k = lambda x, z: (round(x * 8), round(z * 8)); st = collections.defaultdict(list); D = []
    for i, w in enumerate(W):
        L = math.hypot(w[2] - w[0], w[3] - w[1]); D.append(((w[2] - w[0]) / max(L, 1e-6), (w[3] - w[1]) / max(L, 1e-6), L)); c = k(w[0], w[1])
        for a in (-1, 0, 1):
            for b in (-1, 0, 1): st[(c[0] + a, c[1] + b)].append(i)
    fol = [None] * len(W); pre = [None] * len(W)
    for lim in (.9995, .92):
        for i, w in enumerate(W):
            if fol[i] is not None: continue
            best = None
            for j in st.get(k(w[2], w[3]), ()):
                if j == i or pre[j] is not None or math.hypot(W[j][0] - w[2], W[j][1] - w[3]) > .07: continue
                t = D[i][0] * D[j][0] + D[i][1] * D[j][1]
                if t < lim or (lim < .99 and min(D[i][2], D[j][2]) > 6.5): continue
                s = t - .002 * abs(W[j][4] - w[4])
                if best is None or s > best[0]: best = (s, j)
            if best:
                # (no ring)
                j = best[1]; q = j
                while q is not None and q != i: q = fol[q]
                if q is None: fol[i] = j; pre[j] = i
    out = []; seen = set()
    for i in range(len(W)):
        if pre[i] is None:
            r = []; q = i
            while q is not None and q not in seen: r.append(q); seen.add(q); q = fol[q]
            out.append(r)
    for i in range(len(W)):
        if i not in seen: out.append([i])
    return out
GREY = (0, 176, 176, 172)
def roofbyte(c, area, y, big):
    """what the photo shows -> (kind, r, g, b): 0 felt 1 white or silver paint 2 tiles or a deck 3 gravel 4 planted; the colour as the roofs' shader reads it (the root of twice the albedo)"""
    if not c: return None
    p = np.array(c[:3]); l = float(p @ [.2126, .7152, .0722])
    if l <= 0: return None
    p = l + (p - l) * (.85 if c[3] > .12 else .3); g = p[1] > p[0] * 1.03 and p[1] > p[2] * 1.12 and l < .35 and c[3] > .12; k = 4 if g else 1 if l > .36 else 2 if p[0] > 1.32 * p[1] and l > .06 else 3 if big and y > 1955 else 0
    a = np.clip(.62 * p / (1 + .5 * np.maximum(p, 0)), .018, .46); return (k, *[int(v) for v in np.clip(np.round(np.sqrt(a / .5) * 255), 0, 255)])
def run(cell):
    t0 = time.time(); B = pickle.load(open('st3/' + cell + '.pkl', 'rb')); RK = pickle.load(open('rk/' + cell + '.pkl', 'rb')); out = []; cnt = collections.Counter()
    for b in B:
        poly = b['poly']; a = poly.area
        if a < 9 and b['h'] < 6: continue
        id_ = int(b['id'] or 0)
        if id_ in DROP: continue
        c = poly.centroid; rk = RK.get(b['id'], {}); p = b['pl']; y0_ = yr(p) or int(b['yr'] or 0)
        o = LK.get(id_) or dict(form=0, mat=0, trim=0, dark=0, bal=0, keep=0, nocor=0, shop=0, fh=None, gh=None, y=y0_); nm = NM[o['form']]; yb = o.get('y') or y0_
        pick = next((q for q in PICK if (q[0] - c.x) ** 2 + (q[1] - c.y) ** 2 < 30 ** 2 and b['h'] > 90), None)
        if pick and (b['src'] != 'm' or abs(b['h'] - pick[2][-1][1]) > 25):
            e = sg.polygon.orient(poly.simplify(.6), 1.0); m = np.array(e.exterior.coords)[:-1]; cc = np.array([c.x, c.y]); W = []; RO = []; y = 0
            for s, y1 in pick[2]:
                q = cc + (m - cc) * s
                for i in range(len(q)): W.append((*q[i], *q[(i + 1) % len(q)], y, y1, 1 if y == 0 else 2, y == 0))
                RO.append((y1, [q])); y = y1
            b['walls'] = W; b['roofs'] = RO; b['h'] = pick[2][-1][1]; rk = {}
        ar = [(sg.Polygon(r[0], r[1:]).buffer(0).area if len(r[0]) > 2 else 0, y) for y, r in b['roofs']]; big = [y for s, y in ar if s > .3 * a]; b['hm'] = hm = max(big) if big else b['h']
        # ---- the walls, straight fronts in one piece; which street each front faces: 2 an avenue or wide street, 1 a side street
        W = b['walls']; R = runs(W); W = [W[i] for r in R for i in r]; RI = []; n = 0
        for r in R: RI.append(list(range(n, n + len(r)))); n += len(r)
        LN = [math.hypot(w[2] - w[0], w[3] - w[1]) for w in W]; ix = [i for i, w in enumerate(W) if w[6] in (1, 2) and w[7]]; fr = {}; sn = {}
        if ix:
            q = GT.query_nearest(shapely.points([((W[i][0] + W[i][2]) / 2, (W[i][1] + W[i][3]) / 2) for i in ix]), max_distance=60, all_matches=False)
            for a_, g in zip(*q):
                i = ix[a_]; e = GE[g]; w = W[i]; d = (w[2] - w[0]) / max(LN[i], 1e-6), (w[3] - w[1]) / max(LN[i], 1e-6); l = e['l']; k = l[-1] - l[0]; k = k / max(np.hypot(*k), 1e-6)
                fr[i] = (2 if e['w'] > 13.2 or 'AVE' in e['name'] or e['name'] == 'BROADWAY' else 1) if abs(d[0] * k[0] + d[1] * k[1]) > .6 else 3; sn[i] = e['nn']
        # the fronts: runs with their street, their length on the ground
        FR = []
        for r in RI:
            g = [i for i in r if fr.get(i) in (1, 2)]
            if g: FR.append(dict(r=r, g=g, L=sum(LN[i] for i in g), run=sum(LN[i] for i in r), v=max(fr[i] for i in g), st=collections.Counter(sn[i] for i in g).most_common(1)[0][0], n=0))
        ad = norm(re.sub(r'^\s*[\d\-]+[A-Z]?\s+', '', p.get('address') or '')); av = any(f['v'] == 2 for f in FR)
        main = max(FR, key=lambda f: (same(f['st'], ad), f['L'] > 4, f['L'] if nm not in HOMES or not ad else -f['L'])) if FR else None
        # ---- shops: on the fronts, and as many, as the City's register has them
        cl = (p.get('bldgclass') or ' '); shop = False; reg = SHOPS.get(str(b['bin'] or '').split('.')[0]) or {}; pts = PT.query(poly.buffer(1.5), predicate='intersects') if FR else []; man = c.x < 2300 and not (c.x > 1950 and c.y < -900) or c.y > 5200 and c.x < 2300
        if FR and o['shop'] >= 0 and (nm not in NOSHOP or o['shop'] > 0):
            for s, k in reg.items():
                f = [f for f in FR if same(f['st'], s)]
                if f: max(f, key=lambda f: f['L'])['n'] += k
                elif s != '?' or not any(f['n'] for f in FR): (max([f for f in FR if f['v'] == 2] or [main], key=lambda f: f['L']))['n'] += k if s != '?' else 0
            if reg.get('?') and not any(f['n'] for f in FR): max([f for f in FR if f['v'] == 2] or [main], key=lambda f: f['L'])['n'] += reg['?']
            m = [0] * len(FR)
            for j in pts:
                d = [min(sg.LineString([W[i][:2], W[i][2:4]]).distance(POI[j]) for i in f['g']) for f in FR]; m[int(np.argmin(d))] += 1
            for f, k in zip(FR, m): f['n'] = max(f['n'], k)
            if not any(f['n'] for f in FR):
                ov = (p.get('overlay1') or '') + (p.get('zonedist1') or ''); ret = float(p.get('retailarea') or 0)
                if o['shop'] > 0 or cl[0] == 'K' or nm == 'taxpayer' or cl[0] == 'S' and man or not man and (ret > 0 or ov[:2] in ('C1', 'C2') and hsh(id_, 77) < .5):
                    for f in ([f for f in FR if f['v'] == 2] or [main]): f['n'] = 99
            shop = any(f['n'] for f in FR)
        # ---- storeys
        nf = float(p.get('numfloors') or 0); fh = o['fh'] or FH[nm]; gh = o['gh'] or GH[nm]; top = 1.1 if nm in CORN and not o['nocor'] else .7; occ = [y for s, y in ar if s > max(60, .1 * a)]; hc = max(occ) if occ else hm
        if shop and not o['gh']: gh = max(gh, 4.2)
        # a stoop, where there is room for it: brownstones a high one, the old brick houses a lower one, tenements two steps
        stoop = False
        if nm in RISE and main and not main['n'] and hm > 7.5 and hsh(id_, 31) < dict(brownstone=.66, rowhouse=.8).get(nm, .6) and main['L'] > 4.3:
            i = max(main['g'], key=lambda i: LN[i]); w = W[i]; d = min((RT.geometries[j].distance(sg.Point((w[0] + w[2]) / 2, (w[1] + w[3]) / 2)) for j in RT.query(sg.Point((w[0] + w[2]) / 2, (w[1] + w[3]) / 2).buffer(12))), default=12)
            if d > NEED[nm] and w[4] < .3 and main['L'] > .97 * main['run']: stoop = True; gh = dict(brownstone=5.05, rowhouse=4.15).get(nm, 3.9)
        if not o['fh']:
            if nf >= 2 and hc > gh + 4:
                f = (hc - gh - top) / max(1, nf - 1)
                if .74 * fh < f < 1.36 * fh: fh = f
                else: fh = (hc - gh - top) / max(1, round((hc - gh - top) / fh))
            elif hm > gh + 3: fh = (hm - gh - top) / max(1, round((hm - gh - top) / fh))
        fh = min(max(fh, 2.45), 7.0); fl = (1 if shop else 0) | (4 if o['bal'] else 0) | (8 if o['keep'] else 0) | (128 if stoop else 0)
        FE = -1; fe = .42 if nm == 'loft' and hm < 30 else ESC.get(nm, 0)
        if hsh(id_, 5) < fe:
            cand = [(LN[i] * (3 if main and i in main['g'] else 1), i) for i in fr if fr[i] != 3 and W[i][5] > hm - 3 and W[i][5] - W[i][4] > 9 and LN[i] > 4.2]
            if cand: FE = max(cand)[1]
        portal = False
        if b['h'] > 8:
            q = [Y['road'][i] for i in RT.query(poly, predicate='intersects')]; X = shapely.union_all([r.intersection(poly) for r in q]) if q else None
            portal = X is not None and X.area > 14 and X.area > .03 * a and X.area < .75 * a
        # ---- which part of a front its shops take: from one end, the doors of the house in the rest
        sh = {}; PART = None
        for q, f in enumerate(FR):
            if not f['n']: continue
            un = 6.2 if f['run'] < 40 else 7.5; k = max(1, math.floor(f['run'] / 6.2 + .5)); full = f['n'] >= 99 or f['n'] * un > .68 * f['run'] or f['run'] < 9 or k < 2; m = k if full else min(k, max(1, round(f['n'] * un / f['run'] * k)))
            if not full and f is main and nm not in HOMES and f['run'] > 14: m = min(m, max(1, (k - 1) // 2))          # (the lobby is in the middle)
            end = hsh(id_, 90 + q) < .5; at = 0; PART = end if f is main and m < k else PART
            for i in f['r']:                                    # metres from the run's start; the shader counts its shops from the other end
                u0, u1 = f['run'] - at - LN[i], f['run'] - at; at += LN[i]; a0, a1 = (0, m * f['run'] / k) if end else ((k - m) * f['run'] / k, f['run']); sh[i] = (max(u0, a0) - u0, min(u1, a1) - u0) if min(u1, a1) - max(u0, a0) > .3 else None
        wl = []
        for i, w in enumerate(W):
            L = LN[i]; y0, y1 = w[4], w[5]; f = w[6]; k = f & 3
            if portal and y0 < 5.4 and X.distance(sg.Point((w[0] + w[2]) / 2, (w[1] + w[3]) / 2)) < .6:
                y0 = 5.4
                if y1 < 6: continue
            v = fr.get(i, 0)
            if v in (1, 2) and not (nm in HOMES and main and i not in main['r']): k |= 4 if v == 2 else 8          # (a house has one front door)
            if i == FE: k |= 32
            if nm in CORN and not o['nocor'] and f in (1, 2) and y1 > hm - 1.2 and L > 1.0: k |= 64
            if y0 < 1: k |= 128
            s = sh.get(i) if y0 < 1 and w[7] else None
            if s and s[1] - s[0] < L - .3:                     # shops in a part of it only: two or three walls
                X_ = lambda u: (w[0] + (w[2] - w[0]) * (1 - u / L), w[1] + (w[3] - w[1]) * (1 - u / L)); cuts = [L] + ([s[1]] if s[1] < L - .15 else []) + ([s[0]] if s[0] > .15 else []) + [0]
                for u1, u0 in zip(cuts[:-1], cuts[1:]): wl.append((*X_(u1), *X_(u0), y0, y1, k | (16 if s[0] - .01 < (u0 + u1) / 2 < s[1] + .01 else 0)))
            else: wl.append((w[0], w[1], w[2], w[3], y0, y1, k | (16 if s else 0)))
        # ---- colours: trim and dark part of the material, the plain brick of the back, dice (picked so that a row built together has its doors on the same side)
        bk = STY[o['form']].get('back') or ''; mn = MAT[o['mat']]['name']; q = bk.split(); bi = q.index(mn) if mn in q and hsh(id_, 41) < .6 else int(hsh(id_, 42) * 8); r0 = int(hsh(id_, 43) * 16)
        if nm in HOMES:
            # houses in a row that were built together have their doors on the same side; beside a shop the door is at the other end
            w = main and W[main['g'][0]]; flat = bool(w) and abs(w[2] - w[0]) > abs(w[3] - w[1]); left = hsh(round((w[1] if flat else w[0]) / 6) * 7 + yb if w else id_, 44) < .5
            if PART is not None: left = not PART
            for t in range(16):
                r = (r0 + t) % 16; sd = (o['trim'] & 3) | (o['dark'] & 3) << 2 | bi << 4 | (r & 1) << 7; n_ = sd + o['form'] * 7 + (r >> 1) * 37; h = h11(n_ + 1)
                if (h < .5) == left and abs(h - .5) > .02 and (PART is None or nm in ('brownstone', 'rowhouse') or h11(n_ + 9) < .33): r0 = r; break
        seed = (o['trim'] & 3) | (o['dark'] & 3) << 2 | bi << 4 | (r0 & 1) << 7; fl |= (r0 >> 1) << 4
        # ---- on the roof
        gear = []; bg = max(ar, key=lambda q: q[0]) if ar else None; real = [TK[j] for j in (TT.query(poly, predicate='contains') if TT else [])]
        for t in real:                                     # the tanks the laser scan of 2017 saw: x, z, the roof under it, its top, its lid's radius
            y = max((y for y, rs in b['roofs'] if len(rs[0]) > 2 and sg.Polygon(rs[0], rs[1:]).buffer(.05).contains(sg.Point(t[0], t[1]))), default=None)
            if y is not None and t[3] - y > 2: gear.append(('tank', t[0], y, t[1], hsh(id_, 10) * 6.28, min(1.3, max(1, (t[4] - .35) / 1.75))))
        if not gear and 20 < hm < 160 and (yb or 1930) < 1962 and nm in TANK and hsh(id_, 9) < (.8 if hm > 24 else .5):
            j = max(range(len(ar)), key=lambda j: ar[j][1] if ar[j][0] > 26 else -1); y, rs = b['roofs'][j]
            if ar[j][0] > 26:
                q = sg.Polygon(rs[0], rs[1:]).buffer(0); q2 = q.buffer(-2.4); q = (q2 if not q2.is_empty else q); g = q.representative_point(); gear.append(('tank', g.x, y, g.y, hsh(id_, 10) * 6.28, 1 + hsh(id_, 11) * .35))
        for g in COOL.get(str(b['bin'] or '').split('.')[0], [])[:14]:
            for q in polys(g):
                if q.area < 2.5 or not poly.buffer(1).contains(q.centroid): continue
                m = np.array(q.minimum_rotated_rectangle.exterior.coords) if q.minimum_rotated_rectangle.geom_type == 'Polygon' else None
                if m is None: continue
                g_ = q.centroid; y = max([y for y, rs in b['roofs'] if sg.Polygon(rs[0], rs[1:]).buffer(.3).contains(g_)], default=None)
                if y is None: continue
                d1, d2 = m[1] - m[0], m[2] - m[1]; gear.append(('cool', g_.x, y, g_.y, math.atan2(d1[0], d1[1]), (float(np.hypot(*d1)), float(np.hypot(*d2)))))
        if hsh(id_, 12) < .5 and hm < 60 and bg and bg[0] > 50 and nm not in ('church', 'theatre', 'civic', 'glass', 'decks'):
            y, rs = b['roofs'][ar.index(bg)]; q = sg.Polygon(rs[0], rs[1:]).buffer(0).buffer(-1.6)
            if not q.is_empty:
                x0, z0, x1, z1 = q.bounds
                for t in range(1 + int(hsh(id_, 13) * 4)):
                    g = sg.Point(x0 + (x1 - x0) * hsh(id_, 20 + t), z0 + (z1 - z0) * hsh(id_, 40 + t))
                    if q.contains(g): gear.append((('vent', 'ac', 'stack', 'dish')[int(hsh(id_, 60 + t) * 3.6)], g.x, y, g.y, math.atan2(q.bounds[2] - x0, 1) + int(hsh(id_, 80 + t) * 4) * 1.5708, 1))
        # ---- the roofs' colours; a small one the photo cannot tell takes the big one's
        jb = max(range(len(ar)), key=lambda j: ar[j][0]) if ar else 0; dflt = roofbyte(rk.get(jb), 0, yb, a > 500) or (GREY if yb > 1955 else (0, 120, 116, 112)); rkb = [roofbyte(rk.get(j), ar[j][0], yb, a > 500) or dflt for j in range(len(b['roofs']))]
        out.append(dict(id=id_, cx=c.x, cz=c.y, style=o['form'], nm=nm, tint=8 + o['mat'], seed=seed, fh=fh, gh=gh, nf=int(nf or 0), h=b['h'], hm=hm, flags=fl | (2 if portal else 0), walls=wl, roofs=b['roofs'], rk=rkb, sof=[(5.4, X)] if portal else [], gear=gear, poly=poly, yr=yb, src=b['src']))
        cnt[nm] += 1; cnt['~shop'] += shop; cnt['~stoop'] += stoop; cnt['~escape'] += FE >= 0; cnt['~tank'] += any(g[0] == 'tank' for g in gear); cnt['~shop fronts'] += sum(1 for f in FR if f['n']); cnt['~parts'] += sum(1 for f in sh.values() if f and f[1] - f[0] < 1e9) ; cnt['~walls'] += len(wl)
    pickle.dump(out, open('bt/' + cell + '.pkl', 'wb'), protocol=5); return cell, len(out), cnt, round(time.time() - t0, 1)
if __name__ == '__main__':
    cs = sys.argv[1:] or open('cells.txt').read().split(); T = collections.Counter(); t = time.time(); load(); print('loaded %.0fs' % (time.time() - t), flush=True)
    with Pool(4) as p:
        for r in p.imap_unordered(run, sorted(cs, key=lambda c: -os.path.getsize('st3/' + c + '.pkl')), chunksize=1): T += r[2]
    print({k: v for k, v in sorted(T.items())}, '%.0fs' % (time.time() - t))
