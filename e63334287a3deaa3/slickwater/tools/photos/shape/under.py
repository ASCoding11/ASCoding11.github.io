# which buildings keep the City's shape: those under a bridge or a raised road (assets/city/roads.json: there the laser met the deck, not their roof),
# and those with a room you can go into (assets/rooms): a room was made for that very wall and opens it (js/rooms.js)
import os, json, glob, gzip, struct, math; import numpy as np, shapely, shapely.geometry as sg, shapely.ops as so
ROADS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'city', 'roads.json')
def decks(pad=2.):   # [outline of a piece of deck, how high it lies, whose]
    r = json.load(open(ROADS)); N = np.array(r['N']).reshape(-1, 4) / 10; out = []
    for q in r['E']:
        if q[3] != 3: continue
        a, b, I, d = N[q[0]], N[q[1]], q[18], r['decks'][q[15]]; x, z, y = (round(v * 10) for v in a[:3]); P = [tuple(a[:3])]
        for k in range(0, len(I), 3): x += I[k]; z += I[k + 1]; y += I[k + 2]; P.append((x / 10, z / 10, y / 10))
        for p, s in zip(P, P[1:] + [tuple(b[:3])]):
            if max(p[2], s[2]) > 4 and p[:2] != s[:2]: out.append((sg.LineString([p[:2], s[:2]]).buffer(d['hw'] + pad, cap_style=2), (p[2] + s[2]) / 2, d['name']))
    return out
class Under:
    def __init__(self): self.K = decks(); self.T = shapely.STRtree([k[0] for k in self.K])
    def share(self, P):   # how much of an outline lies under a deck
        q = self.T.query(P, predicate='intersects'); return so.unary_union([self.K[j][0] for j in q]).intersection(P).area / P.area if len(q) and P.area > 0 else 0.
def rooms():   # a point 1.5 m inside every front of every room
    out = []
    for f in sorted(glob.glob(os.path.join(os.path.dirname(ROADS), '..', 'rooms', '*.bin'))):
        b = gzip.open(f).read(); h = json.loads(b[4:4 + struct.unpack('<I', b[:4])[0]])
        if not h.get('hole') or 'at' not in h: continue
        x, z, y = h['at']; c, s = math.cos(y), math.sin(y)
        for q in h.get('fronts') or [dict(x=0, z=0, yaw=0)]:
            a = y + q['yaw']; out.append(sg.Point(x + c * q['x'] + s * q['z'] + math.sin(a) * 1.5, z - s * q['x'] + c * q['z'] + math.cos(a) * 1.5))
    return out
