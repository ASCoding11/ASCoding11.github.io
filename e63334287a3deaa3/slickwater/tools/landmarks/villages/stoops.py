"""Where a high stoop would leave less than 1.2 m of sidewalk: how far it is from the front door to the curb, for V.stoopFit in villagehouse.js (a steeper flight, or one along the wall, as the old houses on the
narrow streets have). Writes js/city/landmarks/villagestoops.js; run it after shapes.py or rows.py, or when the tiles have changed:   python3 -B tools/landmarks/villages/stoops.py"""
import os, re, sys, json, math, numpy as np, shapely, shapely.geometry as sg
H0 = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H0, '..')]; from tile import load
J = os.path.join(H0, '..', '..', '..', 'js', 'city', 'landmarks', ''); T = {}
def road(tx, tz):   # the roadway in one tile, as polygons
    if (tx, tz) not in T:
        t = load(tx, tz); X = t['gX'] / 64 + np.array([tx * 256 + 128, tz * 256 + 128]); I = t['gI'].reshape(-1); v = i = 0; P = []
        for (n, m), k in zip(t['gC'], t['gK'][:, 0]):
            if k == 0:
                q = X[v + I[i:i + m].reshape(-1, 3)]; P += [p for p in shapely.polygons(q) if p.area > 1e-4]
            v += n; i += m
        T[tx, tz] = shapely.STRtree(P), P
    return T[tx, tz]
def width(x, z, dx, dz, far=9):   # from a point of the wall, along its outward direction, to the first road
    l = sg.LineString([(x, z), (x + dx * far, z + dz * far)]); d = far
    for tx, tz in {(math.floor(a / 256), math.floor(b / 256)) for a, b in l.coords}:
        t, P = road(tx, tz); d = min([d] + [min(math.hypot(a - x, b - z) for a, b in shapely.get_coordinates(l.intersection(P[i]))) for i in t.query(l, 'intersects')])
    return d
def main():
    out, n, seen = {}, 0, 0
    for f in ('villagerows.js', 'villageplain.js', 'villageplainwest.js'):
        for r in re.findall(r'\["[^"]*",-?[\d.]+,-?[\d.]+,\[[-\d.,]+\],[\d.]+,"\w+","(?:fed|greek|ital|neo|queen|ren|ten)",.*', open(J + f).read()):
            r = json.JSONDecoder().raw_decode(r)[0]; bh = r[9]; seen += 1
            if bh < .5 or r[11] & 1: continue
            P = np.array(r[3], float).reshape(-1, 2); i = r[12][0]; a, b = P[i], P[(i + 1) % len(P)]; c = P.mean(0); d = (b - a) / max(1e-6, np.hypot(*(b - a))); o = np.array([d[1], -d[0]]); m = (a + b) / 2
            if shapely.contains_xy(sg.Polygon(P).buffer(0), *(m + o * .3)): o = -o
            w = min(width(*(a + (b - a) * t), *o) for t in (.2, .5, .8)); s = max(1, round(bh / .18))
            n += 1
            if .55 + s * .27 > w - 1.2: out['%s|%d' % (r[0], math.floor(r[1] + .5))] = round(float(w), 1)
    print(seen, 'houses,', n, 'with a stoop,', len(out), 'where it comes too near the curb; narrowest', sorted(out.items(), key=lambda q: q[1])[:8]); return out
if __name__ == '__main__':
    o = main(); open(J + 'villagestoops.js', 'w').write("/* Made by tools/landmarks/villages/stoops.py: house|x -> metres from its front to the curb, where a plain stoop would block the sidewalk. Don't edit. */\nRP.Villages.WALK = " + json.dumps(o, separators=(',', ':')).replace(',"', ',\n"') + ';\n')
