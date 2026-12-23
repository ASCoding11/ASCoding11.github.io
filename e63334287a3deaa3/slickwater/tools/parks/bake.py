"""
Every park, square and plaza from OpenStreetMap, in the game's metres: assets/parks/<id>.json (read by js/city/parks.js).

    python3 -B -I tools/parks/bake.py <folder with osm.pkl> <out folder> [id ...]        (fetch.sh and load.py make osm.pkl)

A file holds, in centimetres from its corner (x0, z0), all as flat lists:
  b  its box in metres [x0, z0, x1, z1] · off: the boxes nobody else plants in
  g  the ground [material, height, outer ring, hole, ...], none of them overlapping (materials: MAT in js/city/parks.js)
  l  lines [kind, height, foot, closed, points]: fence, low (knee-high rail), wall, hedge, kerb, chain, rail
  t  trees [kind, height in dm, x, z ...] · e  benches [x, z, yaw in degrees ...] · p  things {name: [x, z, yaw ...]}
  s  steps [x0, z0, x1, z1 (the top edge), run, y0, y1, number]
  f  places to play [sport or kind, x, z, yaw in degrees, half its length, half its width]
  h  small houses [x, z, half width, half depth, yaw, height in dm, 1 toilets 0 a kiosk]; the index lists their middles, for the City to leave its plain ones out
  n  named things [name, kind, x, z] for whoever builds on it (statues, fountains)
What OpenStreetMap doesn't know (levels, kinds of tree and fence) is in parks.py.
"""
import sys, os, json, math, pickle
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, shapely, shapely.geometry as sg, shapely.ops as so
from shapely import affinity
from parks import PARKS, SKIP
A = math.radians(29.009)
def poly(w):
    q = sg.Polygon(w)
    return q if q.is_valid else q.buffer(0)
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [sg.LineString(g.coords)]
    return [p for q in getattr(g, 'geoms', []) for p in lines(q)]
def bearing(deg):          # a compass bearing (0 north, 90 east) as the game's yaw (0 faces +z, 90 +x), degrees
    r = math.radians(deg); e, n = math.sin(r), math.cos(r)
    return math.degrees(math.atan2(e * math.cos(A) - n * math.sin(A), -(e * math.sin(A) + n * math.cos(A))))
SURF = {'paving_stones': 'pave', 'concrete': 'conc', 'concrete:plates': 'conc', 'asphalt': 'asph', 'wood': 'wood', 'gravel': 'gravel', 'fine_gravel': 'gravel', 'compacted': 'gravel', 'dirt': 'dirt', 'ground': 'dirt', 'sett': 'setts', 'bricks': 'brick',
        'stone': 'pave', 'metal': 'conc', 'sand': 'sand', 'artificial_turf': 'turf', 'grass': 'lawn', 'rubber': 'play', 'tartan': 'track', 'rubbercrumb': 'play'}
def mat(t, c):
    s = SURF.get(t.get('surface', '')); L, U, N, H = t.get('leisure'), t.get('landuse'), t.get('natural'), t.get('highway')
    if N == 'water' or L == 'swimming_pool' or t.get('amenity') == 'fountain': return ('water' if not c.get('noWater') else None), 3
    if L == 'garden' or U == 'flowerbed' or N in ('scrub', 'shrubbery'): return 'bed', 2
    if N == 'bare_rock': return 'rock', 2
    if N == 'wood': return 'wood_', 2
    if U in ('grass', 'recreation_ground', 'meadow', 'village_green') or N == 'grassland': return s if s in ('turf',) else 'lawn', 2
    if L == 'pitch': return s if s in ('turf', 'track', 'lawn') else 'court', 2
    if L == 'dog_park': return s or 'gravel', 2
    if L == 'playground': return s if s and s != 'pave' else 'play', 1
    if N in ('sand', 'beach'): return 'gravel' if c.get('sandIsGravel') else 'sand', 2
    if H in ('pedestrian', 'footway', 'path', 'cycleway') and t.get('area') == 'yes': return (s if s and s != 'pave' else None) or c.get('pave', 'hexa'), 0
    if t.get('man_made') == 'pier': return s or 'conc', 0
    return None, 0
def main():
    src, out = sys.argv[1], sys.argv[2]; want = sys.argv[3:]
    P, W, R = pickle.load(open(os.path.join(src, 'osm.pkl'), 'rb')); byid = {i: w for w, t, i in W}; os.makedirs(out, exist_ok=True)
    Wb = [(w[:, 0].min(), w[:, 1].min(), w[:, 0].max(), w[:, 1].max()) for w, t, i in W]
    Px = np.array([p[0] for p in P]); Pz = np.array([p[1] for p in P]); index = {}; rel = {i: (o, n, t) for o, n, t, i in R}
    f = os.path.join(out, 'index.json')
    if os.path.exists(f) and want: index = json.load(open(f))
    for id, c in PARKS.items():
        if want and id not in want: continue
        # ---- its outline
        o = []
        for q in c.get('of', []):
            if q in byid: o.append(poly(byid[q]))
            elif q in rel: o += [poly(m) for m in so.polygonize([sg.LineString(m) for m in rel[q][0]])] if not all(np.allclose(m[0], m[-1]) for m in rel[q][0]) else [poly(m) for m in rel[q][0]]
        for q in c.get('box', []): o.append(sg.box(*q))
        for q in c.get('poly', []): o.append(poly(np.array(q, float).reshape(-1, 2)))
        O = so.unary_union(o)
        for q in c.get('minus', []): O = O.difference(sg.box(*q))
        if O.is_empty: print('no outline', id); continue
        x0, z0, x1, z1 = O.bounds; x0 = math.floor(x0) - 2; z0 = math.floor(z0) - 2; x1 = math.ceil(x1) + 2; z1 = math.ceil(z1) + 2
        near = [i for i, b in enumerate(Wb) if b[0] < x1 and b[2] > x0 and b[1] < z1 and b[3] > z0]
        # ---- the ground, later ones on top
        L = []; walks = []; rocks = []
        for i in near:
            w, t, n = W[i]
            if n in c.get('drop', []) or t.get('leisure') == 'park' or t.get('layer', '0').startswith('-') or t.get('tunnel') or t.get('building'): continue
            if t.get('highway') and t.get('area') != 'yes':
                if t['highway'] != 'steps' and len(w) > 1: walks.append((sg.LineString(w), t))
                continue
            if len(w) < 4 or not np.allclose(w[0], w[-1]): continue
            m, tier = mat(t, c); m = c.get('as', {}).get(n, m)
            if not m: continue
            q = poly(w).intersection(O)
            if q.area < 0.5: continue
            if m == 'rock': rocks.append(q); continue
            L.append((tier, -q.area, m, q))
        for om, im, t, n in R:
            m, tier = mat(t, c); m = c.get('as', {}).get(n, m)
            if not m or n in c.get('drop', []) or not om or t.get('leisure') == 'park': continue
            try: q = so.unary_union([p for p in so.polygonize(so.unary_union([sg.LineString(k) for k in om]))])
            except Exception: continue
            if not q.intersects(O): continue
            h = so.unary_union([p for p in so.polygonize(so.unary_union([sg.LineString(k) for k in im]))]) if im else sg.Polygon()
            q = q.difference(h).intersection(O)
            if q.area > 0.5: L.append((tier, -q.area, m, q))
        for m, g in c.get('add', []): L.append((9, 0, m, (sg.box(*g) if len(g) == 4 else sg.Point(g[0], g[1]).buffer(g[2], 24) if len(g) == 3 else poly(np.array(g, float).reshape(-1, 2))).intersection(O)))
        if c.get('paths'):       # paths we only know the middle of
            for w, t in walks:
                k = float(t.get('width', '0').split(' ')[0].replace("'", '') or 0) if t.get('width', '0').replace('.', '').isdigit() else 0
                L.append((8, 0, SURF.get(t.get('surface', ''), None) if t.get('surface') not in (None, 'paving_stones') else c.get('pave', 'hexa'), w.buffer((k or c['paths']) / 2).intersection(O)))
        L = [(a, b, c.get('mats', {}).get(m, m) or c.get('pave', 'hexa'), shapely.simplify(q, 0.05)) for a, b, m, q in L]; L.sort(key=lambda e: (e[0], e[1]))
        if c.get('base'): L.insert(0, (-1, 0, c['base'], O))
        # a strip of sidewalk round it (the city's own lawns reach a little further), kept off the roads and off other parks
        rd = [sg.LineString(W[i][0]).buffer({'motorway': 10, 'trunk': 10, 'primary': 9, 'secondary': 9, 'tertiary': 7}.get(W[i][1]['highway'], 5.5)) for i in near if len(W[i][0]) > 1 and W[i][1].get('highway') in ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street')]
        ot = [poly(W[i][0]) for i in near if W[i][1].get('leisure') == 'park' and len(W[i][0]) > 3 and np.allclose(W[i][0][0], W[i][0][-1])]
        sk = O.buffer(c.get('skirt', 1.7), join_style='mitre').difference(so.unary_union([O] + rd + ot)); L.insert(0, (-2, 0, 'conc', sk)) if c.get('skirt', 1.7) and not sk.is_empty else None
        top = sg.Polygon(); G = []
        for tier, _, m, q in reversed(L):
            r = q.difference(top); top = so.unary_union([top, q.buffer(0.005)])
            G += [(m, p) for p in polys(r) if p.area > 0.25]
        # ---- cut by level
        lv = [((sg.box(*g) if len(g) == 4 else sg.Point(g[0], g[1]).buffer(g[2], 32) if len(g) == 3 else poly(np.array(g, float).reshape(-1, 2))), y) for g, y in c.get('levels', [])]
        steps = [list(s) for s in c.get('steps', [])]; sp = []
        for s in steps:
            dx, dz = s[2] - s[0], s[3] - s[1]; l = math.hypot(dx, dz); nx, nz = -dz / l * s[4], dx / l * s[4]; sp.append(sg.Polygon([(s[0], s[1]), (s[2], s[3]), (s[2] + nx, s[3] + nz), (s[0] + nx, s[1] + nz)]))
        SU = so.unary_union(sp) if sp else None; H = []
        for m, p in G:
            if SU is not None: p = p.difference(SU)
            if m == 'bed':                     # beds in terraces round a middle: [x, z, outer radius, inner radius, height]
                for bx, bz, r1, r0, y in c.get('terraces', []):
                    g = sg.Point(bx, bz).buffer(r1, 40).difference(sg.Point(bx, bz).buffer(r0, 40)); k = p.intersection(g); p = p.difference(g); H += [(m, y, q) for q in polys(k) if q.area > 0.1]
            for g, y in reversed(lv):
                k = p.intersection(g); p = p.difference(g)
                H += [(m, y, q) for q in polys(k) if q.area > 0.1]
            H += [(m, 0, q) for q in polys(p) if q.area > 0.1]
        def yat(x, z):
            pt = sg.Point(x, z)
            for g, y in reversed(lv):
                if g.contains(pt): return y
            return 0
        n = lambda v: int(round(v * 100)); flat = lambda q, close=False: [n(v) for k in (list(q.coords)[:-1] if not close else q.coords) for v in (k[0] - x0, k[1] - z0)]
        J = {'b': [x0, z0, x1, z1], 'g': [], 'l': [], 't': [], 'e': [], 'p': {}, 's': [], 'n': [], 'r': []}
        for m, y, q in H:
            q = shapely.simplify(q.buffer(0.012, join_style='mitre'), 0.012)
            for q in polys(q):
                q = sg.polygon.orient(q)
                if q.area > 0.2 and not (y and q.buffer(-0.1).is_empty): J['g'].append([m, n(y), flat(q.exterior)] + [flat(h) for h in q.interiors if poly(np.array(h.coords)).area > 0.1])
        for q in rocks:
            q = shapely.simplify(q, 0.15)
            for q in polys(q):
                if q.area > 1: J['r'].append(flat(q.exterior))
        green = so.unary_union([q for m, y, q in H if m in ('bed', 'lawn', 'wood_')] or [sg.Polygon()]).buffer(0.06).buffer(-0.06)
        # ---- lines
        F = []
        for i in near:
            w, t, k = W[i]; b = t.get('barrier')
            if not b or k in c.get('drop', []) or b in ('gate', 'bollard', 'block', 'guard_rail', 'jersey_barrier', 'rope', 'yes', 'lift_gate', 'handrail', 'cable_barrier'): continue
            if t.get('tunnel') or t.get('layer', '0').startswith('-') or t.get('amenity') == 'fountain' or t.get('natural') == 'water': continue
            q = sg.LineString(w).intersection(O.buffer(0.8)); h = None
            try: h = float(t.get('height', '').split(' ')[0])
            except ValueError: pass
            kind = c.get('kind', {}).get(k) or {'fence': c.get('fence', 'fence'), 'wall': c.get('wall', 'wall'), 'retaining_wall': c.get('wall', 'wall'), 'city_wall': 'wall', 'hedge': 'hedge', 'kerb': 'kerb', 'chain': 'chain'}.get(b)
            if t.get('fence_type') == 'chain_link': kind = 'link'
            if t.get('fence_type') in ('railing',) and kind == 'low': kind = 'fence'
            if not kind: continue
            h = c.get('high', {}).get(kind, h) or {'fence': 1.2, 'low': 0.45, 'wall': 0.5, 'hedge': 0.9, 'kerb': 0.15, 'chain': 0.7, 'link': 3.0, 'iron': 2.2, 'post': 0.9, 'bal': 0.9}[kind]
            F.append((kind, h, q))
        for k, h, g in c.get('lines', []): F.append((k, h, sg.LineString(np.array(g, float).reshape(-1, 2))))
        have = so.unary_union([q for k, h, q in F] or [sg.Polygon()]).buffer(0.9)
        if c.get('edge') and not green.is_empty:
            k, h = c['edge']; e = shapely.simplify(green, 0.08).buffer(-0.12).boundary; e = e.difference(have)
            if c.get('edgeAll') is None: e = e.intersection(O.buffer(-0.5))
            F.append((k, h, e))
        gates = so.unary_union([w.buffer(1.8) for w, t in walks if w.crosses(O.boundary.buffer(0.6))] or [sg.Polygon()])
        if c.get('rim'): k, h = c['rim']; F.append((k, h, shapely.simplify(O.buffer(-c.get('inset', 0.4)), 0.1).boundary.difference(sg.Polygon() if c.get('locked') else gates)))
        for k, h, q in F:
            for q in lines(q):
                if q.length < 0.6: continue
                q = shapely.simplify(q, 0.04 if k == 'wall' else 0.07); a = list(q.coords); m = q.interpolate(0.5, normalized=True); cl = np.allclose(a[0], a[-1])
                J['l'].append([k, n(h), n(max(yat(m.x + u, m.y + v) for u, v in ((0, 0), (.6, 0), (-.6, 0), (0, .6), (0, -.6)))), int(cl), flat(q, True)])
        for s in steps: J['s'].append([n(s[0] - x0), n(s[1] - z0), n(s[2] - x0), n(s[3] - z0), n(s[4]), n(s[5]), n(s[6]), s[7]])
        # ---- things
        sel = np.nonzero((Px > x0) & (Px < x1) & (Pz > z0) & (Pz < z1))[0]; OB = O.buffer(c.get('reach', 0.5)); rng = np.random.default_rng(7); T = []; tk = c.get('trees', [['plane', 15]]); B = []; Q = J['p']; LP = []
        def tree(x, z, big=1.0):
            k = tk[int(rng.integers(len(tk)))]; T.append((x, z)); J['t'].append([k[0], n(x - x0), n(z - z0), int(k[1] * 10 * (0.82 + 0.36 * rng.random()) * big)])
        def bench(x, z, yaw): B.append((x, z)); J['e'].append([n(x - x0), n(z - z0), int(round(yaw)) % 360])
        gb = green.boundary if not green.is_empty else None
        def facing(x, z, t={}):
            d = t.get('direction')
            if d and d.replace('.', '').isdigit(): return bearing(float(d))
            if gb is None: return 0
            pt = sg.Point(x, z); q = so.nearest_points(gb, pt)[0]; dx, dz = q.x - x, q.y - z
            if not green.contains(pt): dx, dz = -dx, -dz
            if math.hypot(dx, dz) < 0.05: q = so.nearest_points(green.buffer(-0.6).boundary, pt)[0] if not green.buffer(-0.6).is_empty else q; dx, dz = x - q.x, z - q.y
            return math.degrees(math.atan2(dx, dz))
        thing = lambda k, x, z, yaw=0: Q.setdefault(k, []).extend([n(x - x0), n(z - z0), int(round(yaw)) % 360])
        for i in sel:
            x, z, t, k = P[i]; pt = sg.Point(x, z)
            if k in c.get('drop', []) or not OB.contains(pt) or t.get('layer', '0').startswith('-') or t.get('level', '0').startswith('-'): continue
            if t.get('natural') == 'tree': tree(x, z)
            elif t.get('amenity') == 'bench': bench(x, z, facing(x, z, t))
            elif t.get('highway') == 'street_lamp': LP.append((x, z)); thing('lamp', x, z)
            elif t.get('amenity') == 'waste_basket': thing('bin', x, z)
            elif t.get('amenity') == 'drinking_water': thing('drink', x, z, facing(x, z))
            elif t.get('leisure') == 'picnic_table': thing('picnic', x, z, 0)
            elif t.get('man_made') == 'flagpole': thing('flag', x, z)
            elif t.get('barrier') in ('bollard', 'block'): thing(t['barrier'], x, z)
            elif t.get('amenity') == 'bicycle_parking': pass
            if t.get('historic') or t.get('tourism') == 'artwork' or t.get('amenity') == 'fountain': J['n'].append([t.get('name', '?'), t.get('artwork_type') or t.get('memorial') or t.get('historic') or 'fountain', round(x, 1), round(z, 1)])
        for i in near:
            w, t, k = W[i]
            if t.get('amenity') == 'bench' and k not in c.get('drop', []):
                q = sg.LineString(w)
                if len(w) > 3 and np.allclose(w[0], w[-1]):   # an outline: along its middle
                    r = np.array(poly(w).minimum_rotated_rectangle.exterior.coords)
                    if np.hypot(*(r[1] - r[0])) < np.hypot(*(r[2] - r[1])): r = r[1:]
                    q = sg.LineString([(r[0] + r[3]) / 2, (r[1] + r[2]) / 2])
                if not OB.contains(q.centroid): continue
                m = max(1, round(q.length / 2.1))
                for j in range(m): p = q.interpolate((j + 0.5) / m, normalized=True); bench(p.x, p.y, facing(p.x, p.y, t))
        edge = shapely.simplify(green, 0.1).boundary.intersection(O.buffer(-1)) if not green.is_empty else sg.Polygon(); far = lambda l, x, z, d: all((x - a) ** 2 + (z - b) ** 2 > d * d for a, b in l)
        def along(step, d, put, lst):
            for q in lines(edge):
                for j in range(int(q.length / step) + 1):
                    p = q.interpolate(min(q.length, j * step + step / 2))
                    if far(lst, p.x, p.y, d): put(p.x, p.y)
        def off(x, z, d):          # a point just inside the green from its edge
            a = math.radians(facing(x, z)); s = -1 if green.contains(sg.Point(x + math.sin(a) * 0.3, z + math.cos(a) * 0.3)) else 1; return x - math.sin(a) * d * s, z - math.cos(a) * d * s
        if c.get('lamps') and len(LP) < 3: along(3, c['lamps'], lambda x, z: (LP.append((x, z)), thing('lamp', x, z)), LP)
        if c.get('benches'):
            e = green.buffer(0.45)
            for q in lines(shapely.simplify(e, 0.1).boundary.intersection(O.buffer(-2.2))):
                L2 = q.length; j = 1.5
                while j < L2 - 1:
                    p = q.interpolate(j); a, b = q.interpolate(j - 0.9), q.interpolate(j + 0.9); dx, dz = b.x - a.x, b.y - a.y; l = math.hypot(dx, dz) or 1; nx, nz = -dz / l, dx / l
                    if green.contains(sg.Point(p.x + nx * 0.8, p.y + nz * 0.8)): nx, nz = -nx, -nz
                    if l > 1.7 and far(LP, p.x, p.y, 1.6) and far(B, p.x, p.y, 1.9) and j % 22 < 22 * c['benches'] and not green.contains(sg.Point(p.x + nx * 2.2, p.y + nz * 2.2)): bench(p.x, p.y, math.degrees(math.atan2(nx, nz)))
                    j += 2.15
        if c.get('ring'):                      # a row of trees inside the edge
            for q in lines(O.buffer(-c.get('ringIn', 2.4)).boundary):
                for j in range(int(q.length / c['ring'])):
                    p = q.interpolate(j * c['ring'])
                    if not gates.contains(p) and far(T, p.x, p.y, 4): tree(p.x, p.y)
        if c.get('plant') or (c.get('plant') is None and green.area > 60 and len(T) < green.area / 150):       # (where nobody has mapped the trees)
            step = c.get('plant') or 8.5; g = green.buffer(-0.9)
            if not g.is_empty:
                a = g.bounds
                for _ in range(int((a[2] - a[0]) * (a[3] - a[1]) / step / step * 9)):
                    x, z = rng.uniform(a[0], a[2]), rng.uniform(a[1], a[3])
                    if g.contains(sg.Point(x, z)) and far(T, x, z, step) and not any(sg.box(*k).contains(sg.Point(x, z)) for k in c.get('open', [])): tree(x, z)
        # ---- places to play, small houses
        def rect(w):
            r = np.array(poly(w).minimum_rotated_rectangle.exterior.coords); a, b = np.hypot(*(r[1] - r[0])), np.hypot(*(r[2] - r[1])); d = (r[1] - r[0]) / a if a >= b else (r[2] - r[1]) / b; m = r[:4].mean(0); return m, d, max(a, b) / 2, min(a, b) / 2
        J['f'] = []; J['h'] = []; cuts = [list(k) for k in c.get('cut', [])]
        for i in near:
            w, t, k = W[i]; L3 = t.get('leisure')
            if len(w) < 4 or not np.allclose(w[0], w[-1]) or k in c.get('drop', []) or t.get('layer', '0').startswith('-') or not O.contains(sg.Point(*poly(w).centroid.coords[0])): continue
            if L3 in ('pitch', 'playground', 'fitness_station') or t.get('playground'):
                (mx, mz), d, hl, hw = rect(w); J['f'].append([t.get('sport', 'any').split(';')[0] if L3 == 'pitch' else L3 or 'playground', n(mx - x0), n(mz - z0), int(round(math.degrees(math.atan2(-d[1], d[0])))), n(hl), n(hw)])
            if ('building' in t or t.get('amenity') in ('toilets', 'kiosk')) and 6 < poly(w).area < 420 and k not in c.get('noHouse', []) and c.get('houses', True):
                (mx, mz), d, hl, hw = rect(w); q = so.nearest_points(sg.Point(mx, mz), so.unary_union([g for g, _ in walks] or [sg.Point(mx, mz + 1)]))[1]
                yaw = math.degrees(math.atan2(-d[1], d[0])); f2 = (math.sin(math.radians(yaw)), math.cos(math.radians(yaw)))
                if (q.x - mx) * f2[0] + (q.y - mz) * f2[1] < 0: yaw += 180
                try: hh = float(t.get('height', '').split(' ')[0])
                except ValueError: hh = 3.6
                if hh > 9: continue
                J['h'].append([n(mx - x0), n(mz - z0), n(hl), n(hw), int(round(yaw)) % 360, int(max(3, min(hh, 5)) * 10), int(t.get('amenity') == 'toilets' or t.get('building') == 'toilets')]); cuts.append([round(mx, 1), round(mz, 1), 4])
        J['off'] = c.get('off') or ([[x0, z0, x1, z1]] if O.area / ((x1 - x0) * (z1 - z0)) > 0.72 else boxes(O, x0, z0, x1, z1))
        for k in ('species', 'bed', 'lampAs'):
            if c.get(k): J[k] = c[k]
        cuts = cuts if J['h'] or c.get('cut') else []
        s = json.dumps(J, separators=(',', ':')); open(os.path.join(out, id + '.json'), 'w').write(s); index[id] = J['b'] + [J.pop('off'), cuts]
        print(f"{id:14} {len(s)//1024:4} kB  ground {len(J['g'])}  lines {len(J['l'])}  trees {len(J['t'])}  benches {len(J['e'])}  lamps {len(LP)}  play {len(J['f'])}  houses {len(J['h'])}  " + ', '.join(f'{a[0]}' for a in J['n'] if a[0] != '?')[:150])
    json.dump(index, open(f, 'w'), separators=(',', ':'))
def boxes(O, x0, z0, x1, z1):       # an odd shape as a few strips
    r = []; n = max(4, min(24, int((z1 - z0) / 12))); h = (z1 - z0) / n
    for i in range(n):
        q = O.intersection(sg.box(x0, z0 + i * h, x1, z0 + (i + 1) * h))
        for p in polys(q):
            b = p.bounds
            if b[2] - b[0] > 1: r.append([round(b[0], 1), round(z0 + i * h, 1), round(b[2], 1), round(z0 + (i + 1) * h, 1)])
    return r
main()
