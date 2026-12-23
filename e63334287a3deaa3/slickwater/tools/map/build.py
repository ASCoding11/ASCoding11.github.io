"""Makes what the big map draws, from the City's and the State's open data and the game's own tiles:

  assets/map/map.json     coast, parks, lakes, piers (outlines); names of parks, squares and waters; subway lines and stops; the famous places
  assets/map/houses.bin   the outline and height of every building on Manhattan and Roosevelt Island (gzip; read when you zoom in)

    mkdir -p WORK && cd WORK && python3 -B <here>/build.py fetch     downloads three small tables (once)
    python3 -B <here>/build.py houses | land | all                   run it in WORK; writes into the game's folder

Needs numpy, pillow, shapely, pyproj. All lengths in the files: decimetres (map.json) and quarter metres (houses.bin). places.txt here holds the
words on the places' cards; names.txt the names of squares, waters and quarters' corners that no table has.
Sources: NYC Open Data (parks, footprints through assets/city), data.ny.gov (subway stations and lines): free to use, see credits/screens.md.
"""
import gzip, json, os, struct, sys
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '..', '..'); sys.path[:0] = [os.path.join(HERE, '..', 'city'), os.path.join(HERE, '..', 'landmarks')]
import numpy as np
from shapely.geometry import Polygon, MultiPolygon, LineString, MultiLineString, Point, box, shape
from shapely.ops import unary_union, linemerge
from shapely import affinity
X0, Z0, PX = -1792, -5376, 4
OUT = os.path.join(GAME, 'assets', 'map')

def fetch():
    import urllib.request
    for f, u in (('st.json', 'https://data.ny.gov/resource/39hk-dx4f.json?$limit=600&$select=station_id,complex_id,stop_name,borough,daytime_routes,gtfs_latitude,gtfs_longitude'), ('lines.json', 'https://data.ny.gov/resource/s692-irgq.geojson?$limit=100'),
                 ('parks.json', "https://data.cityofnewyork.us/resource/enfh-gkve.json?$limit=700&$where=borough='M'&$select=signname,typecategory,acres,multipolygon")):
        open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'map-builder/1.0'}), timeout=90).read()); print(f, os.path.getsize(f))

def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]

# ---- the overview picture (assets/city/map.png), traced and smoothed
def traced():
    from PIL import Image
    A = np.array(Image.open(os.path.join(GAME, 'assets/city/map.png')).convert('RGB')).astype(int); A = (A[..., 0] << 16) | (A[..., 1] << 8) | A[..., 2]
    KEY = [0x14304a, 0x7f8490, 0xaab0ba, 0x3f6b45, 0x2b5f7d, 0x4c566b, 0x5a6580, 0x6f7ca0, 0x8a7864, 0x7a6a52]; K = np.full(A.shape, 1)
    for i, k in enumerate(KEY): K[A == k] = i
    def trace(mask, sm, tol, least):
        bs = []
        for j in range(mask.shape[0]):
            r = np.diff(np.concatenate([[0], mask[j].astype(np.int8), [0]])); a = np.where(r == 1)[0]; b = np.where(r == -1)[0]
            bs += [box(X0 + p * PX, Z0 + j * PX, X0 + q * PX, Z0 + (j + 1) * PX) for p, q in zip(a, b)]
        g = unary_union(bs).buffer(sm).buffer(-2 * sm).buffer(sm).simplify(tol); return [Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > least]) for p in polys(g) if p.area > least]
    return {'land': trace(K != 0, 3, 2.2, 400), 'lake': trace(K == 4, 2.5, 1.6, 250), 'pier': trace(K == 8, 2, 1.5, 300), 'green': trace((K == 3) | (K == 4) | (K == 9), 3, 2.2, 900), 'sport': trace(K == 9, 2, 2, 600)}

def dm(r): return [int(v) for p in r for v in (round(p[0] * 10), round(p[1] * 10))]
def pack(r):   # a ring or a line: first point, then steps
    a = dm(r); return a[:2] + [a[i] - a[i - 2] for i in range(2, len(a))]
def rings(ps): return [[pack(list(p.exterior.coords)[:-1])] + [pack(list(h.coords)[:-1]) for h in p.interiors] for p in ps]

ROUTE = {'1': 0, '2': 0, '3': 0, '4': 1, '5': 1, '6': 1, '7': 2, 'A': 3, 'C': 3, 'E': 3, 'B': 4, 'D': 4, 'F': 4, 'M': 4, 'N': 5, 'Q': 5, 'R': 5, 'W': 5, 'J': 6, 'Z': 6, 'L': 7, 'S': 8, 'G': 9}

def land():
    from common import wll
    T = traced(); man = max((p for p in T['land']), key=lambda p: p.intersection(box(-300, -5000, 900, 6500)).area); W = {k: rings(v) for k, v in T.items()}; print({k: len(v) for k, v in T.items()})
    # parks with names: the City's own outlines, where they are on the map
    P = []; area = box(X0, Z0, X0 + 1664 * PX, Z0 + 3136 * PX)
    for q in json.load(open('parks.json')):
        if 'multipolygon' not in q: continue
        g = unary_union([Polygon(np.column_stack(wll(*np.array(r[0]).T))).buffer(0) for r in q['multipolygon']['coordinates']]).intersection(area)
        if g.area < 500: continue
        big = max(polys(g), key=lambda p: p.area); c = big.representative_point() if not big.contains(big.centroid) else big.centroid; n = q.get('signname') or ''
        P.append({'n': n, 'a': round(g.area), 'x': round(c.x), 'z': round(c.y), 'r': rings([p.simplify(1.5) for p in polys(g) if p.area > 300]), 'b': [round(v) for v in big.bounds]})
    P.sort(key=lambda p: -p['a'])
    # subway: tracks of one colour together, thinned; stops that belong together as one
    L = {}
    for f in json.load(open('lines.json'))['features']:
        k = ROUTE.get(f['properties']['service'][0]); s = f['properties']['service']
        if k is None or s in ('SF', 'SR', 'SIR'): continue
        for r in f['geometry']['coordinates']:
            g = LineString(np.column_stack(wll(*np.array(r).T))).intersection(area)
            for l in ([g] if g.geom_type == 'LineString' else list(getattr(g, 'geoms', []))):
                if l.geom_type == 'LineString' and l.length > 30: L.setdefault(k, []).append(l.simplify(3))
    SUB = []
    for k, ls in sorted(L.items()):   # what runs within 14 m of a line that is already there isn't drawn again
        have = None; ls.sort(key=lambda l: -l.length); keep = []
        for l in ls:
            g = l if have is None else l.difference(have); g = [g] if g.geom_type == 'LineString' else list(getattr(g, 'geoms', []))
            g = [q for q in g if q.geom_type == 'LineString' and q.length > 60]; keep += g
            if g: b = unary_union([q.buffer(14, quad_segs=2) for q in g]); have = b if have is None else have.union(b)
        SUB.append([k, [pack(q.coords) for q in keep]]); print('line', k, len(keep), sum(len(q.coords) for q in keep))
    C = {}
    for s in json.load(open('st.json')):
        x, z = (float(v) for v in wll(float(s['gtfs_longitude']), float(s['gtfs_latitude'])))
        if not (area.contains(Point(x, z))): continue
        c = C.setdefault(s['complex_id'], {'n': [], 'r': [], 'x': [], 'z': [], 'm': s['borough'] == 'M'}); c['n'].append(s['stop_name']); c['x'].append(x); c['z'].append(z); c['r'] += [r for r in s['daytime_routes'].split() if r not in c['r']]
    ST = [[max(c['n'], key=c['n'].count), ''.join(r[0] for r in sorted(set(c['r']), key=lambda r: (ROUTE[r[0]], r))), round(sum(c['x']) / len(c['x'])), round(sum(c['z']) / len(c['z'])), 1 if c['m'] else 0] for c in C.values()]
    return {'v': 1, 'land': W['land'], 'man': rings([man.simplify(3)])[0][0], 'lake': W['lake'], 'pier': W['pier'], 'green': W['green'], 'sport': W['sport'], 'parks': P, 'sub': SUB, 'stops': sorted(ST), 'names': names(wll), 'places': places()}, man

def names(wll):   # names.txt: kind | English | Spanish ('' the same) | latitude | longitude | how far out it shows (1 first)
    out = []
    for l in open(os.path.join(HERE, 'names.txt'), encoding='utf-8'):
        q = [v.strip() for v in l.split('|')]
        if len(q) < 6 or l[0] == '#': continue
        x, z = (float(v[1:]) for v in q[3:5]) if q[3][0] == '@' else (float(v) for v in wll(float(q[4]), float(q[3]))); out.append([q[0], q[1], q[2], round(x), round(z), int(q[5])])
    return out

def places():   # places.txt: id | sort | English name | Spanish name | English line | Spanish line   (a name left out: the one in known.json; places of js/places.js stand where that says)
    import re
    G = {m[0]: m for m in re.findall(r"^  (\w+): \{ x: (-?[\d.]+), z: (-?[\d.]+).*?name: (?:'(.*?)'|\"(.*?)\") \}", open(os.path.join(GAME, 'js', 'places.js'), encoding='utf-8').read(), re.M)}
    K = {q['id']: q for q in json.load(open(os.path.join(HERE, '..', 'landmarks', 'known.json')))}; out = []; seen = set()
    for l in open(os.path.join(HERE, 'places.txt'), encoding='utf-8'):
        q = [v.strip() for v in l.rstrip('\n').split('|')]
        if len(q) < 6 or l[0] == '#': continue
        i = q[0]; k = K.get(i)
        if not k and i in G: m = G[i]; k = {'name': m[3] or m[4], 'x': float(m[1]), 'z': float(m[2]), 'tier': 'G'}
        if not k and len(q) > 7: k = {'name': q[2], 'x': float(q[6]), 'z': float(q[7]), 'tier': 'A'}
        if not k: print('no such place:', i); continue
        x, z = k['x'], k['z']; tier = {'G': 0, 'A': 1}.get(k['tier'], 2)
        if i in seen: print('twice:', i)
        seen.add(i); out.append([i, q[1], q[2] or k['name'], q[3], round(x), round(z), tier, q[4], q[5]])
    left = [i for i in K if i not in seen]; print(len(out), 'places;', len(left), 'without words:', ' '.join(left[:40])); return out

def houses(man=None):
    import tile
    T = json.load(open(os.path.join(GAME, 'assets/city/tiles.json'))); O = []; nb = nv = 0
    if man is None: man = max(traced()['land'], key=lambda p: p.intersection(box(-300, -5000, 900, 6500)).area)
    keep = unary_union([man.buffer(6), box(1850, -3400, 2320, -150)])
    for tx, tz in sorted(map(tuple, T)):
        if not keep.intersects(box(tx * 256, tz * 256, tx * 256 + 256, tz * 256 + 256)): continue
        t = tile.load(tx, tz); ry = rv = ri = 0; rs = []; I = t['rI'].reshape(-1)
        for b in range(len(t['bI'])):
            nr = int(t['bC'][b][1]); g = []; top = 0
            for k in range(nr):
                n = int(t['rC'][ry + k][0]); m = int(t['rC'][ry + k][1]); g.append(tile.ring(t['rX'][rv:rv + n] / 64., I[ri:ri + m])); ri += m; top = max(top, float(t['rY'].reshape(-1)[ry + k]) / 64); rv += n
            ry += nr; u = unary_union([Polygon(p).buffer(0.05, join_style=2) for p in g if len(p) > 2]).buffer(-0.05, join_style=2).simplify(0.6)
            for p in polys(u):
                if p.area < 12 or not keep.contains(affinity.translate(p, tx * 256 + 128, tz * 256 + 128).representative_point()): continue
                q = [[max(-32767, min(32767, round(v * 4))) for v in c] for c in list(p.exterior.coords)[:-1]]
                if len(q) > 254: p2 = p.simplify(2); q = [[round(v * 4) for v in c] for c in list(p2.exterior.coords)[:-1]][:254]
                rs.append((min(255, int(top / 2)), q)); nb += 1; nv += len(q)
        O.append((tx, tz, rs))
    # planar, so it packs well: tiles (x, z, count), then points in each ring, heights, then all x steps, all z steps
    H = b''.join(struct.pack('<hhH', x, z, len(r)) for x, z, r in O); n = bytes(len(q) for _, _, r in O for _, q in r); h = bytes(t for _, _, r in O for t, _ in r); X = []; Z = []
    for _, _, r in O:
        for _, q in r: px = pz = 0; [(X.append(a - px), Z.append(b - pz), (px := a), (pz := b)) for a, b in q]
    pl = lambda V: (lambda a: (a & 255).astype(np.uint8).tobytes() + (a >> 8 & 255).astype(np.uint8).tobytes())(np.array(V, np.int64)); raw = struct.pack('<III', len(O), nb, nv) + H + n + h + pl(X) + pl(Z)
    f = os.path.join(OUT, 'houses.bin'); open(f, 'wb').write(gzip.compress(raw, 9, mtime=0)); print(nb, 'houses', nv, 'corners', len(raw) >> 10, 'KB,', os.path.getsize(f) >> 10, 'KB packed')

if __name__ == '__main__':
    w = sys.argv[1] if len(sys.argv) > 1 else 'all'; os.makedirs(OUT, exist_ok=True); man = None
    if w == 'fetch': fetch()
    if w in ('land', 'all'):
        D, man = land(); f = os.path.join(OUT, 'map.json'); json.dump(D, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(os.path.getsize(f) >> 10, 'KB,', len(gzip.compress(open(f, 'rb').read())) >> 10, 'KB as sent'); [print(k, len(json.dumps(v)) >> 10, end='  ') for k, v in D.items()]; print()
    if w in ('houses', 'all'): houses(man)
