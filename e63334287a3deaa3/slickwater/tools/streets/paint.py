"""assets/streets/paint.json: which streets of Manhattan have bus and bike lanes, and how each is divided from curb to curb.
  node kinds.js <folder>; python3 paint.py <folder>      (numpy, shapely, pyproj; about 4 minutes; the folder keeps what is downloaded)
From NYC Open Data: ycrg-ses3 (Bus Lanes - Local Streets) and mzxg-pwib (New York City Bike Routes), laid on the game's own streets (assets/city/roads.json).
What a street HAS, on which side of traffic and in what colour comes from the City; how wide each strip is comes from the street's width here and the
City's usual sizes. Where the ground has a raised island with a strip of road behind it, that strip is the bike lane: its place, width and side are
the City's own survey. Elsewhere a one-way street's bike lane goes on the left of traffic (the City's habit), which nobody has checked block by block.

{ v: 1, E: number of pieces of street in roads.json, R: [[i, x, z, f, r, pl, pr, bands] ...], X: [[x, z, x, z, 1 with a stop line] ...] crossings that were missing, from curb to curb (dm) }
  Streets without such lanes are in it too where the plain lanes ran over a curb or an island: those are divided anew between the curbs as they are.
  i: piece of street, x z: its middle (dm, to check that i still means the same), f r: its new lanes, pl pr: the middle of the parked cars on the left and right
  (0: none), all in cm to the right of its middle seen from a to b (as RP.Roads), bands: [kind, middle, width, way] with way 1: read by those who go from a to b, -1 from b to a, 0 both
  kinds: 0 white line, 1 dashed white, 2 double yellow, 17 wear, 20 red bus lane, 21 green bike lane, 22 buffer with stripes (the way says which way they lean),
  23 bike lane without colour, 24 two-way green bike lane, 25 bus lane without colour, 27 bikes and cars share this lane
Then run tools/city/lanes.py: it moves the lanes that still lie beside their road (a middle line on a median) and writes them into both files.
"""
import collections, json, os, sys, urllib.parse, urllib.request
import numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'city')); G = os.path.join(H, '..', '..', 'assets')
from common import wll
D = sys.argv[1]; os.makedirs(D, exist_ok=True)
def get(name, id, where):
    f = os.path.join(D, name)
    if not os.path.exists(f):
        q = urllib.request.Request('https://data.cityofnewyork.us/resource/%s.geojson?%s' % (id, urllib.parse.urlencode({'$limit': 50000, '$where': where})), headers={'User-Agent': 'street-model-research/1.0'})
        open(f, 'wb').write(urllib.request.urlopen(q, timeout=120).read())
    return json.load(open(f))['features']
BUS = get('bus.json', 'ycrg-ses3', "boro in('1','Manhattan','MN','MAN')"); BIKE = get('bike.json', 'mzxg-pwib', "boro='1' AND status='Current'")
KI = json.load(open(os.path.join(D, 'kinds.json'))); KM = np.memmap(os.path.join(D, 'kinds.bin'), np.uint8, 'r').reshape(-1, 512, 512)
def ground(x, z): t = KI.get('%d_%d' % (x // 256, z // 256)); return 255 if t is None else int(KM[t, int(z % 256 * 2), int(x % 256 * 2)])
def strip(e, d, at=2.5):
    """the bike lane behind an island on the right (d 1) or left (-1) of a piece of street: (share of its length with an island, inner edge, outer edge) or None. at: where on that side to begin looking"""
    l, a, b = e['l'], max(e['sa'], 4), e['l'].length - max(e['sb'], 4); got = []; n = 0
    for s in np.arange(a, b, 2.5):
        p, u, v = l.interpolate(s), l.interpolate(s - .5), l.interpolate(s + .5); dx, dz = v.x - u.x, v.y - u.y; h = np.hypot(dx, dz) or 1; nx, nz = -dz / h * d, dx / h * d; n += 1
        g = [ground(p.x + nx * o, p.y + nz * o) for o in np.arange(at, at + 17.5, .25)]; i = 0
        while i < len(g) and g[i] == 0: i += 1
        j = i
        while j < len(g) and g[j] in (1, 2, 4, 6, 8): j += 1
        k = j
        while k < len(g) and g[k] == 0: k += 1
        if i and .5 <= (j - i) * .25 <= 5 and 1.4 <= (k - j) * .25 <= 5.2 and k < len(g): got.append((at + j * .25, at + k * .25))
    if n < 4 or len(got) < 3 or len(got) < .12 * n: return None
    q = np.median(np.array(got), axis=0); return len(got) / n, float(q[0]), float(q[1])
R = json.load(open(os.path.join(G, 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10
E = []; WIDE = []                                                         # WIDE: West St, 12 Av and 11 Av, wide roads that still stop at lights: only their crossings are ours
for i, e in enumerate(R['E']):
    if e[3] != 0 and not (e[3] == 1 and R['names'][e[2]] in ('West St', '12 Av', '11 Av')): continue
    q = [tuple(N[e[0]][:2])]; x, z = np.round(np.array(q[0]) * 10)
    for k in range(0, len(e[18]), 2): x += e[18][k]; z += e[18][k + 1]; q.append((x / 10, z / 10))
    q.append(tuple(N[e[1]][:2])); l = sg.LineString(q)
    if l.length > 8 and (e[16] or e[17]): (E if e[3] == 0 else WIDE).append(dict(i=i, l=l, name=R['names'][e[2]], wl=e[5] / 100, wr=e[6] / 100, pk=e[7], f=[v / 100 for v in e[16]], r=[v / 100 for v in e[17]], da=e[11] / 100, db=e[12] / 100, sa=e[13] / 100, sb=e[14] / 100, bus={1: collections.Counter(), -1: collections.Counter()}, bike={1: collections.Counter(), -1: collections.Counter()}))
T = shapely.STRtree([e['l'] for e in E])
def lay(feature):
    """the pieces of street a record runs along: (piece, metres of it, 1 if the record is drawn from a to b)"""
    out = []
    for c in feature['geometry']['coordinates']:
        l = sg.LineString(np.column_stack(wll(*np.asarray(c, float)[:, :2].T)))
        for k in T.query(l.buffer(7)):
            e = E[k]['l']; hit = 0; way = 0
            for s in np.arange(2, max(2.1, l.length), 4):
                p = l.interpolate(s); d = e.distance(p); t = e.project(p)
                if d > 6 or t <= 0 or t >= e.length: continue
                a, b, u, v = l.interpolate(max(0, s - 2)), l.interpolate(s + 2), e.interpolate(max(0, t - 2)), e.interpolate(t + 2)
                w, y = np.array([b.x - a.x, b.y - a.y]), np.array([v.x - u.x, v.y - u.y]); co = w @ y / ((np.hypot(*w) * np.hypot(*y)) or 1)
                if abs(co) > .94: hit += min(4, l.length); way += np.sign(co)
            if hit: out.append((E[k], hit, 1 if way >= 0 else -1))
    return out
def along(e, dx, dz): a, b = e['l'].coords[0], e['l'].coords[-1]; return 1 if (b[0] - a[0]) * dx + (b[1] - a[1]) * dz >= 0 else -1
TO = {'NB': (0, -1), 'SB': (0, 1), 'EB': (1, 0), 'WB': (-1, 0)}
for q in BUS:
    p = q['properties']
    if p.get('direction') not in TO or p.get('lane_type') not in ('Curbside', 'Offset', 'Busway'): continue
    red = p.get('lane_color') == 'Red'; allday = '24' in (p.get('hours') or '')
    if not red and not allday: continue                                  # a rush-hour lane: only signs, and cars park there the rest of the day
    for e, m, _ in lay(q): e['bus'][along(e, *TO[p['direction']])][('offset' if p['lane_type'] == 'Offset' else 'curb', red, 2 if p.get('lane_width') == 'Double' else 1)] += m
for q in BIKE:
    p = q['properties']
    if p.get('onoffst') != 'ON': continue
    ft, tf, two = p.get('ft_facilit'), p.get('tf_facilit'), p.get('lanecount') == '2'
    for e, m, w in lay(q):
        for kind, way in ((ft, w), (tf, -w)):
            if kind: e['bike'][way][(kind, two)] += m
def main(c, e):
    if not c: return None
    k, m = c.most_common(1)[0]; return k if m > .4 * e['l'].length else None
def divide(W, bike, both, bus, pl, pr, n0):
    """one direction's half, left to right as its drivers see it: bands from the left, the general lanes, the parked cars -> None when it cannot fit"""
    kind = bike and bike[0]; busk = bus and bus[0]
    for bw, bf, pw, cw, minw in ((2.0, .95, 2.35, 3.2, 2.9), (1.75, .8, 2.3, 3.05, 2.7), (1.5, .6, 2.2, 2.9, 2.5)):
        for dl, dr in ((pl, pr), (pl, 0), (0, pr), (0, 0)):
            x = 0; B = []; P = [0, 0]; L = []
            if kind == 'Protected' or kind == 'Curbside Buffered':
                w = 2.0 * bw - .7 if both else bw; B.append((24 if both else 21, x + w / 2, w, 1)); x += w; B += [(22, x + bf / 2, bf, 1)]; x += bf
                if dl: P[0] = x + pw / 2; x += pw; B.append((0, x, .1, 0))
            elif kind == 'Curbside': B.append((23, x + bw * .45, bw * .9, 1)); x += bw * .9; B.append((0, x, .15, 0))
            elif kind in ('Conventional', 'Conventional Buffered'):
                if dl: P[0] = x + pw / 2; x += pw; B.append((0, x, .1, 0))
                w = bw * .85; B.append((23, x + w / 2, w, 1)); x += w
                if 'Buffered' in kind: B.append((22, x + bf * .4, bf * .8, 1)); x += bf * .8
                else: B.append((0, x, .15, 0))
            elif dl: P[0] = x + pw / 2; x += pw; B.append((0, x, .1, 0))
            y = W; C = []
            if dr and busk != 'curb': P[1] = y - pw / 2; y -= pw; C.append((0, y, .1, 0))
            if bus: w = cw * bus[2]; C += [(20 if bus[1] else 25, y - w / 2, w, 1), (0, y - w, .2, 0)]; y -= w
            room = y - x
            if room < minw: continue
            n = max(1, min(n0, round(room / 3.25), int(room // minw))); lw = room / n
            L = [x + (k + .5) * lw for k in range(n)]; B += [(1, x + k * lw, .13, 0) for k in range(1, n)] + C
            B += [(17, c, min(lw * .62, 2.1), 0) for c in L]
            if kind == 'Shared': B.append((27, L[0], 1.0, 1))
            return B, L, P
    return None
# ---- where a car can really drive: the ground measured across a piece of street, every metre and a half
def across(e):
    l, a, b = e['l'], e['sa'] + 1, e['l'].length - e['sb'] - 1; out = []
    for s in np.arange(a, b, 1.5):
        p, u, v = l.interpolate(s), l.interpolate(s - .5), l.interpolate(s + .5); dx, dz = v.x - u.x, v.y - u.y; h = np.hypot(dx, dz) or 1; nx, nz = -dz / h, dx / h
        g = [ground(p.x + nx * o, p.y + nz * o) for o in GO]
        if 255 not in g[50:71]: out.append(np.array([k == 0 for k in g]))
    return np.array(out)
GO = np.arange(-15, 15.01, .25); cell = lambda o: int(np.clip(round((o + 15) * 4), 0, 120))
def runs_over(A, lanes):
    """does one of these lanes run over a curb: its middle for more than 5 % of the way, or a wheel for more than 15 %"""
    if len(A) < 4: return False
    return any((~A[:, cell(o)]).mean() > .05 or (~(A[:, cell(o - .8)] & A[:, cell(o + .8)])).mean() > .15 for o in lanes)
def share(A, lanes): return sum((~(A[:, cell(o)] & A[:, cell(o - .8)] & A[:, cell(o + .8)])).mean() for o in lanes) / len(lanes)
def room(A, o0, side=0):
    """the road round o0 (side 1 or -1: from o0 outwards on that side only) that is free all along, and how far it goes where the curb steps back: lo, hi, widest lo, widest hi"""
    lo, hi = [], []
    for g in A:
        k = cell(o0); e_ = np.flatnonzero(np.diff(np.concatenate([[0], g, [0]]))).reshape(-1, 2); best = None      # the stretches of road across: the widest that isn't far
        for a, b in e_:
            b -= 1
            if side: a, b = (max(a, k), b) if side == 1 else (a, min(b, k))
            w = (b - a) * .25; far = max(0, a - k, k - b) * .25; v = min(w, 9) - 1.2 * far
            if w >= 2 and far < 7 and (best is None or v > best[0]): best = (v, a, b)
        if best: a, b = best[1:]
        if best: lo.append(GO[a]); hi.append(GO[b])
    if len(lo) < max(3, .5 * len(A)): return None
    for q in (2, 8, 20):
        l, h = np.percentile(lo, 100 - q), np.percentile(hi, q)
        if h - l >= 2.6: return float(l), float(h), float(np.percentile(lo, 15)), float(np.percentile(hi, 85))
    return None
def fits(e, A):
    """a street without bus or bike lanes whose lanes ran over a curb, divided anew between the curbs as they are -> its record's lanes, parked cars and lines"""
    pk = (e['pk'] & 1, e['pk'] >> 1 & 1); f, r = [], []; park = [0, 0]; bands = []
    def half(q, d, n, out):                                              # out: which sides are curbs (left, right, as seen from a to b)
        lo, hi, wlo, whi = q; bay = (out[0] and pk[0] and lo - wlo > 1.7, out[1] and pk[1] and whi - hi > 1.7)     # cars parked in a bay, behind a corner that sticks out
        sides = [int(out[k] and pk[k] and not bay[k]) for k in (0, 1)]; D = divide(hi - lo, None, False, None, *(sides if d == 1 else sides[::-1]), n)
        if not D: return None
        B, L, P = D; at = (lambda o: lo + o) if d == 1 else (lambda o: hi - o)
        for k in (0, 1):
            if bay[k]: park[k] = wlo + 1.15 if k == 0 else whi - 1.15; bands.append((0, lo if k == 0 else hi, .1, 0))
        if P[0]: park[0 if d == 1 else 1] = at(P[0])
        if P[1]: park[1 if d == 1 else 0] = at(P[1])
        bands.extend((k, at(o), w, y * d) for k, o, w, y in B); return [at(o) for o in L]
    if e['f'] and e['r']:
        c = (min(e['f']) + max(e['r'])) / 2; q = room(A, c); isl = (~A[:, cell(c)]).mean() > .3
        if isl: a, b = room(A, c, -1), room(A, c, 1)
        else:
            if not q or q[1] - q[0] < 5.2: return None
            c = min(max(c, q[0] + 2.6), q[1] - 2.6); a, b = (q[0], c, q[2], c), (c, q[1], c, q[3]); bands.append((2, c, .42, 0))
        if not a or not b: return None
        f, r = half(b, 1, len(e['f']), (False, True)), half(a, -1, len(e['r']), (True, False))
        if not f or not r: return None
        return f, r, park, bands
    d = 1 if e['f'] else -1; L = e['f'] or e['r']; q = room(A, sum(L) / len(L)); L = q and half(q, d, len(L), (True, True))
    return L and ((L, [], park, bands) if d == 1 else ([], L, park, bands))
out = []; no = 0; left = []; have = collections.Counter(); km = collections.Counter(); did = collections.Counter()
def piece(e):
    global no
    bus = {w: main(e['bus'][w], e) for w in (1, -1)}; bike = {w: main(e['bike'][w], e) for w in (1, -1)}
    for w in (1, -1):
        if bike[w] and bike[w][0] not in ('Protected', 'Curbside Buffered', 'Curbside', 'Conventional', 'Conventional Buffered', 'Shared'): bike[w] = None
    if not any(bus.values()) and not any(bike.values()): return None
    W = e['wl'] + e['wr']; pl, pr = e['pk'] & 1, e['pk'] >> 1 & 1; f, r = [], []; park = [0, 0]; bands = []; ok = True
    if not (e['f'] and e['r']):                                          # one way: d = the way traffic goes, everything measured from its left curb
        d = 1 if e['f'] else -1; own, other = bike[d], bike[-d]; b = own or other
        both = bool(own and other and own[0] == other[0] == 'Protected' and (own[1] or other[1]))
        if own and other and not both and own[0] == 'Shared': b = other
        sides = (pl, pr) if d == 1 else (pr, pl)
        real = b and b[0] in ('Protected', 'Curbside Buffered', 'Curbside', 'Conventional Buffered'); left, right = (strip(e, -d), strip(e, d)) if real else (None, None)
        flip = bool(right and (not left or right[0] > left[0] * 1.5)); st = right if flip else left; nl = max(len(e['f'] or e['r']), 1); wl = e['wl'] if (d == 1) != flip else e['wr']   # wl: from the middle to the curb on the bikes' side
        if st: st = (1 if wl < st[2] - .3 else 0,) + st[1:]                    # the curb we know is the island's: the rest of the street is divided without the bikes
        if st and st[0] > .5: q = divide(W, None, False, bus[d], *sides, nl); have['behind islands', ''] += e['l'].length / 1000
        elif flip: q = divide(W, b, both, None, *sides[::-1], nl)
        else: q = divide(W, b, both, bus[d], *sides, nl)
        if not q: no += 1; return None
        B, L, P = q
        if flip and not st[0] > .5: B = [(k, W - o, w, y) for k, o, w, y in B]; L = [W - o for o in L]; P = [W - p if p else 0 for p in P][::-1]
        if st:                                                               # (measured from the left curb of traffic, like the rest; behind an island it lies outside 0 to W)
            i_, o_ = wl - st[1], wl - st[2]; mid = (i_ + o_) / 2; w = min(abs(i_ - o_) - .2, 3.6 if both else 2.5)
            if flip: mid = W - mid
            B = [q for q in B if q[0] not in (21, 23, 24)] + [(24 if both else 21, mid, w, 1)]
            if st[0] <= .5: B = [q if q[0] != 22 else (22, (mid + (w / 2 + .1 + .45) * (-1 if flip else 1)), .85, 1) for q in B]
        against = not own and other and b is other and not both               # a bike lane against the traffic
        at = (lambda o: o - e['wl']) if d == 1 else (lambda o: e['wr'] - o)
        bands = [(k, at(o), w, y * d * (-1 if against and k in (21, 23) else 1)) for k, o, w, y in B]; L = [at(o) for o in L]; P = [at(p) if p else 0 for p in P]
        if d == 1: f = L; park = P
        else: r = L; park = P[::-1]
    else:                                                                # two ways: each half from the yellow line to its own curb, with the bikes on the right
        c = (min(e['f']) + max(e['r'])) / 2; prot = [w for w in (1, -1) if bike[w] and bike[w][0] in ('Protected', 'Curbside Buffered', 'Curbside', 'Conventional Buffered')]; st = {w: strip(e, w) if prot else None for w in (1, -1)}
        one = 1 if st[1] and not st[-1] else -1 if st[-1] and not st[1] else 0; both = one if len(prot) == 2 and bike[1][1] else 0        # (an island on one side only: both ways ride behind it)
        bands = [(2, c, .42, 0)]
        for d, w, p, n in ((1, e['wr'] - c, pr, len(e['f'])), (-1, e['wl'] + c, pl, len(e['r']))):
            b = bike[d]; two = both == d
            if both: b = ('Protected', True) if two else None
            isl = st[d] if b and b[0] != 'Shared' else None
            if isl: isl = (1 if (e['wr'] if d == 1 else e['wl']) < isl[2] - .3 else 0,) + isl[1:]
            if isl and isl[0] > .5: b = None
            q = divide(w, None if bus[d] and b and b[0] != 'Shared' and w < 9 else b, two, None, p, 0, n) if not bus[d] else divide(w, None, False, bus[d], 0, p, n)
            if not q: ok = False; break
            B, L, P = q; o_ = (lambda o: w - o) if not bus[d] else (lambda o: o)              # (without a bus lane the half is worked out from the curb inwards)
            bands += [(k, c + d * o_(o), v, y * d) for k, o, v, y in B if not (isl and k in (21, 23, 24))]; L = sorted(c + d * o_(o) for o in L); s = P[0] or P[1]
            if isl: m_ = (isl[1] + isl[2]) / 2; v = min(isl[2] - isl[1] - .2, 3.6 if two else 2.5); bands = [q for q in bands if not (q[0] == 22 and (q[1] - c) * d > 0)] + [(24 if two else 21, d * m_, v, d)] + ([(22, d * (m_ - v / 2 - .55), .85, d)] if isl[0] <= .5 else [])
            if d == 1: f = L; park[1] = c + d * o_(s) if s else 0
            else: r = L[::-1]; park[0] = c + d * o_(s) if s else 0
        if not ok: no += 1; return None
    if any(o - w / 2 < -e['wl'] - .15 or o + w / 2 > e['wr'] + .15 for k, o, w, y in bands if k not in (21, 24)): print('outside its curbs', e['i'], e['name']); return None
    return f, r, park, bands
cm = lambda v: int(round(v * 100))
for e in E:
    A = across(e); q = piece(e); was = (e['wl'], e['wr'])
    if q and runs_over(A, q[0] + q[1]):                                  # the street is narrower somewhere than where it was measured: divide what is free all along
        c = sum(q[0] + q[1]) / len(q[0] + q[1]); m = room(A, c); did['with lanes for buses or bikes'] += 1
        if m and m[0] < 0 < m[1]:
            e['wl'], e['wr'] = min(was[0], -m[0]), min(was[1], m[1]); q2 = piece(e); e['wl'], e['wr'] = was
            if q2 and share(A, q2[0] + q2[1]) < .6 * share(A, q[0] + q[1]): q = q2; did['  of them put right'] += 1
    if q and len(A) > 3 and share(A, q[0] + q[1]) > .4 and not (e['f'] and e['r']):      # its middle line runs along an island: the roadway beside it, and the bikes on the other side
        m = fits(e, A)
        if m and share(A, m[0] + m[1]) < .15:
            did['  beside an island'] += 1; L = m[0] + m[1]; w = e['f'] and 1 or -1
            if any(k in (21, 23, 24) for k, *_ in q[3]):
                g = [(d, strip(e, d, max(0, (max(L) if d == 1 else -min(L)) + .8))) for d in (1, -1)]; g = [x for x in g if x[1]]
                if g: d, t = max(g, key=lambda x: x[1][0]); m[3].append((21, d * (t[1] + t[2]) / 2, min(t[2] - t[1] - .2, 2.5), w)); k = 1 if d == 1 else 0; m[2][k] = m[2][k] if abs(m[2][k]) < t[1] - .9 else 0      # (what looked like a bay for parked cars is the bike lane)
            q = m
    if not q and runs_over(A, e['f'] + e['r']):
        did['plain'] += 1; q = fits(e, A)
        if q and runs_over(A, q[0] + q[1]) and share(A, q[0] + q[1]) > .6 * share(A, e['f'] + e['r']): q = None      # (a curb that wanders: better is good enough)
        if q: did['  of them put right '] += 1
        else: left.append(e)
    if not q: continue
    f, r, park, bands = q; m = e['l'].interpolate(.5, normalized=True)
    if e['l'].length - e['sa'] - e['sb'] - 3.6 < 22: park = [0, 0]; bands = [b for b in bands if b[0] < 20]                    # (a stub inside a wide junction)
    for k in {b[0] for b in bands if b[0] >= 20}: km[k] += e['l'].length / 1000; have[k, e['name']] += e['l'].length / 1000
    out.append([e['i'], cm(m.x) // 10, cm(m.y) // 10, [cm(v) for v in f], [cm(v) for v in r], cm(park[0]), cm(park[1]), [[k, cm(o), cm(w), int(y)] for k, o, w, y in bands]])
for e in left:                                                           # the roadway bends away from its middle line: at least no lines and no parked cars there
    m = e['l'].interpolate(.5, normalized=True); out.append([e['i'], cm(m.x) // 10, cm(m.y) // 10, [cm(v) for v in e['f']], [cm(v) for v in e['r']], 0, 0, []])
print(dict(did)); print('still over a curb:', collections.Counter(e['name'] for e in left).most_common(30))
# ---- crossings that are missing: at an end with lights, where the ground has two curbs and nothing is painted within 8 m
CR = np.array(json.load(open(os.path.join(D, 'cross.json')))); CT = shapely.STRtree(shapely.points(CR[:, :2])); deg = collections.Counter(n for e in R['E'] for n in e[:2]); wide = {e['i'] for e in WIDE}; X = []; names = collections.Counter()
for e in E + WIDE:
    q = R['E'][e['i']]
    if any(w in e['name'] for w in ('Drive', 'Connector', 'Transverse', 'Loop', 'Entrance', 'Exit', 'Unnamed', 'Alley')) or e['l'].length < 25: continue
    for end, n, da in ((0, q[0], e['da']), (1, q[1], e['db'])):
        if R['N'][n * 4 + 3] <= 0 or deg[n] < 3: continue
        l = e['l'] if end == 0 else shapely.reverse(e['l'])
        big = e['i'] in wide                                             # (their islands can be less than a metre wide)
        for s in np.arange(max(da, 3) + 2, max(da, 3) + (14 if big else 9), .5):
            if s > l.length * .45: break
            p, u, v = l.interpolate(s), l.interpolate(s - .5), l.interpolate(s + .5); dx, dz = v.x - u.x, v.y - u.y; h = np.hypot(dx, dz) or 1; nx, nz = -dz / h, dx / h; t = []
            for d in (-1, 1):                                            # out to the curb on each side, and is there a sidewalk behind it
                o = 0
                while o < 16 and ground(p.x + nx * o * d, p.y + nz * o * d) == 0: o += .25
                t.append((o, any(ground(p.x + nx * (o + b) * d, p.y + nz * (o + b) * d) in (1, 2, 4, 6, 8) for b in ((.3, .6, 1.2) if big else (1.2,)))))
            w = t[0][0] + t[1][0]
            if t[0][0] < .5 or t[1][0] < .5 or not (4 < w < 24) or not (t[0][1] and t[1][1]): continue
            a, b = (p.x - nx * t[0][0], p.y - nz * t[0][0]), (p.x + nx * t[1][0], p.y + nz * t[1][0]); c = sg.LineString([a, b])
            ok = all(ground(p.x + nx * o + dx / h * k, p.y + nz * o + dz / h * k) == 0 for o in np.arange(-t[0][0] + 1.2, t[1][0] - 1.2, .5) for k in (-1.5, 1.5))      # flat road all over
            if not ok: continue
            if len(CT.query(c.buffer(8), predicate='intersects')) or any(c.distance(sg.LineString([x[:2], x[2:4]])) < 60 and c.distance(sg.LineString([(x[0] / 10, x[1] / 10), (x[2] / 10, x[3] / 10)])) < 8 for x in X): break
            X.append([int(round(k * 10)) for k in (*a, *b)] + ([1] if e['i'] in wide and (e['f'] and not e['r'] if end else e['r'] and not e['f']) else [])); names[e['name']] += 1; break      # (a fifth number: cars come up to it, so a stop line too)
print(len(X), 'crossings added:', names.most_common(20))
json.dump({'v': 1, 'E': len(R['E']), 'R': out, 'X': X}, open(os.path.join(G, 'streets', 'paint.json'), 'w'), separators=(',', ':'))
print('behind islands: %.1f km' % have['behind islands', '']); print(len(out), 'pieces of street,', no, 'too narrow; km:', {k: round(v, 1) for k, v in sorted(km.items())}); print(os.path.getsize(os.path.join(G, 'streets', 'paint.json')) // 1024, 'KB')
for k in (20, 21, 23, 24, 25, 27): print(k, [(n, round(v, 1)) for (q, n), v in have.most_common() if q == k][:16])
