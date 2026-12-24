# the lamps on the medians, metres along each guide: found by lamps() and looked through on the aerial picture (what else reaches over both roadways are gantries and footbridges)
LAMPS = {
    'park': [17, 57.5, 98.5, 142, 185, 228, 272, 308, 349, 388, 425, 461.5, 502, 542, 581, 609, 656, 716, 738, 779, 851, 881, 914, 947, 982, 1014.5, 1048, 1082.5, 1115, 1225, 1258, 1292, 1365.5, 1507, 1542, 1578, 1614, 1651.5, 1689, 1726, 1763, 1801, 1839, 1880.5, 1921],
    'kips': [7, 59.5, 104, 147, 179, 248, 319.5], 'un': [804, 849, 899, 949, 979, 1043]}


def measure(folder, pics=None):
    D = {n: load(folder, n) for n in dict.fromkeys(l[0] for l in LINES)}; out = dict(guide={}, lines=[], lamps=LAMPS); shown = {}
    for n, (M, *_) in D.items(): out['guide'][n] = [len(M)] + [[round(float(v), 3) for v in p] for p in M[::4]] + [[round(float(v), 3) for v in M[-1]]]
    for name, kind, side, pts in LINES:
        M, T, Z, O, road = D[name]; s, o, h, score = fit(Z, O, side, kind, pts); shown.setdefault(name, []).append((kind, s, o, h)); k = thin(place(M, T, s, o))
        print('%-5s %-5s %5d..%-5d h %.2f  %3d points  seen on %3d %%' % (name, kind, s[0], s[-1], h, len(k), (score > (.06 if kind == 'rail' else .2)).mean() * 100))
        out['lines'].append([name, kind, side, round(h, 2), [round(float(v), 2) for i in k for v in (s[i], o[i])]])
    json.dump(out, open(DATA, 'w'), separators=(',', ':'))
    if pics:
        for n in shown:
            for i in range(0, len(D[n][0]), 450): picture(folder, n, i, i + 460, os.path.join(pics, 'fit_%s_%d.png' % (n, i)), shown[n])


# ---------------------------------------------------------------------------------------------- the lanes
# metres to the right of the middle lane, as the driver sees it: three lanes, and a fourth to weave in; from that line to the curb on either side
LANE = (-3.15, 0., 3.3, 6.55); CURB = {2: (4.9, 5.4), 3: (4.9, 5.4), 4: (4.9, 8.6)}
# before the guide of the UN begins, the northbound road passes slantwise under Exit 9's ramp, between the columns of its portals: x and z of its middle lane
UNDER = [(1805.6, 483.7), (1807.2, 475), (1810.4, 458), (1812, 449), (1815.2, 430), (1817.9, 410), (1820.3, 390), (1822.5, 360), (1823.4, 345), (1824.2, 332)]
# every roadway between two low ends of the raised drive: which way it runs (1: north), its middle lane ('m': metres to the right of the median, 'g': of the guide), its junctions with their metres
# along it (None: the junction stays, a deck begins there or another road does), and how many lanes its pieces have
ROADS = [
    dict(way='park', to=1, by='m', line='0:5.65 2228:5.65', nodes={6433: None, 6434: 189, 6786: 623, 5761: 678, 6418: 691, 6421: 698, 2233: 706, 5868: 905, 6642: 1148, 6636: 1161, 3364: 1400, 4884: None},
         edges={8729: 3, 10767: 3, 9881: 3, 8711: 3, 8789: 3, 8714: 3, 8731: 3, 9692: 2, 9721: 2, 8759: 2, 8755: 3}),
    dict(way='park', to=-1, by='m', line='0:-5.65 2228:-5.65', nodes={3913: None, 6727: 195, 6196: 393, 6618: 632, 3297: 678, 6423: 687, 6445: 692, 6405: 698, 2232: 705, 5274: 745, 4165: 915, 6641: 1144, 5438: 1165, 6344: 1412, 6191: None},
         edges={9666: 3, 8749: 3, 8802: 3, 9411: 3, 8718: 3, 8753: 3, 9602: 3, 8688: 3, 9888: 3, 8703: 4, 8693: 3, 9830: 3, 8735: 3, 8707: 3}),
    dict(way='kips', to=1, by='m', line='0:5.6 15:5.2', nodes={6435: None, 4528: None}, edges={8730: 3}),
    dict(way='kips', to=-1, by='m', line='0:-5.65 148:-5.65', nodes={6717: None, 4688: 65, 6412: None}, edges={9626: 3, 8699: 4}),
    dict(way='un', to=1, by='g', first=UNDER, line='0:6.3 100:6.9 200:6.4 302:5.85 380:6.1 460:6.85 500:8.0 548:9.2 560:10.4 720:10.0 760:9.0 800:7.6 850:5.9 870:5.55 910:5.65 975:5.4 1025:5.65 1034:5.7',
         nodes={3426: None, 6622: 818, 6623: 1034}, edges={9524: 3, 9421: 3}),
    dict(way='un', to=-1, by='g', line='582:-9.8 720:-9.7 760:-8.7 800:-7.0 850:-5.8 870:-5.55 910:-5.5 975:-5.7 1043:-5.5', nodes={6677: None, 6683: 785, 6458: 818, 6459: 1043}, edges={9543: 3, 9563: 3, 8777: 3}),
]
# its ramps on the ground, one lane each: the middle of the lane from the piece's first junction to its last ('a', 'b': that junction itself, where it is). At the drive a ramp begins or ends beside the
# junction, on the lane it leaves or joins
RAMPS = {
    4809: ('park', '745:-12.2 733:-12.6 718:-13.3 b'), 3101: ('park', '915:-12.2 950:-12.4 1000:-13.2 b'), 7933: ('park', '393:-8.95 420:-9.4 440:-10.7 455:-13 468:-16.2 478:-19.6 b'),
    8560: ('park', '1412:-8.95 1402:-9.6 1385:-11.4'), 9774: ('park', '1385:-11.4 1365:-13.4 1345:-14.2 1315:-14.9 b'), 2238: ('park', 'a 1355:12.9 1372:11.6 1388:9.9 1400:8.95'),
    3781: ('kips', '65:-11.7 40:-11.8 20:-12.3 b'), 9084: ('kips', 'a 375:-22 350:-19.4 320:-16.9 290:-15.2 268:-14.4 235:-14.1 200:-13.9 175:-12.9 148:-11.75'), 3556: ('kips', '15:8.7 24:9.9 33:11.8 44:13.2 56:13.7 75:13.9 100:15.2 b'),
    9549: ('un', 'a 738:-17.4 752:-14.6 768:-12.2 785:-10.9'), 9420: ('un', 'a 983:-17.5 990:-13.6 1000:-11.5 1015:-11.1'), 9422: ('un', '1015:-11.1 1043:-11.1'), 9592: ('un', '1034:5.7 1044:5.8 1056:6 1080:5.9 1128:5.9 1140:5.6 1164:5 1188:4.7 1212:4.3 1236:3.9 1260:3.5 1284:3.5 1310:2.9'),
}
TWO = {9592: (-1.7, 1.7)}   # (two lanes on one that isn't a ramp: under Sutton Place)
MOVED = {6345: ('park', 1385, -11.4), 6621: ('un', 1015, -11.1)}   # junctions between two pieces of a ramp


def points(text, more=()): return np.array([[float(v) for v in p.split(':')] for p in text.split() if p not in ('a', 'b')])


class Way:
    def __init__(self, D, name):
        g = D['guide'][name]; n = g[0]; P = np.array(g[1:]); s = np.r_[np.arange(0, n, 4), n - 1][:len(P)]; k = np.r_[True, np.diff(s) > 0]; P, s = P[k], s[k]; d = np.gradient(P, s, axis=0); t = np.arange(n); i = np.clip(np.searchsorted(s, t, 'right') - 1, 0, len(s) - 2); h = (s[i + 1] - s[i])[:, None]; u = ((t - s[i]) / h[:, 0])[:, None]
        self.M = (2 * u ** 3 - 3 * u ** 2 + 1) * P[i] + (u ** 3 - 2 * u ** 2 + u) * h * d[i] + (3 * u ** 2 - 2 * u ** 3) * P[i + 1] + (u ** 3 - u ** 2) * h * d[i + 1]; self.T = tang(self.M); self.n = n   # (a curve through the points kept, one a metre again)
        m = np.concatenate([np.array(l[4]).reshape(-1, 2) for l in D['lines'] if l[0] == name and l[2] == 0 and l[1] in ('rail', 'con')]); self.med = m[np.argsort(m[:, 0], kind='stable')]; self.lines = [l for l in D['lines'] if l[0] == name]

    def at(self, s, o): return place(self.M, self.T, s, o)

    def mid(self, s): return np.interp(s, self.med[:, 0], self.med[:, 1])

    def so(self, p): i = int(((self.M - p) ** 2).sum(1).argmin()); q = p - self.M[i]; return i + float(q @ self.T[i]), float(q @ np.array([-self.T[i][1], self.T[i][0]]))

    def off(self, by, s): return self.mid(s) if by == 'm' else np.zeros(len(s))


def soft(o, sigma=6.):   # an uneven row of values one metre apart, smoothed; its ends stay
    r = int(3 * sigma); w = np.exp(-.5 * (np.arange(-r, r + 1) / sigma) ** 2); w /= w.sum(); a = np.r_[2 * o[0] - o[r:0:-1], o, 2 * o[-1] - o[-2:-r - 2:-1]] if len(o) > r + 1 else None; return np.convolve(a, w, 'valid') if a is not None else o


class Net:   # roads.json with every piece's points where they are in the world
    def __init__(self):
        self.file = os.path.join(GAME, 'assets/city/roads.json'); self.R = json.load(open(self.file)); self.N = self.R['N']; self.E = self.R['E']; self.P = {}

    def node(self, i, p=None):
        if p is not None: self.touch(i); self.N[i * 4], self.N[i * 4 + 1] = tidy(p[0] * 10), tidy(p[1] * 10)
        return np.array(self.N[i * 4:i * 4 + 2], float) / 10

    def touch(self, i):   # (a piece's inner points are written from its first junction on: they stay where they are when that one moves)
        for k, e in enumerate(self.E):
            if e[0] == i and k not in self.P: self.P[k] = self.inner(k)

    def inner(self, k):
        if k in self.P: return self.P[k]
        e = self.E[k]; st = 3 if e[3] == 3 else 2; return np.array(e[18], float).reshape(-1, st).cumsum(0) + np.r_[np.array(self.N[e[0] * 4:e[0] * 4 + 2], float), [self.N[e[0] * 4 + 2]] * (st - 2)] if e[18] else np.zeros((0, st))

    def line(self, k, P): self.P[k] = np.asarray(P, float) * 10

    def save(self):
        for k, P in self.P.items():
            e = self.E[k]; q = [float(v) for v in self.N[e[0] * 4:e[0] * 4 + (3 if e[3] == 3 else 2)]]; out = []
            for p in P: p = [round(float(v), 1) for v in p]; out += [tidy(a - b) for a, b in zip(p, q)]; q = p
            e[18] = out
        json.dump(self.R, open(self.file, 'w'), separators=(',', ':'), ensure_ascii=False)


def tidy(v): v = round(float(v), 1); return int(v) if v == int(v) else v


def lay(D):
    J = Net(); W = {n: Way(D, n) for n in D['guide']}; E = J.E; own = []
    for i, (w, s, o) in MOVED.items(): J.node(i, W[w].at(s, o))
    for q in ROADS:
        w = W[q['way']]; p = points(q['line']); s = np.arange(int(p[0, 0]), int(min(p[-1, 0], w.n - 1)) + 1); o = w.off(q['by'], s) + np.interp(s, p[:, 0], p[:, 1]); o = soft(o); n = list(q['nodes'].items())
        for (i, at), end in ((n[0], 0), (n[-1], 1)):   # a low end of the raised drive stays where it is: the line comes over to it on the last 60 m
            if at is None and not (end == 0 and 'first' in q):
                a, b = w.so(J.node(i)); l = min(60, len(s) / 2); near = abs(s - s[-1 if end else 0]); t = np.clip(1 - near / l, 0, 1); o = o + (b - o[-1 if end else 0]) * t * t * (3 - 2 * t)
        P = w.at(s, o); S = s.astype(float)
        if 'first' in q: f = np.array(q['first']); l = np.r_[0, np.cumsum(np.hypot(*np.diff(f, axis=0).T))]; t = np.arange(0, l[-1] - 1, 1.); f = np.c_[np.interp(t, l, f[:, 0]), np.interp(t, l, f[:, 1])]; P = np.vstack([f, P]); S = np.r_[t - l[-1], S]; P = np.c_[soft(P[:, 0], 5), soft(P[:, 1], 5)]
        at = {}
        for i, m in q['nodes'].items():
            if m is None: at[i] = -1e9 if i == n[0][0] else 1e9; continue
            k = int(np.searchsorted(S, m)); at[i] = float(S[k]); J.node(i, P[k])
        for k, lanes in q['edges'].items():
            e = E[k]; a, b = at[e[0]], at[e[1]]; lo, hi = min(a, b), max(a, b); m = (S > lo + (1.5 if lo < -1e8 else .5)) & (S < hi - .5); Q = P[m]
            if lo < -1e8 or hi > 1e8:   # (beside a junction that stays no point closer than 3 m)
                c = np.array([J.node(e[0]), J.node(e[1])]); Q = Q[[min(np.hypot(*(c - p).T)) > 3 for p in Q]]
            if a > b: Q = Q[::-1]
            full = np.vstack([J.node(e[0]), Q, J.node(e[1])]) if len(Q) else np.array([J.node(e[0]), J.node(e[1])]); J.line(k, full[thin(full, .03)][1:-1]); ahead = (a < b) == (q['to'] > 0); L = [round(v * 100) for v in LANE[:lanes]]; c = [round(v * 100) for v in CURB[lanes]]
            e[16], e[17] = (L, []) if ahead else ([], [-v for v in L]); e[5], e[6] = c if ahead else c[::-1]; own.append(k)
            for j, i in ((0, e[0]), (1, e[1])):
                if not J.N[i * 4 + 3]: e[9 + j] = e[11 + j] = e[13 + j] = 0
    for k, (name, text) in RAMPS.items():
        e = E[k]; w = W[name]; p = points(text); a, b = text.split()[0] == 'a', text.split()[-1] == 'b'; Q = w.at(p[:, 0], p[:, 1]); A, B = J.node(e[0]), J.node(e[1]); c = np.vstack(([A] if a else []) + [Q] + ([B] if b else [])); l = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; c = curve(c, l)
        ends = [None if a else np.hypot(*(c[0] - A)) > .2, None if b else np.hypot(*(c[-1] - B)) > .2]; keep = thin(c, .03); Q = c[keep]; Q = Q[(1 if a or not ends[0] else 0):(len(Q) - 1 if b or not ends[1] else len(Q))]; J.line(k, Q); side = (1 if ends[0] else 0) | (2 if ends[1] else 0)
        lanes = [round(v * 100) for v in TWO.get(k, (0,))]; e[16], e[17] = (lanes, []) if e[16] else ([], [-v for v in lanes]); e[5] = e[6] = 250 if k not in TWO else 420; own.append(k)
        for j, i in ((0, e[0]), (1, e[1])):
            if not (a, b)[j]: e[9 + j] = e[11 + j] = e[13 + j] = 0
        del e[19:]
        if side: e.append(side)
    J.save(); return W, own


def curve(P, l):   # through these points without a corner, a point each metre
    d = np.gradient(P, l, axis=0) if len(P) > 2 else np.repeat((P[1:] - P[:1]) / l[-1], 2, 0); t = np.linspace(0, l[-1], max(2, int(round(l[-1])) + 1)); i = np.clip(np.searchsorted(l, t, 'right') - 1, 0, len(l) - 2); h = (l[i + 1] - l[i])[:, None]; u = ((t - l[i]) / h[:, 0])[:, None]
    return (2 * u ** 3 - 3 * u ** 2 + 1) * P[i] + (u ** 3 - 2 * u ** 2 + u) * h * d[i] + (3 * u ** 2 - 2 * u ** 3) * P[i + 1] + (u ** 3 - u ** 2) * h * d[i + 1]
