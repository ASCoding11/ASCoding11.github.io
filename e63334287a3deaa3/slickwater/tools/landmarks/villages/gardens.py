"""The community gardens of the Villages: where each lies, its fence and gate, its beds, path, shed and shrubs, for js/city/landmarks/villagesgreens.js.
    curl 'https://data.cityofnewyork.us/resource/p78i-pat6.json?$limit=700&$where=borough=%27M%27' -o gardens.json        (GreenThumb Garden Info, NYC Parks: the outlines and the names are real)
    OUT=/tmp/heights Q=low node tests/play.js tools/landmarks/heights.js                                              (what stands in the game)
    python3 -B tools/landmarks/villages/gardens.py gardens.json /tmp/heights
The layout inside is ours, except for what is written in KNOWN: nobody has published plans, and from the air the trees hide them. Trees are left out here: the page looks for them itself."""
import sys, os, json, gzip, math, re, random
H0 = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(H0, '..', '..', '..'); sys.path[:0] = [os.path.join(ROOT, 'tools', 'city')]
import numpy as np, shapely, shapely.geometry as sg, shapely.ops as so
from common import polys
W, H = 4400, 8500; HT = np.frombuffer(gzip.open(sys.argv[2] + '.bin').read(), np.uint16)[:W * H].reshape(H, W) / 50.
def high(x, z): return HT[(np.asarray(z) + 1300).astype(int), (np.asarray(x) + 1500).astype(int)] > 1.4
R = json.load(open(os.path.join(ROOT, 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10
ROADS = shapely.STRtree(RL := [sg.LineString([N[e[0]][:2], N[e[1]][:2]]) for e in R['E'] if 1100 < N[e[0]][0] < 2750 and 2400 < N[e[0]][1] < 3700])
def road(x, z): p = sg.Point(x, z); return RL[ROADS.nearest(p)].distance(p)
# what the game calls it, how it is laid out (plots: beds for the neighbours; grove: a path between shrubs; stage: an open place with seats), the fence, what stands in it
KNOWN = {
    'La Plaza Cultural': ('La Plaza Cultural', 'stage', 'link', ['stage', 'gazebo', 'shed', 'tins']), '6th Street & Avenue B': ('6th & B Garden', 'plots', 'iron', ['stage', 'pergola', 'shed', 'pond']),
    'Francisco': ('9th Street Garden', 'grove', 'iron', ['pond', 'gazebo', 'casita', 'shed']), 'Green Oasis': ('Green Oasis', 'grove', 'iron', ['gazebo', 'pond', 'stage', 'shed']), 'El Jardin del Paraiso': ('El Jardin del Paraiso', 'stage', 'iron', ['pond', 'casita', 'stage', 'shed']),
    'Liz Christy': ('Liz Christy Garden', 'grove', 'wood', ['pond', 'pergola', 'shed']), '6BC': ('6BC Botanical Garden', 'grove', 'iron', ['pond', 'pergola', 'shed']), 'Creative Little': ('Creative Little Garden', 'grove', 'iron', ['pond']),
    'Brisas': ('Brisas del Caribe', 'plots', 'white', ['casita']), 'Le Petit': ('Le Petit Versailles', 'stage', 'iron', ['pergola', 'stage']), 'Firemen': ("Firemen's Memorial Garden", 'stage', 'iron', ['pergola', 'stage', 'shed']), 'Vamos': ('Vamos a Sembrar', 'plots', 'iron', ['casita']),
    'Parque': ('Parque de Tranquilidad', 'grove', 'iron', ['pergola', 'pond']), 'El Sol Brillante Garden': ('El Sol Brillante', 'plots', 'iron', ['gazebo', 'shed']), 'Orchard Alley': ('Orchard Alley', 'plots', 'iron', ['pergola', 'shed', 'stage']), 'Kenkeleba': ('Kenkeleba Garden', 'stage', 'iron', ['shed', 'pergola']),
    'Campos': ('Campos Garden', 'plots', 'iron', ['gazebo', 'shed']), 'East Side Outside': ('East Side Outside', 'plots', 'link', ['shed', 'pergola']), 'Carmen': ('Carmen Pabon Garden', 'plots', 'iron', ['casita']), '11th Street': ('11th Street Garden', 'grove', 'iron', ['pergola'])}
SKIP = ('Third Street Children', 'Dorothy', 'Relaxation', 'Siempre', 'Forsyth', "M'finda", 'Clinton', "Children's Magical")   # a school's yard, a building site, south of Houston Street
SIZE = {'stage': (5.2, 3.4), 'gazebo': (3.8, 3.8), 'casita': (3.6, 3.8), 'shed': (3.2, 2.6), 'pergola': (4.4, 3.2), 'pond': (4.6, 3.6), 'tins': (0, 0)}
out = []
for g in json.load(open(sys.argv[1])):
    n = g.get('gardenname', '')
    if 'multipolygon' not in g or n.startswith(SKIP): continue
    P = so.unary_union(polys(g['multipolygon'])); P = P if P.geom_type == 'Polygon' else max(P.geoms, key=lambda p: p.area); P = sg.Polygon(P.exterior).simplify(.4); c = P.centroid
    if not (1180 < c.x < 2650 and 2500 < c.y < 3560): continue
    rnd = random.Random(n); P = sg.polygon.orient(P, 1); Q = list(P.exterior.coords); E = []
    def side(a, b):   # a piece of the edge: at a street, open to a yard, or a wall
        l = math.hypot(b[0] - a[0], b[1] - a[1]); u = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); o = (u[1], -u[0]); S = []
        for i in range(max(1, int(l / 1.0))):
            t = (i + .5) / max(1, int(l / 1.0)); x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; y = any(high(x + o[0] * d, z + o[1] * d) for d in (.6, 1.6)); S.append(0 if y else 1 if road(x + o[0] * 2, z + o[1] * 2) < 13 and road(x + o[0] * 2, z + o[1] * 2) < road(x, z) - 1 else 2)
        return l, o, S
    for a, b in zip(Q, Q[1:]):
        if math.hypot(b[0] - a[0], b[1] - a[1]) < .8: continue
        l, o, S = side(a, b); k = len(S); i = 0
        while i < k:
            j = i
            while j < k and S[j] == S[i]: j += 1
            if S[i] and (j - i) * l / k > 1.2: E.append((S[i], tuple(a[m] + (b[m] - a[m]) * i / k for m in (0, 1)), tuple(a[m] + (b[m] - a[m]) * j / k for m in (0, 1)), o, (j - i) * l / k))
            i = j
    F = [e for e in E if e[0] == 1]
    if not F: print('no street', n, [round(v) for v in P.bounds]); continue
    f = max(F, key=lambda e: e[4]); cx, cz = (f[1][0] + f[2][0]) / 2, (f[1][1] + f[2][1]) / 2; yaw = math.atan2(f[3][0], f[3][1]); C, S_ = math.cos(yaw), math.sin(yaw)
    def loc(p): x, z = p[0] - cx, p[1] - cz; return x * C - z * S_, x * S_ + z * C            # x along the street, z out to it; the garden lies at z < 0
    def wor(x, z): return cx + x * C + z * S_, cz + z * C - x * S_
    L = sg.Polygon([loc(p) for p in Q]); inn = L.buffer(-.35); b = L.bounds; used = []
    def free(x, z, w, d, m=0):
        r = sg.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2)
        if not inn.contains(r) or any(r.intersects(u) for u in used): return False
        X, Z = np.meshgrid(np.linspace(x - w / 2, x + w / 2, max(2, int(w) + 1)), np.linspace(z - d / 2, z + d / 2, max(2, int(d) + 1))); a = [wor(p, q) for p, q in zip(X.ravel(), Z.ravel())]; return not high([p[0] for p in a], [p[1] for p in a]).any()
    def take(x, z, w, d): used.append(sg.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2))
    k = next((v for q, v in KNOWN.items() if q in n), None) or (re.sub(r' \(.*|, Inc\.|-Armando Perez', '', n), rnd.choice(['plots', 'plots', 'grove']), 'link' if rnd.random() < .2 else 'iron', rnd.sample(['casita', 'shed', 'gazebo', 'pergola', 'pond'], 1 if P.area < 260 else 2)); name, how, fence, things = k; I = []
    # the ground: strips of earth and wood chips, 2 m deep, as wide as the lot is there
    z = b[3]
    while z > b[1] + .3:
        d = min(2., z - b[1]); s = L.intersection(sg.LineString([(b[0] - 1, z - d / 2), (b[2] + 1, z - d / 2)]))
        for q in getattr(s, 'geoms', [s]):
            if q.length > .6:   # (not under a house that stands over the line)
                xs = [q.bounds[0] + .5 * i for i in range(int(q.length / .5) + 1)]; ok = [not high(*[np.array([v]) for v in wor(x, z - d / 2)])[0] for x in xs]; i = 0
                while i < len(ok):
                    j = i
                    while j < len(ok) and ok[j] == ok[i]: j += 1
                    if ok[i] and j - i > 1: x0, x1 = xs[i], min(xs[i] + (j - i) * .5, q.bounds[2]); I.append(['g', (x0 + x1) / 2, z - d / 2, x1 - x0, d])
                    i = j
        z -= d
    # the way in, to the back; a bend now and then in a grove
    gate = min((x for x in np.arange(-f[4] / 2 + 1.4, f[4] / 2 - 1.3, .4)), key=lambda x: (not all(free(x, -v, 1.2, 1) for v in (1.2, 2.4, 3.6)), abs(x - (.12 * f[4] if how == 'plots' else -.1 * f[4]))), default=0); x = gate; z = -.0; path = []; small = L.area < 300
    def near(w, d, at):   # the free place nearest to a point, touching no path
        best = None
        for x in np.arange(b[0] + w / 2, b[2] - w / 2 + .1, .5):
            for v in np.arange(b[1] + d / 2, b[3] - d / 2, .5):
                r = math.hypot(x - at[0], v - at[1])
                if (best is None or r < best[0]) and free(x, v, w, d): best = (r, x, v)
        return best and best[1:]
    back = [(b[0], b[1]), (b[2], b[1]), (b[0], (b[1] + b[3]) / 2), (b[2], (b[1] + b[3]) / 2)]; mid = ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
    def things_():
        for i, t in enumerate(things):
            if t == 'tins': I.append(['tins', 0, 0]); continue
            w, d = SIZE[t]; p = near(w, d, mid if t in ('stage', 'pond') else back[i % 4])
            if not p: continue
            q = min(path or [(gate, 0)], key=lambda q: math.hypot(q[0] - p[0], q[1] - p[1])); a = 0 if t in ('shed',) or abs(q[0] - p[0]) < abs(q[1] - p[1]) and w != d else (0 if abs(q[0] - p[0]) < abs(q[1] - p[1]) else math.copysign(math.pi / 2, q[0] - p[0])) if w == d or t == 'casita' else 0
            I.append([t, p[0], p[1], a]); take(p[0], p[1], w, d)
    if small: things_()
    x = gate; z = -.0
    while z > b[1]:
        w = 1.25; nx = x + (rnd.uniform(-.9, .9) if how == 'grove' and z < -3 else 0); nx = nx if free(nx, z - 1.1 - .4, w, 1.4) else x
        if not free(nx, z - 1.1 - .4, w, 1.4) and z < -1: break
        path.append((nx, z - 1)); I.append(['p', (x + nx) / 2, z - 1, 1.35, 2.25, math.atan2(nx - x, -2.) - math.pi if nx != x else 0]); take(nx, z - 1, 1.3, 2.); x = nx; z -= 2
    if not path: path = [(gate, -1)]
    # one or two ways across a big one
    for v in ([-.5 * (b[3] - b[1])] if L.area > 420 else []) + ([-.25 * (b[3] - b[1])] if L.area > 1200 else []):
        px = min(path, key=lambda q: abs(q[1] - v)); 
        for s in (-1, 1):
            x = px[0] + s * 1.7
            while free(x, px[1], 2, 1.2): I.append(['p', x, px[1], 2.05, 1.3, 0]); take(x, px[1], 2, 1.2); path.append((x, px[1])); x += 2 * s
    if not small: things_()
    # benches by the path, a table
    for q in path[2::4]:
        for s in rnd.sample((-1, 1), 2):
            if free(q[0] + s * 1.15, q[1], .6, 2): I.append(['bench', q[0] + s * 1.15, q[1], -s * math.pi / 2]); take(q[0] + s * 1.15, q[1], .8, 2.); break
    if L.area > 200 and (p := near(2.6, 2.6, mid)): I.append(['table', p[0], p[1], rnd.uniform(0, 3)]); take(p[0], p[1], 2.6, 2.6)
    if how != 'grove':
        v = b[3] - 2.2 - (6 if how == 'stage' else 0)
        while v > b[1] + .8:
            x = b[0] + 1.6
            while x < b[2] - 1.3:
                if free(x, v, 2.5, 1.3) and rnd.random() < (.9 if how == 'plots' else .42): I.append(['bed', x, v, 0]); take(x, v, 2.6, 1.4); x += 3.3
                else: x += .4
            v -= 2.55
    # shrubs: a hem along every edge, thick in a grove
    for v in np.arange(b[1] + .6, b[3] - .4, 1.15):
        for x in np.arange(b[0] + .6, b[2] - .5, 1.15):
            x1, v1 = x + rnd.uniform(-.35, .35), v + rnd.uniform(-.35, .35); e = L.exterior.distance(sg.Point(x1, v1)); p = .85 if e < 1.3 else .62 if how == 'grove' else .1
            if rnd.random() < p and free(x1, v1, .5, .5): I.append(['s', x1, v1, rnd.randrange(8)])
    ed = [[e[0]] + [round(v, 2) for p in (e[1], e[2]) for v in loc(p)] for e in E]; main = E.index(f)
    out.append([name, how, fence, round(cx, 2), round(cz, 2), round(yaw, 4), round(L.area), main, round(gate, 2), ed, [[i[0]] + [round(v, 2) for v in i[1:]] for i in I]])
out.sort(key=lambda g: (g[3], g[4])); s = ',\n'.join('  ' + json.dumps(g, ensure_ascii=False, separators=(',', ':')) for g in out)
open(os.path.join(ROOT, 'js', 'city', 'landmarks', 'villagesgreensdata.js'), 'w').write('/* Made by tools/landmarks/villages/gardens.py: do not edit. [name, layout, fence, x, z, yaw, m2, main edge, gate, edges [1 street / 2 yard, x0, z0, x1, z1], things] */\nRP.Villages.GREENS = [\n' + s + '\n];\n')
from collections import Counter
for g in out: print(g[0][:28].ljust(28), g[1], g[2], g[3:7], 'gate', g[8], dict(Counter(i[0] for i in g[10])))
print(len(out), 'gardens', len(s), 'bytes')
