"""
Takes the roads out of the parks: OpenStreetMap's outline of a park beside a highway often reaches across it (the United Nations' garden goes on to the river), and
then lawns, fences and benches lay on the FDR Drive's lanes. After bake.py, from the game's folder:

    node tools/parks/roadbeds.js /tmp/roads.json ungarden east0 corlears vietnam eastway0 hud14
    python3 tools/parks/offroad.py /tmp/roads.json

What goes: ground on the asphalt within 9 m of a lane, lines there, and trees, benches and things that stand on it or within half a metre. It can run twice.
"""
import json, sys
import shapely.geometry as sg, shapely.ops as so
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type == 'LineString': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in lines(q)]
def pairs(a): return list(zip(a[::2], a[1::2]))
def flat(c): return [round(v) for p in c for v in p]
D = json.load(open(sys.argv[1]))
for k, d in D.items():
    f = 'assets/parks/%s.json' % k; J = json.load(open(f)); x0, z0 = J['b'][:2]
    loc = lambda a: [((x - x0) * 100, (z - z0) * 100) for x, z in pairs(a)]
    tri = [q for q in (sg.Polygon(loc(t)) for t in d['road']) if q.area > 1]
    road = so.unary_union([q.buffer(3) for q in tri]).intersection(so.unary_union([sg.LineString(loc(l)).buffer(900) for l in d['lanes']])); wide = road.buffer(50)
    n = dict(ground=0, lines=0, trees=0, benches=0, things=0); G = []
    for g in J['g']:
        p = sg.Polygon(pairs(g[2]), [pairs(h) for h in g[3:]]).buffer(0)
        if not p.intersects(road): G.append(g); continue
        q = p.difference(road); n['ground'] += p.area - q.area
        for o in polys(q.simplify(4)):
            if o.area > 5000 and not o.buffer(-12).is_empty: G.append([g[0], g[1], flat(o.exterior.coords[:-1])] + [flat(i.coords[:-1]) for i in o.interiors if sg.Polygon(i).area > 2000])
    J['g'] = G; L = []
    for l in J['l']:
        c = pairs(l[4]); s = sg.LineString(c + c[:1] if l[3] else c)
        if not s.intersects(wide): L.append(l); continue
        r = s.difference(wide); n['lines'] += s.length - r.length; m = so.linemerge(r) if r.geom_type == 'MultiLineString' else r
        L += [[l[0], l[1], l[2], 0, flat(o.coords)] for o in lines(m) if o.length > 100]
    J['l'] = L; on = lambda x, z: wide.contains(sg.Point(x, z))
    T = [t for t in J['t'] if not on(t[1], t[2])]; n['trees'] = len(J['t']) - len(T)
    J['t'] = T; a = len(J['e']); J['e'] = [e for e in J['e'] if not on(e[0], e[1])]; n['benches'] = a - len(J['e'])
    for name, p in J['p'].items():
        q = [v for i in range(0, len(p), 3) if not on(p[i], p[i + 1]) for v in p[i:i + 3]]; n['things'] += (len(p) - len(q)) // 3; J['p'][name] = q
    left = [('steps', s[:2]) for s in J['s'] if on(*s[:2])] + [('play', s[1:3]) for s in J['f'] if on(*s[1:3])] + [('house', s[:2]) for s in J['h'] if on(*s[:2])]
    json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); n['ground'] = round(n['ground'] / 1e4); n['lines'] = round(n['lines'] / 100); print(k, n, 'still on the road:', left)
