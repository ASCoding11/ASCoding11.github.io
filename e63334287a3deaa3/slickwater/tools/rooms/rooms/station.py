"""The closed station under City Hall: the oldest in the city, a curved platform under tiled vaults with brass chandeliers, shut since the trains grew longer than it. Mission 11, 'last-stop' (js/story/m11.js).
It stands inside City Hall's own walls, 1.1 m up (js/rooms/station.js: lift), so that its track lies at street level and its platform over it; nobody can tell.
The arc: place(r, t): r from a middle south of it, t in degrees along it. Platform on the outside, track inside it, the wall of the loop innermost."""
from kit import *; from stuff import *; from grand import *
from front import namesign
AT = (921.99, 5230.58, 3.0607)
RO, RE, RT, RI = 64.5, 58.2, 56.1, 53.0          # the platform's wall, its edge, the middle of the track, the wall across it
T0, T1, TS, TE = -28.5, 28.5, 23.0, 25.1         # the two end walls; where the steps down to the track begin and end
ZC, LOW, YO, YI, RISE = -43.3, -1.1, 2.2, 1.6, 2.9
CREAM, BUFF, GREEN, BLUE, STONE = '#ddd6c2', '#9a8566', '#2f5a48', '#274a5e', '#8d8779'
PI = math.pi; rad = math.radians
def pl(r, t, y=0): t = rad(t); return (r * math.sin(t), y, ZC + r * math.cos(t))
def vault(r): u = (r - (RO + RI) / 2) / ((RO - RI) / 2); return YI + (YO - YI) * (u + 1) / 2 + RISE * math.sqrt(max(0, 1 - u * u))
def band(R, ts, prof, surf, tint=None, see=(58.5, 1.4), **k):
    """a strip along the arc with the outline prof [(r, y) ...]; its front is the side that point `see` (r, y) is on"""
    ts = np.asarray(ts, float); m = SURF[surf.replace('out:', '')][0]; q = np.asarray(prof, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); rm = q[:, 0].mean()
    if len(q) > 2: d = np.gradient(q, axis=0)
    else: d = np.repeat(q[1:] - q[:-1], 2, 0)
    n = np.stack([d[:, 1], -d[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True); c = len(q) // 2; to = np.array(see) - (q[c] if len(q) > 2 else q.mean(0)); n *= 1 if (n[c] * to).sum() > 0 else -1
    a = np.radians(ts); P = np.stack([np.outer(q[:, 0], np.sin(a)), np.repeat(q[:, 1:2], len(a), 1), ZC + np.outer(q[:, 0], np.cos(a))], -1); N = np.stack([np.outer(n[:, 0], np.sin(a)), np.repeat(n[:, 1:2], len(a), 1), np.outer(n[:, 0], np.cos(a))], -1); uv = np.stack([np.repeat(a[None] * rm / m, len(q), 0), np.repeat(L[:, None] / m, len(a), 1)], -1)
    if (np.cross(P[0, 1] - P[0, 0], P[1, 0] - P[0, 0]) * (N[0, 0] + N[1, 0])).sum() < 0: P, N, uv = P[:, ::-1], N[:, ::-1], uv[:, ::-1]
    return R.grid(P, N, uv, surf, tint, **k)
def fq(R, a, b, c, d, eye, *w, **k):   # a flat face whose front is the side the point eye is on
    a, b, c, d, eye = [np.asarray(v, float) for v in (a, b, c, d, eye)]
    if np.dot(np.cross(b - a, d - a), eye - (a + b + c + d) / 4) < 0: a, b, c, d = b, a, d, c
    return R.quad(a, b, c, d, *w, **k)
def arc(a, b, step=1.2): return np.linspace(a, b, max(2, int(round((b - a) / step)) + 1))
def face(R, t, yaw_in=True, r=RO, y=0):   # a frame on the platform's wall at t: +x along the arc towards smaller t, +z out of the wall into the station
    p = pl(r, t); return R.frame(p[0], y, p[2], rad(t) + PI)
def fwd(t): return rad(t) + PI / 2          # the way you look along the platform towards the cabin
def plaque(w=1100, h=420):
    im, d = pic(w, h, '#e9e0c4'); r = np.random.default_rng(3)
    for k, c in ((0, '#23443a'), (12, '#c79a3e'), (22, '#1f4f63'), (62, '#c79a3e'), (72, '#e9e0c4')): d.rectangle([k, k, w - 1 - k, h - 1 - k], fill=c)
    for i in range(int(w / 44) + 1):   # leaves along the border
        for y in (42, h - 42): x = i * 44 + 20; d.ellipse([x - 13, y - 7, x + 1, y + 7], fill='#6fa58a'); d.ellipse([x + 3, y - 7, x + 17, y + 7], fill='#d8b65a')
    for i in range(int(h / 44) - 1):
        for x in (42, w - 42): y = i * 44 + 70; d.ellipse([x - 7, y - 13, x + 7, y + 1], fill='#6fa58a'); d.ellipse([x - 7, y + 3, x + 7, y + 17], fill='#d8b65a')
    d.rectangle([86, 86, w - 87, h - 87], fill='#1d4559'); text(d, (w / 2, h / 2 + 4), 'CITY HALL', fit(d, 'CITY HALL', 'PlayfairDisplay', w * .7, h * .42), '#f0e7cb')
    for x in range(0, w, 70): d.line([(x, 0), (x, h)], fill='#8a8468', width=1)
    for y in range(0, h, 70): d.line([(0, y), (w, y)], fill='#8a8468', width=1)
    return worn(im, 4, .16)
def advert(lines, bg, fg, seed, art=0):   # bills nobody has taken down since 1945
    im, d = pic(420, 620, bg); d.rectangle([14, 14, 405, 605], outline=fg, width=5); n = np.random.default_rng(seed)
    if art == 0: d.ellipse([110, 60, 310, 260], fill=fg); d.rectangle([150, 235, 270, 285], fill=fg); d.arc([285, 110, 370, 200], -90, 90, fill=fg, width=16)
    elif art == 1: d.polygon([(70, 270), (210, 70), (350, 270)], fill=fg); d.rectangle([195, 40, 225, 80], fill=fg)
    elif art == 2: [d.arc([210 - q, 230 - q, 210 + q, 230 + q], 180, 360, fill=fg, width=12) for q in (40, 75, 110, 145)]
    else: d.rectangle([90, 100, 330, 240], outline=fg, width=14); d.line([(90, 170), (330, 170)], fill=fg, width=8); d.ellipse([110, 225, 160, 275], fill=fg); d.ellipse([260, 225, 310, 275], fill=fg)
    for i, (s, h) in enumerate(lines): text(d, (210, 350 + i * 78), s, fit(d, s, ('AlfaSlabOne', 'Oswald', 'Oswald')[i % 3], 350, h), fg)
    return worn(im, seed, .42)
def shell(R):
    N = 12; dt = (T1 - T0) / N; every = arc(T0, T1, 1.19); rs = lambda a, b, n=9: [(q, vault(q)) for q in (RO + RI) / 2 - (RO - RI) / 2 * np.cos(np.linspace(a, b, n) * PI)]
    # floors: the platform with its worn stone lip, the steps at its end, the track bed
    band(R, arc(T0, TS), [(RE + .5, 0), (RO, 0)], 'concrete', '#9c9484', see=(61, 9)); band(R, arc(T0, TS), [(RE, 0), (RE + .5, 0)], 'granite', '#b9b2a2', see=(58.5, 9)); f = band(R, arc(T0, TS), [(RE + .5, .003), (RE + .6, .003)], 'paint', '#b98f2c', see=(58.5, 9))
    band(R, arc(T0, TS), [(RE, -.18), (RE, 0)], 'granite', '#a9a292', see=(50, 0)); band(R, arc(T0, TS), [(RE, -.18), (RE + .16, -.18)], 'concrete', '#4a453d', see=(58.3, -9)); band(R, arc(T0, TS), [(RE + .16, LOW), (RE + .16, -.18)], 'oldbrick', '#5a4636', see=(50, -.6))
    band(R, arc(T0, TE), [(RI, LOW), (RE + .16, LOW)], 'smoothfloor', '#4d4740', see=(56, 9)); band(R, arc(TE, T1), [(RI, LOW), (RO, LOW)], 'smoothfloor', '#5d564c', see=(56, 9))
    n = 6; st = (TE - TS) / n
    for i in range(n):
        y = LOW * (i + 1) / n; a = TS + i * st; w = RO - RE - .16
        if i < n - 1: band(R, (a, a + st), [(RE + .16, y), (RO, y)], 'granite', '#a39c8c', see=(61, 9))
        A, B = pl(RE + .16, a), pl(RO, a); R.quad((A[0], y, A[2]), (B[0], y, B[2]), (B[0], y - LOW / n, B[2]), (A[0], y - LOW / n, A[2]), 'granite', '#8f8878'); m = pl((RE + RO) / 2 + .08, a + st / 2)
        if i < n - 1:
            R.solid(m[0], LOW, m[2], .36, y - LOW, w, rad(a + st / 2) + 0, 'stone')
            S = [pl(RE + .16, a), pl(RE + .16, a + st)]; R.quad((S[1][0], LOW, S[1][2]), (S[0][0], LOW, S[0][2]), (S[0][0], y, S[0][2]), (S[1][0], y, S[1][2]), 'concrete', '#5a5348', two=True)
    for i in range(int((TS - T0) / 2.06) + 1):   # what holds you up: the platform, a length at a time
        a = T0 + i * 2.06; b = min(TS, a + 2.06); m = pl((RE + RO) / 2, (a + b) / 2)
        if b - a > .05: R.solid(m[0], LOW, m[2], 2 * RO * math.sin(rad(b - a) / 2) + .02, -LOW, RO - RE + .1, rad((a + b) / 2), 'stone')
    # rails, ties, the third rail under its board
    for i in range(int((T1 - T0 + 10) / .64)): t = T0 - 5 + i * .64; p = pl(RT, t); R.box(p[0], LOW, p[2], .22, .09, 2.3, 'oldplanks', ('#4b3b2c', '#3f3226', '#574434')[i % 3], yaw=rad(t), bevel=0, skip='b')
    LT = arc(T0 - 5.4, T1 + 5.4)
    for r in (RT - .72, RT + .72): y = LOW + .09; band(R, LT, [(r - .035, y + .14), (r + .035, y + .14)], 'steel', '#c9c6c0', see=(r, 9)); band(R, LT, [(r - .035, y), (r - .035, y + .14)], 'rusty', None, see=(50, 0)); band(R, LT, [(r + .035, y), (r + .035, y + .14)], 'rusty', None, see=(99, 0))
    r = RT + 1.55; y = LOW + .3; band(R, arc(T0, T1), [(r - .13, y + .1), (r + .13, y + .1)], 'oldplanks', '#8a7038', see=(r, 9)); band(R, arc(T0, T1), [(r - .13, y + .06), (r - .13, y + .1)], 'oldplanks', '#6d5a30', see=(50, y)); band(R, arc(T0, T1), [(r - .05, y - .1), (r - .05, y)], 'steel', '#8d8a84', see=(50, y))
    # the vaults: glazed tile in a dozen bays, a rib of green and stone between each two
    for i in range(N):
        a, b = T0 + i * dt, T0 + (i + 1) * dt; tint = ('#ded7c4', '#d5cdb8')[i % 2]; m = (a + b) / 2
        if i % 2 == 0: band(R, arc(a, b), rs(0, 1, 21), 'subway', tint)
        else:   # a skylight of old violet glass, black by now with ninety years of park
            u0, u1 = .4, .66; band(R, arc(a, b), rs(0, u0), 'subway', tint); band(R, arc(a, b), rs(u1, 1), 'subway', tint); e = .95
            for s, q in ((a, a + e), (b - e, b)): band(R, arc(s, q), rs(u0, u1, 5), 'subway', tint)
            pr = [(q[0], q[1] + .16) for q in rs(u0, u1, 5)]; 
            for k in range(4):
                for j in range(3): t0 = a + e + (b - a - 2 * e) * j / 3; t1 = a + e + (b - a - 2 * e) * (j + 1) / 3; c = ('#2a2638', '#3b3350', '#23262c', '#463a4a', '#1d2026', '#4d4636')[(i * 5 + k * 3 + j * 7) % 6]; band(R, (t0, t1), pr[k:k + 2], 'marble' if False else 'enamel', c, glow=(.16, .1, 0, .2, 0, .12)[(i * 5 + k * 3 + j * 7) % 6])
            for q in (a + e, b - e):
                P0, P1 = rs(u0, u1, 5)[0], rs(u0, u1, 5)[-1]; mid = pl(rs(.53, .54, 2)[0][0], m, 4)
                for k in range(4): z0, z1 = rs(u0, u1, 5)[k], rs(u0, u1, 5)[k + 1]; fq(R, pl(z0[0], q, z0[1]), pl(z1[0], q, z1[1]), pl(z1[0], q, z1[1] + .17), pl(z0[0], q, z0[1] + .17), mid, 'paint', GREEN)
            for k in (0, -1): z = rs(u0, u1, 5)[k]; band(R, arc(a + e, b - e), [z, (z[0], z[1] + .17)], 'paint', GREEN, see=(rs(.53, .54, 2)[0][0], z[1]))
            for k in range(4): z = a + e + (b - a - 2 * e) * k / 3; band(R, (z - .035, z + .035), [(q[0], q[1] - .02) for q in pr], 'iron', '#2c2f2c')
            for k in range(1, 4): z = pr[k]; band(R, arc(a + e, b - e), [(z[0] - .025, z[1] - .025), (z[0] + .025, z[1] - .025)], 'iron', '#2c2f2c', see=(z[0], 0))
    for i in range(N + 1):
        t = T0 + i * dt; w = .27 if 0 < i < N else .2; a, b = max(T0, t - w), min(T1, t + w); D = .1; O = rs(0, 1, 21); In = [(q[0] + ((RO + RI) / 2 - q[0]) * D / 5.6, q[1] - D * (.35 + .65 * (1 - abs(q[0] - (RO + RI) / 2) / 5.75))) for q in O]
        band(R, (a, a + .09), In, 'subway', GREEN); band(R, (b - .09, b), In, 'subway', GREEN); band(R, (a + .09, b - .09), In, 'subway', '#cbbf9f')
        for e, s in ((a, -1), (b, 1)):   # its two edges
            if T0 < e < T1:
                P = np.array([[pl(*(q[0], e, q[1])) for q in In], [pl(*(q[0], e, q[1])) for q in O]]); n_ = np.array([math.cos(rad(e)), 0, -math.sin(rad(e))]) * s; uv = np.stack([np.stack([np.linspace(0, 12, 21), np.zeros(21)], 1), np.stack([np.linspace(0, 12, 21), np.full(21, .1)], 1)])
                if (np.cross(P[0, 1] - P[0, 0], P[1, 0] - P[0, 0]) * n_).sum() < 0: P = P[:, ::-1]
                R.grid(P, np.broadcast_to(n_, P.shape), uv, 'paint', '#3d6a55')
        if i in (0, N): continue
        with R.frame(*pl(RO, t), rad(t) + PI): R.box(0, 0 if t < TS else LOW, .05, .6, YO + (0 if t < TS else -LOW), .1, 'subway', '#cbbf9f', bevel=.004); [R.box(s * .27, 0 if t < TS else LOW, .055, .07, YO + (0 if t < TS else -LOW), .11, 'subway', GREEN, bevel=0) for s in (-1, 1)]
        with R.frame(*pl(RI, t), rad(t)): R.box(0, LOW, .05, .6, YI - LOW, .1, 'subway', '#b3a67f', bevel=.004)
def walls(R):
    # the platform's wall, but for the stairs and the cabin
    run = [(T0, -23.0), (-19.8, 19.4), (23.4, T1)]
    for a, b in run:
        low = LOW if b > TE else 0
        for (y0, y1, s, c, d) in ((low, .24, 'subway', GREEN, .03), (.24, 1.92, 'paintbrick', BUFF, 0), (1.92, 2.0, 'subway', GREEN, .02), (2.0, YO, 'subway', CREAM, 0)): band(R, arc(a, b), [(RO - d, y0), (RO - d, y1)], s, c, see=(60, (y0 + y1) / 2))
        for y, d in ((.24, .03), (2.0, .02)): band(R, arc(a, b), [(RO - d, y), (RO, y)], 'subway', GREEN, see=(RO, 9))
        band(R, arc(a, b), [(RO - .02, 1.92), (RO, 1.92)], 'subway', GREEN, see=(RO, -9)); k = max(1, int((b - a) / 2.1))
        for i in range(k): t0, t1 = a + (b - a) * i / k, a + (b - a) * (i + 1) / k; m = pl(RO + .14, (t0 + t1) / 2); R.solid(m[0], LOW, m[2], 2 * RO * math.sin(rad(t1 - t0) / 2) + .05, 5.5, .3, rad((t0 + t1) / 2), 'stone')
    for i in range(27): t0, t1 = T0 + i * (T1 - T0) / 27, T0 + (i + 1) * (T1 - T0) / 27; m = pl(RI - .14, (t0 + t1) / 2); R.solid(m[0], LOW, m[2], 2 * RI * math.sin(rad(t1 - t0) / 2) + .03, 5.5, .3, rad((t0 + t1) / 2), 'stone')
    # across the track: white tile gone grey, with places to stand while a train goes by
    nic = [-24.6, -13, -1.5, 10, 26.3]; e = T0
    for t in nic + [None]:
        a, b = (e, T1) if t is None else (e, t - .5)
        band(R, arc(a, b), [(RI, LOW), (RI, -.1)], 'oldbrick', '#6b5a48', see=(56, 0)); band(R, arc(a, b), [(RI, -.1), (RI, YI)], 'whitetiles', '#a8a390', see=(56, 1))
        if t is None: break
        band(R, (t - .5, t + .5), [(RI, 1.0), (RI, YI)], 'whitetiles', '#a8a390', see=(56, 1)); e = t + .5
        with R.frame(*pl(RI, t), rad(t)):
            w, d = .925, .42; x = w / 2; R.quad((-x, LOW, -d), (x, LOW, -d), (x, 1.0, -d), (-x, 1.0, -d), 'oldbrick', '#4f4336'); R.quad((-x, LOW, 0), (-x, LOW, -d), (-x, 1.0, -d), (-x, 1.0, 0), 'oldbrick', '#5d4e3e'); R.quad((x, LOW, -d), (x, LOW, 0), (x, 1.0, 0), (x, 1.0, -d), 'oldbrick', '#5d4e3e'); R.quad((-x, 1.0, -d), (x, 1.0, -d), (x, 1.0, 0), (-x, 1.0, 0), 'concrete', '#4a4238'); R.quad((-x, LOW + .003, 0), (x, LOW + .003, 0), (x, LOW + .003, -d), (-x, LOW + .003, -d), 'concrete', '#57514a')
            for s in (-1, 1): R.box(s * (x + .04), LOW, .012, .08, 1.0 - LOW + .08, .024, 'paint', '#c9b23a', bevel=0)
    # the ends: a round-headed bore, a few metres of it, and then only dark
    from shapely.geometry import Polygon
    hs = [(math.cos(a) * 2.1, 1.0 + math.sin(a) * 2.1) for a in np.linspace(0, PI, 25)]; bore = Polygon([(2.1, LOW - 1)] + hs + [(-2.1, LOW - 1)])
    for t, s in ((T0, 1), (T1, -1)):   # s: +1 where local x runs outwards
        yaw = rad(t) + (PI / 2 if s < 0 else -PI / 2); out = [(s * (q - RT), vault(q)) for q in np.linspace(RI, RO, 25)]; pts = [(s * (RI - RT), LOW)] + out + [(s * (RO - RT), LOW)]
        if s < 0: pts = pts[::-1]
        with R.frame(*pl(RT, t), yaw), R.upright(): R.poly(pts, 0, 'subway', '#cfc199', cut=bore)
        with R.frame(*pl(RT, t), yaw):
            for i in range(24): (x0, y0), (x1, y1) = hs[i], hs[i + 1]; k = 1.09; q = lambda x, y, z, m=1.0: (x * m, 1.0 + (y - 1.0) * m, z); fq(R, q(x0, y0, -.06), q(x0, y0, -.06, k), q(x1, y1, -.06, k), q(x1, y1, -.06), (0, 1, -9), 'subway', GREEN); fq(R, q(x0, y0, -.06), q(x1, y1, -.06), q(x1, y1, 0), q(x0, y0, 0), (0, 1, -.03), 'subway', GREEN)
            R.solid(-2.1 - 1.2 if s > 0 else 2.1 + .5, LOW, .15, 2.2 if s > 0 else .9, 5.5, .3, 0, 'stone'); R.solid(5.3 if s > 0 else -5.3, LOW, .15, 6.3, 5.5, .3, 0, 'stone')
        a, b = (T0 - 5.4, T0) if s > 0 else (T1, T1 + 5.4); see = (RT, .6); pro = [(RT + x, y) for x, y in hs]
        band(R, arc(a, b), pro, 'oldbrick', '#4a3e33', see=see); [band(R, arc(a, b), [(RT + q * 2.1, LOW), (RT + q * 2.1, 1.0)], 'oldbrick', '#4a3e33', see=see) for q in (-1, 1)]; band(R, arc(a, b), [(RT - 2.1, LOW), (RT + 2.1, LOW)], 'smoothfloor', '#3f3a34', see=(RT, 9)); e = a if s > 0 else b
        with R.frame(*pl(RT, e), rad(e) + (PI / 2 if s < 0 else -PI / 2)): fq(R, (-2.3, LOW, 0), (2.3, LOW, 0), (2.3, 3.2, 0), (-2.3, 3.2, 0), (0, 1, -5), 'rubber', '#020202'); R.solid(0, LOW, .1, 4.6, 5.5, .3, 0, 'stone')
        for q in (-1, 1): t2 = (a + b) / 2; p = pl(RT + q * 2.25, t2); R.solid(p[0], LOW, p[2], 5.6, 5.5, .3, rad(t2), 'stone')
        with R.frame(*pl(RT + 1.75, t - s * 1.2), yaw):   # a signal just inside, red over green
            R.box(0, 1.0, 0, .26, .62, .16, 'iron', '#23262a', bevel=.01)
            for y, c, g in ((1.46, '#ff3a22', 6 if s < 0 else 0), (1.2, '#3bff9a', 0 if s < 0 else 5)):
                with R.upright(-.082): R.lathe([(0, .006), (.07, 0)], 0, 0, y, 'paint', c, 14, glow=g)
def fittings(R):
    N = 12; dt = (T1 - T0) / N
    for i in range(0, N, 2): t = T0 + (i + .5) * dt; p = pl(59.6, t); chandelier(R, p[0], vault(59.6) - .02, p[2], drop=1.55, r=.62, n=8, I=(10.5, 7.5, 10.5, 9, 6.5, 8.5)[i // 2], col='#ffe6c4')
    for i in range(N):   # a small brass bracket on the wall across the track in every bay: the far side is not left black
        t = T0 + (i + .5) * dt
        if i % 2: continue
        with R.frame(*pl(RI, t + 1.6), rad(t + 1.6)): R.cyl(0, 1.0, .02, .05, .14, 'brass', n=10); R.tube([(0, 1.06, .02), (0, 1.0, .14), (0, 1.08, .2)], .011, 'brass', n=6); R.lathe([(.02, .02), (.07, .06), (.08, .12), (.055, .18), (0, .2)], 0, 1.08, .2, 'paint', '#ffdfae', 12, glow=3, lamp='A'); R.spot((0, 1.2, .24), (0, -.3, 1), 1.5, '#ffe0b8', 170, .6, .06)
    P = plaque(); ads = [advert([('TOOTH POWDER', 60), ('BRIGHTER BY MONDAY', 40), ('OR SOME OTHER DAY', 32)], '#d8c79a', '#7a2a1e', 1, 0), advert([('THE CATSKILLS', 60), ('HILLS! AIR! ONE COW', 40), ('TRAINS HOURLY', 32)], '#cfd6c0', '#24513f', 2, 1), advert([('RADIO!', 74), ('IT TALKS TO YOU', 42), ('YOU NEED NOT ANSWER', 32)], '#dcc9a8', '#1f3f5a', 3, 2), advert([('DO NOT SPIT', 60), ('BY ORDER', 40), ('WE MEAN IT, WALTER', 32)], '#e4dcc2', '#23231f', 4, 3)]
    for t in (-12.0, 11.4):
        with face(R, t): R.box(0, .82, .02, 2.5, .98, .05, 'subway', GREEN, bevel=.01); R.decal(P, (-1.19, .87, .048), (1.19, .87, .048), (1.19, 1.75, .048), (-1.19, 1.75, .048), size=(620, 230), key='plaque') if False else wallpic(R, P, 0, 1.31, .046, 2.38, .9, 0)
    for k, t in enumerate((-26.2, -16.6, 2.0, 15.6)):
        with face(R, t): R.box(0, .62, .012, .86, 1.24, .024, 'oldplanks', '#4a3626', bevel=.006); wallpic(R, ads[k], 0, 1.24, .024, .78, 1.15, 0)
    # oak benches against the wall, and one somebody has pulled out
    def bench_(x, z, yaw, solid=True):
        with R.frame(x, 0, z, yaw):
            [R.box(0, .43, -.16 + i * .09, 2.1, .035, .078, 'oak', '#8a5f35', bevel=.006) for i in range(5)]; [R.box(0, .56 + i * .11, -.235 - i * .02, 2.1, .09, .026, 'oak', '#8a5f35', bevel=.006, tilt=-.15) for i in range(4)]
            for s in (-1, 0, 1): R.box(s * .98, 0, .15, .06, .43, .06, 'oak', '#6b4726', bevel=.006); R.box(s * .98, 0, -.22, .06, .98, .06, 'oak', '#6b4726', bevel=.006); R.box(s * .98, .36, -.02, .05, .07, .38, 'oak', '#6b4726', bevel=.006); (s and R.box(s * .98, .64, -.02, .06, .04, .44, 'oak', '#8a5f35', bevel=.01))
            if solid: R.solid(0, 0, -.02, 2.12, .98, .5, 0, 'wood', cover=True)
    for t in (-26.2, -15.0, 4.6): p = pl(RO - .36, t); bench_(p[0], p[2], rad(t) + PI)
    p = pl(60.6, -17.2); bench_(p[0], p[2], fwd(-17.2) + .2)
    # the ticket booth: oak and brass, the size of a wardrobe, with nobody in it since 1945
    t = -3.2; p = pl(61.9, t)
    with R.frame(p[0], 0, p[2], rad(t) + PI):
        W, D = 1.7, 1.35; R.solid(0, 0, 0, W, 2.5, D, 0, 'wood', cover=True); R.box(0, 0, 0, W + .06, .14, D + .06, 'oak', '#4e331c', bevel=.01)
        for s in (-1, 1):
            R.box(0, .14, s * (D / 2 - .03), W, .92, .06, 'oak', '#7a5230', bevel=.004); [R.box(q * .4, .26, s * (D / 2 + .008), .66, .68, .02, 'oak', '#8a5f38', bevel=.01) for q in (-1, 1)]
            R.box(s * (W / 2 - .03), .14, 0, .06, .92, D - .12, 'oak', '#7a5230', bevel=.004); R.box(s * (W / 2 + .008), .26, 0, .02, .68, D - .4, 'oak', '#8a5f38', bevel=.01)
            for q in (-1, 1): R.box(q * (W / 2 - .05), 1.06, s * (D / 2 - .05), .1, 1.16, .1, 'oak', '#7a5230', bevel=.006)
            R.quad((-W / 2 + .1, 1.1, s * (D / 2 - .05)), (W / 2 - .1, 1.1, s * (D / 2 - .05)), (W / 2 - .1, 2.2, s * (D / 2 - .05)), (-W / 2 + .1, 2.2, s * (D / 2 - .05)), 'velvet', '#2e3d33', two=True)
        with R.frame(0, 0, D / 2 - .02): bars(R, -W / 2 + .1, W / 2 - .1, 1.12, 2.2, 0, .09)
        for s in (-1, 1):
            with R.frame(s * (W / 2 - .02), 0, 0, PI / 2): bars(R, -D / 2 + .1, D / 2 - .1, 1.12, 2.2, 0, .09)
        R.box(0, 1.06, .06, W + .1, .05, D + .16, 'oak', '#8a5f38', bevel=.012); R.box(0, 2.22, 0, W + .16, .2, D + .16, 'oak', '#6b4726', bevel=.02); R.box(0, 2.42, 0, W + .02, .08, D + .02, 'oak', '#5a3a20', bevel=.01); R.box(0, 2.0, 0, W - .1, .02, D - .1, 'oak', '#3a2716', bevel=0)
        q, d = pic(640, 90, '#5a3a20'); text(d, (320, 46), 'TICKETS · 5 CENTS', fit(d, 'TICKETS · 5 CENTS', 'PlayfairDisplay', 560, 52), '#e2c27c'); wallpic(R, q, 0, 2.32, D / 2 + .08, 1.5, .17, 0)
        q, d = pic(260, 180, '#e8dfc4'); [text(d, (130, 40 + i * 48), s, fit(d, s, 'SpecialElite', 220, 34), '#3a2a22') for i, s in enumerate(('CLOSED', 'BACK IN', '5 MINUTES'))]; wallpic(R, worn(q, 6, .3), .3, 1.62, D / 2 + .012, .36, .25, 0)
    # the men who came down before you: a table, screens, cables up to a gray box on the wall, cases, two work lamps
    t = 10.6; p = pl(61.0, t)
    with R.frame(p[0], 0, p[2], rad(t) + PI):
        table(R, 0, 0, 0, 2.0, .8, .78, 'ply', '#8d8d86'); R.solid(0, 0, 0, 2.0, .98, .8, 0, 'metal', cover=True)
        for x, y in ((-.55, .3), (.35, -.2)):
            with R.frame(x, .78, .04, y): R.box(0, 0, 0, .36, .02, .25, 'plastic', '#2a2c2e', bevel=.004); R.box(0, .02, -.13, .36, .23, .014, 'plastic', '#2a2c2e', bevel=.004, tilt=-.2); q, d = pic(256, 160, '#071a22'); g = np.random.default_rng(int(x * 9 + 50)); v = np.cumsum(g.normal(0, 5, 60)); v -= v.mean(); [d.line([(i * 4.3, 90 - v[i]), (i * 4.3 + 4.3, 90 - v[i + 1])], fill='#5ff0c0', width=2) for i in range(59)]; d.line([(200, 20), (200, 140)], fill='#ff7a50', width=2); text(d, (128, 14), 'HALE MERIDIAN 94', font('RobotoCondensed', 15, 600), '#8fd8e8'); R.decal(q, (-.165, .036, -.112), (.165, .036, -.112), (.165, .232, -.15), (-.165, .232, -.15), glow=1.4)
        R.prop('clipboard', .85, .78, .1, .4); mug(R, -.05, .78, .22, '#2f4a5a'); R.box(-.92, .78, -.1, .3, .16, .22, 'iron', '#3f4448', bevel=.01)
        [R.tube([(-.9 + .05 * i, .84, -.2), (-.9 + .03 * i, .7, -.6), (-.6 + .1 * i, .02, -.9), (-.2 + .08 * i, .02, -2.3), (.1 + .06 * i, .05, -3.2), (.1 + .06 * i, 1.2, -3.42)], .012, 'rubber', c, n=6) for i, c in enumerate(('#1c1c1c', '#c0392b', '#1c1c1c', '#d9a521'))]
        for x in (-1.5, 1.45): R.tube([(x, 0, .25), (x, 1.75, .25)], .016, 'steel', n=8); [R.tube([(x, .55, .25), (x + .32 * math.cos(a), .01, .25 + .32 * math.sin(a))], .01, 'steel', n=6) for a in (0, 2.1, 4.2)]; R.box(x, 1.72, .25, .3, .2, .1, 'plastic', '#d9a521', bevel=.01); R.box(x, 1.735, .195, .26, .17, .012, 'paint', '#eaf2ff', glow=5, bevel=0, lamp='A'); R.spot((x, 1.8, .17), (0, -.45, -1), 5, '#eaf2ff', 65, .5, .08)
    with face(R, 10.4): R.box(-.3, 1.05, .09, .5, .78, .18, 'paint', '#7f8a8c', bevel=.01) if False else None
    with face(R, 7.4): R.box(0, .95, .11, .62, .95, .2, 'paint', '#7f8a8c', bevel=.012); q, d = pic(300, 120, '#d9a521'); [text(d, (150, 38 + i * 44), s, fit(d, s, 'Oswald', 270, 36), '#1c1c1c') for i, s in enumerate(('HALE MERIDIAN', 'METER 94 · DO NOT READ'))]; wallpic(R, q, 0, 1.68, .212, .5, .2, 0); R.cyl(0, 1.2, .2, .001, .001, 'steel'); [R.box(-.16 + i * .16, 1.2, .215, .1, .16, .012, 'paint', '#e8efe8', glow=.5, bevel=0) for i in range(3)]; [R.tube([(-.2 + .13 * i, 1.9, .1), (-.2 + .13 * i, 2.18, .1), (-.2 + .13 * i, 2.6, .3)], .025, 'steel', '#9a9c98', n=8) for i in range(4)]
    # cover along the platform: cases, crates, a baggage cart, drums
    def cases(t, r, yaw, seed):
        g = np.random.default_rng(seed); p = pl(r, t)
        with R.frame(p[0], 0, p[2], rad(t) + yaw):
            for i, (x, y, z, w, h, d) in enumerate(((-.42, 0, 0, .8, .5, .6), (.42, 0, .04, .8, .5, .6), (-.05, .5, .02, .84, .52, .58))): c = ('#3a4238', '#2d3134', '#3a4238')[i]; R.box(x, y, z, w, h - .006, d, 'plastic', c, yaw=(g.random() - .5) * .1, bevel=.02); [R.box(x + s * w * .3, y + h * .62, z + d / 2 + .004, .09, .07, .02, 'steel', '#8d8f90', bevel=.004) for s in (-1, 1)]; R.box(x, y + h * .4, z + d / 2 + .004, w * .96, .012, .012, 'rubber', '#151515', bevel=0)
            R.solid(0, 0, 0, 1.64, 1.02, .62, 0, 'metal', cover=True)
    cases(-23.6, 60.0, PI / 2 + .1, 1); cases(-9.0, 60.0, PI / 2 - .12, 2); cases(6.0, 59.9, PI / 2 + .1, 3); cases(16.4, 61.9, PI / 2, 4)
    p = pl(62.6, -9.6)
    with R.frame(p[0], 0, p[2], fwd(-9.6) + .1):   # the porter's cart
        R.box(0, .42, 0, 1.0, .06, 1.9, 'oldplanks', '#7a5c3a', bevel=.008); [R.box(s * .42, .3, 0, .07, .12, 1.9, 'oldplanks', '#5a4128', bevel=.006) for s in (-1, 1)]
        for z in (-.62, .62):
            for s in (-1, 1):
                with R.frame(s * .46, .21, z, PI / 2), R.upright(): R.lathe([(.2, 0), (.21, .01), (.21, .05), (.2, .06), (.17, .05), (.17, .01)], 0, -.03, 0, 'iron', '#3a3a38', 16); R.cyl(0, -.05, 0, .03, .1, 'iron', '#3a3a38', n=8)
        [R.tube([(-.42 + i * .21, .48, -.93), (-.42 + i * .21, 1.25, -.98)], .012, 'iron', '#3a3a38', n=6) for i in range(5)]; R.tube([(-.46, 1.25, -.98), (.46, 1.25, -.98)], .016, 'iron', '#3a3a38', n=6); cardbox(R, -.2, .48, .1, .5, .34, .45, .1); R.prop('vintage_suitcase', .1, .48, .62, .3) if os.path.exists(f'{WORK}/props/vintage_suitcase.npz') else cardbox(R, .1, .48, .62, .6, .22, .4, .2, '#7a4a2c', tape=False); R.solid(0, 0, 0, 1.0, .95, 1.95, 0, 'wood', cover=True)
    for (r, t, c) in ((63.8, .8, '#3f5a4a'), (63.85, 1.45, '#7a3a2a'), (63.7, 13.2, '#3f5a4a')): p = pl(r, t); R.lathe([(0, 0), (.28, 0), (.29, .02), (.28, .04), (.28, .3), (.292, .31), (.28, .32), (.28, .58), (.292, .59), (.28, .6), (.28, .86), (.29, .87), (.28, .89), (.26, .88), (0, .88)], p[0], 0, p[2], 'paint', c, 18); R.solid(p[0], 0, p[2], .5, .89, .5, 0, 'metal', cover=True)
    # a rail along the top of the steps, dust in the corners, water that has found a way in
    for r in (RE + .3, RO - .12):
        a, b = pl(r, TS + .1), pl(r, TE); R.tube([(a[0], 0, a[2]), (a[0], .95, a[2]), (b[0], .95 + LOW, b[2]), (b[0], LOW, b[2])], .022, 'brass', BRONZE, n=8)
    for i, (r, t, w, d, s) in enumerate(((60.5, -20, 2.2, 1.7, 3), (62.2, -6, 1.6, 2.1, 5), (59.6, 1, 2.4, 1.4, 7), (62.9, 13.5, 1.8, 1.8, 9), (60.4, 19, 2.6, 1.6, 11))): p = pl(r, t); stain(R, blob(256, 256, s, .45, 40), p[0], p[2], w, d, rad(t), y=.005)
    for t, w, h in ((-7.6, 1.6, 1.8), (13.6, 1.2, 1.5), (-24.2, 1.1, 1.6)):
        with face(R, t): R.decal(drip(256, 256, int(t * 7) + 200, .5), (-w / 2, YO - h, .008), (w / 2, YO - h, .008), (w / 2, YO, .008), (-w / 2, YO, .008), two='mul', key=f'drip{int(t)}') if False else None
def stairs(R):
    t = -21.4; w = RO * math.sin(rad(1.6)) * 2; n = 11; rise = .17; run = .29; h = 4.3; x = 1.3
    with R.frame(*pl(RO * math.cos(rad(1.6)), t), rad(t)):   # local +z goes out of the station, up the stairs; +x towards the cabin
        from shapely.geometry import Polygon
        ar = [(math.cos(a) * x, 1.55 + math.sin(a) * .62) for a in np.linspace(0, PI, 17)]; hole = Polygon([(x, -1)] + ar + [(-x, -1)])
        with R.upright(0): R.poly([(-w / 2, 0), (w / 2, 0), (w / 2, YO + .1), (-w / 2, YO + .1)], 0, 'subway', CREAM, cut=hole)
        for i in range(16): (x0, y0), (x1, y1) = ar[i], ar[i + 1]; fq(R, (x0, y0, 0), (x1, y1, 0), (x1, y1, .3), (x0, y0, .3), (0, 1, .15), 'subway', GREEN); k = 1.1; g = lambda a, b, m: (a * m, 1.55 + (b - 1.55) * (m + .06 * (m > 1)), -.03); fq(R, g(x0, y0, 1), g(x0, y0, k), g(x1, y1, k), g(x1, y1, 1), (0, 1, -9), 'subway', GREEN)
        for s in (-1, 1): fq(R, (s * x, 0, 0), (s * x, 0, .3), (s * x, 1.55, .3), (s * x, 1.55, 0), (0, 1, .15), 'subway', '#cbbf9f'); R.box(s * (x + .065), 0, -.015, .13, 1.55, .03, 'subway', GREEN, bevel=0); R.solid(s * (x + (w / 2 - x) / 2), 0, .15, w / 2 - x + .05, 4, .3, 0, 'stone')
        L = n * run; Z = .3 + L + 1.2
        R.solid(0, LOW, .1, 2 * x, -LOW, .5, 0, 'stone')   # the floor in the thick of the wall: the platform's ends at the wall's face and the first step starts behind it
        for i in range(n):
            y = (i + 1) * rise; z = .3 + i * run; R.quad((x, y - rise, z), (-x, y - rise, z), (-x, y, z), (x, y, z), 'granite', '#8f8878'); R.poly([(-x, z), (x, z), (x, z + run), (-x, z + run)], y, 'granite', '#a39c8c') ; R.solid(0, 0, z + run / 2, 2 * x, y, run, 0, 'stone')
        Y = n * rise; R.poly([(-x, .3 + L), (x, .3 + L), (x, Z), (-x, Z)], Y, 'granite', '#a39c8c'); R.solid(0, 0, (.3 + L + Z) / 2, 2 * x, Y, 1.2, 0, 'stone'); R.poly([(-x, 0), (x, 0), (x, .3), (-x, .3)], 0, 'granite', '#a39c8c')
        R.wall((x, .3), (x, Z), 'subway', CREAM, h=h, solid=False, dado=(1.0, 'subway', '#cbbf9f', GREEN)) if False else None
        I = (0, 2.5, 2)
        for q in (((x, 0, .3), (x, 0, Z), (x, h, Z), (x, h, .3)), ((-x, 0, .3), (-x, 0, Z), (-x, h, Z), (-x, h, .3)), ((-x, h, .3), (x, h, .3), (x, h, Z), (-x, h, Z)), ((-x, 2.17, .302), (x, 2.17, .302), (x, h, .302), (-x, h, .302))): fq(R, *q, I, 'subway', CREAM)
        fq(R, (-x, 0, Z), (x, 0, Z), (x, h, Z), (-x, h, Z), I, 'rubber', '#07080a')
        for s in (-1, 1): R.solid(s * (x + .15), 0, Z / 2, .3, 6, Z, 0, 'stone'); R.tube([(s * (x - .07), .9, .35), (s * (x - .07), .9 + Y, .3 + L), (s * (x - .07), .9 + Y, Z - .1)], .024, 'brass', BRONZE, n=8)
        with R.frame(0, Y, Z - .12): bars(R, -x, x, .05, 2.15, 0, .12, .012, '#2c2f2c', mid=(1.05,)); R.box(0, .95, -.03, .16, .2, .06, 'brass', BRONZE, bevel=.01); R.solid(0, 0, 0, 2 * x, 2.4, .1, 0, 'metal')
        q, d = pic(460, 200, '#1d4559'); d.rectangle([8, 8, 451, 191], outline='#e2c27c', width=5); [text(d, (230, 64 + i * 72), s, fit(d, s, 'Oswald', 400, 54), '#f0e7cb') for i, s in enumerate(('TO THE PARK', 'CLOSED SINCE 1945'))]; wallpic(R, q, 0, Y + 1.72, Z - .2, .9, .39, PI)
        R.lathe([(0, 0), (.09, .02), (.12, .1), (.08, .2), (.03, .24)], 0, h - .3, .3 + L * .6, 'paint', '#ffdfae', 14, glow=3, lamp='A'); R.spot((0, h - .3, .3 + L * .6), (0, -1, 0), 4.5, '#ffd9a0', 179, .5, .1); R.spot((0, h - .05, Z - .4), (0, -1, .1), 1.6, '#8fb0ff', 60, .7, .2)
        R.point('up', 0, Y, Z - .75, 0, kind='stand')
def cabin(R):
    t = 21.4; hw = RO * math.sin(rad(2.0)); W, D, H = 2 * hw, 3.2, 2.62; G2 = '#39594a'
    with R.frame(*pl(RO * math.cos(rad(2.0)), t), rad(t)):   # +z out of the station into the cabin, +x towards the end of the platform
        dx = 1.35; wn = (-1.75, .45)
        fr = [(hw + (-dx - .46) + 0, hw + (-dx + .46), 0, 2.08)]   # the front seen from inside runs from x = hw down to -hw: u = hw - x
        u = lambda a: hw - a
        R.wall((hw, .12), (-hw, .12), 'paint', '#c9c3a4', h=H, th=.12, back=('paintbrick', BUFF), holes=[(u(dx + .47), u(dx - .47), 0, 2.1), (u(wn[1]), u(wn[0]), 1.0, 2.05, 'win')], jamb=('oak', '#6b4726'), skirt=(.12, '#3a2716'), solid='wood')
        R.quad((-hw, H - .001, 0), (hw, H - .001, 0), (hw, 2.0, 0), (-hw, 2.0, 0), 'subway', CREAM, two=True) if False else None
        with R.frame(0, 0, -.012): R.box(0, 2.12, 0, W, .1, .06, 'oak', '#6b4726', bevel=.008); R.box(0, 2.22, .004, W, .42, .012, 'subway', CREAM, bevel=0)
        q, d = pic(700, 110, '#1d4559'); d.rectangle([6, 6, 693, 103], outline='#c79a3e', width=5); text(d, (350, 57), 'SIGNAL CABIN', fit(d, 'SIGNAL CABIN', 'PlayfairDisplay', 560, 62), '#f0e7cb'); wallpic(R, q, -.6, 2.14 + .19, -.02, 1.9, .3, PI) if False else wallpic(R, q, wn[0] + 1.1, .78, -.004, 1.5, .235, PI)
        R.glass((wn[0], 1.0, .06), (wn[1], 1.0, .06), (wn[1], 2.05, .06), (wn[0], 2.05, .06), 'wired'); [R.box(x, 1.0, .06, .05, 1.05, .07, 'oak', '#6b4726', bevel=.004) for x in (wn[0] + .02, (wn[0] + wn[1]) / 2, wn[1] - .02)]; R.box((wn[0] + wn[1]) / 2, .97, .04, 2.3, .04, .2, 'oak', '#8a5f38', bevel=.008)
        door(R, 'cabin', dx, .06, PI, .9, 2.06, 'wired', '#2f5a48', side=-1, lock=True); frame(R, dx, .06, 0, .94, 2.1, .14, '#6b4726', 'oak')
        R.wall((hw, D), (hw, .12), 'paint', '#c9c3a4', h=H, skirt=(.12, '#3a2716')) if False else None
        R.wall((-hw, .12), (-hw, D), 'paint', '#c9c3a4', h=H, skirt=(.12, '#3a2716'), dado=(1.1, 'paint', G2, '#2a2a24')); R.wall((-hw, D), (hw, D), 'paint', '#c9c3a4', h=H, skirt=(.12, '#3a2716'), dado=(1.1, 'paint', G2, '#2a2a24')); R.wall((hw, D), (hw, .12), 'paint', '#c9c3a4', h=H, skirt=(.12, '#3a2716'), dado=(1.1, 'paint', G2, '#2a2a24'))
        R.poly([(-hw, 0), (hw, 0), (hw, D), (-hw, D)], 0, 'oldplanks', '#7a5c3a'); R.poly([(-hw, .12), (hw, .12), (hw, D), (-hw, D)], H, 'plaster', '#b9b299', up=False); R.solid(0, LOW, D / 2, W, -LOW, D, 0, 'wood')
        # the lever frame under the window's far end, the board of lamps, a desk, a telephone, a kettle
        with R.frame(-1.15, 0, D - .42, PI):
            R.box(0, 0, 0, 1.7, .34, .5, 'iron', '#2f3431', bevel=.012, solid='metal', cover=True); c = ('#b0392b', '#2b5f8a', '#d9a521', '#b0392b', '#e6e0cc', '#2f5a48', '#b0392b', '#2b5f8a')
            for i in range(8): x = -.7 + i * .2; k = -.16 if i in (2, 5) else .12; R.box(x, .34, 0, .07, .03, .4, 'steel', '#8d8f90', bevel=0); R.tube([(x, .3, 0), (x, 1.02, k)], .016, 'paint', c[i], n=8); R.tube([(x, 1.02, k), (x, 1.24, k * 1.3)], .019, 'chrome', n=8); wallpic(R, namesign(str(i + 1), 60, 60, '#efe6cf', '#222222', 'Oswald', .8), x, .24, .253, .07, .07, 0)
        im, d = pic(900, 420, '#1c2a26'); a_ = [(80 + i * 7.6, 300 - 170 * math.sin(i / 98 * PI)) for i in range(99)]; d.line(a_, fill='#e8e0c4', width=9); d.line([(x, y + 34) for x, y in a_], fill='#7a8a80', width=5); text(d, (450, 372), 'LOOP TRACK · STATION LAMPS', fit(d, 'LOOP TRACK · STATION LAMPS', 'RobotoCondensed', 620, 34, 600), '#e8e0c4')
        for i in range(12): k = 6 + i * 8; x, y = a_[k]; d.ellipse([x - 11, y - 45, x + 11, y - 23], fill=('#ffcf6a', '#ffcf6a', '#ff5a3a')[0 if i % 5 else 2])
        R.box(-1.15, 1.42, D - .05, 1.72, .84, .06, 'oak', '#5a3a20', bevel=.01); wallpic(R, im, -1.15, 1.84, D - .082, 1.6, .74, PI, glow=.8)
        R.box(.85, .72, D - .4, 1.5, .05, .7, 'oak', '#8a5f38', bevel=.01); [R.box(.85 + s * .66, 0, D - .4, .09, .72, .6, 'oak', '#6b4726', bevel=.008) for s in (-1, 1)]; R.solid(.85, 0, D - .4, 1.5, .77, .7, 0, 'wood', cover=True); R.prop('vintage_telephone_wall_clock', .85, 1.75, D - .06, PI) if False else None
        R.prop('clipboard', .6, .77, D - .42, .3); mug(R, 1.2, .77, D - .35); R.prop('modified_thermos', 1.38, .77, D - .55, .4); desk_lamp(R, .32, .77, D - .22, 2.2); R.box(.95, .77, D - .2, .22, .2, .16, 'plastic', '#1b1b1b', bevel=.02); R.tube([(.83, .99, D - .22), (1.07, .99, D - .22)], .026, 'plastic', '#141414', n=8)
        stool(R, .75, D - 1.15, '#4a2c1c', .5); sw = namesign('PLEASE DO NOT TOUCH NUMBER 7', 520, 60, '#efe6cf', '#7a1f16', 'Oswald', .74); wallpic(R, sw, -1.15, 1.34, D - .02, .9, .1, PI)
        R.lathe([(.02, .24), (.1, .16), (.13, .02), (.12, 0)], 0, H - .4, 1.7, 'enamel', '#2f5a48', 16); R.tube([(0, H, 1.7), (0, H - .18, 1.7)], .008, 'rubber', '#151515', n=5); R.lathe([(0, .02), (.05, .05), (.03, .12)], 0, H - .44, 1.7, 'paint', '#ffe3b0', 10, glow=5, lamp='A'); R.spot((0, H - .42, 1.7), (0, -1, 0), 6, '#ffd9a0', 86, .4, .05)
        R.point('cabin', dx, 0, -1.3, 0, kind='stand'); R.point('cabindoor', .35, 0, 1.6, PI, kind='stand'); R.point('board', -1.15, 0, D - 1.1, 0, kind='stand')
def breaker(R, name, t):   # across the track, at the end of a walk nobody lights
    with R.frame(*pl(RI, t), rad(t)):
        R.box(0, LOW + .75, .11, .74, 1.15, .22, 'paint', '#5e6d66', bevel=.014); R.box(0, LOW + .8, .222, .66, 1.05, .012, 'paint', '#6c7c74', bevel=.006); [R.tube([(q, LOW + 1.9, .1), (q, 1.5, .1)], .025, 'steel', '#8d8f8a', n=8) for q in (-.2, .05)]
        q, d = pic(300, 120, '#d9a521'); [text(d, (150, 38 + i * 46), s, fit(d, s, 'Oswald', 270, 38), '#1c1c1c') for i, s in enumerate(('DOOR BREAKER', 'HOLD FOR THREE'))]; wallpic(R, q, 0, LOW + 1.68, .23, .44, .18, 0); R.lathe([(0, .03), (.03, .02), (.034, 0)], 0, 0, 0, 'paint', '#ff3a22', 12) if False else None; R.box(-.22, LOW + 1.42, .235, .07, .07, .02, 'paint', '#ff3a22', glow=4, bevel=.006); R.box(.16, LOW + 1.12, .235, .16, .4, .02, 'iron', '#23262a', bevel=.004)
        with R.part('lever_' + name, (.16, LOW + 1.32, .25), kind='lever'): R.box(.16, LOW + 1.29, .28, .05, .06, .07, 'steel', '#9a9c98', bevel=.006); R.tube([(.16, LOW + 1.32, .3), (.16, LOW + 1.55, .36)], .014, 'steel', n=8); R.cyl(.16, LOW + 1.54, .36, .026, .1, 'plastic', '#b0392b', n=10)
        R.spot((0, LOW + 2.3, .5), (0, -1, -.35), 2.2, '#ffd9a0', 60, .6, .06); R.box(0, LOW + 2.25, .16, .3, .05, .32, 'enamel', '#2f4a3c', bevel=.01); R.box(0, LOW + 2.235, .3, .16, .014, .05, 'paint', '#ffe0b0', glow=4, bevel=0, lamp='A')
        p = R.point(name, 0, LOW, .75, PI, kind='stand')
def train(R):
    """one car of the loop train, empty and lit: it waits where nobody can see it (inside the loop) and js/rooms/station.js runs it, three times over, round the arc"""
    L, W, F, H = 14.6, 2.6, 0.0, 2.45; x0, z0 = 0, 5.6; RED, DARK = '#7a2a22', '#26282a'
    with R.frame(x0, 0, z0), R.part('car', (0, 0, 0), kind='free'):
        hx = L / 2; hz = W / 2; ds = [-4.6, 0, 4.6]; hl = []
        e = -hx
        for d in ds + [None]:
            a = e + .35; b = (d - .7 if d is not None else hx) - .35; n = max(1, round((b - a) / 1.15)); w = (b - a) / n
            hl += [(a + i * w + .07, a + (i + 1) * w - .07, 1.0, 1.85, 'win') for i in range(n)]
            if d is not None: hl += [(d - .58, d - .06, .95, 1.8, 'win'), (d + .06, d + .58, .95, 1.8, 'win')]; e = d + .7
        for s in (1, -1):   # its two sides: red outside, cream inside
            A, B = ((-hx, hz - .08), (hx, hz - .08)) if s < 0 else ((hx, -hz + .08), (-hx, -hz + .08))
            hu = [((q[0] + hx) if s < 0 else (hx - q[1]), (q[1] + hx) if s < 0 else (hx - q[0]), q[2], q[3], 'win') for q in hl]
            R.wall(A, B, 'paint', '#cfc7ac', h=H - .3, th=.08, back=('paint', RED), holes=hu, jamb=('steel', '#8d8f90'), solid=False)
            for q in hl: R.glass((q[0], q[2], -s * (hz - .04)), (q[1], q[2], -s * (hz - .04)), (q[1], q[3], -s * (hz - .04)), (q[0], q[3], -s * (hz - .04)))
            for d in ds: [R.box(d + o, .02, -s * (hz + .004), .022, H - .4, .014, 'rubber', '#141414', bevel=0) for o in (-.66, 0, .66)]
            R.box(0, .66, -s * (hz + .006), L, .07, .012, 'paint', '#d9c27a', bevel=0); R.box(0, -.12, -s * (hz - .02), L, .12, .05, 'steel', '#6d6f70', bevel=0)
            R.tube([(-hx, H - .3, -s * hz), (hx, H - .3, -s * hz)], .03, 'paint', DARK, n=6)
            for i in range(4): x = (-5.95, -2.3, 2.3, 5.95)[i]; w = 1.4 if i in (0, 3) else 2.7; R.box(x, .4, -s * (hz - .33), w, .07, .44, 'wool', '#8a6a3a', bevel=.02); R.box(x, .5, -s * (hz - .13), w, .45, .07, 'wool', '#8a6a3a', bevel=.02); R.box(x, 0, -s * (hz - .3), w - .05, .4, .34, 'paint', '#8f8a78', bevel=0)
        roof = [(-hz * math.cos(a), H - .3 + .42 * math.sin(a)) for a in np.linspace(0, PI, 13)]; m = SURF['paint'][0]
        for k, (off, sg, c) in enumerate(((0, 1, DARK), (-.05, -1, '#d8d2bd'))):
            P = np.array([[(x, y + off, z) for x in (-hx, hx)] for z, y in roof]); N = np.array([[(0, math.sin(a) * sg, -math.cos(a) * sg)] * 2 for a in np.linspace(0, PI, 13)])
            if (np.cross(P[0, 1] - P[0, 0], P[1, 0] - P[0, 0]) * N[0, 0]).sum() < 0: P, N = P[:, ::-1], N[:, ::-1]
            R.grid(P, N, P[..., [0, 2]] / m, 'paint', c)
        R.poly([(-hx, -hz + .08), (hx, -hz + .08), (hx, hz - .08), (-hx, hz - .08)], 0, 'lino', '#6d6a5e'); R.box(0, -.2, 0, L, .19, W - .06, 'iron', '#2a2c2d', bevel=0)
        for s in (-1, 1):   # the ends: a door with a window, two lamps, a sign
            yaw = PI / 2 * s
            with R.frame(s * hx, 0, 0, yaw):
                for z, back, c in ((0, 1, RED), (-.06, -1, '#cfc7ac')):
                    g = [(-hz, 0), (hz, 0)] + [(-a, b) for a, b in roof]; from_ = [(q[0], q[1]) for q in g]; from shapely.geometry import Polygon, box as bx; hole = bx(-.3, 1.0, .3, 1.85).union(bx(-1.05, 1.05, -.5, 1.8)).union(bx(.5, 1.05, 1.05, 1.8))
                    if back > 0:
                        with R.upright(z, back=True): R.poly([(-a, b) for a, b in from_][::-1], 0, 'paint', c, cut=hole)
                    else:
                        with R.upright(z): R.poly(from_, 0, 'paint', c, cut=hole)
                [R.glass((a, 1.0, -.03), (b, 1.0, -.03), (b, 1.85, -.03), (a, 1.85, -.03)) for a, b in ((-.3, .3), (-1.05, -.5), (.5, 1.05))]; [R.box(q, .02, .008, .02, 1.98, .012, 'rubber', '#141414', bevel=0) for q in (-.38, .38)]
                for q in (-1, 1): R.box(q * .85, .3, .02, .2, .16, .05, 'steel', '#8d8f90', bevel=.01); R.box(q * .85, .325, .048, .14, .11, .012, 'paint', '#fff2d0' if s > 0 else '#ff3a22', glow=9 if s > 0 else 4, bevel=.004)
                w_ = namesign('LAST STOP', 360, 70, '#101614', '#ffd27a', 'Oswald', .8); wallpic(R, w_, 0, 2.02, .012, .8, .15, 0, glow=2.2)
                R.box(0, -.42, .1, .3, .2, .5, 'iron', '#1d1f20', bevel=.01)
        for x in (-4.9, 4.9):   # the trucks
            R.box(x, -.8, 0, 2.5, .28, 1.9, 'iron', '#1f2122', bevel=.01)
            for o in (-.85, .85):
                for s in (-1, 1):
                    with R.frame(x + o, -.62, s * .74), R.upright(0, back=s > 0): R.lathe([(0, .05), (.36, .05), (.38, .02), (.38, 0)], 0, 0, 0, 'steel', '#5d5f60', 18)
        for i in range(6): x = -6 + i * 2.4; R.box(x, H + .02 - .12, 0, 1.5, .03, .12, 'paint', '#fff3d8', glow=5, bevel=0, lamp='A'); R.spot((x, H - .16, 0), (0, -1, 0), 2.4, '#fff0d0', 179, .4, .15)
        for d in ds:
            for z in (-.35, .35): R.tube([(d, 0, z), (d, H - .02, z)], .017, 'chrome', n=8)
        for z in (-.75, .75): R.tube([(-hx + .3, 1.92, z), (hx - .3, 1.92, z)], .014, 'chrome', n=6); [R.lathe([(.05, 0), (.058, .008), (.05, .016), (.042, .008), (.05, 0)], -6.4 + i * .85, 1.74, z, 'plastic', '#e6e0cc', 10) for i in range(16)]
    # light of its own for where it waits, so that its outside isn't pitch dark: many small panes, near ones lit from one big pane come out blotchy
    for s in (-1, 1):
        z = z0 + s * 3.0
        for i in range(9): a, b = [(-9 + (i + k) * 2.0) * -s for k in (0, 1)]; R.lamp((a, -.6, z), (b, -.6, z), (b, 2.2, z), (a, 2.2, z), .55, '#ffe6c4', show=False)
        x = s * 10.0; R.lamp((x, -.6, z0 - s * 1.3), (x, -.6, z0 + s * 1.3), (x, 2.2, z0 + s * 1.3), (x, 2.2, z0 - s * 1.3), .8, '#ffe6c4', show=False)
def points(R):
    f2t = lambda f: -27.2 + f * .94
    def pt(n, r, t, y=0, yaw=None, **k): p = pl(r, t); R.point(n, p[0], y, p[2], fwd(t) if yaw is None else yaw, kind='stand', **k)
    pt('platform', 61.4, -26.4)
    for i, (f, r) in enumerate(((11, 61.0), (19, 62.8), (27, 60.0), (36, 62.6), (44, 60.6))): pt(f'guard{i}', r, f2t(f), yaw=fwd(f2t(f)) + (PI if i % 2 else 0))
    pt('table', 62.1, 10.6, yaw=rad(10.6) + PI); pt('stroud', 61.0, -7.0); pt('far', 53.8, 26.9, LOW); pt('way', 55.0, 31.2, LOW)
    for i in range(3): pt(f'late{i}', 60 + i, 11.5 - i * 1.9)
    p = pl(63.2, -24.6); R.point('cam', p[0], 1.7, p[2], fwd(-24.6), kind='stand')
def make():
    R = Room('station', at=AT, h=5, name='CITY HALL'); R.hole = dict(w=.02, h=.02)
    shell(R); walls(R); fittings(R); stairs(R); cabin(R); breaker(R, 'breaker1', 16.6); breaker(R, 'breaker2', -18.2); train(R); points(R); return R
