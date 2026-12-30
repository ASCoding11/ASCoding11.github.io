#!/usr/bin/env python3
"""The FDR Drive where it runs on the ground, E 25th Street and south of it to Corlears Hook and E 42nd to E 54th Street: its barriers, walls and lamps, read out of the City's laser scan of 2017,
its lanes and their paint off the State's aerial picture of 2024.

  SCAN=<cache folder> python3 -B tools/city/drive.py unroll <folder> [park|kips|un]     the drive rolled out flat: for every metre along it what the scan has across it (slow, once)
  python3 -B tools/city/drive.py picture <folder> <stretch> <from> <to> <out.png>       that, as a picture to read the lines off: along to the right (4 px a metre), across downward (20 px a metre)
  python3 -B tools/city/drive.py fit <folder> [pictures' folder]                        fits every line of LINES below to the scan and writes them, with the guides and the lamps, to tools/city/drive.json
  python3 -B tools/city/drive.py lanes                                                  from drive.json: the lanes into assets/city/roads.json, the flat road under them into js/city/worker.js (STRIP),
                                                                                        barriers, lamps and paint into js/city/drivedata.js. Run it after fdr.py, climb.js and fdrramps.py

A stretch has a guide: the middle between the northbound and the southbound roadway as the City's centre lines had them, a point each metre, northward. A place on it is (s, o): metres along the
guide, metres to the right of it (to the river). LINES holds what was read off the pictures by eye, a point every so often; the fit then slides each line sideways, at most a metre, onto the barrier
in the scan. `lanes` writes whole new values, so it can be run any number of times.
Kinds: rail   the old median: a stepped curb with a guard rail on either side of timber posts     con   the newer median, a concrete barrier
       jer    a concrete barrier at the side     fen   the same with an iron fence on it (the park's side)     wall   a retaining wall, its height with it     quay   the wall over the river
"""
import sys, os, json, heapq, re, gzip, struct
import numpy as np
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(os.path.dirname(HERE))
DATA = os.path.join(HERE, 'drive.json')
W, DO = 26., .2
STRETCH = {   # start and end of the northbound road, start and end (northward) of the southbound one, x and z
    'park': (((2820.5, 4426), (2630.2, 2319.5)), ((2834, 4404), (2620.1, 2324.1))),
    'kips': (((1934.1, 1575.9), (1789, 750)), ((1923, 1576), (1811.5, 320.9))),
    'un': (((1807.3, 483.7), (1942, -1166)), ((1811.5, 320.9), (1942, -1166))),
}


# ---------------------------------------------------------------------------------------------- the guide
def guide(name):
    R = json.load(open(os.path.join(GAME, 'assets/city/roads.json'))); N = np.array(R['N'], float).reshape(-1, 4) / 10; E = R['E']; FDR = R['names'].index('FDR Drive')

    def pts(i):
        e = E[i]; st = 3 if e[3] == 3 else 2; x, z = N[e[0]][0] * 10, N[e[0]][1] * 10; P = [(x / 10, z / 10)]
        if e[18]:
            for r in np.array(e[18], float).reshape(-1, st): x += r[0]; z += r[1]; P.append((x / 10, z / 10))
        P.append(tuple(N[e[1]][:2])); return np.array(P)
    A = {}
    for i, e in enumerate(E):
        if e[4] and (e[2] == FDR or e[3] == 2) and e[3] in (0, 1, 2, 3):
            l = np.hypot(*np.diff(pts(i), axis=0).T).sum() * (3 if e[3] in (0, 2) else 1); A.setdefault(e[0], []).append((e[1], i, l, 0)); A.setdefault(e[1], []).append((e[0], i, l, 1))

    def path(a, b):
        D = {a: 0}; F = {}; Q = [(0, a)]
        while Q:
            d, n = heapq.heappop(Q)
            if n == b: break
            if d > D[n]: continue
            for m, i, l, r in A.get(n, []):
                if d + l < D.get(m, 1e9): D[m] = d + l; F[m] = (n, i, r); heapq.heappush(Q, (d + l, m))
        out = []; n = b
        while n != a: n, i, r = F[n]; out.append((i, r))
        P = []
        for i, r in reversed(out): p = pts(i); p = p[::-1] if r else p; P.append(p if not P else p[1:])
        return np.concatenate(P)

    def dense(P, step=1.):
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.arange(0, s[-1], step); return np.c_[np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])]
    near = lambda p: int(np.hypot(*(N[:, :2] - np.array(p)).T).argmin())
    (a0, a1), (b0, b1) = STRETCH[name]; a = dense(path(near(a0), near(a1))); b = dense(path(near(b0), near(b1))); M = []
    for p in a:
        q = b[np.hypot(*(b - p).T).argmin()]
        if np.hypot(*(q - p)) < 34: M.append((p + q) / 2)
    M = dense(np.array(M)); k = 15; pad = np.vstack([np.repeat(M[:1], k, 0), M, np.repeat(M[-1:], k, 0)]); w = np.ones(2 * k + 1) / (2 * k + 1)
    return dense(np.c_[np.convolve(pad[:, 0], w, 'valid'), np.convolve(pad[:, 1], w, 'valid')])


def tang(M): T = np.gradient(M, axis=0); return T / np.hypot(*T.T)[:, None]


def place(M, T, s, o):   # the world's place of (s, o)
    s = np.asarray(s, float); o = np.asarray(o, float); i = np.arange(len(M)); return np.stack([np.interp(s, i, M[:, 0]) - o * np.interp(s, i, T[:, 1]), np.interp(s, i, M[:, 1]) + o * np.interp(s, i, T[:, 0])], -1)


def unroll(folder, name):   # (the guide that was used the first time, when there is one: the roads have moved since)
    sys.path.insert(0, os.path.join(GAME, 'tools/photos')); import scan; M = Way(json.load(open(DATA)), name).M if os.path.exists(DATA) else guide(name); T = tang(M); nb = int(2 * W / DO); H = np.full((len(M), nb), np.nan, np.float32); LO = H.copy()
    for i in range(0, len(M), 60):
        c = M[i:i + 60]; P = scan.sea(c[:, 0].min() - 32, c[:, 1].min() - 32, c[:, 0].max() + 32, c[:, 1].max() + 32)
        if not len(P): continue
        j = np.clip(((P[:, None, [0, 2]] - c[None, ::4]) ** 2).sum(-1).argmin(1) * 4, 0, len(c) - 1); u = ((P[:, [0, 2]] - c[j]) * T[i + j]).sum(1); j = np.clip(np.round(j + u).astype(int), 0, len(c) - 1)
        q = P[:, [0, 2]] - c[j]; u = (q * T[i + j]).sum(1); v = -q[:, 0] * T[i + j][:, 1] + q[:, 1] * T[i + j][:, 0]; ok = (abs(u) <= .8) & (abs(v) < W); o = ((v[ok] + W) / DO).astype(int); s = i + j[ok]
        np.fmax.at(H, (s, o), P[ok, 1]); np.fmin.at(LO, (s, o), P[ok, 1]); print(name, i, len(M), flush=True)
    np.savez(os.path.join(folder, name + '.npz'), M=M, H=H, LO=LO)


def load(folder, name):   # the guide, and the highest thing in every cell over the road beside it
    d = np.load(os.path.join(folder, name + '.npz')); H, LO, M = d['H'], d['LO'], d['M']; O = (np.arange(H.shape[1]) + .5) * DO - W; m = (abs(O) > 2) & (abs(O) < 9); road = np.full(len(H), np.nan)
    for i in range(len(H)):
        q = LO[max(0, i - 3):i + 4][:, m]; q = q[np.isfinite(q)]
        if len(q): road[i] = np.percentile(q, 25)
    k = np.isfinite(road); road = np.interp(np.arange(len(road)), np.nonzero(k)[0], road[k]); road = np.array([np.median(road[max(0, i - 6):i + 7]) for i in range(len(road))]); return M, tang(M), H - road[:, None], O, road


def picture(folder, name, a, b, out, lines=None):
    from PIL import Image, ImageDraw, ImageFont
    M, T, Z, O, road = load(folder, name); b = min(b, len(M)); st = [-3, -.6, -.1, .15, .3, .5, .75, 1.1, 1.6, 2.5, 4, 7, 14]
    cs = np.array([(0, 0, 60), (40, 40, 90), (70, 70, 70), (110, 110, 110), (170, 160, 90), (235, 200, 40), (250, 90, 30), (240, 30, 90), (90, 80, 250), (60, 150, 250), (40, 220, 170), (60, 200, 60), (255, 255, 255)], float)
    im = np.stack([np.interp(np.nan_to_num(Z[a:b], nan=-3), st, cs[:, i]) for i in range(3)], -1).astype(np.uint8).transpose(1, 0, 2); im = Image.fromarray(im).resize(((b - a) * 4, im.shape[0] * 4), Image.NEAREST); D = ImageDraw.Draw(im); F = ImageFont.load_default(size=13)
    P = lambda s, o: ((s - a + .5) * 4, (o + W) / DO * 4)
    for s in range((a + 9) // 10 * 10, b, 10):
        x = (s - a) * 4; D.line([(x, 0), (x, 6 if s % 50 else 14)], fill=(255, 255, 255))
        if s % 50 == 0: D.text((x + 3, 8), '%d (%d,%d) r%.1f' % (s, M[s][0], M[s][1], road[s]), fill=(255, 255, 255), font=F, stroke_width=2, stroke_fill=(0, 0, 0))
    for q in range(-25, 26, 5): y = P(a, q)[1]; D.line([(0, y), (6, y)], fill=(255, 255, 255)); D.text((8, y - 7), str(q), fill=(255, 255, 255), font=F, stroke_width=2, stroke_fill=(0, 0, 0))
    for i, (kind, s, o, h) in enumerate(lines or []):
        q = [P(x, y) for x, y in zip(s, o) if a <= x < b]
        if len(q) > 1: D.line(q, fill=(255, 255, 255), width=1); D.text((q[len(q) // 2][0], q[len(q) // 2][1] + 6), '%d %s %.1f' % (i, kind, h), fill=(255, 255, 255), font=F, stroke_width=2, stroke_fill=(160, 0, 0))
    im.save(out); print(out, im.size)


# ---------------------------------------------------------------------------------------------- what was read off the pictures: (stretch, kind, which side the road lies: - left, + right, 0 both, "s:o …")
LINES = [
    # ---- East River Park, Corlears Hook to the power station. The median
    ('park', 'con', 0, '0:.1 24:.1'),
    ('park', 'rail', 0, '24:0 37:-.1 57:.25 75:.65 100:1.65 125:1.75 150:2.25 165:2.35 180:2 190:1.05 200:.4 212:0 237:-.35 262:0 277:.25 300:.1 332:-.5 350:-.4 370:.1 387:1.4 400:2.3 415:2.3 425:2 460:1.75 500:1.3 600:1.6 610:1.25 625:0 636:-.6'),
    ('park', 'con', 0, '636:-.75 651:-.75'),
    ('park', 'rail', 0, '651:-.85 672:-1 710:-1 737:-.75 775:-.1 800:.25 825:.55 845:.5 862:0 880:0 910:.75 927:.85'),
    ('park', 'con', 0, '927:.85 950:1.35 967:1.4 987:1 1005:.4 1025:.25 1040:.75 1055:1.5 1075:2 1090:2.1 1110:1.8 1129:1.65 1155:.9 1179:.15 1200:0 1225:0 1262:.25 1300:.15 1350:.35 1375:.5 1397:.5'),
    ('park', 'rail', 0, '1397:.25 1450:.1 1500:.35 1550:.25 1575:-.15 1612:-.4 1662:-.6 1725:-.75 1775:-.85 1790:-.65 1815:0 1832:.25 1852:1 1882:1.6 1915:1.85 1940:1.35 1965:.75 1987:-.1'),
    ('park', 'con', 0, '1987:-.25 2015:-.15 2052:.15 2085:.35 2115:.1 2165:0 2227:-.25'),
    # the city's side
    ('park', 'jer', 1, '0:-16.1 85:-16.1 92:-15.25 102:-14.5 135:-13.5 160:-12.85 175:-12 187:-11.35 200:-11.85 215:-12.5 237:-13.25 250:-13.35 270:-12.75 282:-12.6 300:-12.8 335:-12.9 355:-12.4 367:-11.75 377:-11.1 385:-11 390:-11.5 410:-12.6 425:-12.9 447:-13.6'),
    ('park', 'jer', 1, '503:-17.15 550:-17.15 600:-16.85 610:-17.1 625:-18 635:-18.65 650:-18.6 672:-18.25 710:-16.85 730:-16.25 750:-15.65 775:-15.25 800:-14.9 825:-14.65 847:-14.65 862:-15.35 880:-15.85 910:-16 925:-16 945:-15.5 968:-14.9'),
    ('park', 'jer', 0, '502:-9.75 550:-9.75 600:-9.5 610:-9.85 622:-10.75 632:-11.6 650:-11.75 672:-12.25 690:-12.6'),
    ('park', 'jer', 0, '645:-13.75 672:-13 690:-12.7'),
    ('park', 'jer', 1, '952:-9.6 972:-9.6 987:-10 1005:-10.75 1020:-11 1035:-10.75 1050:-10 1065:-9.25 1085:-8.75 1100:-8.65 1129:-9.1'),
    ('park', 'jer', 1, '1179:-10.75 1237:-10.9 1287:-11.15 1336:-11.1'),
    ('park', 'jer', 1, '1331:-16.25 1350:-15.8 1367:-15.75 1377:-14.25 1390:-11.75 1397:-11.15 1415:-10.9 1450:-11.25 1500:-11 1550:-11.1 1575:-11.25 1600:-11.6 1650:-11.7 1700:-11.75 1757:-11.85 1775:-11.75 1790:-11.1 1815:-10.85 1840:-10.6 1847:-11.5 1857:-12.9 1874:-13.6'),
    ('park', 'jer', 1, '1876:-9.35 1890:-10.85 1900:-12.15 1926:-12.5'),
    ('park', 'jer', 1, '1929:-9.35 1950:-9.85 1975:-10.5 1990:-11.15 2007:-11.25 2020:-11.35 2030:-10.85 2037:-12'),
    ('park', 'jer', 1, '2050:-10.5 2065:-10.15 2090:-10 2140:-10.25 2180:-10.5 2197:-12 2215:-14 2227:-15.4'),
    # the park's side
    ('park', 'fen', -1, '0:14.6 7:14 15:12.5 25:11.25 32:11.05 50:11.15 67:11.4 82:11.85 100:12.75 110:13.4 130:13.8 140:14.25 160:15.15 175:15 190:14.25 200:14 215:13.5 237:13 260:12.9 282:13.4 297:13.35 312:12.5 332:12.1 355:11.85 372:12.1 385:12.75 400:13.4 415:13.6 440:13.15 460:12.85 475:12.75 500:12.5 550:12.5 605:12.6 620:11.6 630:10.65 640:10.25 672:10.1 710:10.1 730:10.25 750:10.65 775:11.1 800:11.4 825:11.6 850:11.6 862:11.25 880:11.15 895:11.75 910:12.4 920:13.5 940:15 960:17 975:18.75 992:20.5 1010:21.5 1030:22.4'),
    ('park', 'fen', -1, '1281:19.35 1300:18.9 1312:18 1325:16.5 1340:15.5 1360:14.75 1370:14.25 1387:12.75 1400:11.35 1425:11.15 1475:11.1 1550:11.4 1575:11 1612:10.65 1675:10.65 1750:10.4 1775:10.1 1790:10.4 1815:10.9 1840:11.6 1865:12.35 1895:13 1915:13 1940:12.5 1965:11.6 1990:11'),
    ('park', 'jer', -1, '1990:11 2000:10.75 2040:10.75 2077:11 2084:10.75 2140:10.4 2190:10.15 2210:10.75 2227:11.85'),
    ('park', 'jer', 0, '1017:9 1025:8.15 1040:8.85 1060:9.5 1085:9.9 1110:10 1129:9.5'),
    ('park', 'jer', -1, '1022:14.25 1035:15 1047:15.75 1065:15.9 1085:15.1 1105:14 1125:12.5'),
    ('park', 'jer', -1, '1179:11 1212:11 1250:11 1275:11.1 1310:11.25'),
    # ---- Kips Bay, from E 25th Street down to where the southbound road rises
    ('kips', 'con', 0, '0:.15 50:.5 75:.25 100:.15 125:-.1 150:-.1 170:.4 190:1.1 212:1.1 232:.9 250:.4 275:.1 300:-.35 330:-1.6'),
    ('kips', 'wall', 1, '0:-14 20:-14.1 35:-14.1'),
    ('kips', 'wall', 1, '52:-13.9 80:-13.9 110:-14 140:-13.7 168:-13.6'),
    ('kips', 'jer', -1, '0:11.85 10:11.75 20:12.5 30:14.5 40:15.9 61:16.1'),
    ('kips', 'jer', 1, '221:-10.6 235:-10.8 245:-11'),
    ('kips', 'jer', -1, '320:14.3 335:15 355:15.9 377:14.5 390:15.1 410:16 440:16.9'),
    ('kips', 'jer', -1, '153:22.8 175:23.4 200:24.4 215:25 232:25 247:24.5 260:23.4 270:22.6 287:21.6 315:21.5'),
    # ---- under the UN, and on to E 54th Street
    ('un', 'quay', -1, '0:11.85 37:11.85 57:12.75 82:13 110:14.5'),
    ('un', 'quay', -1, '302:10.85 380:11.1 460:11.85 500:13 548:14.2'),
    ('un', 'quay', -1, '562:17.5 585:18 625:17.85 720:17.25 732:16.75 762:15.6 800:15 812:14.25 835:12.5 857:11.4'),
    ('un', 'jer', -1, '857:11.4 900:11.25 950:11.1 975:10.85 1000:10.75 1042:11.25'),
    ('un', 'con', 0, '562:-4.5 625:-4.5 662:-5 720:-5 750:-4.25 780:-2.9 800:-1.9 825:-1.35 850:-.85 875:-.15 910:0 975:-.25 1025:0 1050:.25 1068:-.15'),
    ('un', 'jer', 1, '562:-15.4 612:-15.75 650:-16 697:-16.15'),
]


def fit(Z, O, side, kind, pts, reach=1.):
    g = np.array([[float(v) for v in p.split(':')] for p in pts.split()]); s = np.arange(int(np.ceil(g[0, 0])), int(g[-1, 0]) + 1); s = s[s < len(Z)]; G = np.interp(s, g[:, 0], g[:, 1]); D = np.arange(-reach, reach + .01, .1); top = .5 if kind == 'rail' else 1.1

    def band(z, o, a, b):   # the mean height between o + a and o + b, no higher than the barrier
        q = np.arange(a, b + .01, .1); return np.interp(o[:, None] + q[None], O, z).mean(1)
    C = np.zeros((len(s), len(D)))
    for i, si in enumerate(s):
        z = Z[max(0, si - 1):si + 2]; z = np.where(z > 3.2, np.nan, z); z = np.nanmedian(z, 0) if np.isfinite(z).any() else np.zeros(len(O)); k = np.isfinite(z)
        if k.sum() < 20: continue
        z = np.clip(np.interp(O, O[k], z[k]), 0, top); o = G[i] + D
        if kind == 'rail': C[i] = band(z, o, -.7, .7) - .5 * band(z, o, -1.6, -1.1) - .5 * band(z, o, 1.1, 1.6)
        else:
            m = band(z, o, -.2, .2); l = band(z, o, -.9, -.6); r = band(z, o, .6, .9); C[i] = m - (l if side < 0 else r if side > 0 else (l + r) / 2) - (.0 if side == 0 else .25 * (r if side < 0 else l))
    C -= .02 * D[None] ** 2; B = np.zeros_like(C); F = np.zeros(C.shape, int); B[0] = C[0]; step = 3; pen = .06 * (np.arange(-step, step + 1)) ** 2 / 1.
    for i in range(1, len(s)):
        q = np.full((2 * step + 1, len(D)), -1e9)
        for a in range(-step, step + 1): j = np.arange(len(D)) + a; ok = (j >= 0) & (j < len(D)); q[a + step, ok] = B[i - 1][j[ok]] - pen[a + step]
        F[i] = q.argmax(0) - step; B[i] = q.max(0) + C[i]
    j = int(B[-1].argmax()); J = [j]
    for i in range(len(s) - 1, 0, -1): j += F[i][j]; J.append(j)
    J = np.array(J[::-1]); o = G + D[J]; k = 3; p = np.r_[np.repeat(o[:1], k), o, np.repeat(o[-1:], k)]; o = np.convolve(p, np.ones(2 * k + 1) / (2 * k + 1), 'valid'); score = C[np.arange(len(s)), J]
    h = np.array([np.nanmax(np.where(Z[si][abs(O - oi) < .5] > 3.2, np.nan, Z[si][abs(O - oi) < .5]), initial=-1) for si, oi in zip(s, o)]); return s, o, float(np.median(h[h > .2])) if (h > .2).any() else 0., score


def thin(P, tol=.04, far=24.):   # which points are needed: not those that lie on the line between their neighbours (Douglas-Peucker), but one every `far` metres
    P = np.asarray(P, float); keep = np.zeros(len(P), bool); keep[[0, -1]] = 1; todo = [(0, len(P) - 1)]; run = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
    while todo:
        a, b = todo.pop()
        if b - a < 2: continue
        d = P[b] - P[a]; q = P[a + 1:b] - P[a]; l = np.hypot(*d); e = abs(d[0] * q[:, 1] - d[1] * q[:, 0]) / max(l, 1e-6); i = a + 1 + int(e.argmax())
        if e.max() <= tol:
            if run[b] - run[a] <= far: continue
            i = min(max(a + 1, int(np.searchsorted(run, (run[a] + run[b]) / 2))), b - 1)
        keep[i] = 1; todo += [(a, i), (i, b)]
    return np.nonzero(keep)[0]


def lamps(Z, O, line):   # the lamps on a median: thin arms 5 to 13 m over the road, reaching at least 1.8 m to either side of it
    s, o = line; H = np.interp; out = []; up = np.array([[(np.nan_to_num(Z[si][(O > oi + a) & (O < oi + b)], nan=0) > 4.6).mean() for a, b in ((-2.4, -.4), (.4, 2.4))] for si, oi in zip(s, o)]); on = (up.min(1) > .55); i = 0
    while i < len(s):
        if not on[i]: i += 1; continue
        a = i
        while i < len(s) and on[i]: i += 1
        if i - a <= 4: out.append(float(s[a:i].mean()))
    return out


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
# along it (None: the junction stays, a deck begins there or another road does), how many lanes its pieces have, and its paint: what, metres to the driver's right of the middle lane, from where to where
# (y yellow, d dashes, w a white line, W a broad one, t short dashes, T short broad ones where a lane is for coming on and going off)
ROADS = [
    dict(way='park', to=1, by='m', line='0:5.65 2228:5.65', nodes={6433: None, 6434: 189, 6786: 623, 5761: 678, 6418: 691, 6421: 698, 2233: 706, 5868: 905, 6642: 1148, 6636: 1161, 3364: 1400, 4884: None},
         edges={8729: 3, 10767: 3, 9881: 3, 8711: 3, 8789: 3, 8714: 3, 8731: 3, 9692: 2, 9721: 2, 8759: 2, 8755: 3},
         paint=[('y', -4.75, -16, 2232), ('d', -1.6, -16, 2232), ('d', 1.65, -16, 905), ('w', 1.6, 905, 1398), ('d', 1.65, 1398, 2232), ('w', 4.95, -16, 900), ('w', 4.95, 1404, 2232)]),
    dict(way='park', to=-1, by='m', line='0:-5.65 2228:-5.65', nodes={3913: None, 6727: 195, 6196: 393, 6618: 632, 3297: 678, 6423: 687, 6445: 692, 6405: 698, 2232: 705, 5274: 745, 4165: 915, 6641: 1144, 5438: 1165, 6344: 1412, 6191: None},
         edges={9666: 3, 8749: 3, 8802: 3, 9411: 3, 8718: 3, 8753: 3, 9602: 3, 8688: 3, 9888: 3, 8703: 4, 8693: 3, 9830: 3, 8735: 3, 8707: 3},
         paint=[('y', -4.75, 8, 2232), ('d', -1.6, 8, 2232), ('d', 1.65, 8, 2232), ('w', 4.95, 8, 386), ('t', 4.9, 389, 430), ('w', 4.6, 430, 705), ('W', 5, 705, 742), ('T', 4.95, 743, 908), ('W', 5, 908, 951), ('w', 4.8, 951, 1338),
                ('T', 4.9, 1358, 1390), ('w', 4.95, 1392, 2232)]),
    dict(way='kips', to=1, by='m', line='0:5.6 15:5.2', nodes={6435: None, 4528: None}, edges={8730: 3},
         paint=[('y', -4.7, -4, 15), ('d', -1.6, -4, 15), ('d', 1.65, -4, 15), ('t', 4.9, 8, 15)]),
    dict(way='kips', to=-1, by='m', line='0:-5.65 148:-5.65', nodes={6717: None, 4688: 65, 6412: None}, edges={9626: 3, 8699: 4},
         paint=[('y', -4.75, -4, 148), ('d', -1.6, -4, 148), ('d', 1.65, -4, 148), ('w', 4.7, -4, 30), ('t', 4.7, 30, 62), ('T', 4.75, 62, 148)]),
    dict(way='un', to=1, by='g', first=UNDER, line='0:6.3 100:6.9 200:6.4 302:5.85 380:6.1 460:6.85 500:8.0 548:9.2 560:10.4 720:10.0 760:9.0 800:7.6 850:6.1 870:5.75 910:5.75 975:5.75 1025:5.75 1034:5.7',
         nodes={3426: None, 6622: 818, 6623: 1034}, edges={9524: 3, 9421: 3},
         paint=[('y', -4.7, -152, 1034), ('d', -1.6, -152, 1034), ('d', 1.65, -152, 1034), ('w', 4.9, -152, 1034)]),
    dict(way='un', to=-1, by='g', line='582:-9.8 720:-9.7 760:-8.7 800:-7.0 850:-5.6 870:-5.2 910:-5.15 975:-5.2 1043:-5.4', nodes={6677: None, 6683: 785, 6458: 818, 6459: 1043}, edges={9543: 3, 9563: 3, 8777: 3},
         paint=[('y', -4.7, 582, 1043), ('d', -1.6, 582, 1043), ('d', 1.65, 582, 1043), ('w', 4.9, 582, 752), ('T', 4.9, 752, 785), ('w', 4.9, 786, 1000), ('t', 4.9, 1000, 1043)]),
]
# its ramps on the ground, one lane each: the middle of the lane from the piece's first junction to its last ('a', 'b': that junction itself, where it is). At the drive a ramp begins or ends beside the
# junction, on the lane it leaves or joins
RAMPS = {
    4809: ('park', '745:-12.2 733:-12.6 718:-13.3 b'), 3101: ('park', '915:-12.2 950:-12.4 1000:-13.2 b'), 7933: ('park', '393:-8.95 420:-9.4 440:-10.7 455:-13 468:-16.2 478:-19.6 b'),
    8560: ('park', '1412:-8.95 1402:-9.6 1385:-11.4'), 9774: ('park', '1385:-11.4 1365:-13.4 1345:-14.2 1315:-14.9 b'), 2238: ('park', 'a 1355:12.9 1372:11.6 1388:9.9 1400:8.95'),
    3781: ('kips', '65:-11.7 40:-11.8 20:-12.3 b'), 9084: ('kips', 'a 375:-22 350:-19.4 320:-16.9 290:-15.2 268:-14.4 235:-14.1 200:-13.9 175:-12.9 148:-11.75'), 3556: ('kips', '15:8.7 24:9.9 33:11.8 44:13.2 56:13.7 75:13.9 100:15.2 b'),
    9549: ('un', 'a 738:-17.4 752:-14.6 768:-12.2 785:-10.9'), 9566: ('un', 'a 680:-19.1 700:-19.2 b'), 9420: ('un', 'a 983:-17.5 990:-13.6 1000:-11.5 1015:-11.1'), 9422: ('un', '1015:-11.1 1043:-11.1'), 9592: ('un', '1034:5.7 1044:5.8 1056:6 1080:5.9 1128:5.9 1140:5.6 1164:5 1188:4.7 1212:4.3 1236:3.9 1260:3.5 1284:3.5 1310:2.9'),
    9912: ('un', '1043:-6.2 1056:-6.4 1068:-6 1080:-5.9 1104:-6 1128:-5.85 1140:-5.55 1152:-5.15 1164:-4.8 1188:-4.45 1212:-4.1 1236:-3.85 1260:-3.55 1284:-3.4 1310:-3.3'),
}
TWO = {9592: (-1.7, 1.7), 9912: (-1.7, 1.7)}   # (two lanes on what isn't a ramp: under Sutton Place)
MOVED = {6345: ('park', 1385, -11.4), 6621: ('un', 1015, -11.1)}   # junctions between two pieces of a ramp
ENDS = {5741: (2683.5, 2541.5), 5198: (2660, 2457.4)}   # streets that end at the drive's wall (E 13th, E 14th): where cars turn round, far enough from it


def points(text, more=()): return np.array([[float(v) for v in p.split(':')] for p in text.split() if p not in ('a', 'b')])


class Way:
    def __init__(self, D, name):
        g = D['guide'][name]; n = g[0]; P = np.array(g[1:]); s = np.r_[np.arange(0, n, 4), n - 1][:len(P)]; k = np.r_[True, np.diff(s) > 0]; P, s = P[k], s[k]; d = np.gradient(P, s, axis=0); t = np.arange(n); i = np.clip(np.searchsorted(s, t, 'right') - 1, 0, len(s) - 2); h = (s[i + 1] - s[i])[:, None]; u = ((t - s[i]) / h[:, 0])[:, None]
        self.M = (2 * u ** 3 - 3 * u ** 2 + 1) * P[i] + (u ** 3 - 2 * u ** 2 + u) * h * d[i] + (3 * u ** 2 - 2 * u ** 3) * P[i + 1] + (u ** 3 - u ** 2) * h * d[i + 1]; self.T = tang(self.M); self.n = n   # (a curve through the points kept, one a metre again)
        m = np.concatenate([np.array(l[4]).reshape(-1, 2) for l in D['lines'] if l[0] == name and l[2] == 0 and l[1] in ('rail', 'con')]); self.med = m[np.argsort(m[:, 0], kind='stable')]; self.lines = [l for l in D['lines'] if l[0] == name]

    def at(self, s, o):   # (before its beginning and past its end it runs straight on)
        s = np.asarray(s, float); c = np.clip(s, 0, self.n - 1); return place(self.M, self.T, c, o) + self.T[c.astype(int)] * (s - c)[..., None]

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


def lay(D):   # every roadway and ramp into roads.json; gives back what paint, ground and barriers need: the ways, their middle lanes, the ramps' lanes
    lay.way, lay.ramp = [], {}; J = Net(); W = {n: Way(D, n) for n in D['guide']}; E = J.E; own = []
    for i, (w, s, o) in MOVED.items(): J.node(i, W[w].at(s, o))
    for i, p in ENDS.items(): J.node(i, p)
    for q in ROADS:
        w = W[q['way']]; p = points(q['line']); s = np.arange(int(p[0, 0]), int(min(p[-1, 0], w.n - 1)) + 1); o = w.off(q['by'], s) + np.interp(s, p[:, 0], p[:, 1]); o = soft(o); n = list(q['nodes'].items())
        for (i, at), end in ((n[0], 0), (n[-1], 1)):   # a low end of the raised drive stays where it is: the line comes over to it on the last 60 m
            if at is None and not (end == 0 and 'first' in q):
                a, b = w.so(J.node(i)); l = min(60, len(s) / 2); near = abs(s - s[-1 if end else 0]); t = np.clip(1 - near / l, 0, 1); o = o + (b - o[-1 if end else 0]) * t * t * (3 - 2 * t)
        P = w.at(s, o); S = s.astype(float)
        if 'first' in q: f = np.array(q['first']); l = np.r_[0, np.cumsum(np.hypot(*np.diff(f, axis=0).T))]; t = np.arange(0, l[-1] - 1, 1.); f = np.c_[np.interp(t, l, f[:, 0]), np.interp(t, l, f[:, 1])]; P = np.vstack([f, P]); S = np.r_[t - l[-1], S]; P = np.c_[soft(P[:, 0], 5), soft(P[:, 1], 5)]
        at = {}
        for i, m in q['nodes'].items():
            if m is None: at[i] = S[0] - 1 if 'first' in q and i == n[0][0] else w.so(J.node(i))[0]; continue
            k = int(np.searchsorted(S, m)); at[i] = float(S[k]); J.node(i, P[k])
        lay.way.append((q, S, P))
        for k, lanes in q['edges'].items():
            e = E[k]; a, b = at[e[0]], at[e[1]]; lo, hi = min(a, b), max(a, b); m = (S > lo + .5) & (S < hi - .5); Q = P[m]
            if None in (q['nodes'][e[0]], q['nodes'][e[1]]):   # (beside a junction that stays no point closer than 3 m)
                c = np.array([J.node(e[0]), J.node(e[1])]); Q = Q[[min(np.hypot(*(c - p).T)) > 3 for p in Q]]
            if a > b: Q = Q[::-1]
            full = np.vstack([J.node(e[0]), Q, J.node(e[1])]) if len(Q) else np.array([J.node(e[0]), J.node(e[1])]); J.line(k, full[thin(full, .03)][1:-1]); ahead = (a < b) == (q['to'] > 0); L = [round(v * 100) for v in LANE[:lanes]]; c = [round(v * 100) for v in CURB[lanes]]
            e[16], e[17] = (L, []) if ahead else ([], [-v for v in L]); e[5], e[6] = c if ahead else c[::-1]; own.append(k)
            for j, i in ((0, e[0]), (1, e[1])):
                if not J.N[i * 4 + 3]: e[9 + j] = e[11 + j] = e[13 + j] = 0
    for k, (name, text) in RAMPS.items():
        e = E[k]; w = W[name]; p = points(text); a, b = text.split()[0] == 'a', text.split()[-1] == 'b'; Q = w.at(p[:, 0], p[:, 1]); A, B = J.node(e[0]), J.node(e[1]); c = np.vstack(([A] if a else []) + [Q] + ([B] if b else [])); l = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; c = curve(c, l)
        ends = [None if a else np.hypot(*(c[0] - A)) > .2, None if b else np.hypot(*(c[-1] - B)) > .2]; keep = thin(c, .03); Q = c[keep]; Q = Q[(1 if a or not ends[0] else 0):(len(Q) - 1 if b or not ends[1] else len(Q))]; J.line(k, Q); side = (1 if ends[0] else 0) | (2 if ends[1] else 0)
        lay.ramp[k] = c; lanes = [round(v * 100) for v in TWO.get(k, (0,))]; e[16], e[17] = (lanes, []) if e[16] else ([], [-v for v in lanes]); e[5] = e[6] = 250 if k not in TWO else 420; e[7] = 0; own.append(k)
        for j, i in ((0, e[0]), (1, e[1])):
            if not (a, b)[j]: e[9 + j] = e[11 + j] = e[13 + j] = 0
        del e[19:]
        if side: e.append(side)
    J.save(); return W, own


def curve(P, l):   # through these points without a corner, a point each metre
    d = np.gradient(P, l, axis=0) if len(P) > 2 else np.repeat((P[1:] - P[:1]) / l[-1], 2, 0); t = np.linspace(0, l[-1], max(2, int(round(l[-1])) + 1)); i = np.clip(np.searchsorted(l, t, 'right') - 1, 0, len(l) - 2); h = (l[i + 1] - l[i])[:, None]; u = ((t - l[i]) / h[:, 0])[:, None]
    return (2 * u ** 3 - 3 * u ** 2 + 1) * P[i] + (u ** 3 - 2 * u ** 2 + u) * h * d[i] + (3 * u ** 2 - 2 * u ** 3) * P[i + 1] + (u ** 3 - u ** 2) * h * d[i + 1]


# ---------------------------------------------------------------------------------------------- its paint, the ground under it, the data for the game
KINDS = {'y': (36, .13), 'd': (1, .15), 'w': (0, .15), 'W': (0, .32), 't': (0, .15), 'T': (0, .32)}; EVERY = {'t': 1.9, 'T': 2.1}
# what else is painted: gore lines, chevrons and bars where nobody drives. (kind as above, the points: metres along the guide and to its right)
GORES = [
    ('park', 'w', '945:10.9 960:11.8 975:13.1 996:14.9'), ('park', 'w', '1338:12 1345:11.7 1352:11.2 1360:10.6 1370:9.7 1380:8.7 1392:8.1 1400:7.9'), ('park', 'w', '1338:14.4 1355:14 1370:13.4 1385:12.7 1400:11.7 1412:11'),
    ('park', 'w', '1357:-10.4 1347:-10.2 1338:-10'), ('park', 'w', '1357:-10.6 1347:-11.7 1338:-12.6'), ('park', 'w', '966:-13.6 985:-14.1 1006:-14.4'),
]
CHEVRONS = [   # [stretch, first, last, metres apart, one side, the other side, which way they point (1: up the guide), breadth]
    ('park', 932.5, 993, 5.45, '930:8.6 945:8.8 960:8.9 980:8.5 998:8.2', '930:9.4 945:10.8 960:11.9 980:13.4 998:15', -1, .55),
    ('park', 1341, 1355, 4, '1338:-10 1357:-10.4', '1338:-12.6 1357:-10.6', -1, .4), ('park', 478.5, 493, 2.6, '476:-17.2 494:-17', '476:-16.6 485:-14.6 494:-13', 1, .4),
]
BARS = [('park', 1010, 1122, 15.2, 'm', 7.4, 10.4, 2.6), ('park', 1192, 1345, 15.25, 'm', 7.4, 10, 2.5), ('park', 1360, 1361, 15, 'm', 7.4, 9.7, 2.3), ('park', 970, 1007, 3.65, 'g', -14, -15.6, 1.3)]   # slanting bars over a lane given up: [.., from the median or the guide, inner end, outer end, how far they lean]
DRAINS = {'park': [(1576, -9.5), (1621, -9.5), (1656, -9.5), (1697, -9.5), (1727, -9.5), (1773, -9.5), (1799, -9.5), (1851, -9.5), (1886, -9.5), (1955, -9.5), (2061, -9.5), (2104, -9.5), (2179, -9.5), (1382, 2), (1415, 2.1), (1497, 2.1), (1686, 2.1)]}   # a grating in a square of concrete


def cm(P):   # a line for the game: its first point, then the steps, in centimetres
    P = np.round(np.asarray(P, float) * 100).astype(int); return [int(v) for v in np.r_[P[0], np.diff(P, axis=0).ravel()]]


def beside(P, o): T = tang(P); return P + np.c_[-T[:, 1], T[:, 0]] * (np.asarray(o)[:, None] if np.ndim(o) else o)


def paint(W, E, own):
    wide = [k for k in own if len(E[k][16]) + len(E[k][17]) > 2]; no = wide[0]; out = []   # (the number of a piece of the drive decides how worn the paint looks: js/city/paint.js)
    def put(kind, w, P, n=no, tol=.02):
        P = np.asarray(P, float)
        if len(P) > 1: out.append([kind, round(w * 100), n] + cm(P[thin(P, tol)] if len(P) > 2 else P))
    def ticks(P, every, w):   # short dashes, 0.9 m each
        l = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        for a in np.arange(0, l[-1] - .9, every): put(0, w, [[np.interp(a + d, l, P[:, 0]), np.interp(a + d, l, P[:, 1])] for d in (0, .9)])
    for q, s, P in lay.way:
        to = q['to']; n = {i: (m if m is not None else (s[0] - 1 if j == 0 else s[-1] + 1)) for j, (i, m) in enumerate(q['nodes'].items())}
        for k, lanes in q['edges'].items():   # the tyres' tracks in every lane
            a, b = sorted((n[E[k][0]], n[E[k][1]])); m = (s >= a) & (s <= b)
            if m.sum() > 1:
                for o in LANE[:lanes]: put(17, 1.92, beside(P, o * to)[m], k if lanes > 2 else no)
        for kind, o, a, b in q['paint']:
            m = (s >= a) & (s <= b); L = beside(P, o * to)[m]
            if len(L) < 2: continue
            if kind in EVERY: ticks(L, 3.7 if q['way'] == 'kips' and kind == 'T' else EVERY[kind], KINDS[kind][1])
            else: put(*KINDS[kind], L)
    for k in TWO:
        for kind, o in (('y', -3.35), ('d', 0), ('w', 3.4)): put(*KINDS[kind], beside(lay.ramp[k], o if E[k][16] else -o))
        for o in TWO[k]: put(17, 1.92, beside(lay.ramp[k], o))
    def on(name, s, o): return W[name].at(np.atleast_1d(np.asarray(s, float)), np.atleast_1d(np.asarray(o, float)))
    def at(text, s): p = points(text); return np.interp(s, p[:, 0], p[:, 1])
    for name, kind, text in GORES: p = points(text); s = np.linspace(p[0, 0], p[-1, 0], max(2, int(abs(p[-1, 0] - p[0, 0]) / 2))); put(*KINDS[kind], on(name, s, at(' '.join(sorted(text.split(), key=lambda v: float(v.split(':')[0]))), s)))
    for name, a, b, step, one, two, to, w in CHEVRONS:
        for s in np.arange(a, b + .01, step):
            l, r = at(one, s), at(two, s); c = l + (r - l) * .55
            for e, side in ((l, one), (r, two)): put(0, w, on(name, [s, s - to * abs(e - c)], [c, at(side, s - to * abs(e - c))]))
    for name, a, b, step, by, i, o, lean in BARS:
        for s in np.arange(a, b + .01, step): m = W[name].mid(s) if by == 'm' else 0; put(0, .55 if by == 'm' else .4, on(name, [s, s + lean], [m + o, m + i]))
    for name, l in DRAINS.items():
        for s, o in l: put(29, 1.25, on(name, [s - 1.2, s + 1.2], [o, o])); put(34, .75, on(name, [s - .5, s + .5], [o, o]))
    return out


def strips(W):   # the road under it all: [half its breadth, x, z ...], below nought: islands go too (js/city/worker.js)
    out = []
    def put(P, half, far=24.): P = np.asarray(P, float); k = thin(P, .05, far); out.append([-half] + [round(float(v), 1) for v in P[k].ravel()])
    p = W['park']; s = np.arange(-12, p.n + 1); put(p.at(s, p.mid(s)), 11.3)   # both roadways and what lies between them
    for q, s, P in lay.way:
        if q['way'] != 'park': put(beside(P, .25 * q['to']), 5.7)
    u = W['un']; s = np.arange(700, 1044); put(u.at(s, u.mid(s)), 1.6); k = W['kips']; s = np.arange(-16, 149); put(k.at(s, k.mid(s)), 1.6)
    for name, a, b, o, half in (('park', 690, 1030, -12.6, 2.3), ('kips', -2, 150, -11.9, 2.3), ('un', 745, 790, -14.5, 2.3)): w = W[name]; s = np.arange(max(0, a), b); put(w.at(s, w.off('m' if name != 'un' else 'g', s) + o), half)   # lanes to come on and go off
    for k, P in lay.ramp.items(): put(P, 4.1 if k in TWO else 2.7, 20.)
    return out


def feet(C):   # the road goes right up to the foot of every wall beside it, and lies under what stands in its middle
    out = []
    for kind, h, side, P in C:
        Q = beside(P, 1. * side); half = 1. if side else 1.6; out.append([-half] + [round(float(v), 1) for v in Q[thin(Q, .1)].ravel()])
    return out


def rows(own, E):   # every piece of the drive has a line in paint.json, or the City's own marks stay on it: its place, its lanes, and no paint of its own
    F = os.path.join(GAME, 'assets/streets/paint.json'); D = json.load(open(F)); J = Net(); at = {q[0]: n for n, q in enumerate(D['R'])}
    def mid(k): e = E[k]; P = np.vstack([J.node(e[0]), J.inner(k)[:, :2] / 10, J.node(e[1])]); side = e[19] if len(e) > 19 else 0; P = P[side & 1:len(P) - (side >> 1)]; l = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; return [round(np.interp(l[-1] / 2, l, P[:, i]) * 10) for i in (0, 1)]
    for k, e in enumerate(E):
        if k in at and (e[0] in ENDS or e[1] in ENDS): D['R'][at[k]][1:3] = mid(k)
    for k in own:
        e = E[k]; q = [k] + mid(k) + [e[16], e[17], 0, 0, []]
        if k in at: D['R'][at[k]] = q
        else: D['R'].append(q)
    json.dump(D, open(F, 'w'), separators=(',', ':'), ensure_ascii=False)


def spread(P, d=.5):   # a line as points d metres apart
    P = np.asarray(P, float); P = P[np.r_[True, np.hypot(*np.diff(P, axis=0).T) > .02]]; l = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; s = np.r_[np.arange(0, l[-1] - d / 2, d), l[-1]]; return np.c_[np.interp(s, l, P[:, 0]), np.interp(s, l, P[:, 1])]


OPEN = []   # (name, from, to): nothing stands along the drive there
LONGER = {('kips', 'con', 0): -13.}   # a line that begins earlier than the scan could tell it from the end of the raised drive beside it


def clear(W, lines, E):
    """The walls as they can stand beside the lanes of the game: one that comes closer than 1.5 m to the middle of a lane moves away from it, one that a lane passes through is open there. -> [kind, height, side, points]"""
    J = Net(); dead = [J.R['names'].index(n) for n in ('E 13 St', 'E 14 St')]   # (streets that end at the wall)
    X = np.vstack([w.at(np.arange(0, w.n, 40.), np.zeros(len(np.arange(0, w.n, 40.)))) for w in W.values()]); T = []; out = []
    for k, e in enumerate(E):
        if e[4] != 1 or e[3] == 3 or k in (9459, 9463): continue   # (those two go over it: East Houston Street, houston.py)
        a, b = np.array(J.node(e[0])), np.array(J.node(e[1]))
        if min(np.hypot(*(X - a).T).min(), np.hypot(*(X - b).T).min()) > 120: continue
        P = np.vstack([a[:2], J.inner(k)[:, :2] / 10, b[:2]]); side = e[19] if len(e) > 19 else 0; P = P[side & 1:len(P) - (side >> 1)]; P = P[np.r_[True, np.hypot(*np.diff(P, axis=0).T) > .05]]
        if len(P) > 1:
            for o in e[16] + e[17]: q = spread(beside(P, o / 100)); T.append((k, q, cKDTree(q), tang(q)))
    for name, kind, side, h, so in lines:
        p = np.array(so).reshape(-1, 2); p[0, 0] = LONGER.get((name, kind, int(p[0, 0])), p[0, 0]); Q = spread(W[name].at(p[:, 0], p[:, 1])); s = np.array([W[name].so(q)[0] for q in Q]); ok = np.ones(len(Q), bool)
        for n, a, b in OPEN: ok &= ~((n == name) & (s > a) & (s < b))
        for turn in range(3):
            for k, q, tree, t in T:
                d, j = tree.query(Q); m = d < 1.5
                if not m.any() or E[k][2] in dead: continue
                v = Q - q[j]; c = t[j][:, 0] * v[:, 1] - t[j][:, 1] * v[:, 0]; mid = (j > 0) & (j < len(q) - 1) & m
                if d.min() < .15 or (c[mid] > .05).any() and (c[mid] < -.05).any():
                    if turn == 0: ok &= d > 1.75; print('  %s %s: open at (%.0f, %.0f) for %d, %.0f m' % (name, kind, *Q[d.argmin()], k, (d < 1.75).sum() / 2))
                    continue
                g = np.where(m, 1.5 - d, 0); g = np.convolve(np.r_[np.repeat(g[:1], 8), g, np.repeat(g[-1:], 8)], np.ones(17) / 17, 'valid') if len(g) > 20 else g; g = np.maximum(g, np.where(m, 1.5 - d, 0)); w = v / np.maximum(d, .05)[:, None]; Q = Q + w * g[:, None] * (d < 4)[:, None]
                if turn == 0: print('  %s %s: moved %.2f m at (%.0f, %.0f) for %d' % (name, kind, g.max(), *Q[g.argmax()], k))
        i = 0
        while i < len(Q):
            if not ok[i]: i += 1; continue
            j = i
            while j + 1 < len(Q) and ok[j + 1]: j += 1
            if j - i > 5: R = Q[i:j + 1]; out.append([kind, h, side, R[thin(R, .03, 24.)]])
            i = j + 1
    return out


def leafy(L):   # trees that would stand in one of these walls: x,z in whole metres, as js/city/trees.js asks for them
    b = gzip.open(os.path.join(GAME, 'assets/city/trees.bin')).read(); T = []; o = 0
    while o < len(b):
        tx, tz, n = struct.unpack_from('<bbI', b, o); o += 6
        for i in range(o, o + n, 5): v = struct.unpack_from('<I', b, i)[0]; T.append((tx * 256 + (v & 2047) / 8, tz * 256 + (v >> 11 & 2047) / 8))
        o += n
    T = np.array(T); far = np.min([cKDTree(spread(q[3])).query(T)[0] for q in L], axis=0); return ['%d,%d' % (int(np.floor(x + .5)), int(np.floor(z + .5))) for x, z in T[far < .7]]


def words(l): return json.dumps(l, separators=(',', ':'))


def lanes():
    D = json.load(open(DATA)); W, own = lay(D); E = Net().E; own = sorted(own); rows(own, E); L = paint(W, E, own); C = clear(W, D['lines'], E); G = strips(W) + feet(C)
    F = os.path.join(GAME, 'js/city/worker.js'); t = open(F).read(); a, b = '  // >>> the FDR Drive on the ground: written by tools/city/drive.py\n', '  // <<<\n'; i, j = t.index(a) + len(a), t.index(b); t = t[:i] + ''.join('  %s,\n' % words(g) for g in G) + t[j:]; open(F, 'w').write(t)
    walls = [[kind, round(h * 100), side] + cm(P) for kind, h, side, P in C]; bare = leafy(C)
    lamps = []
    for name, l in D['lamps'].items():
        w = W[name]; s = np.array(l, float); P = w.at(s, w.mid(s))
        for q, p in zip(s, P): d = w.T[int(q)]; lamps.append([round(float(p[0]), 2), round(float(p[1]), 2), round(float(np.arctan2(d[0], d[1])), 3)])
    out = ['// written by tools/city/drive.py: the FDR Drive where it runs on the ground. Lines are a first point and then steps, in centimetres (js/city/drive.js)', '(function () {', "  'use strict';", '  var D = RP.Drive = {};', '  D.own = %s;   // its pieces in roads.json' % words(own), '  // its paint: [kind (js/city/paint.js), breadth in cm, number that says how worn, x, z, steps ...]', '  D.lines = [\n%s];' % ',\n'.join('    ' + words(l) for l in L),
           '  // what stands along it: [kind, height over the road in cm, its road lies on this side (1: to the right of the line, -1: to the left, 0: both), x, z, steps ...]', '  D.walls = [\n%s];' % ',\n'.join('    ' + words(l) for l in walls), '  // the lamps in its middle: x, z, the way the road runs', '  D.lamps = %s;' % words(lamps), '  // trees that would stand in one of its walls', '  D.bare = %s;' % words(bare), '})();']
    open(os.path.join(GAME, 'js/city/drivedata.js'), 'w').write('\n'.join(out) + '\n'); print(len(own), 'pieces,', len(L), 'lines of paint,', len(G), 'strips of road,', len(walls), 'walls,', len(lamps), 'lamps,', len(bare), 'trees left out')


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'unroll':
        for n in a[2:] or STRETCH: unroll(a[1], n)
    elif a[0] == 'picture': picture(a[1], a[2], int(a[3]), int(a[4]), a[5])
    elif a[0] == 'fit': measure(*a[1:3])
    elif a[0] == 'lanes': lanes()
