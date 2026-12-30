# The ramps of the raised FDR Drive, as the laser scan of 2017 measured them: lines, heights and widths into assets/city/roads.json.
#
#   python3 -B tools/city/fdr.py && node tools/city/climb.js write && python3 -B tools/city/fdrramps.py        (always all three; then raise VERSION in js/city/roads.js)
#
# Each ramp is a deck of its own with one line: 3.3 m to the left of the lane one drives in, because that is where the right-hand lane of the drive lies beside the drive's middle.
# So a ramp leaves the drive on its middle line, at a new junction, and who is in the right-hand lane goes straight on along either of the two. It is as wide as it was measured: decks[i].w =
# [[metres along, left edge, right edge], ...] beside that line; where it still runs along the drive its left edge is the drive's right one and it is as high.
# What was one piece of road is cut at those junctions. The old number stays with the first piece, the others and the ramps come after all other pieces; the deck and its gaps count on from the first
# to the last (js/city/roads.js: d.es, R.line). fdr.py takes everything of this away again.
import bisect, json, math, os

LANE = 3.3
# lane, left edge, right edge: (x, z) of the middle of the lane, metres from it to the outer sides of the deck, height over the street
RAMPS = [
    dict(id='exit9', what='Exit 9: up from the drive at E 39th, along it to E 42nd Street and down to First Avenue', mph=25, of=10795, leave=(1788.88, 750.01), own=[
        (1796.25, 692, 3.75, 3.75, 6.55), (1796.25, 674, 3.75, 3.75, 6.6), (1796.25, 657, 3.75, 3.75, 6.7), (1796.3, 640, 3.75, 3.75, 7.0), (1797.0, 625, 3.75, 3.8, 7.15), (1798.3, 609, 3.8, 3.9, 7.3), (1799.8, 585, 3.8, 3.9, 7.5),
        (1801.4, 561, 3.8, 3.9, 7.9), (1803.3, 537, 3.8, 3.9, 8.0), (1805.3, 513, 3.75, 3.75, 7.6), (1807.0, 489, 3.6, 3.6, 7.4), (1808.9, 465, 3.7, 3.7, 7.1), (1810.5, 441, 3.9, 3.9, 6.8), (1812.4, 417, 3.6, 3.6, 6.3), (1813.7, 400, 3.5, 3.5, 6.1),
        (1816.0, 370, 3.5, 3.5, 6.2), (1818.2, 334, 3.6, 3.6, 6.2), (1819.6, 310, 3.75, 3.75, 6.3), (1820.8, 290, 3.75, 3.75, 6.3), (1821.6, 274, 3.75, 3.75, 6.2), (1821.7, 262, 4.2, 4.0, 6.1), (1820.9, 252, 6.6, 3.9, 6.0), (1818.5, 244.3, 8.2, 3.7, 5.95),
        (1813.7, 236.9, 8.8, 3.1, 5.9), (1806.5, 231.9, 8.6, 2.6, 5.9), (1798, 230, 7.7, 2.4, 5.85), (1789, 229.75, 7.7, 2.4, 5.7), (1777, 229.7, 7.7, 2.4, 5.4), (1765, 229.7, 7.7, 2.4, 4.9), (1753, 229.7, 7.7, 2.4, 4.3), (1741, 229.7, 7.7, 2.4, 3.7),
        (1729, 229.7, 7.7, 2.4, 3.1), (1717, 229.7, 7.7, 2.4, 2.3), (1705, 229.7, 7.7, 2.4, 1.6), (1693, 229.7, 7.7, 2.4, 1.0), (1681, 229.6, 7.7, 2.4, 0.4), (1671, 229.4, 7.7, 2.4, 0.0)],
        # the outer edge of the drive where it widens: (z, metres from its middle)
        widen=[(735, 5.87), (728, 8.3), (719, 9.9), (710, 12.0), (701, 12.9), (692, 13.65)], node=4856, end=dict(cb=2, db=650, sb=900), lanes=[((1782, 229.7), [-40, 330])],   # (two lanes along 42nd Street)
        # its lamps, one of its columns, where its road ends at the curb of First Avenue and its parapets a little before, what stands where it leaves
        lamps=[(1801, 705.6), (1800.4, 673.6), (1800.4, 649.6), (1801.6, 611), (1803.5, 572), (1807, 535), (1810.6, 497), (1804.8, 459.5), (1815.9, 420.5), (1817, 387.5), (1819, 355), (1821.6, 325), (1823.8, 297), (1825.4, 266), (1822, 241.5), (1794, 227.5), (1763, 227.5), (1733, 227.5), (1703, 227.5)],
        foot=(1812, 425), stop=(1668.4, 229.4), bare=[(-1, (1674, 229.4)), (1, (1671, 229.4))], more=dict(no=dict(turn=1), sign=['EXIT 9'])),
]


# ------------------------------------------------------------------ lines
class Line:
    def __init__(self, P): self.P = [tuple(p) for p in P]; self.S = [0.0]; [self.S.append(self.S[-1] + math.dist(a[:2], b[:2])) for a, b in zip(self.P, self.P[1:])]; self.L = self.S[-1]

    def at(self, s):
        s = max(0.0, min(self.L, s)); i = max(1, min(len(self.P) - 1, bisect.bisect_left(self.S, s))); a, b = self.P[i - 1], self.P[i]; t = (s - self.S[i - 1]) / ((self.S[i] - self.S[i - 1]) or 1e-9); return tuple(u + (v - u) * t for u, v in zip(a, b))

    def way(self, s, r=3.0): a, b = self.at(s - r), self.at(s + r); l = math.dist(a[:2], b[:2]) or 1e-9; return (b[0] - a[0]) / l, (b[1] - a[1]) / l

    def off(self, s, o, r=3.0): p, d = self.at(s), self.way(s, r); return p[0] - d[1] * o, p[1] + d[0] * o

    def near(self, x, z):   # metres along it of the point nearest to a place, and how far to the right that place lies
        m = (1e18, 0, 0)
        for i, (a, b) in enumerate(zip(self.P, self.P[1:])):
            dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz) or 1e-9; t = max(0.0, min(1.0, ((x - a[0]) * dx + (z - a[1]) * dz) / l / l)); ex, ez = x - a[0] - dx * t, z - a[1] - dz * t; d = math.hypot(ex, ez)
            if d < m[0]: m = (d, self.S[i] + l * t, math.copysign(d, -ex * dz + ez * dx))
        return m[1], m[2]


def smooth(V, sigma):   # a row of values one metre apart; the ends stay
    n, r, out = len(V), int(sigma * 3), []
    for i in range(n):
        q = min(r, i, n - 1 - i); w = [math.exp(-0.5 * (k / sigma) ** 2) for k in range(-q, q + 1)]; out.append(sum(a * V[i + k] for a, k in zip(w, range(-q, q + 1))) / sum(w))
    return out


def curve(Q, step=1.0):   # a curve through points of any size (Catmull-Rom by the distance in x and z), every metre
    S = [0.0]; [S.append(S[-1] + math.dist(a[:2], b[:2])) for a, b in zip(Q, Q[1:])]; n = len(Q); T = []
    for i in range(n):
        a, b = max(0, i - 1), min(n - 1, i + 1); T.append([(u - v) / (S[b] - S[a]) for u, v in zip(Q[b], Q[a])])
    out, m = [], max(2, round(S[-1] / step))
    for k in range(m + 1):
        s = S[-1] * k / m; i = max(0, min(n - 2, bisect.bisect_right(S, s) - 1)); h = S[i + 1] - S[i]; t = (s - S[i]) / h; a, b, c, d = 2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t
        out.append([a * p + b * h * u + c * q + d * h * v for p, u, q, v in zip(Q[i], T[i], Q[i + 1], T[i + 1])])
    return out


def step(t): t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)
def table(T, x):   # (rows sorted by their first value)
    if x <= T[0][0]: return T[0][1]
    for a, b in zip(T, T[1:]):
        if x <= b[0]: return a[1] + (b[1] - a[1]) * (x - a[0]) / ((b[0] - a[0]) or 1e-9)
    return T[-1][1]


# ------------------------------------------------------------------ one ramp: every metre [x, z, y, left edge, right edge]
def build(r, lines):
    own = curve([(x, z, y, a, b) for x, z, a, b, y in r['own']]); C = Line([(p[0], p[1]) for p in own]); A = []
    for i, p in enumerate(own): s = C.S[i]; x, z = C.off(s, -LANE, 2.0); A.append([x, z, p[2], LANE - p[3], LANE + p[4]])
    if 'leave' in r: A = beside(r, A, lines, False)
    if 'join' in r: A = beside(r, A, lines, True)
    if 'node' in r: A.append([r['at'][0], r['at'][1], 0.0, A[-1][3], A[-1][4]])
    if 'from' in r: A.insert(0, [r['at0'][0], r['at0'][1], 0.0, A[0][3], A[0][4]])
    return A


def beside(r, A, lines, end):
    """The stretch along the drive: from its middle line at `leave` over to the ramp's own line (or the other way round, up to `join`)."""
    M = lines[r['of2'] if end else r['of']]; T = sorted(r['widen2' if end else 'widen']); q = A[-1] if end else A[0]
    s0 = M.near(*(r['join'] if end else r['leave']))[0]; s1, d1 = M.near(q[0], q[1]); n = max(2, round(abs(s1 - s0))); out = []
    # (the ramp's own direction where it begins, beside the drive's: the way over ends in it)
    a = A[-4] if end else A[3]; k = (d1 - M.near(a[0], a[1])[1]) / (M.near(a[0], a[1])[0] - s1) * -1 * abs(s1 - s0) * (1 if s1 > s0 else -1)
    knots = sorted(set([s0 + (s1 - s0) * i / n for i in range(n)] + [s for s in M.S if min(s0, s1) < s < max(s0, s1)]), key=lambda s: abs(s - s0))
    for s in knots:
        t = (s - s0) / (s1 - s0); d = d1 * step(t) + k * (t ** 3 - t * t); p = M.at(s); x, z = M.off(s, d); y = p[2] + (q[2] - M.at(s1)[2]) * step((t - 0.7) / 0.3); w = r.get('hw', 5.87); e = table(T, p[1]) if not r.get('byx') else table(T, p[0]); out.append([x, z, y, w - d, max(w, e) - d])
    # its left edge is the drive's right one until it has one of its own
    return A + out[::-1] if end else out + A


def lean(A, keep):   # leave out what changes nothing: 3 cm to the side, 1 cm up, 4 cm of either edge
    S = [0.0]; [S.append(S[-1] + math.dist(a[:2], b[:2])) for a, b in zip(A, A[1:])]; out, a = [0], 0
    for i in range(2, len(A)):
        l = S[i] - S[a]; ok = l < 24 and i - 1 not in keep
        for j in range(a + 1, i):
            if not ok: break
            t = (S[j] - S[a]) / l; ok = all(abs(A[a][c] + (A[i][c] - A[a][c]) * t - A[j][c]) < m for c, m in enumerate((0.03, 0.03, 0.01, 0.04, 0.04)))
        if not ok: a = i - 1; out.append(a)
    out.append(len(A) - 1); return [A[i] for i in out]


# ------------------------------------------------------------------ into the street network
def main():
    F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/city/roads.json'); D = json.load(open(F)); N, E, decks = D['N'], D['E'], D['decks']; name = D['names'].index('FDR Drive'); assert 'fdr' not in D, 'run fdr.py and climb.js first'
    D['fdr'] = [len(N) // 4, len(E), len(decks)]; cm = lambda v: round(v * 10, 1); node = lambda i: (N[i * 4] / 10, N[i * 4 + 1] / 10, N[i * 4 + 2] / 10); lines, cuts, gaps, dk = {}, {}, {}, {}
    def points(e):
        x, z, y = N[e[0] * 4:e[0] * 4 + 3]; P = [(x / 10, z / 10, y / 10)]
        for i in range(0, len(e[18]), 3): x += e[18][i]; z += e[18][i + 1]; y += e[18][i + 2]; P.append((x / 10, z / 10, y / 10))
        return P + [node(e[1])]
    MAIN = [i for i, e in enumerate(E) if e[3] == 3 and decks[e[15]]['name'] == 'FDR Drive']
    for i in MAIN: lines[i] = Line(points(E[i])); cuts[i] = []; dk[i] = E[i][15]; gaps[i] = decks[E[i][15]].setdefault('gap', [])
    for r in RAMPS:
        if 'node' in r: r['at'] = node(r['node'])
        if 'from' in r: r['at0'] = node(r['from'])
        A = build(r, lines); keep = {i for i, p in enumerate(A) if p[4] - p[3] > 0.05 and i and A[i - 1][4] - A[i - 1][3] <= 0.05}
        A = lean(A, keep); r['A'] = A; lines[r['id']] = Line([p[:3] for p in A]); cuts[r['id']] = []; S = lines[r['id']].S; r['w'] = [[round(s, 2), round(p[3], 2), round(max(p[3], p[4]), 2)] for s, p in zip(S, A)]; gaps[r['id']] = []
        for end in (0, 1):
            if ('join' if end else 'leave') not in r: continue
            b = r['of2' if end else 'of']; M = lines[b]; s0 = M.near(*(r['join'] if end else r['leave']))[0]; cuts[b].append((s0, r['id'], end)); T = sorted(r['widen2' if end else 'widen']); q = r['own'][-1 if end else 0]; s1 = M.near(q[0], q[1])[0]
            wide = [s for s in (s0 + (s1 - s0) * i / 200 for i in range(201)) if table(T, M.at(s)[1] if not r.get('byx') else M.at(s)[0]) > r.get('hw', 5.87) + 0.03]; gaps[b].append([1, round(min(wide), 1), round(max(wide), 1)])
            # (its own left parapet begins where it leaves the drive's side)
            L = lines[r['id']]; m = L.near(*M.off(s1, r.get('hw', 5.87)))[0]; gaps[r['id']].append([-1, 0, round(m, 1)] if not end else [-1, round(m, 1), round(L.L, 1)])
            r.setdefault('on', []).append([dk[b] if b in dk else b, end])
        L = lines[r['id']]; gaps[r['id']] += [[m, round(L.near(*p)[0], 1), round(L.L, 1)] if L.near(*p)[0] > L.L / 2 else [m, 0, round(L.near(*p)[0], 1)] for m, p in r.get('bare', [])]
        r['put'] = dict(on=r.get('on', []), lamp=sorted([round(s, 1), 1 if o > (table([(a, c) for a, b, c in r['w']], s) + table([(a, b) for a, b, c in r['w']], s)) / 2 else -1] for s, o in (L.near(*p) for p in r.get('lamps', []))), **r.get('more', {}))
        for k in ('foot', 'start', 'stop'):
            if k in r: r['put'][k] = round(L.near(*r[k])[0], 1)
        for i, (p, q) in enumerate(r.get('lanes', [])): cuts[r['id']].append((lines[r['id']].near(*p)[0], (r['id'], 'lanes', i), 0))   # (from here on it has other lanes)
    at = {}
    def new(p): N.extend([cm(p[0]), cm(p[1]), cm(p[2]), 0]); return len(N) // 4 - 1
    for b in cuts: cuts[b].sort(key=lambda c: c[0])
    for b, L in lines.items():
        for s, i, end in cuts[b]: at[i, end] = new(L.at(s))
    def pieces(b, first, a, z, tail):
        """the edges of one line between its junctions"""
        L = lines[b]; stops = [(0.0, a)] + [(s, at[i, end]) for s, i, end in cuts[b]] + [(L.L, z)]; out = []
        for (s0, n0), (s1, n1) in zip(stops, stops[1:]):
            x, z, y = N[n0 * 4:n0 * 4 + 3]; inner = []
            for s, p in zip(L.S, L.P):
                if s <= s0 + 0.05 or s >= s1 - 0.05: continue
                X, Z, Y = cm(p[0]), cm(p[1]), cm(p[2]); inner += [round(X - x, 1), round(Z - z, 1), round(Y - y, 1)]; x, z, y = X, Z, Y
            e = tail(s0, s1); e[0], e[1], e[18] = n0, n1, [int(v) if v == int(v) else v for v in inner]; out.append(e)
        return out
    for i in MAIN:
        o = E[i]; P = pieces(i, i, o[0], o[1], lambda s0, s1: json.loads(json.dumps(o))); E[i] = P[0]; E.extend(P[1:]); decks[dk[i]]['gap'] = sorted(gaps[i], key=lambda g: (g[0], g[1]))
        if len(P) > 1: print(i, 'in', len(P), 'pieces', [round(s) for s, *_ in cuts[i]])
    for r in RAMPS:
        b = r['id']; L = lines[b]; w = r['w']; lo, hi = min(q[1] for q in w), max(q[2] for q in w); d = dict(name='FDR Drive', style='viaduct', rail=1, hw=round(max(-lo, hi), 2), ramp=1, id=b, w=w, gap=sorted(gaps[b]), **r['put']); decks.append(d); a = at.get((b, 0), r.get('from')); z = at.get((b, 1), r.get('node')); own = [q for q in w if q[2] - q[1] > 3]
        def tail(s0, s1):
            e = [0, 0, name, 3, r.get('ok', 1), 150, 520, 0, r['mph'], 0, 0, 0, 0, 0, 0, len(decks) - 1, ([round(LANE * 100)] + [q for p, q in r.get('lanes', []) if L.near(*p)[0] < s0 + 1][-1:])[-1], [], []]; e[16] = e[16] if isinstance(e[16], list) else [e[16]]
            if s0 == 0 and 'begin' in r: q = r['begin']; e[9], e[11], e[13] = q['ca'], q['da'], q['sa']
            if s1 == L.L and 'end' in r: q = r['end']; e[10], e[12], e[14] = q['cb'], q['db'], q['sb']
            return e
        P = pieces(b, None, a, z, tail); print(b, 'edges', list(range(len(E), len(E) + len(P))), '%.0f m' % L.L, len(L.P), 'points, top %.1f m' % max(p[2] for p in L.P), 'gaps', d['gap'], 'steepest %.1f %%' % max(100 * abs(q[2] - p[2]) / max(1, math.dist(p[:2], q[:2])) for p, q in zip(L.P, L.P[1:]))); E.extend(P)
    json.dump(D, open(F, 'w'), separators=(',', ':'), ensure_ascii=False)


if __name__ == '__main__': main()
