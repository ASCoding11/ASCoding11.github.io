"""Everything that floats: the ferry, Vane's launch, the lifeboat, buoys and channel lights, the harbour's small boats, and the wreck on
Gannet Rock. Each stands round its own origin: on the waterline, amidships, bow toward +Z."""
from bits import *
from signs import text
MARI = paint(0xd9701c); HULLN = paint(0x1c2c3e, 1.15); HULLB = paint(0x15171a, 1.25); LIFE = paint(0xe0581a, 1.05); BUFF = paint(0xcaa55e); BOOT = paint(0x6b2a1f); DECK = tone(1.05, 1.05, .98, .84); PN = (.13, .145, .155); LITW = glow(1., .68, .34)


def hull(st, lay=PAINT, tint=HULLN, boot=None, bootc=BOOT, rail=None, seg=9, deck=True, inside=None, wale=None):
    """A ship's skin through stations [(z, half breadth at the deck, deck height, keel depth, fullness, half breadth at the bottom, rake)].
    fullness 1 = round, higher = boxier. boot: paint below this height. inside: also an inner skin this far in (open boats)."""
    n = len(st); u = np.linspace(0, 1, seg); V_ = np.zeros((n, seg, 3)); lowseg = 0
    for i, (z, hb, ds, k, f, bb, rk) in enumerate(st):
        fu = np.linspace(0, 1, 60); a = fu * math.pi / 2; x = bb + (hb - bb) * np.sin(a) ** (1 / f); y = k + (ds - k) * (1 - np.cos(a) ** (1 / f)) if f != 1 else k + (ds - k) * (1 - np.cos(a))
        if boot is None: w = fu
        else:   # a row of points right on the paint line
            lowseg = max(2, seg // 3); c = np.clip(np.interp(boot, y, fu), 0, 1); w = np.concatenate([np.linspace(0, c, lowseg + 1), np.linspace(c, 1, seg - lowseg)[1:]])
        if boot is None: w = u
        X, Y = np.interp(w, fu, x), np.interp(w, fu, y); V_[i] = np.column_stack([X, Y, z + rk * (Y - ds) / max(.1, ds - k)])
    def skin(V__, sgn, flip, tn):
        P = V__ * [sgn, 1, 1]; dz = np.gradient(P, axis=0); du = np.gradient(P, axis=1); N = unit(np.cross(dz, du)) * sgn * -1; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(V__, axis=1), axis=2).mean(0))]); uv = np.stack([V__[..., 2], np.tile(s, (n, 1))], -1) / TILE[lay]; i = np.arange(n * seg).reshape(n, seg); a, b, c, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); T = np.concatenate([np.column_stack([a, b, c]), np.column_stack([a, c, d])]); T = T if (sgn < 0) != flip else T[:, ::-1]; N = -N if flip else N
        P = P.reshape(-1, 3); N = N.reshape(-1, 3); fc = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); T = T[np.linalg.norm(fc, axis=1) > 1e-6]; fc = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); out = (fc[:, 0] * sgn * (-1 if flip else 1)); w = out.sum() < 0; T = T[:, ::-1] if w else T; m = Mesh(P, N, uv.reshape(-1, 2), T, lay, tn); g = (N[:, 0] * sgn * (-1 if flip else 1)).sum() < 0; m = m.copy(n=-m.n) if g else m
        if boot is not None and not flip and lowseg:
            row = np.tile(np.arange(seg), n); lo = (row[m.t] <= lowseg).all(1); cut = lambda q, c: (lambda uu, inv: m.copy(**{k_: getattr(m, k_)[uu] for k_ in ('v', 'n', 'uv', 'l', 'w', 'g')}, c=np.tile(c, (len(uu), 1)), t=inv.reshape(-1, 3)))(*np.unique(m.t[q], return_inverse=True)); m = join([cut(lo, bootc), cut(~lo, tn)])
        return m
    o = [skin(V_, s, False, tint) for s in (1, -1)]
    if inside: W_ = V_.copy(); W_[..., 0] = np.maximum(0, W_[..., 0] - inside); W_[..., 1] += inside * .6 * (1 - u); W_[..., 2] = V_[..., 2] * (1 - inside / 6); o += [skin(W_, s, True, tone(.8)) for s in (1, -1)]
    top = V_[:, -1]; L_ = [tuple(p) for p in top]; R_ = [(-x, y, z) for x, y, z in L_]
    if deck: o += [quad(R_[i], L_[i], L_[i + 1], R_[i + 1], PLANKS, DECK, flip=True) if deck is True else quad(R_[i], L_[i], L_[i + 1], R_[i + 1], *deck, flip=True) for i in range(n - 1)]; o = [m if not (len(m.v) == 4 and m.n[0][1] < 0) else m.copy(n=-m.n, t=m.t[:, ::-1]) for m in o]
    z, hb, ds, k, f, bb, rk = st[0]     # a flat transom, if she has one
    if hb > .3:
        q = V_[0]; pts = np.vstack([q, (q * [-1, 1, 1])[::-1]]); c = pts.mean(0); P = np.vstack([[c], pts]); m = len(pts); o.append(Mesh(P, np.tile([0, 0, -1.], (m + 1, 1)), P[:, :2] / TILE[lay], [(0, 1 + (i + 1) % m, 1 + i) for i in range(m)], lay, tint)); mm = o[-1]; fc = np.cross(P[mm.t[:, 1]] - P[mm.t[:, 0]], P[mm.t[:, 2]] - P[mm.t[:, 0]]).sum(0); o[-1] = mm if fc[2] < 0 else mm.copy(t=mm.t[:, ::-1]); o[-1] = o[-1].copy(c=np.where((P[:, 1] < boot)[:, None], np.array(bootc), o[-1].c)) if boot is not None else o[-1]
    if rail: r, tn = rail; o += [tube(L_, r, 6, TIMBER, tn, caps=False), tube(R_, r, 6, TIMBER, tn, caps=False)]
    if wale: h, r, tn = wale; Wl = []; [Wl.append((np.interp(p[-1, 1] - h, p[:, 1], p[:, 0]) + .01, p[-1, 1] - h, p[-1, 2])) for p in V_]; o += [tube(Wl, r, 5, TIMBER, tn, caps=False), tube([(-x, y, z) for x, y, z in Wl], r, 5, TIMBER, tn, caps=False)]
    return join(o), V_
def side(V_, z, y):
    """Where the skin is at (z, y): x and how fast it closes along z."""
    xs = [np.interp(y, p[:, 1], p[:, 0]) for p in V_]; zs = [np.interp(y, p[:, 1], p[:, 2]) for p in V_]; o = np.argsort(zs); zs, xs = np.array(zs)[o], np.array(xs)[o]; e = .2; return np.interp(z, zs, xs), (np.interp(z + e, zs, xs) - np.interp(z - e, zs, xs)) / (2 * e)
def names(V_, s, z, y, h, tint=CREAM, sides=(1, -1), off=.03):
    """A name painted along the skin, every letter bent to it."""
    o = []
    for sg in sides: m = text(s, h, PAINT, tint, w=1.); Z = z - sg * m.v[:, 0]; Y = y + m.v[:, 1]; q = [side(V_, a, b) for a, b in zip(Z, Y)]; X = np.array([p for p, _ in q]) + off; N = unit(np.array([(sg, -.25 * sg * 0, -k) for _, k in q])); o.append(m.copy(v=np.column_stack([sg * X, Y, Z]), n=N))
    return join(o)
def railing(P, h=1.05, step=1.7, r=.022, lines=(1, .55), tint=WHITE, lay=PAINT):
    P = [V(p) for p in P]; o = [tube([p + [0, h * k, 0] for p in P], r * (1.25 if k == 1 else .7), 4, lay, tint, caps=False) for k in lines]
    for a, b in zip(P[:-1], P[1:]): n = max(1, round(np.linalg.norm(b - a) / step)); o += [box(r * 1.6, h, r * 1.6, lay, tint, bev=0, faces=51).at(*(a + (b - a) * i / n + [0, h / 2, 0])) for i in range(n)]
    return join(o)
def panes(x, y, z0, z1, n, w, h, on, seed=0, fr=WHITE, k=.9):
    """A row of framed windows on a ship's side at x (facing out)."""
    g = np.random.default_rng(seed); s = 1 if x > 0 else -1; o = []
    for i in range(n):
        z = z0 + (z1 - z0) * (i + .5) / n; q = lambda e, yy, dz: (x + s * e, yy, z + dz * s * -1); a, b = w / 2, h / 2; f = .06; o += [quad(q(.012, y - b - f, -a - f), q(.012, y - b - f, a + f), q(.012, y + b + f, a + f), q(.012, y + b + f, -a - f), PAINT, fr), quad(q(.02, y - b, -a), q(.02, y - b, a), q(.02, y + b, a), q(.02, y + b, -a), PLASTER, LITW, glow=k * g.uniform(.7, 1.)) if g.random() < on else quad(q(.02, y - b, -a), q(.02, y - b, a), q(.02, y + b, a), q(.02, y + b, -a), PAINT, PN, wet=1)]
    return join(o)
def rectring(x0, x1, z0, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
def cabin(x, z0, z1, y0, y1, tint=CREAM, roofc=None, over=.35, front=0., lay=PAINT):
    """A deckhouse x half wide, its corners cut toward the bow by `front`."""
    P = [(-x, z0), (x, z0), (x, z1 - front), (x - front * .8, z1), (-x + front * .8, z1), (-x, z1 - front)]; o = [prism(P, y0, y1, lay, tint, caps=0, smoothA=12)]; c = V((0, (z0 + z1) / 2)); Q = [(a + math.copysign(over, a), b + (over if b > c[1] else -over)) for a, b in P]; o.append(prism(Q, y1, y1 + .12, PAINT, roofc or WHITE, smoothA=12)); return join(o)
def ringbuoy(r=.36, t=.075):
    o = []; n = 24
    for k in range(8): a = np.linspace(k, k + 1, 4) * math.pi / 4; o.append(tube([(math.cos(q) * r, math.sin(q) * r, 0) for q in a], t, 7, PAINT, ORANGE if k % 2 else WHITE, caps=False))
    return join(o + [tube([(math.cos(q) * (r + t + .015), math.sin(q) * (r + t + .015), 0) for q in np.linspace(0, 2 * math.pi, 17)], .009, 4, TIMBER, PALE, caps=False)])
def punt(tint=CREAM, L_=3.7, oars=True):
    s = L_ / 2; st = [(-s, .42, .46, -.02, 1.5, .26, 0), (-s * .7, .60, .42, -.10, 1.4, .30, 0), (0, .70, .40, -.12, 1.35, .34, 0), (s * .5, .58, .46, -.10, 1.25, .22, 0), (s * .82, .32, .56, -.04, 1.1, .06, .05), (s, .035, .66, .06, 1., .02, .12)]; h, V_ = hull(st, PLANKS, tint, deck=False, inside=.035, rail=(.03, tone(.6)), seg=7); o = [h] + [box(np.interp(z, [-s, 0, s], [.8, 1.28, .3]), .035, .24, PLANKS, tone(.9), bev=.006, grain=0).at(0, .26, z) for z in (-s * .62, 0, s * .52)] + [box(.5, .02, L_ * .62, PLANKS, tone(.7), bev=0).at(0, -.02, 0)]
    if oars: o += [oar(2.3).rot(rotX(math.pi / 2)).at(a, .32, -1.1) for a in (-.16, .16)]
    return join(o)
def oar(L_=2.6): return join([cyl(.022, L_ * .74, .026, 7, TIMBER, PALE, caps=1).at(0, 0, 0), box(.13, L_ * .27, .022, TIMBER, PALE, bev=.008).at(0, L_ * .865, 0)])


# ---------------------------------------------------------------- the Marigold
def marigold(far=False):
    st = [(-23.6, 3.0, 3.3, -.4, 1.6, 1.2, -1.0), (-22, 3.8, 3.15, -1.6, 1.7, .9, -.8), (-18, 4.45, 2.9, -2.4, 2.0, 1.6, -.2), (-10, 4.75, 2.65, -2.6, 2.4, 3.0, 0), (0, 4.8, 2.6, -2.6, 2.5, 3.4, 0), (9, 4.6, 2.75, -2.6, 2.2, 2.6, 0), (15, 3.7, 3.15, -2.5, 1.6, 1.1, .2), (20, 1.95, 3.7, -2.2, 1.15, .25, .9), (23, .7, 4.15, -1.6, 1., .08, 1.8), (24.2, .06, 4.35, -.9, 1., .03, 2.6)]
    if far: st = st[::2] + [st[-1]] if len(st) % 2 == 0 else st[::2]
    h, V_ = hull(st, PAINT, HULLN, boot=.25, seg=6 if far else 11, rail=None if far else (.07, tone(.7)), wale=None if far else (.55, .06, CREAM)); o, f = [h], []
    # the main deck saloon, the promenade above, the bridge
    o += [cabin(3.7, -17.5, 12.5, 2.62, 5.15, CREAM, WHITE, 1.05, 1.6), cabin(2.9, -13.5, 8.6, 5.27, 7.65, CREAM, WHITE, .5, 1.3), cabin(2.5, 3.6, 8.0, 7.77, 10.0, CREAM, WHITE, .45, 1.1)]
    if far: o += [quad((s * 3.72, 3.4, -17 if s > 0 else 10.6), (s * 3.72, 3.4, 10.6 if s > 0 else -17), (s * 3.72, 4.45, 10.6 if s > 0 else -17), (s * 3.72, 4.45, -17 if s > 0 else 10.6), PLASTER, LITW, two=True, glow=.55) for s in (-1, 1)] + [quad((s * 2.92, 6.0, -13), (s * 2.92, 6.0, 7), (s * 2.92, 7.0, 7), (s * 2.92, 7.0, -13), PLASTER, LITW, two=True, glow=.55) for s in (-1, 1)]
    else:
        for s in (-1, 1): o += [panes(s * 3.7, 3.95, -16.8, 10.6, 17, 1.02, 1.0, .9, 3), panes(s * 2.9, 6.55, -12.8, 7.0, 13, .95, .95, .85, 4), panes(s * 2.5, 9.0, 3.8, 6.8, 3, .8, .85, 1., 5, NAVY)]
        o += [panes(3.7, 3.95, -4.4, 4.4, 4, 1.4, 1.1, 1., 6).rot(rotY(-math.pi / 2)).at(0, 0, 12.5 - 3.7 + .0).scale((.62, 1, 1)), panes(2.9, 6.6, -1.8, 1.8, 3, .95, .95, 1., 7).rot(rotY(-math.pi / 2)).at(0, 0, 8.6 - 2.9), panes(2.5, 9.0, -1.55, 1.55, 4, .7, .9, .5, 8, NAVY).rot(rotY(-math.pi / 2)).at(0, 0, 8.0 - 2.5), panes(3.7, 3.9, -2.8, 2.8, 4, 1.1, 1.1, 1., 9).rot(rotY(math.pi / 2)).at(0, 0, -17.5 + 3.7)]
    # the funnel, the masts, boats in their davits
    o += [lathe([(1.15, 0), (1.15, 4.2), (1.22, 4.25), (1.22, 4.5), (.95, 4.5), (.95, 3.4), (0, 3.4)], 10 if far else 20, PAINT, MARI, sharp=50).scale((1, 1, 1.35)).rot(rotX(-.10)).at(0, 7.7, -4.2), lathe([(1.17, 3.2), (1.17, 4.0)], 10 if far else 20, PAINT, HULLN).scale((1, 1, 1.35)).rot(rotX(-.10)).at(0, 7.7, -4.2), beam((0, 9.6, 5.0), (0, 17.2, 4.2), .20, lay=PAINT, tint=BUFF), beam((0, 7.7, -12.0), (0, 13.2, -12.7), .16, lay=PAINT, tint=BUFF), beam((-1.6, 14.6, 4.45), (1.6, 14.6, 4.45), .09, lay=PAINT, tint=BUFF)]
    o += [lathe([(0, -.12), (.16, -.10), (.18, .1), (0, .14)], 8, PLASTER, glow(1, .9, .7), glow=1.).at(0, 15.9, 4.5), lathe([(0, -.12), (.15, -.1), (.15, .1), (0, .12)], 8, PLASTER, glow(1, .1, .05), glow=1.).at(-3.0, 9.6, 7.0), lathe([(0, -.12), (.15, -.1), (.15, .1), (0, .12)], 8, PLASTER, glow(.05, 1, .3), glow=1.).at(3.0, 9.6, 7.0)]
    b = [(-.02, .02, .55, .2, 1., .02, 0), (.6, .55, .42, -.1, 1.3, .15, 0), (2.4, .85, .36, -.22, 1.4, .3, 0), (4.2, .55, .42, -.1, 1.3, .15, 0), (4.8, .02, .55, .2, 1., .02, 0)]; bh, _ = hull(b, PAINT, WHITE, deck=(PAINT, NAVY), seg=4 if far else 6)
    for s in (-1, 1):
        for z in (-11.6, -1.0): o.append(bh.at(s * 3.95, 8.1, z)); f += [tube(smooth([(s * 3.1, 7.7, z + q), (s * 3.15, 9.3, z + q), (s * 3.5, 9.75, z + q), (s * 3.95, 9.6, z + q)], 4), .055, 6, PAINT, BUFF) for q in (.7, 4.1)] + [rope((s * 3.95, 9.6, z + q), (s * 3.95, 8.6, z + q), .02) for q in (.7, 4.1)]
    top = [tuple(p) for p in V_[:, -1]]
    for s in (-1, 1): f += [railing([(s * (x - .12), y, z) for x, y, z in top], 1.05, 1.9), railing([(s * 4.6, 5.27, -18.3), (s * 4.6, 5.27, 11.9)], 1.05, 1.9), railing([(s * 3.3, 7.77, -13.8), (s * 3.3, 7.77, 3.4)], 1.0, 2.2)]
    f += [railing([(-4.6, 5.27, 11.9), (-3.2, 5.27, 13.4), (3.2, 5.27, 13.4), (4.6, 5.27, 11.9)], 1.05, 1.9), railing([(-4.6, 5.27, -18.3), (4.6, 5.27, -18.3)], 1.05, 1.9)] + [box(2.6, .06, .42, PLANKS, tone(1.), bev=.01, grain=0).at(s * 3.2 * .0 + s * 1.4, 5.8, z) for s in (-1, 1) for z in (-16.4, -15.2)] + [ringbuoy().rot(rotY(math.pi / 2)).at(s * 2.98, 6.4, z) for s in (-1, 1) for z in (-13.0, 7.4)]
    f += [box(1.1, .5, .9, PAINT, NAVY, bev=.04).at(0, 4.05, 18.6), cyl(.24, 1.6, seg=10, lay=PAINT, tint=BLACK).rot(rotZ(math.pi / 2)).at(.8, 4.3, 18.6), rope((0, 17.0, 4.25), (0, 4.9, 23.6), .018), rope((0, 17.0, 4.25), (0, 13.1, -12.7), .015), rope((0, 13.1, -12.7), (0, 4.4, -23.3), .018)] + [tube(smooth([(s * 2.4, 7.7, z), (s * 2.4, 8.7, z), (s * 2.4, 9.1, z + .25)], 4), [.22] * 8 + [.36], 8, PAINT, BUFF) for s in (-1, 1) for z in (-7.4, .2)]
    o.append(names(V_, 'MARIGOLD', 17.0, 2.05, .72, CREAM)); o.append(text('MARIGOLD', .62, PAINT, CREAM).rot(rotY(math.pi)).at(0, 1.95, -23.98)); o.append(text('PORTHVEOR', .36, PAINT, CREAM).rot(rotY(math.pi)).at(0, 1.35, -24.12)); return o, f
def launch():
    """Vane's black steam launch, 14 m, long and thin, with a mast tall enough to pass for a harbour light."""
    st = [(-7, .85, .95, .02, 1.2, .25, -.5), (-5.6, 1.12, .82, -.35, 1.35, .3, -.3), (-2, 1.36, .72, -.5, 1.5, .5, 0), (2, 1.24, .76, -.5, 1.4, .4, 0), (5, .72, .96, -.42, 1.15, .12, .1), (6.6, .24, 1.16, -.25, 1., .04, .2), (7.2, .03, 1.24, -.1, 1., .02, .25)]; h, V_ = hull(st, PAINT, HULLB, boot=.06, bootc=paint(0x4a1512), rail=(.05, BRASS), seg=9, wale=(.28, .025, BRASS)); o = [h]
    o += [cabin(.92, -1.0, 3.2, .72, 1.95, paint(0x3b1d14, 1.2), paint(0x1d1a18), .22, .5, PAINTWOOD)] + [panes(s * .92, 1.42, -.8, 2.6, 4, .55, .5, 1., 11, BRASS, 1.) for s in (-1, 1)] + [panes(.92, 1.42, -.42, .42, 2, .36, .5, 1., 12, BRASS, 1.).rot(rotY(-math.pi / 2)).at(0, 0, 3.2 - .92)]
    o += [lathe([(.27, 0), (.25, 1.9), (.34, 1.95), (.34, 2.15), (.24, 2.15), (.22, 1.4), (0, 1.4)], 16, PAINT, BLACK, sharp=50).at(0, 1.05, -1.9), lathe([(.26, 1.5), (.262, 1.72)], 16, PAINT, BRASS).at(0, 1.05, -1.9), box(1.3, .7, 1.5, PLATE, tone(.45), bev=.05).at(0, .95, -2.3), cyl(.42, 1.6, seg=14, lay=PAINT, tint=GREEN).rot(rotX(math.pi / 2)).at(0, 1.3, -3.0)]
    o += [box(1.9, .42, .5, PAINTWOOD, paint(0x3b1d14, 1.2), bev=.05).at(0, .96, -5.6), box(1.7, .12, .45, PLASTER, paint(0x6a1f1c), bev=.05).at(0, 1.22, -5.55)] + [tube([(-.05, 1.6, -4.4), (.0, 1.05, -4.2)], .03, 6, PLATE), join([tube([(math.cos(t) * .28, math.sin(t) * .28, 0) for t in np.linspace(0, 2 * math.pi, 15)], .022, 6, PAINT, BRASS, caps=False)] + [cyl(.012, .56, seg=5, lay=PAINT, tint=BRASS).at(0, -.28, 0).rot(rotZ(a)) for a in (0, 1.05, 2.1)]).at(0, 1.62, -4.45)]
    H_ = 9.4; o += [beam((0, .8, 4.0), (0, H_, 3.7), .13, lay=PAINT, tint=BLACK)] + [rope((s * .95, .85, 3.0), (0, H_ - .8, 3.75), .012) for s in (-1, 1)] + [rope((0, 1.2, 6.8), (0, H_ - .5, 3.75), .012), rope((0, 1.0, -6.4), (0, H_ - .5, 3.7), .012)]
    L_ = glow(1., .20, .09); o += [lathe([(.10, -.42), (.36, -.38), (.36, -.32), (.30, -.30)], 12, PAINT, BLACK).at(0, H_ + .45, 3.7), lathe([(.27, -.30), (.31, .0), (.27, .34)], 12, PLASTER, L_, glow=1.).at(0, H_ + .45, 3.7), lathe([(.38, .33), (.38, .40), (.12, .62), (.05, .80), (0, .8)], 12, PAINT, BLACK, sharp=50).at(0, H_ + .45, 3.7)] + [beam((math.sin(a) * .31, H_ + .13, 3.7 + math.cos(a) * .31), (math.sin(a) * .31, H_ + .82, 3.7 + math.cos(a) * .31), .025, lay=PAINT, tint=BLACK, bev=0) for a in np.arange(6) * math.pi / 3]
    o += [cyl(.10, .9, .07, 10, PAINT, BRASS, bev=.01).rot(rotX(math.pi / 2 - .1)).at(0, 1.77, 4.9), beam((0, .95, 5.1), (0, 1.72, 5.1), .09, lay=PAINT, tint=BLACK)]; return o, []
def lifeboat():
    """The Merrin: 12 m, orange above and navy below, a wheelhouse, a searchlight on it. The mast is stayed to the roof: nothing hangs over the decks people stand and speak on."""
    st = [(-6, 1.35, 1.35, .0, 1.25, .5, -.5), (-5.2, 1.6, 1.25, -.45, 1.4, .6, -.3), (-2, 1.86, 1.12, -.7, 1.6, .9, 0), (1.5, 1.82, 1.16, -.7, 1.55, .8, 0), (4, 1.3, 1.42, -.62, 1.25, .3, .1), (5.5, .62, 1.72, -.4, 1.05, .08, .4), (6.2, .05, 1.9, -.05, 1., .03, .7)]; h, V_ = hull(st, PAINT, HULLN, boot=.02, rail=(.085, LIFE), wale=(.42, .05, WHITE), seg=10); o = [h]; P = V_[:, -1]
    for s in (-1, 1): o += [join([quad((s * P[i][0], P[i][1], P[i][2]), (s * P[i + 1][0], P[i + 1][1], P[i + 1][2]), (s * (P[i + 1][0] - .10), P[i + 1][1] + .36, P[i + 1][2]), (s * (P[i][0] - .10), P[i][1] + .36, P[i][2]), PAINT, LIFE, two=True) for i in range(1, len(P) - 1)])]
    o += [cabin(1.02, -1.5, 1.6, 1.12, 3.05, LIFE, WHITE, .16, .5)] + [panes(s * 1.02, 2.42, -1.3, 1.0, 3, .56, .62, .8, 21, NAVY) for s in (-1, 1)] + [panes(1.02, 2.42, -.55, .55, 3, .34, .62, .8, 22, NAVY).rot(rotY(-math.pi / 2)).at(0, 0, 1.6 - 1.02), cabin(.98, 1.6, 3.9, 1.12, 1.95, LIFE, WHITE, .06, .4), box(1.5, .75, 1.7, PAINT, LIFE, bev=.06).at(0, 1.5, -2.7), box(1.0, .06, .9, PAINT, WHITE, bev=.01).at(0, 1.92, -2.7)]
    o += [lathe([(0, -.30), (.17, -.28), (.24, -.05), (.25, .16), (.22, .17)], 14, PAINT, NAVY, sharp=50).rot(rotX(math.pi / 2)).at(0, 3.55, .9), Mesh(*disc(.215, .14), lay=PLASTER, tint=glow(1, .95, .85), glow=1.).at(0, 3.55, .9), beam((0, 3.1, .85), (0, 3.4, .85), .08, lay=PAINT, tint=NAVY), beam((0, 3.1, -.9), (0, 6.3, -1.15), .09, lay=PAINT, tint=WHITE), lathe([(0, -.1), (.11, -.08), (.11, .08), (0, .1)], 8, PLASTER, glow(.25, .5, 1.), glow=1.).at(0, 6.4, -1.15)] + [rope((0, 5.7, -1.10), (s * .94, 3.12, z), .01) for s in (-1, 1) for z in (-1.42, 1.42)]
    f = [railing([(s * (np.interp(z, P[:, 2], P[:, 0]) - .16), np.interp(z, P[:, 2], P[:, 1]) + .36, z) for z in (-5.2, -2.6, 0, 2.4, 4.4, 5.4)], .55, 1.1, .018, (1,), tint=PALE) for s in (-1, 1)] + (lambda x, y: [tube(smooth([(-x, y + .55, 5.4), (-x * .55, y + .63, 5.86), (0, y + .66, 6.0), (x * .55, y + .63, 5.86), (x, y + .55, 5.4)], 3), .0225, 4, PAINT, PALE, caps=False), beam((0, y - .02, 5.98), (0, y + .66, 6.0), .029, lay=PAINT, tint=PALE, bev=0)] + [beam((s * x, y, 5.4), (s * x, y + .55, 5.4), .029, lay=PAINT, tint=PALE, bev=0) for s in (-1, 1)])(np.interp(5.4, P[:, 2], P[:, 0]) - .16, np.interp(5.4, P[:, 2], P[:, 1]) + .36) + [ringbuoy(.32).rot(rotY(math.pi / 2)).at(s * 1.1, 1.75, -.6) for s in (-1, 1)] + [coil(.3, 4).at(-.7, 1.15, -4.4), coil(.26, 3).at(.6, 1.15, -4.6), box(1.2, .4, .6, PAINT, NAVY, bev=.04).at(0, 1.35, -4.9)] + [tube([(math.cos(t) * .30, math.sin(t) * .30, 0) for t in np.linspace(0, 2 * math.pi, 13)], .02, 5, TIMBER, W1, caps=False).at(0, 2.0, -1.62)]
    for s in (-1, 1): o.append(names(V_, 'MERRIN', 4.0, .92, .30, CREAM, (s,)))
    return o, f


# ---------------------------------------------------------------- marks
def buoy():
    """A bell buoy, about four metres above the water."""
    o = [lathe([(0, -1.2), (.9, -1.0), (1.35, -.35), (1.42, .25), (1.30, .48), (.30, .60), (0, .60)], 18, PAINT, paint(0x9a2f1a, 1.1), sharp=30), lathe([(1.43, -.02), (1.47, .06), (1.43, .14)], 18, RUST, tone(.7))]
    for i in range(4): a = i * math.pi / 2 + .4; o.append(beam((math.cos(a) * .95, .5, math.sin(a) * .95), (math.cos(a) * .34, 3.0, math.sin(a) * .34), .08, lay=PAINT, tint=paint(0x9a2f1a, 1.1))); b = a + math.pi / 2; o.append(beam((math.cos(a) * .66, 1.7, math.sin(a) * .66), (math.cos(b) * .66, 1.7, math.sin(b) * .66), .05, lay=PAINT, tint=paint(0x9a2f1a, 1.1), bev=0))
    o += [lathe([(.36, 0), (.36, .06), (.10, .10)], 12, PAINT, BLACK).at(0, 3.0, 0), lathe([(.13, 0), (.17, .14), (.13, .32)], 10, PLASTER, glow(1, .82, .5), glow=1.).at(0, 3.1, 0), lathe([(.22, .32), (.20, .37), (.04, .5), (0, .5)], 10, PAINT, BLACK, sharp=50).at(0, 3.1, 0), lathe([(.04, .62), (.12, .58), (.22, .32), (.36, .04), (.37, 0), (.32, .01)], 14, PAINT, BRASS, sharp=60).at(0, 1.55, 0)]; return o, []
def chanlight():
    """A floating channel light: a drum of a float, a lattice stalk, a lamp and its cage at about ten metres."""
    C1, C2 = MARI, CREAM; o = [lathe([(0, -1.9), (1.4, -1.8), (2.2, -1.1), (2.3, .3), (2.12, .62), (.6, .82), (0, .82)], 20, PAINT, C1, sharp=30), lathe([(2.31, -.1), (2.42, .02), (2.42, .16), (2.31, .28)], 20, RUST, tone(.6))]; ys = [.7, 2.7, 4.6, 6.4, 8.1]; w = lambda y: 1.05 - (y - .7) * .092
    for i in range(3):
        a = i * 2 * math.pi / 3; b = a + 2 * math.pi / 3; q = lambda t, y: (math.sin(t) * w(y), y, math.cos(t) * w(y))
        for j in range(4): c = C2 if j % 2 else C1; o += [tube([q(a, ys[j]), q(a, ys[j + 1])], .085, 6, PAINT, c, caps=False), beam(q(a, ys[j]), q(b, ys[j + 1]), .055, lay=PAINT, tint=c, bev=0), beam(q(a, ys[j + 1]), q(b, ys[j + 1]), .06, lay=PAINT, tint=c, bev=0)]
    o += [cyl(.85, .10, seg=14, lay=PAINT, tint=BLACK, bev=.02).at(0, 8.1, 0), lathe([(.34, 0), (.42, .40), (.42, .75), (.34, 1.15)], 14, PLASTER, glow(1., .74, .36), glow=1.).at(0, 8.25, 0), lathe([(.56, 1.12), (.54, 1.22), (.22, 1.62), (.08, 1.70), (.05, 2.1), (0, 2.1)], 14, PAINT, C1, sharp=50).at(0, 8.25, 0)] + [tube([(math.sin(a) * .52, 8.2, math.cos(a) * .52), (math.sin(a) * .58, 8.8, math.cos(a) * .58), (math.sin(a) * .52, 9.4, math.cos(a) * .52)], .025, 5, PAINT, BLACK, caps=False) for a in np.arange(6) * math.pi / 3] + [railing([(math.sin(a) * .82, 8.2, math.cos(a) * .82) for a in np.linspace(0, 2 * math.pi, 10)], .5, 2, .018, (1,), BLACK)]
    o += [ladder(7.4, .36, PAINT, BLACK).rot(rotX(-.085)).at(0, .8, 1.02), box(.66, .8, .05, PAINTWOOD, CREAM, bev=.01).at(0, 3.55, .82)]; return o, []


# ---------------------------------------------------------------- the harbour's own boats
def smack(k=0):
    """A small fishing boat, 9 m, with a mizzen and a wheelhouse no bigger than a cupboard."""
    c, d = [(paint(0x2b5d6e), CREAM), (paint(0x7a2a20), WHITE), (paint(0x2f5b41), CREAM), (paint(0xc9bfa6), NAVY)][k % 4]; st = [(-4.4, 1.0, 1.15, .1, 1.2, .3, -.3), (-3.4, 1.34, 1.0, -.5, 1.4, .35, -.1), (-.5, 1.56, .86, -.8, 1.55, .5, 0), (2, 1.30, 1.02, -.75, 1.35, .3, 0), (3.6, .72, 1.34, -.6, 1.1, .08, .1), (4.7, .05, 1.66, -.2, 1., .03, .3)]; h, V_ = hull(st, PAINT, c, boot=-.02, rail=(.06, d), wale=(.22, .035, d), seg=8, deck=(PLANKS, tone(.75))); P = V_[:, -1]; o = [h]
    for s in (-1, 1): o += [quad((s * P[i][0], P[i][1], P[i][2]), (s * P[i + 1][0], P[i + 1][1], P[i + 1][2]), (s * (P[i + 1][0] - .06), P[i + 1][1] + .30, P[i + 1][2]), (s * (P[i][0] - .06), P[i][1] + .30, P[i][2]), PAINT, c, two=True) for i in range(len(P) - 1)]
    o += [cabin(.62, -2.4, -.9, .9, 2.75, d, c, .12, .2, PAINTWOOD)] + [panes(s * .62, 2.15, -2.2, -1.2, 1, .6, .5, .5, 31 + k, c) for s in (-1, 1)] + [panes(.62, 2.2, -.35, .35, 2, .34, .5, .5, 33 + k, c).rot(rotY(-math.pi / 2)).at(0, 0, -.9 - .62)]
    o += [beam((0, .9, 1.4), (0, 6.4, 1.1), .13, lay=TIMBER, tint=PALE), beam((0, 1.0, -3.7), (0, 4.4, -4.0), .10, lay=TIMBER, tint=PALE), beam((0, 1.6, 1.3), (0, 5.3, -1.6), .08, lay=TIMBER, tint=PALE), rope((0, 6.2, 1.1), (0, 1.95, 4.6), .012), rope((0, 6.2, 1.1), (0, 4.3, -4.0), .010)] + [rope((0, 5.9, 1.12), (s * 1.3, 1.2, .6), .010) for s in (-1, 1)] + [tube(smooth([(0, 1.75 + .1, -3.75), (.03, 2.8, -3.82), (0, 4.1, -3.96)], 3), .12, 6, PLASTER, paint(0x7a3a20))]
    f = [netpile_(k).at(-.35, .92, .3), fbox(k).at(.5, 1.0, .1, .2), fbox(k + 1).at(.52, 1.0, .75, -.1), coil(.2, 3).at(.3, 1.1, 2.4), ringbuoy(.24, .05).rot(rotY(math.pi / 2)).at(.70, 1.7, -1.6), text(['SEA PINK', 'WHIMBREL', 'TWO SISTERS', 'GOOD INTENT'][k % 4], .17, PAINT, d).rot(rotY(math.pi)).at(0, .82, -4.42)] + [lathe([(0, -.24), (.13, -.18), (.16, 0), (.12, .18), (0, .22)], 8, PAINT, [ORANGE, WHITE][q % 2]).at(s * 1.66, .55, z) for s in (-1, 1) for q, z in enumerate((-2.4, -.4, 1.4))]; return o, f
def netpile_(k): return netheap(np.random.default_rng(11 + k), .52, [paint(0x4a767a, 1.2), paint(0x9a6a45, 1.2), paint(0x6d7658, 1.25)][k % 3], .30, 7).at(.08, .02, .1)
def fbox(k): return box(.62, .20, .40, PAINTWOOD, [paint(0xc9bfa6), paint(0x3f6470), paint(0xb8552c)][k % 3], bev=.008).at(0, .1, 0)


# ---------------------------------------------------------------- the coaster on Gannet Rock
def wreck():
    """A forty-metre coaster, broken on the ledge: [(pieces, where, (yaw, pitch, roll))], in Gannet Rock's own space."""
    RS = tone(.75, 1.05, .95, .9); HU = (RUST, tone(.62, 1.05, .92, .86)); out = []
    def ribs(z0, z1, n, hb, y0, y1): return [tube(smooth([(s * hb, y1 + .5 * math.sin(i * 2.3), z0 + (z1 - z0) * i / (n - 1)), (s * hb * .97, (y0 + y1) / 2, z0 + (z1 - z0) * i / (n - 1)), (s * hb * .6, y0 + .15, z0 + (z1 - z0) * i / (n - 1)), (0, y0, z0 + (z1 - z0) * i / (n - 1))], 4), .10, 4, RUST, RS, caps=False) for i in range(n) for s in (-1, 1)]
    bow, V_ = hull([(0, 3.1, 3.2, -1.8, 2.2, 1.9, 0), (4, 2.9, 3.4, -1.8, 1.8, 1.4, 0), (8, 2.0, 3.9, -1.7, 1.3, .5, .3), (11, .9, 4.5, -1.4, 1., .12, .8), (12.6, .06, 4.9, -.8, 1., .04, 1.4)], *HU, seg=9, deck=(PLATE, tone(.5))); out.append(([bow, names(V_, 'OSTRANDA', 7.6, 2.5, .62, tone(1.6))] + ribs(-2.4, .2, 4, 3.0, -1.7, 3.1) + [box(1.6, .7, 1.2, RUST, RS, bev=.05).at(0, 3.9, 6.5), beam((0, 3.5, 3.0), (.9, 9.4, 2.2), .24, lay=RUST, tint=RS), rope((.9, 9.2, 2.3), (0, 4.9, 12.2), .03), rope((.9, 9.2, 2.3), (2.6, 3.5, 1.0), .03), railing([(1.7, 3.95, 8.2), (.6, 4.7, 11.6)], 1., 1.2, .03, tint=RS, lay=RUST)], (10.5, 11.2, 16.5), (1.15, -.10, .24)))
    mid = [join([quad((s * 3.1, 3.0 + q[2], q[0]), (s * 3.1, 3.0 + q[3], q[1]), (s * 3.0, -.4, q[1]), (s * 3.0, -.4, q[0]), *HU, two=True) for s, q in ((1, (-5, -1.2, .1, -1.2)), (1, (-1.2, 2.6, -1.2, .2)), (1, (2.6, 5, .2, -1.8)), (-1, (-5, -2, -.4, .2)), (-1, (-2, 3, .2, .3)))]), join([quad((s * 3.0, -.4, z0), (s * 3.0, -.4, z0 + 3.33), (s * 1.8, -1.8, z0 + 3.33), (s * 1.8, -1.8, z0), *HU, two=True) for s in (-1, 1) for z0 in (-5, -1.67, 1.66)]), quad((-1.8, -1.8, -5), (1.8, -1.8, -5), (1.8, -1.8, 5), (-1.8, -1.8, 5), *HU, two=True)] + ribs(-6, 6, 9, 3.0, -1.7, 2.9) + [beam((-3.1, 3.0, z), (3.1, 3.0, z), .2, lay=RUST, tint=RS) for z in (-3.8, 3.0)] + [lathe([(0, -2.1), (1.1, -2.0), (1.25, -1.7), (1.25, 1.7), (1.1, 2.0), (0, 2.1)], 16, RUST, tone(.8), sharp=40).rot(rotX(math.pi / 2)).at(.3, -.3, -1.6)] + [crate(1.0, tint=tone(.6)).at(q, -1.7, z, z) for q, z in ((-1.2, 2.2), (.2, 3.0), (-.6, 3.7))]; out.append((mid, (-1.5, 10.4, 17.5), (1.45, .06, -.32)))
    stn, V2 = hull([(-9.5, 2.0, 3.6, -.2, 1.5, .8, -.9), (-7.5, 2.9, 3.4, -1.6, 1.8, .9, -.3), (-3, 3.1, 3.1, -1.8, 2.2, 1.9, 0), (0, 3.1, 3.0, -1.8, 2.3, 2.0, 0)], *HU, seg=9, deck=(PLATE, tone(.5))); br = [cabin(2.2, -6.8, -1.6, 3.2, 5.6, tone(.8, 1.02, 1, .92), RS, .3, .3, RUST), cabin(1.8, -4.4, -1.8, 5.7, 7.9, tone(.9, 1.02, 1, .92), RS, .3, .3, RUST)] + [panes(s * 1.8, 7.0, -4.2, -2.1, 3, .55, .7, 0, 41, RS) for s in (-1, 1)] + [panes(1.8, 7.0, -1.4, 1.4, 4, .55, .7, 0, 42, RS).rot(rotY(-math.pi / 2)).at(0, 0, -1.8 - 1.8)] + [panes(s * 2.2, 4.6, -6.4, -2.2, 4, .5, .5, 0, 43, RS) for s in (-1, 1)]; out.append(([stn] + br + ribs(.2, 2.0, 3, 3.0, -1.7, 2.8) + [text('OSTRANDA', .5, RUST, tone(1.7)).rot(rotY(math.pi)).at(0, 2.5, -10.35), lathe([(.9, -.05), (.95, .1), (.1, .16), (.1, -.16)], 5, PAINT, BRASS).rot(rotX(math.pi / 2)).at(0, -.6, -10.3)], (-14.5, 11.6, 15.0), (1.95, -.13, .20)))
    out.append(([lathe([(1.0, 0), (.98, 5.2), (1.06, 5.25), (1.06, 5.5), (.9, 5.5), (.88, .1)], 18, RUST, tone(.7), sharp=50), lathe([(1.0, 3.9), (1.0, 4.9)], 18, PAINT, paint(0x7a2a20))], (-7.0, 10.2, 21.5), (.5, 1.45, .2))); out.append(([beam((0, 0, 0), (0, 10, 0), .28, lay=RUST, tint=RS), beam((-2.2, 7.6, 0), (2.2, 7.6, 0), .14, lay=RUST, tint=RS), beam((.2, 1.2, .1), (3.6, 6.4, 1.2), .18, lay=RUST, tint=RS), rope((0, 9.8, 0), (3.6, 6.4, 1.2), .025), box(1.2, 1.0, 1.0, RUST, RS, bev=.05).at(0, .4, 0)], (3.2, 9.4, 22.0), (.8, .35, -.6))); return out
