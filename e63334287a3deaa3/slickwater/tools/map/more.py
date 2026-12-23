"""The other places of the big map and what every house on it is, from open data:

  assets/map/more.json    the places of more.txt (who drew them and when: the City's landmarks register), and year and architect for those of places.txt
  assets/map/lots.bin     for every house of houses.bin: its address, use, year and floors (gzip; read when you zoom in or look an address up)

    mkdir -p WORK && cd WORK && python3 -B <here>/more.py fetch     downloads two tables of the City's (once, slowly): lots (PLUTO) and building footprints
    python3 -B <here>/more.py places | lots | all                    run it in WORK; writes into the game's folder. After build.py, if houses.bin or map.json changed

Needs numpy, shapely, pyproj. Sources: NYC Open Data (PLUTO, building footprints, landmarks register): free to use, see credits/screens.md.
"""
import gzip, json, os, re, struct, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '..', '..'); sys.path.insert(0, os.path.join(HERE, '..', 'city')); OUT = os.path.join(GAME, 'assets', 'map')
import numpy as np
from shapely.geometry import Polygon
from shapely.strtree import STRtree

def fetch():
    import urllib.parse, urllib.request
    def get(f, table, q):
        u = 'https://data.cityofnewyork.us/resource/%s.json?%s' % (table, urllib.parse.urlencode(q)); r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'map-builder/1.0'}), timeout=300).read(); open(f, 'wb').write(r); time.sleep(2); return len(json.loads(r))
    print(get('lots.json', '64uk-42ks', {'$limit': 50000, '$order': 'bbl', '$select': 'bbl,address,yearbuilt,numfloors,bldgclass,latitude,longitude', '$where': 'borocode=1'}), 'lots')
    for i in range(20):
        n = get('f%d.json' % i, '5zhs-2jue', {'$limit': 5000, '$offset': i * 5000, '$order': 'objectid', '$select': 'mappluto_bbl,the_geom', '$where': "mappluto_bbl between '1000000000' and '1999999999'"}); print(i, n)
        if n < 5000: break

# ---- names as the game writes them (js/gps.js nice)
def nth(n): return str(n) + ('th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th'))
SHORT = {'STREET': 'St', 'AVENUE': 'Ave', 'PLACE': 'Pl', 'BOULEVARD': 'Blvd', 'DRIVE': 'Dr', 'ROAD': 'Rd', 'SQUARE': 'Sq', 'LANE': 'Ln', 'EAST': 'E', 'WEST': 'W', 'ST': 'St', 'TERRACE': 'Ter', 'PARKWAY': 'Pkwy', 'COURT': 'Ct', 'NORTH': 'N', 'SOUTH': 'S'}
def street(s):
    w = s.split(); o = []
    for i, a in enumerate(w):
        m = re.match(r'^(\d+)(ST|ND|RD|TH)?$', a)
        if m: o.append(nth(int(m[1])))
        elif a in SHORT and not (i == 0 and a in ('ST', 'COURT', 'NORTH', 'SOUTH', 'EAST', 'WEST') and not (a in ('EAST', 'WEST') and len(w) > 1 and w[1][:1].isdigit())) and not (a in ('NORTH', 'SOUTH', 'EAST', 'WEST') and i == len(w) - 1 and 'PARK' in w): o.append(SHORT[a])
        else: o.append('-'.join(p.capitalize() for p in a.split('-')))
    return ' '.join(o).replace('St Marks Pl', "St Mark's Pl").replace('Saint Mark', 'St Mark').replace('St Marks', "St Mark's").replace('Mac dougal', 'MacDougal').replace('Macdougal', 'MacDougal').replace('Laguardia', 'LaGuardia').replace('Avenue Of The Americas', '6th Ave').replace('Ave Of The Americas', '6th Ave').replace('Adam C Powell', 'Adam Clayton Powell')

# ---- what a house is: the first letters of the City's building class -> a line of USE (js/atlas.js has the words, in this order)
USE = ['', 'One-family house', 'Two-family house', 'Walk-up apartments', 'Apartment house', 'Warehouse', 'Factory', 'Garage', 'Hotel', 'Health', 'Theater', 'Store', 'Lofts', 'Place of worship', 'Home for care', 'Offices', 'Culture and clubs', 'Park or playground', 'Homes over shops', 'Transport', 'City service', 'School', 'Government', 'Firehouse', 'Police', 'Library', 'Museum', 'Condominiums', 'Gas station']
def use(c):
    two = {'P7': 26, 'P8': 25, 'Y1': 23, 'Y2': 24, 'RB': 15, 'RC': 27, 'RK': 11, 'RH': 8, 'G3': 28, 'G4': 28, 'G5': 28}; one = {'A': 1, 'B': 2, 'C': 3, 'D': 4, 'E': 5, 'F': 6, 'G': 7, 'H': 8, 'I': 9, 'J': 10, 'K': 11, 'L': 12, 'M': 13, 'N': 14, 'O': 15, 'P': 16, 'Q': 17, 'R': 27, 'S': 18, 'T': 19, 'U': 20, 'W': 21, 'Y': 22}
    return two.get(c[:2], one.get(c[:1], 0))

def houses():   # houses.bin again: every outline, in its order
    b = gzip.decompress(open(os.path.join(OUT, 'houses.bin'), 'rb').read()); nt, nb, nv = struct.unpack_from('<III', b, 0); o = 12; T = [struct.unpack_from('<hhH', b, o + i * 6) for i in range(nt)]; o += nt * 6; n = b[o:o + nb]; o += nb * 2; u = np.frombuffer(b, np.uint8, nv * 4, o).astype(np.int32)
    s = lambda a, c: ((a | c << 8) + 32768 & 65535) - 32768
    X = s(u[:nv], u[nv:nv * 2]); Z = s(u[nv * 2:nv * 3], u[nv * 3:]); P = []; k = j = 0
    for x, z, c in T:
        for _ in range(c): m = n[j]; P.append(Polygon(np.column_stack([x * 256 + 128 + np.cumsum(X[k:k + m]) / 4, z * 256 + 128 + np.cumsum(Z[k:k + m]) / 4]))); k += m; j += 1
    return P

def table():
    L = {}
    for q in json.load(open('lots.json')):
        a = q.get('address') or ''; m = re.match(r'^(\d+)[A-Z]?(?: 1/2)? (.+)$', a); m = None if m and m[2] in SHORT else m; y = int(q.get('yearbuilt') or 0)
        L[str(int(float(q['bbl'])))] = {'a': a, 'n': int(m[1]) if m else 0, 's': street(m[2]) if m else '', 'y': y if 1700 < y < 2030 else 0, 'f': min(255, round(float(q.get('numfloors') or 0))), 'u': use(q.get('bldgclass') or '')}
    return L

def join():
    from common import polys
    P = houses(); L = table(); G = []; K = []; i = 0
    while os.path.exists('f%d.json' % i):
        for q in json.load(open('f%d.json' % i)):
            if q.get('the_geom') and q['mappluto_bbl'] in L:
                for g in polys(q['the_geom']): G.append(g); K.append(q['mappluto_bbl'])
        i += 1
    t = STRtree(G); R = []; none = 0
    for p in P:   # the lot whose building covers most of it (a point inside would fall into courtyards)
        p = p if p.is_valid else p.buffer(0); best = max(((G[k].intersection(p).area, k) for k in t.query(p, predicate='intersects')), default=(0, 0))
        if best[0] > 0.1 * p.area: R.append(K[best[1]])
        else: R.append(None); none += 1
    print(len(P), 'houses,', none, 'without a lot'); return P, L, R

def lots(J):
    P, L, R = J; order = {}; [order.setdefault(b, len(order)) for b in R if b and L[b]['n']]; names = {}; Q = [L[b] for b in order]; [names.setdefault(q['s'], len(names)) for q in Q]
    col = lambda v: (lambda a: (a & 255).astype(np.uint8).tobytes() + (a >> 8 & 255).astype(np.uint8).tobytes())(np.array(v, np.int64)); one = lambda v: bytes(v); last = 0; D = []
    for b in R:
        i = order.get(b, -1) + 1; D.append(i - last & 65535); last = i
    N = json.dumps(list(names), ensure_ascii=False).encode(); raw = struct.pack('<III', len(N), len(Q), len(D)) + N + col([names[q['s']] for q in Q]) + col([q['n'] for q in Q]) + one([max(0, q['y'] - 1779) for q in Q]) + one([q['f'] for q in Q]) + one([q['u'] for q in Q]) + col(D)
    f = os.path.join(OUT, 'lots.bin'); open(f, 'wb').write(gzip.compress(raw, 9, mtime=0)); print(len(Q), 'lots,', len(names), 'streets,', len(raw) >> 10, 'KB,', os.path.getsize(f) >> 10, 'KB packed')

def drew(a):   # the register's architect, as people say it: no builders, no partners in brackets
    a = re.sub(r'\s*\[[^\]]*\]', '', a); W = [w for w in re.split(r'(?<=\))\s*,\s*|\s*;\s*', a)]; W = [re.sub(r'\s*\([^)]*\)', '', w).strip() for w in W if not re.search(r'builder|attributed|alteration|addition|engineer|owner', w, re.I)]; a = W[0] if W else ''
    return '' if re.match(r'^(not determined|unknown|undetermined|see|n/?a)', a, re.I) else a.strip(' ,')
KIND = [('art deco|moderne|streamline', 'Art Deco'), ('international', 'International Style'), ('modern|contemporary|brutal|functional', 'Modern'), ('beaux', 'Beaux-Arts'), ('art nouveau|secession', 'Art Nouveau'), ('arts & crafts', 'Arts and Crafts'), ('victorian gothic|high victorian', 'Victorian Gothic'), ('goth|tudor|jacobean|elizabethan', 'Gothic Revival'), ('romanesque|rundbogen|round arch', 'Romanesque Revival'), ('greek|hellenic', 'Greek Revival'), ('second empire', 'Second Empire'), ('queen anne', 'Queen Anne'), ('italianate', 'Italianate'), ('renaissance|tuscan|palazzo|francois|venetian|florentine', 'Renaissance Revival'), ('federal', 'Federal'), ('georgian|colonial', 'Georgian Revival'), ('byzantine', 'Byzantine'), ('moorish', 'Moorish'), ('baroque', 'Baroque'), ('chicago', 'Chicago School'), ('classic|roman', 'Classical')]
def styled(s): return next((n for k, n in KIND if re.search(k, s, re.I)), '')
def year(s): m = re.findall(r'1[6-9]\d\d|20\d\d', s or ''); return 0 if not m else (-1 if re.search(r'c\.|pre|early|mid', s, re.I) else 1) * int(m[1] if len(m) > 1 and '-' in s else m[0])

ORD = {'First': '1st', 'Second': '2nd', 'Third': '3rd', 'Fourth': '4th', 'Fifth': '5th', 'Sixth': '6th', 'Seventh': '7th', 'Eighth': '8th', 'Ninth': '9th', 'Tenth': '10th', 'Eleventh': '11th', 'Twelfth': '12th'}
def addressed(a):   # '841 Broadway (aka 837 Broadway; ...)' -> '841 Broadway'
    a = re.split(r'\s*(?:\(|,|;| and |&)', a)[0].strip(); m = re.match(r'^(\d+)[A-Z½]*(?: ?-+ ?\d+[A-Z]?)? (.+)$', a)
    return '%s %s' % (m[1], ' '.join(ORD.get(w, w) for w in street(' '.join(w.upper() if w not in ORD else ORD[w].upper() for w in m[2].replace('.', '').split())).split())) if m else ''
def places(J):
    from common import wll
    P, L, R = J; REG = json.load(open(os.path.join(HERE, '..', 'landmarks', 'register.json'))); W = REG['words']; N = REG['rows']; at = {}; out = []; arch = {}; style = {}; seen = {}
    for p, b in zip(P, R):
        if b and (L[b]['a'] not in at or at[L[b]['a']].area < p.area): at[L[b]['a']] = p
    hand = json.load(open(os.path.join(HERE, 'hand.json'))); M = json.load(open(os.path.join(OUT, 'map.json')))['places']; KN = {q['id']: q for q in json.load(open(os.path.join(HERE, '..', 'landmarks', 'known.json')))}
    # (architects without English words between them: the names stand in both languages)
    A = lambda a: (lambda a: arch.setdefault(a, len(arch)))(re.sub(r',? (?:and|with) | / ?|/', ' & ', re.sub(r' of Dennison & Hirons|,? (?:and|later many) others$|, later many others$', '', a))); A(''); S = lambda s: style.setdefault(s, len(style)); S('')
    for l in open(os.path.join(HERE, 'more.txt'), encoding='utf-8'):
        q = [v.strip() for v in l.rstrip('\n').split('|')] + [''] * 4
        if l[0] == '#' or len(q) < 10: continue
        w, sort, tier, en, es, le, ls, y, a = q[:9]; y = int(y or 0); st = ad = ''
        if w[0] == 'r' and w[1:].isdigit(): r = N[int(w[1:])]; x, z = r[0], r[1]; y = y or year(r[5]); a = a or drew(W[r[9]]); st = styled(W[r[6]]); ad = addressed(r[4]); key = w
        elif w[:2] == 'l:': key = w[2:]; x, z = hand[key]
        elif w[:2] == 'a:':
            if w[2:] not in at: print('no such address:', w); continue
            c = at[w[2:]].representative_point(); x, z = c.x, c.y; key = 'a' + re.sub(r'[^a-z0-9]+', '', w[2:].lower())
        else: print('?', l); continue
        if key in seen: print('twice:', key); continue
        d = min(M, key=lambda m: (m[4] - x) ** 2 + (m[5] - z) ** 2); g = ((d[4] - x) ** 2 + (d[5] - z) ** 2) ** .5
        if g < 9: print('on top of', d[0], d[2], '<-', w, en, round(g, 1))
        seen[key] = (x, z, en); out.append([key, sort, en, es, round(x), round(z), int(tier), le, ls, y, A(a), S(st)] + ([ad] if ad else []))
    V = list(seen.items())
    for i in range(len(V)):
        for j in range(i):
            if abs(V[i][1][0] - V[j][1][0]) + abs(V[i][1][1] - V[j][1][1]) < 7: print('close:', V[j][0], V[j][1][2], '/', V[i][0], V[i][1][2])
    # the places of places.txt: their own line in facts.txt, else the register's building of the same name on the same spot
    F = {}; O = {}
    for l in open(os.path.join(HERE, 'facts.txt'), encoding='utf-8'):
        q = [v.strip() for v in l.rstrip('\n').split('|')]
        if l[0] != '#' and len(q) == 3: O[q[0]] = q
    norm = lambda s: set(re.sub(r'\b(the|building|house|new york|of|and|company|street|tower|hotel)\b|[^a-z0-9 ]', '', s.lower()).split())
    for m in M:
        if m[0] in O:
            if O[m[0]][1] or O[m[0]][2]: F[m[0]] = [int(O[m[0]][1] or 0), A(O[m[0]][2]), 0]
            continue
        n = norm(m[2] + ' ' + KN.get(m[0], {}).get('name', '')); best = None
        for r in N:
            if not r[3] or abs(r[0] - m[4]) > 45 or abs(r[1] - m[5]) > 45: continue
            d = ((r[0] - m[4]) ** 2 + (r[1] - m[5]) ** 2) ** .5; b = norm(r[3]); s = len(n & b) / max(1, min(len(n), len(b)))
            if (d < 12 or s > .6) and (best is None or s * 2 - d / 40 > best[0]): best = (s * 2 - d / 40, r)
        if best and year(best[1][5]): r = best[1]; F[m[0]] = [year(r[5]), A(drew(W[r[9]])), S(styled(W[r[6]]))]; m[2] in r[3] or print('fact:', m[0], '=', r[3], r[5])
    AD = dict(l.strip().split('|') for l in open(os.path.join(HERE, 'addresses.txt'), encoding='utf-8') if l.strip() and l[0] != '#'); have = {q[0] for q in out} | {q[0] for q in json.load(open(os.path.join(OUT, 'map.json'), encoding='utf-8'))['places']}; print('addresses of nobody:', [k for k in AD if k not in have])
    f = os.path.join(OUT, 'more.json'); json.dump({'v': 1, 'at': AD, 'arch': list(arch), 'style': list(style), 'places': out, 'facts': F}, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'places,', len(F), 'facts,', len(arch), 'architects,', len(style), 'styles,', os.path.getsize(f) >> 10, 'KB,', len(gzip.compress(open(f, 'rb').read())) >> 10, 'KB as sent'); print(sorted(style)); print(sorted(arch, key=lambda a: -len(a))[:25])

if __name__ == '__main__':
    w = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if w == 'fetch': fetch()
    else:
        J = join()
        if w in ('lots', 'all'): lots(J)
        if w in ('places', 'all'): places(J)
