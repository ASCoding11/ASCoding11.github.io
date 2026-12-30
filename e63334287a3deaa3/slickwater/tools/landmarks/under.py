"""what lies under each East River bridge, metre by metre along it: land (L), water (.) or no tile (-), a letter each 20 m.  python3 under.py"""
import os, re, numpy as np, shapely, shapely.geometry as sg
from tile import load
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'city', 'decks.py')).read(); T = {}
def land(x, z):
    k = (int(x // 256), int(z // 256))
    if k not in T:
        try: t = load(*k)
        except FileNotFoundError: T[k] = None; return '-'
        o = [k[0] * 256 + 128, k[1] * 256 + 128]; v = 0; L = []
        for i in range(len(t['gK'])):
            n = int(t['gC'][i][0]); p = t['gX'][v:v + n] / 64. + o; v += n
            if n > 2: L.append(sg.Polygon(p).buffer(0))
        T[k] = shapely.STRtree(L)
    return '-' if T[k] is None else 'L' if len(T[k].query(sg.Point(x, z), predicate='within')) else '.'
for n in ('bb', 'mb', 'wb', 'qb'):
    P = eval(re.search(r'^%s=(\[.*\])$' % n, src, re.M).group(1)); l = sg.LineString(P); print(n, round(l.length), 'm')
    print(''.join(land(*l.interpolate(s).coords[0]) for s in np.arange(0, l.length, 20)))
