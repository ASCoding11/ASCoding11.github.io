"""The ordinary houses and lofts between Fifth Avenue and the river, 23rd to 34th Street, and between Fifth and Seventh from 14th to 23rd -> js/city/landmarks/chelseaplain.js. The East Side's
way of doing it (tools/landmarks/eastside: address, class and year from the City's tax lots, storeys, stoops and fire stairs from the laser scan of 2017, shops from the game's own shops.bin), here for our side
of Fifth. Nothing in eastside/ is changed: this makes its inputs and runs its programs on them. In order, from the game's folder, WORK a folder outside the repo:
    WORK=... python3 -B tools/landmarks/chelsea-plain.py db <heights.json> <pluto.json> <footprints.json> <shops.json>     (heights.json: heights.js; shops.json: node tools/landmarks/chelsea-shops.js)
    WORK=... python3 -B tools/landmarks/eastside/lofts/both.py       (the scan: long)
    WORK=... python3 -B tools/landmarks/chelsea-plain.py make <heights.json>
    WORK=... python3 -B tools/landmarks/chelsea-plain.py tall
GARMENT=1 before each of them (and a WORK of its own) does the Garment District instead, 34th to 42nd Street between Fifth and Eighth Avenue -> garmentplain.js, garmenttall.js, garmenttalldata.js, lines by hand in
garment-tall-lines.json. There lofts of 40 m and more go to the towers and not from 62 m, because it is their setbacks the streets are known by.
RUN AGAIN WHENEVER THE TILES CHANGE, or when a landmark by hand takes one of its houses."""
import os, sys, json, re, pickle, subprocess, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '..', '..'); sys.path[:0] = [H, os.path.join(H, '..', 'city')]; W = os.environ['WORK']; N = W + '/n/'; GD = bool(os.environ.get('GARMENT')); NAME, PRE, LOW = ('garment', 'gd', 40) if GD else ('chelsea', 'cw', 62)   # (LOW: up to that height a loft is a loft of chelsea-lofts.js)
OUT = os.path.join(G, 'js', 'city', 'landmarks', NAME + 'plain.js'); AREA = 'sg.box(-262, 285, 585, 870)' if GD else 'shapely.union_all([sg.box(-1330, 870, 585, 1748), sg.box(8, 1748, 585, 2456)])'
def cuts(f):
    L = json.load(open(f)); V = set()
    if os.path.exists(OUT): V = {(float(a), float(b)) for a, b in re.findall(r'\["[^"]*",(-?[\d.]+),(-?[\d.]+),\[', open(OUT).read())}
    return [[q[0], q[1], q[2] if len(q) > 2 else 2, o[0]] for o in L for q in o[3] if (round(q[0], 1), round(q[1], 1)) not in V and not re.match(PRE + r'(\d+[wz]|Av\d|[A-Z]n\d)', o[0])]
def db(heights, pluto, foot, shops):
    from tile import bld; from common import polys, FOOT; os.makedirs(N, exist_ok=True)
    C = cuts(heights); A = np.array([c[:3] for c in C], float); PL = {r['bbl'].split('.')[0]: r for r in json.load(open(pluto))}; F = []
    for r in json.load(open(foot)):
        g = r['the_geom']; g = json.loads(g.replace("'", '"')) if isinstance(g, str) else g
        F += [(shapely.affinity.translate(q, *FOOT), r) for q in polys(g)]
    T = shapely.STRtree([f[0] for f in F]); Z = eval(AREA); out = []
    for d, c, Wl, Y, roofs, bi, bh, k in bld(*((160, 580, 620) if GD else (-370, 1660, 1300))):
        x, z = map(float, c[:2])
        if not Z.contains(sg.Point(x, z)): continue
        P = [(y, sg.Polygon(p).buffer(0)) for y, p in roofs if len(p) > 2]
        if not P: continue
        U = shapely.union_all([p.buffer(.08) for y, p in P]).buffer(-.08); b = max(((F[i][0].intersection(U).area, i) for i in T.query(U)), default=(0, 0)); r = F[b[1]][1] if b[0] > .3 * U.area else {}; q = PL.get(str(r.get('mappluto_bbl') or ''), {})
        m = np.hypot(A[:, 0] - x, A[:, 1] - z) < A[:, 2]
        out.append(dict(x=round(x, 1), z=round(z, 1), H=round(float(max(y for y, p in P)), 1), mat=int(bi[1]), by=C[int(np.argmax(m))][3] if m.any() else '', addr=q.get('address', ''), yr=int(float(r.get('construction_year') or q.get('yearbuilt') or 0)), fl=float(q.get('numfloors') or 0), cls=q.get('bldgclass', ''), un=0, form=int(bi[0]), A=round(U.area), h=round(float(bh[0]), 1), P=P, U=U))
    here = os.getcwd(); os.chdir(W); pickle.dump(out, open('n/db.pkl', 'wb')); s = open(os.path.join(here, 'tools/landmarks/eastside/lofts/edges.py')).read().replace("G=os.getcwd()+'/'", 'G=%r' % (here + '/')).replace('500<a[0]<2300 and 100<a[1]<2600', '-1500<a[0]<800 and 100<a[1]<2600'); exec(compile(s, 'edges', 'exec'), {}); os.chdir(here)
    out = pickle.load(open(N + 'db.pkl', 'rb')); pickle.dump(out, open(N + 'db2.pkl', 'wb')); S = json.load(open(shops)); K = np.array([s[:2] for s in S]); Q = []
    for r in out:
        E = []
        for e in r['E']:
            a, b = np.array(e[:2]), np.array(e[2:4]); l = np.hypot(*(b - a)); u = (b - a) / l; d = K - a; t = d @ u; o = np.abs(d @ np.array([-u[1], u[0]])); I = [i for i in np.where((o < 1.2) & (t > 0) & (t < l))[0]]
            i = max(I, key=lambda i: S[i][2], default=None); E.append(None if i is None else dict(x=S[i][0], z=S[i][1], L=S[i][2], s=S[i][3]))
        Q.append(E)
    json.dump(Q, open(N + 'edges.shops.json', 'w')); o = [r for r in out if not r['by']]; print(len(out), 'buildings,', len(o), 'ordinary,', sum(1 for r in o if r['addr']), 'with an address,', sum(1 for r in o if r['H'] >= 27), 'of 27 m and more,', sum(any(e for e in q) for q in Q), 'with a street floor in shops.bin')
LOFTS = {'three-part', 'loft', 'garment', 'daylight', 'round arch', 'stores', 'industrial', 'cast iron', 'grand'}; NEW = {'slabs', 'glass', 'new loft', 'condo', 'panels', 'punched', 'ribbon', 'intl'}
PLACE = 'of the Garment District, 34th to 42nd Street between Fifth and Eighth Avenue' if GD else 'between Fifth Avenue and the river, 23rd to 34th Street, and from Fifth to Seventh, 14th to 23rd'
def isloft(form, yr, h): return form in LOFTS and yr < 1946 and h < LOW   # (the others of 27 m and more: tall)
def tall():
    """The bigger ones -> chelseatalldata.js and chelseatall.js, a line each as eastside.js reads them (O.towers); LINES in chelsea-tall-lines.json are by hand, the others follow from year, class and wall"""
    sys.path[:0] = [os.path.join(H, 'eastside')]; from tiers7 import tiers; src = open(os.path.join(H, 'eastside', 'low.py')).read(); FORMS = re.search(r"FORMS = '([^']+)'", src)[1].split(','); MATS = re.findall(r"^    '([a-z]+):", open(os.path.join(G, 'js', 'city', 'walls.js')).read(), re.M)
    g = open(os.path.join(H, 'eastside', 'lofts', 'lines.py')).read(); K = {}; exec('COL=' + re.search(r'^COL=(.*)$', g, re.M)[1] + '\nGL=' + re.search(r'^GL=(.*)$', g, re.M)[1], K); COL, GL = K['COL'], K['GL']
    HAND = json.load(open(os.path.join(H, NAME + '-tall-lines.json'))); D = pickle.load(open(N + 'db2.pkl', 'rb')); S = json.load(open(N + 'edges.shops.json')); FL = {(round(o['x'], 1), round(o['z'], 1)): o for o in json.load(open(N + 'floors.json')) if o and 'err' not in o and o.get('best')}
    TK = np.load(os.path.join(G, 'tools', 'photos', 'shape', 'blocks.npz'), allow_pickle=True)['tanks'] / 1.; TK = TK / (100 if abs(TK[:, 0]).max() > 20000 else 10); used = {}; data = []; lines = {}; tanks = {}; info = []
    for r, sh in sorted(zip(D, S), key=lambda a: (a[0]['z'], a[0]['x'])):
        form = FORMS[r['form']]; cl, yr, fl, h = r['cls'], r['yr'], r['fl'], r['H']
        if r['by'] or not r['E'] or isloft(form, yr, r['h']) or max(h, r['h']) < 27 and cl[:1] != 'G' or cl[:1] in 'MWYJPN' and cl and r['A'] * h < 9000: continue
        T = tiers(r['P'], 1.2, 30)
        if not T: continue
        m = re.match(r'(\d+)\D*? WEST (\d+)', r['addr']); v = re.match(r'(\d+) (?:(\d+)\w* AV|AVENUE OF|(\w))', r['addr']); i = PRE + ('%sw%s' % (m[2], m[1]) if m else '%s%s' % ((v[2] and 'Av' + v[2] + 'n') or (v[3] and v[3] + 'n') or 'Av6n', v[1]) if v else '%dz%d' % (abs(r['x']), r['z'])); used[i] = used.get(i, 0) + 1; i += '' if used[i] == 1 else 'abcdefghij'[used[i] - 1]
        sides = []; P = T[0][2]
        for e, s in zip(r['E'], sh):
            dx, dz = e[2] - e[0], e[3] - e[1]; l = (dx * dx + dz * dz) ** .5
            if min(abs(dx), abs(dz)) > .06 * l + .3: continue
            f = ('s' if dx > 0 else 'n') if abs(dx) > abs(dz) else ('e' if dz < 0 else 'w'); q = [f, round((e[0] + e[2]) / 2, 1), round((e[1] + e[3]) / 2, 1), round(l, 1), -1, 0, 0]
            if s and abs(s['L'] - l) < 2.5:
                n = sum(int(c.split(':')[1]) for c in s['s']); at = 0; q[1:4] = round(s['x'], 1), round(s['z'], 1), round(s['L'], 1)
                for c in s['s']:
                    k, w = c.split(':'); w = int(w)
                    if k == 'lobby' and q[4] < 0: q[4:6] = round((at + w / 2) * s['L'] / n, 1), round(min(6.2, max(3, w * s['L'] / n)), 1)
                    at += w
                q[6] = 1 if any(c.split(':')[0] not in ('none', 'lobby', 'door') for c in s['s']) else 0
            a = 0 if f in 'ew' else 1; best = 1.4   # the walls of the foot are put where the tier's own outline has them
            for j in range(a, len(P), 2):
                if abs(P[j] - P[(j + 2) % len(P)]) < .6 and abs(P[j] - q[1 + a]) < best: best = abs(P[j] - q[1 + a]); w = P[j]
            if best < 1.4: q[1 + a] = w
            sides.append(q)
        sides.sort(key=lambda s: -s[3])
        if not sides: print('no straight front:', i, r['addr']); continue
        mat = MATS[r['mat'] - 8] if 8 <= r['mat'] < 8 + len(MATS) else 'tan'; c = COL.get(mat, 'tan'); C = (cl or 'D')[0]; k = 7
        for ch in i: k = (k * 31 + ord(ch)) & 0xffffffff
        k >>= 3; p = lambda *a: a[k % len(a)]; p2 = lambda *a: a[(k // 7) % len(a)]; p3 = lambda *a: a[(k // 49) % len(a)]; flats = C in 'RDCS'; use = 'flats' if flats or C == 'H' else 'office'
        if yr < 1946 and form in NEW and (h > 75 or fl and h / fl > 8): yr = 2012   # (what stands there is newer than its lot's record)
        if c == 'g': t = GL[mat] + ' | Glass 5 | ' + use
        elif C == 'G': t = 'o conc | Grey 4 | f=%d' % max(2, round(h / 3.2))
        elif yr < 1946:
            if C in 'OKLWEZ' or form in LOFTS: y = 'gothic' if form in ('garment', 'deco brick') and h > 45 else 'round' if re.search('red|rust|salmon|brown|deep|#8a74|tan', c) and k % 3 else 'beaux'; t = 'l %s %s | %s | %s%s' % (c, 'N' if y == 'gothic' else p2('W', 'S', 'V'), p3('Show 5.4', 'Show 5.4', 'Iron 5.4', 'Lime 5.4'), y, ' flats' if flats else '')
            elif h > 40: t = 'k %s %s | Lime 5.6 | crown=%s belt=2,-2' % (c, p2('SDS', 'DS', 'SDDS', 'S'), p('1', '.8'))
            else: t = 'k %s %s | %s | crown=.8 belt=1' % (c, p2('SDS', 'S', 'DSD'), p('Lime 5', 'Rust 4.6'))
        elif yr < 1975: t = 'k %s %s | %s |' % (c, p('WS', 'WSW'), p2('Gran 4.6', 'Grey 4.6', 'Black 4.6'))
        elif yr < 2003: t = 'k %s %s | Gran 4.8 |' % (c, p('NWN', 'WNW'))
        elif form in ('glass', 'slabs', 'hotel') or c.startswith('#8589'): t = 'd #6f7577 #3d4245 | Glass 5 | ' + use
        else: t = 'k %s %s | Glass 5 | fresh' % (c, p('N', 'WNW', 'NW'))
        own = HAND.pop(i, None); t = own or t; f = FL.get((r['x'], r['z']))
        if ' f=' not in t:
            if f and f['best'][3] > .62 and (fl < 3 or not 2.7 < (h - 3) / fl < 4.6): t += ' f=%d' % f['best'][2]
            elif fl < 3 or not 2.5 < h / fl < 5.6: t += ' f=%d' % round(h / (3.1 if flats or C == 'H' else 3.9))
        U = shapely.union_all([sg.Polygon(np.array(q[2]).reshape(-1, 2)).buffer(.2) for q in T]); w = [q for q in TK if U.contains(sg.Point(q[0], q[1]))][:3]
        if w and yr < 1946 and h > 18: tanks[i] = ' '.join('%g,%g,%g,%g' % (round(q[0], 1), round(q[1], 1), round(q[3], 1), round(max(1.4, min(2.7, q[4])), 1)) for q in w)
        lines[i] = re.sub(' +', ' ', t).strip(); info.append((r['A'] * h, i, r['addr'], yr, form, mat, h, fl, cl, r['x'], r['z'], bool(own)))
        data.append('  D.%s = %s;' % (i, json.dumps(dict(c=[r['x'], r['z']], f=fl, y=yr, a=r['addr'].title(), t=T, s=sides[:8]), separators=(',', ':')).replace('.0,', ',').replace('.0]', ']').replace('.0}', '}')))
    d = os.path.join(G, 'js', 'city', 'landmarks'); ids = list(lines)
    open(d + '/' + NAME + 'talldata.js', 'w').write("/* Outlines, floors and street fronts of the bigger buildings " + PLACE + ": made by tools/landmarks/chelsea-plain.py tall from the City's 3D model and lots. Don't edit. */\n(function () {\n  'use strict'; var D = RP.EastData = RP.EastData || {};\n" + '\n'.join(data) + '\n})();\n')
    rows = lambda K, n, f: ',\n'.join('    ' + ', '.join("%s: '%s'" % (i, f[i]) for i in K[j:j + n]) for j in range(0, len(K), n))
    open(d + '/' + NAME + 'tall.js', 'w').write("/*\n * The bigger ordinary buildings " + PLACE + ", a line each, read as eastsidetowers.js is (how: top of eastside.js). Made by tools/landmarks/chelsea-plain.py tall: don't edit,\n * the lines by hand stand in tools/landmarks/" + NAME + "-tall-lines.json, all the others follow from year, class, floors and wall (credits/chelsea.md).\n */\n(function () {\n  'use strict';\n  // water tanks where the scan of 2017 has them: x, z, how high the top is, radius\n  Object.assign(RP.EastTanks, {\n" + rows([i for i in ids if i in tanks], 6, tanks) + "\n  });\n  RP.East.towers({\n" + rows(ids, 3, lines) + "\n  });\n})();\n")
    print(len(ids), 'towers,', len(tanks), 'with tanks,', sum(q[-1] for q in info), 'by hand; lines for nobody:', list(HAND)); json.dump(sorted(info, reverse=True), open(W + '/tall.json', 'w'))
def make(heights):
    # (a house made by hand in place of one of these: take its line out of the old list first; and never run this with the old list missing, or all of it counts as made by others)
    assert os.path.exists(OUT), 'get back ' + OUT + ' first'
    CITY = [] if GD else [[304.5, 1229.3, 1, 'city']]   # stay the City's: the low block 842 Sixth Avenue's tower stands in
    json.dump(cuts(heights) + CITY, open(W + '/cuts.json', 'w'))
    if os.path.exists(OUT): os.remove(OUT)   # (low.py takes what stands in its last output for not made, CITY too)
    subprocess.check_call([sys.executable, '-B', os.path.join(H, 'eastside', 'lofts', 'houses.py')])
    p = os.path.join(H, 'eastside', 'low.py'); s = open(p).read()
    def put(a, b):
        nonlocal s; assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
    put("sg.box(585, 860, 1760, 2456)", AREA); put(re.search(r"'eastsiderows%s[.]js' % [(][^)]*[)]", s)[0], "'%splain.js'" % NAME); put("if o.get('H', 0) >= 27 or q[6][0] >= 27:", "if q[6][0] >= (%d if form in LOFT and o.get('yr', 0) < 1946 else 27) and not (form in LOFT and o.get('yr', 0) < 1946 and q[6][0] < %d):" % (LOW, LOW)); put('Made by tools/landmarks/eastside/low.py from', 'Made by tools/landmarks/chelsea-plain.py from')
    sys.argv = [p, W + '/cuts.json', N + 'houses.json']; exec(compile(s, p, 'exec'), {'__file__': p, '__name__': '__main__'})
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    {'db': db, 'make': make, 'tall': tall}[sys.argv[1]](*sys.argv[2:])
