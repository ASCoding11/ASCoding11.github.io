# Puts right what the City's tables get wrong: buildings the 3D survey lacks (built since about 2015), and fronts whose look was a wrong guess.
#
#   python3 -B tools/city/fixes.py [-v]        then:  node tools/city/over.js   and   node --max-old-space-size=6000 tools/yards/find.js
#
# It reads every fixes/*.json (towers.json: the new towers; each part of the game may have its own file, so nobody edits the same one), changes
# only the tiles concerned (assets/city/t) and far.bin, and may be run again: a building that goes by the point `at` is replaced, otherwise it is
# added at the end of its tile, so the numbers of all others stay as they are (hand-made buildings, over.bin and far.bin use them).
# Tiles don't merge: in a part's branch add lines and look at them, but leave assets/city as it was; the lead runs this when the branch comes in.
# An entry, one a line (`python3 tools/landmarks/tile.py x z` prints the building nearest to a place, with its point):
#   name     for whoever reads the list · at: the point it goes by (that of the building it replaces, if any) · gone: other old buildings that go
#   form     one of FORMS below, js/city/facade.js draws them · mat: a material of js/city/walls.js · trim, dark: which of its colours, 0 to 3
#   floors, ground (height of the ground floor), storey (of the others; left out: worked out) · shop: a its avenue fronts, s its side streets
#   escape: 0 takes the fire escape off (only without tiers) · bal: balconies (dice 0 to 15 picks their pattern and railing, see balconies() in js/city/fronts.js) · keep: glass keeps the form's rhythm · roof: [kind, r, g, b] as in a tile · gear: [tank, x, z] or [cool, x, z, width, length]
#   no tiers: the walls stay as they are, only what the entry names (form, mat, trim, dark, floors, ground, storey, shop, bal, keep) is put right
#   tiers    [from, to, outline]: blocks that together are the building, metres above the street, outline in world metres (x east, z downtown)
# Heights of the towers: Buildings Department permits, checked against press reports; outlines: the State's aerial photos of 2024, tax lots and
# footprints (City).
import sys, os, glob, json, math, struct, re, collections
import numpy as np, shapely
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
from PIL import Image, ImageDraw
import mapbox_earcut as ec
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); from codec import enc, dec
ROOT = os.path.join(HERE, '../..'); T = os.path.join(ROOT, 'assets/city/t/%d_%d.bin'); FAR = os.path.join(ROOT, 'assets/city/far.bin'); Q = 64.0
FORMS = 'tenement,brownstone,cast iron,loft,prewar,limestone,deco,postwar,project,intl,punched,glass,condo,civic,church,industrial,school,theatre,taxpayer,ribbon,concrete,hotel,rowhouse,grid,esb,chrysler,wtc,new law,arched,stores,round arch,three-part,garment,daylight,stripe,slabs,bands,panels,firehouse,decks,deco brick,grand,new loft,bay fronts'.split(',')
MATS = re.findall(r"^    '([a-z]+):", open(os.path.join(ROOT, 'js/city/walls.js')).read(), re.M)
PROPS = ['tree', 'hydrant', 'lamp', 'car', 'basket', 'newsstand', 'shelter', 'subway', 'mailbox', 'bags', 'news', 'meter', 'rack', 'bench', 'planter', 'link', 'sign', 'tank', 'cool', 'vent', 'ac', 'stack', 'dish', 'signal', 'stop']
ONROOF = {PROPS.index(k) for k in ('tank', 'cool', 'vent', 'ac', 'stack', 'dish')}
polys = lambda g: [] if g is None or g.is_empty else [g] if g.geom_type == 'Polygon' else [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']
def h1(*a):
    s = math.sin(sum(v * k for v, k in zip(a, (12.9898, 78.233, 37.719)))) * 43758.5453; return s - math.floor(s)
def tri(p):
    r = [np.array(q.coords)[:-1] for q in [shapely.geometry.polygon.orient(p, 1.0).exterior, *p.interiors]]; v = np.vstack(r); return v, ec.triangulate_float64(v, np.cumsum([len(q) for q in r]).astype(np.uint32))

# ---- a tile, building by building
class Tile:
    def __init__(s, k):
        s.k = k; s.o = np.array([k[0] * 256 + 128., k[1] * 256 + 128.]); s.h, s.a = dec(open(T % k, 'rb').read()); a = s.a; s.b = []; w = r = v = i = 0
        for n in range(len(a['bI'])):
            nw, nr = map(int, a['bC'][n]); R = []
            for q in range(r, r + nr): nv, ni = map(int, a['rC'][q]); R.append([a['rY'][q], a['rK'][q], a['rX'][v:v + nv], a['rI'][i:i + ni]]); v += nv; i += ni
            s.b.append(dict(I=a['bI'][n], H=a['bH'][n], X=a['bX'][n], w=(a['wX'][w:w + nw], a['wY'][w:w + nw], a['wF'][w:w + nw]), r=R)); w += nw; r += nr
    def at(s, x, z, d=.12):
        q = [(math.hypot(*(b['X'] / Q + s.o - [x, z])), n) for n, b in enumerate(s.b)]; q = min(q) if q else (9e9, -1); return q[1] if q[0] < d else None
    def roofs(s, n):   # [(height, polygon)]
        for y, _, X, I in s.b[n]['r']:
            p = X / Q + s.o; yield y[0] / Q, unary_union([Polygon(p[f]).buffer(.01) for f in I.reshape(-1, 3)])
    def clear(s, n): b = s.b[n]; b['w'] = tuple(q[:0] for q in b['w']); b['r'] = []
    def props(s, keep, new):
        a = s.a; p = [(int(a['pK'][i][0]), a['pX'][i], a['pA'][i]) for i in range(len(a['pK'])) if keep(int(a['pK'][i][0]), a['pX'][i][0] / Q + s.o[0], a['pX'][i][1] / 32, a['pX'][i][2] / Q + s.o[1])] + new; p.sort(key=lambda q: q[0])
        a['pK'] = np.array([q[0] for q in p], np.uint8)[:, None]; a['pX'] = np.array([q[1] for q in p], np.int16).reshape(-1, 3); a['pA'] = np.array([q[2] for q in p], np.uint8).reshape(-1, 3)
    def save(s):
        a = s.a; B = s.b; R = [r for b in B for r in b['r']]; c = lambda l, like: np.concatenate(l).astype(like.dtype) if l else like[:0]
        a['bI'] = np.array([b['I'] for b in B], np.uint8).reshape(-1, 8); a['bH'] = np.array([b['H'] for b in B], np.uint16).reshape(-1, 2); a['bX'] = np.array([b['X'] for b in B], np.int16).reshape(-1, 2); a['bC'] = np.array([(len(b['w'][0]), len(b['r'])) for b in B], np.uint16).reshape(-1, 2)
        for j, n in enumerate(('wX', 'wY', 'wF')): a[n] = c([b['w'][j] for b in B], a[n])
        a['rY'] = np.array([r[0] for r in R], a['rY'].dtype).reshape(-1, 1); a['rK'] = np.array([r[1] for r in R], np.uint8).reshape(-1, 4); a['rC'] = np.array([(len(r[2]), len(r[3])) for r in R], np.uint16).reshape(-1, 2); a['rX'] = c([r[2] for r in R], a['rX']); a['rI'] = c([r[3] for r in R], a['rI'])
        m = {k: v for k, v in s.h.items() if k != 'a'}; open(T % s.k, 'wb').write(enc({q[0]: (a[q[0]], q[4]) for q in s.h['a']}, m))

# ---- the ground and the neighbours round a place, 2 cells a metre
class Around:
    def __init__(s, tiles, x, z, r, mine):
        s.x0, s.z0 = x - r, z - r; n = s.n = int(r * 4); K = Image.new('L', (n, n), 3); D = ImageDraw.Draw(K); H = Image.new('F', (n, n), 0.); E = ImageDraw.Draw(H); px = lambda p: [((a - s.x0) * 2, (b - s.z0) * 2) for a, b in p]; s.near = []
        for t in tiles:
            a = t.a; v = i = 0
            for j in range(len(a['gK'])):
                nv, ni = map(int, a['gC'][j]); X = a['gX'][v:v + nv] / Q + t.o; I = a['gI'][i:i + ni].reshape(-1, 3); v += nv; i += ni
                if X[:, 0].max() < x - r or X[:, 0].min() > x + r or X[:, 1].max() < z - r or X[:, 1].min() > z + r: continue
                for f in I: D.polygon(px(X[f]), fill=int(a['gK'][j][0]))
            L = []
            for m in range(len(t.b)):
                if (t.k, m) in mine: continue
                for y, _, X, I in t.b[m]['r']:
                    P = X / Q + t.o
                    if P[:, 0].max() < x - r or P[:, 0].min() > x + r or P[:, 1].max() < z - r or P[:, 1].min() > z + r: continue
                    L.append((y[0] / Q, P, I.reshape(-1, 3))); s.near.append((y[0] / Q, P, I.ravel()))
            for y, P, I in sorted(L, key=lambda q: q[0]):
                for f in I: E.polygon(px(P[f]), fill=float(y))
        s.K = np.asarray(K); s.H = np.asarray(H)
    def at(s, x, z):
        i, j = int((z - s.z0) * 2), int((x - s.x0) * 2); return (int(s.K[i, j]), float(s.H[i, j])) if 0 <= i < s.n and 0 <= j < s.n else (3, 0.)
    def front(s, x0, z0, x1, z1):   # what a wall looks at: (0 a neighbour, 1 the street, 2 the street further off, 3 a yard), an avenue or not
        L = math.hypot(x1 - x0, z1 - z0); nx, nz = (z1 - z0) / L, -(x1 - x0) / L; V = collections.Counter(); W = []
        for u in (.2, .5, .8):
            x, z = x0 + (x1 - x0) * u, z0 + (z1 - z0) * u; f = None; w = 0
            for d in np.arange(1., 60., .5):
                k, h = s.at(x + nx * d, z + nz * d)
                if f is None:
                    if h > 5: f = 0 if d < 8 else 3
                    elif k in (0, 8): f = 1 if d < 14 else 2
                    elif d > 34: f = 3
                if f in (1, 2) and k in (0, 8): w += .5
                elif w: break
                if f in (0, 3): break
            V[3 if f is None else f] += 1; W.append(w)
        return V.most_common(1)[0][0], max(W) >= 13.2

# ---- blocks -> walls and roofs
snap = lambda g: shapely.set_precision(g, 1 / 64)
tidy = lambda g: shapely.set_precision(g, 0).buffer(-.03, join_style=2).buffer(.03, join_style=2)     # no slivers (on its grid a buffer this small may lose the whole block)
def solid(tiers):
    """[(from, to, polygon)] -> walls [x0 z0 x1 z1 y0 y1], roofs [(height, polygon)], undersides [(height, polygon)]"""
    Y = sorted({q[0] for q in tiers} | {q[1] for q in tiers}); W = []; open_ = {}; S = [snap(unary_union([p for a, b, p in tiers if a <= y + 1e-6 and b >= z - 1e-6])) if any(a <= y + 1e-6 and b >= z - 1e-6 for a, b, _ in tiers) else Polygon() for y, z in zip(Y[:-1], Y[1:])]
    for (ya, yb), g in zip(zip(Y[:-1], Y[1:]), S):
        now = {}
        for p in polys(g):
            p = shapely.geometry.polygon.orient(p, 1.0)
            for r in [p.exterior, *p.interiors]:
                c = [tuple(np.round(np.array(q) * 64).astype(int)) for q in r.coords]
                for a, b in zip(c[:-1], c[1:]):
                    if a == b: continue
                    k = a + b
                    if k in open_: now[k] = open_[k]; now[k][5] = yb
                    else: now[k] = [a[0] / 64, a[1] / 64, b[0] / 64, b[1] / 64, ya, yb]; W.append(now[k])
        open_ = now
    R = []; U = []; E = Polygon()
    for i, y in enumerate(Y):
        lo = S[i - 1] if i else E; hi = S[i] if i < len(S) else E
        R += [(y, p) for p in polys(tidy(lo.difference(hi))) if p.area > .6]
        if y > 0 and i: U += [(y, p) for p in polys(tidy(hi.difference(lo))) if p.area > .6]
    return W, R, U

def main():
    L = [e for f in sorted(glob.glob(os.path.join(HERE, 'fixes/*.json'))) for e in json.load(open(f))]; tiles = {}; far = collections.defaultdict(dict); report = []
    def tile(k):
        if k not in tiles: tiles[k] = Tile(k) if os.path.exists(T % k) else None
        return tiles[k]
    key = lambda p: (int(p[0] // 256), int(p[1] // 256)); touched = set()
    def find(p):   # (the point a building goes by may lie a little outside its tile)
        k = key(p); q = [(t, n) for t in (tile((k[0] + i, k[1] + j)) for i in (0, -1, 1) for j in (0, -1, 1)) if t for n in [t.at(*p)] if n is not None]; return q[0] if q else (tile(k), None)
    # only another front
    fronts = 0
    for e in [e for e in L if 'tiers' not in e]:
        t, n = find(e['at'])
        if n is None: print('no building at', e['at'], 'for', e['name']); continue
        b = t.b[n]; I = b['I'] = b['I'].copy(); H = b['H'][0] / Q; fronts += 1
        if 'form' in e: I[0] = FORMS.index(e['form'])
        if 'mat' in e: I[1] = 8 + MATS.index(e['mat'])
        if 'trim' in e: I[2] = int(I[2]) & 252 | e['trim']
        if 'dark' in e: I[2] = int(I[2]) & 243 | e['dark'] << 2
        if 'ground' in e: I[5] = round(e['ground'] * 10)
        if 'floors' in e: I[6] = e['floors']
        if 'storey' in e or 'floors' in e or 'ground' in e: I[4] = round((min(max(e.get('storey') or (H - I[5] / 10 - .7) / max(1, int(I[6]) - 1), 2.5), 7) - 2) * 50)
        for k, v in (('bal', 4), ('keep', 8)):
            if k in e: I[3] = int(I[3]) & 255 - v | (v if e[k] else 0)
        if 'shop' in e:
            w, y, f = b['w']; f = f.copy(); b['w'] = (w, y, f); f &= 239; f[(f & 4 > 0) & ('a' in e['shop']) | (f & 8 > 0) & ('s' in e['shop'])] |= 16; I[3] = int(I[3]) & 254 | (1 if (f & 16).any() else 0)
        if e.get('escape') == 0: w, y, f = b['w']; b['w'] = (w, y, f & 223)      # no fire escape on its front
        touched.add(t.k); far[t.k][n] = I
    L = [e for e in L if 'tiers' in e]
    # first the old ones go, so that no new one takes its neighbour's leftovers for a wall
    for e in L:
        for p in [e['at']] + e.get('gone', []):
            t, n = find(p)
            if n is not None: t.clear(n); touched.add(t.k); far[t.k][n] = None
            elif p is not e['at']: print('no building at', p, 'to take away for', e['name'])
    for e in L:
        x, z = e['at']; t, n = find((x, z)); own = unary_union([Polygon(q[2]).buffer(0) for q in e['tiers']]); c = own.centroid; r = max(own.bounds[2] - own.bounds[0], own.bounds[3] - own.bounds[1]) / 2 + 62
        ks = [k for k in ((i, j) for i in range(int((c.x - r) // 256), int((c.x + r) // 256) + 1) for j in range(int((c.y - r) // 256), int((c.y + r) // 256) + 1)) if tile(k)]
        A = Around([tile(k) for k in ks], c.x, c.y, r, {(t.k, n)}); y00 = min(q[0] for q in e['tiers']); TI = []
        # where it touches a neighbour, the neighbour's wall is the border (measured outlines overlap by a hand or two)
        nb = [(y, unary_union([Polygon(P[I[j:j + 3]]).buffer(.005) for j in range(0, len(I), 3)])) for y, P, I in A.near if y > 3 and own.distance(Polygon(P).envelope) < 1]
        for a, b, p in e['tiers']:
            p = Polygon(p).buffer(0); g = [q for y, q in nb if y > a + 1.5 and q.intersects(p) and q.intersection(p).area < .25 * p.area]
            if g: p = max(polys(p.difference(unary_union(g).buffer(.03, join_style=2)).buffer(-.25, join_style=2).buffer(.25, join_style=2)) or [p], key=lambda q: q.area)
            TI.append((a, b, p.simplify(.06)))
        # an upper block that sticks out by a hand or two ends where the one below does; what sticks out more is meant to
        for i, (a, b, p) in enumerate(TI):
            if a > y00 + .1:
                u = unary_union([q for c0, c1, q in TI if c0 < a - .1 and c1 >= a - .1]); d = p.difference(u).area
                if 0 < d < .13 * p.area: TI[i] = (a, b, max(polys(p.intersection(u)), key=lambda q: q.area).simplify(.06))
        W, R, U = solid(TI); top = max(q[1] for q in TI); main_ = max((y for y, p in R if p.area > .3 * max(q[2].area for q in TI)), default=top); S = e.get('shop', ''); wX, wY, wF = [], [], []; shop = False
        for x0, z0, x1, z1, y0, y1 in W:
            l = math.hypot(x1 - x0, z1 - z0); nx, nz = (z1 - z0) / l, -(x1 - x0) / l
            if l < .12: continue
            hid = min(A.at(x0 + (x1 - x0) * u + nx * .8, z0 + (z1 - z0) * u + nz * .8)[1] for u in (.04, .2, .35, .5, .65, .8, .96)) if l > 1.2 else 0
            if hid > y1 - .3: continue
            if hid > y0 + 1: y0 = hid - .4
            f, wide = A.front(x0, z0, x1, z1) if l > 1 else (2, False); g = y0 < 1
            if not g and f == 1: f = 2
            k = f | (128 if g else 0) | ((4 if wide else 8) if g and f in (1, 2) else 0)
            if g and f in (1, 2) and l > 3.5 and ('a' in S and wide or 's' in S and not wide): k |= 16; shop = True
            wX.append((x0 - t.o[0], z0 - t.o[1], x1 - t.o[0], z1 - t.o[1])); wY.append((y0, y1)); wF.append(k)
        fh = e.get('storey') or (main_ - y00 - e['ground'] - .7) / max(1, e['floors'] - 1); fh = min(max(fh, 2.5), 7.0); v = h1(x, z); kind = e.get('roof')
        fl = (1 if shop else 0) | (2 if U and y00 == 0 and False else 0) | (4 if e.get('bal') else 0) | (8 if e.get('keep') else 0) | int(h1(z, x) * 8) << 4
        I = np.array([FORMS.index(e['form']), 8 + MATS.index(e['mat']), e.get('trim', 0) & 3 | (e.get('dark', 0) & 3) << 2 | int(v * 8) << 4 | int(h1(x + 3, z) * 2) << 7, fl, round((fh - 2) * 50), round(e['ground'] * 10), min(255, e['floors']), 0], np.uint8)
        q16 = lambda a: np.clip(np.round(np.array(a, float) * Q), -32767, 32767).astype(np.int16); RO = []
        for y, p in R:
            X, i = tri(p)
            if len(i) > 2: g = 164 + int(h1(y, x) * 26); RO.append([np.array([round(y * Q)], np.uint16), np.array(kind or [3 if p.area > 400 else 0, g, g - 2, g - 6], np.uint8), q16(X - t.o), i.astype(np.uint16)[:, None]])
        b = dict(I=I, H=np.array([round(main_ * Q), round(top * Q)], np.uint16), X=q16(np.array([x, z]) - t.o), w=(q16(wX).reshape(-1, 4), np.round(np.array(wY) * Q).astype(np.uint16).reshape(-1, 2), np.array(wF, np.uint8)[:, None]), r=RO)
        if n is None: n = len(t.b); t.b.append(b)
        else: b['X'] = t.b[n]['X']; t.b[n] = b
        touched.add(t.k)
        # undersides, once
        a = t.a; keep = []; v0 = i0 = 0; sX, sI = [], []
        for j in range(len(a['sC'])):
            nv, ni = map(int, a['sC'][j]); X = a['sX'][v0:v0 + nv]; q = X.mean(0) / Q + t.o
            if not own.buffer(.5).contains(Point(q)): keep.append(j); sX.append(X); sI.append(a['sI'][i0:i0 + ni])
            v0 += nv; i0 += ni
        sY = [int(a['sY'][j][0]) for j in keep]; sC = [tuple(a['sC'][j]) for j in keep]
        for y, p in U:
            X, i = tri(p)
            if len(i) > 2: sY.append(round(y * Q)); sC.append((len(X), len(i))); sX.append(q16(X - t.o)); sI.append(i.astype(np.uint16)[:, None])
        a['sY'] = np.array(sY, np.uint16)[:, None] if sY else np.zeros((0, 1), np.uint16); a['sC'] = np.array(sC, np.uint16).reshape(-1, 2); a['sX'] = np.concatenate(sX).astype(np.int16) if sX else np.zeros((0, 2), np.int16); a['sI'] = np.concatenate(sI).astype(np.uint16) if sI else np.zeros((0, 1), np.uint16)
        # what stood on the old roof or on the empty lot goes; its own tanks and coolers come
        new = []; P0 = own.buffer(.4)
        for g in e.get('gear', []):
            y = max((y for y, p in R if p.buffer(.3).contains(Point(g[1], g[2]))), default=None)
            if y is None: print('nothing under the', g[0], 'of', e['name']); continue
            k = PROPS.index(g[0]); new.append((k, np.array([round((g[1] - t.o[0]) * Q), round(y * 32), round((g[2] - t.o[1]) * Q)], np.int16), np.array([int(h1(g[1], g[2]) * 255) if g[0] == 'tank' else 0, int(h1(g[2], 1) * 90) if g[0] == 'tank' else round(g[3] * 10), int(I[2]) if g[0] == 'tank' else round(g[4] * 10)], np.uint8)))
        for k in ks:
            u = tile(k); up = y00 > 5
            u.props((lambda kind, px, y, pz: not ((kind in ONROOF and y > 1 or not up and kind not in (1, 2, 23, 24) and y < 1) and P0.contains(Point(px, pz)))), new if u is t else []); touched.add(k)
        far[t.k][n] = (b, [(a_, b_, p) for a_, b_, p in TI], main_, top, e); report.append((e['name'], len(wX), len(RO), len(U), round(top), t.k, n))
    for k in sorted(touched): tile(k).save()
    # ---- the same in the skyline: plain blocks
    buf = open(FAR, 'rb').read(); o = 0; SQ = {}
    while o < len(buf): sx, sz, _, n = struct.unpack_from('<bbHI', buf, o); SQ[sx, sz] = buf[o + 8:o + 8 + n]; o += 8 + n
    want = collections.defaultdict(dict)
    for k, d in far.items():
        for n, v in d.items(): want[k[0] // 4, k[1] // 4][((k[1] % 4) * 4 + k[0] % 4) * 4096 + n] = v
    for s, d in want.items():
        h, a = dec(SQ[s]); ox, oz = s[0] * 1024 + 512, s[1] * 1024 + 512; B = []; w = r = v = i = 0
        for n in range(len(a['bI'])):
            nw, nr = map(int, a['bC'][n]); nv, ni = (int(a['rC'][r:r + nr, j].sum()) for j in (0, 1)); K = int(a['bK'][n][0])
            if K not in d or isinstance(d[K], np.ndarray): B.append((K, d[K] if K in d else a['bI'][n], a['bH'][n], a['bX'][n], *(a[q][w:w + nw] for q in ('wX', 'wY', 'wF')), *(a[q][r:r + nr] for q in ('rY', 'rC', 'rK')), a['rX'][v:v + nv], a['rI'][i:i + ni]))
            w += nw; r += nr; v += nv; i += ni
        q32 = lambda g: np.clip(np.round(np.array(g, float) * 32), -32767, 32767).astype(np.int16)
        for K, val in d.items():
            if val is None or isinstance(val, np.ndarray): continue
            b, TI, main_, top, e = val; TI = [(p_, q_, g.simplify(1.2)) for p_, q_, g in TI if g.area > 60 or q_ - p_ > 20]; W, R, U = solid(TI); W = [m for m in W if math.hypot(m[2] - m[0], m[3] - m[1]) >= 2.5 and m[5] - m[4] > 2]; rY, rC, rK, rX, rI = [], [], [], [], []
            for y, p in R:
                X, t3 = tri(p)
                if len(t3) > 2 and p.area > 8: rY.append(round(y * Q)); rC.append((len(X), len(t3))); rK.append((0, 172, 170, 166)); rX.append(q32(X - [ox, oz])); rI.append(t3.astype(np.uint16))
            fl = [1 | (4 if abs(m[2] - m[0]) < abs(m[3] - m[1]) else 8) | (128 if m[4] < 1 else 0) for m in W]
            B.append((K, b['I'], np.array([round(main_ * Q), round(top * Q)], np.uint16), q32(np.array(e['at']) - [ox, oz]), q32(np.array([m[:4] for m in W]) - [ox, oz, ox, oz]), np.round(np.array([m[4:6] for m in W]) * Q).astype(np.uint16), np.array(fl, np.uint8)[:, None], np.array(rY, np.uint16)[:, None], np.array(rC, np.uint16), np.array(rK, np.uint8), np.concatenate(rX), np.concatenate(rI)[:, None]))
        B.sort(key=lambda b: b[0]); c = lambda j, n: np.concatenate([b[j] for b in B]).astype(a[n].dtype)
        a['bK'] = np.array([b[0] for b in B], np.uint16)[:, None]; a['bI'] = np.array([b[1] for b in B], np.uint8); a['bH'] = np.array([b[2] for b in B], np.uint16); a['bX'] = np.array([b[3] for b in B], np.int16); a['bC'] = np.array([(len(b[4]), len(b[7])) for b in B], np.uint16)
        for j, n in enumerate(('wX', 'wY', 'wF', 'rY', 'rC', 'rK', 'rX', 'rI')): a[n] = c(4 + j, n)
        SQ[s] = enc({q[0]: (a[q[0]], q[4]) for q in h['a']}, {k: v for k, v in h.items() if k != 'a'})
    open(FAR, 'wb').write(b''.join(struct.pack('<bbHI', k[0], k[1], 0, len(v)) + v for k, v in SQ.items()))
    print(len(L), 'buildings and', fronts, 'fronts in', len(touched), 'tiles,', len(want), 'squares of far.bin; walls', sum(r[1] for r in report), 'roofs', sum(r[2] for r in report))
    if '-v' in sys.argv: [print('  %-46s walls %3d roofs %2d under %d top %3d tile %s number %d' % r) for r in report]
if __name__ == '__main__': main()
