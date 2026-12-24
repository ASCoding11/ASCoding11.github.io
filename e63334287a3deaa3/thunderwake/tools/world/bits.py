"""Things of the Viking age, each a Mesh round its own origin, standing on y = 0, front toward +Z: furniture, casks, racks, nets,
posts with carving, torches, boats and ships (clinker, built strake by strake), and long houses with bowed walls."""
from geo import *
import geo
r_ = geo.rng
OAK = tone(.85, 1.08, .95, .80); PINE = tone(1.25, 1.10, .97, .78); GREY = tone(1.05, .98, 1.0, 1.02); TAR = tone(.20, 1.05, .95, .88); DARK = tone(.45, 1.05, .95, .85); PALE = tone(1.7, 1.06, 1, .86); BONE = paint(0xcfc4a6); HEMP = paint(0x9a8258)
MADDER = paint(0x8a2f22); WELD = paint(0xb8923a); WOAD = paint(0x2f4a68); WALNUT = paint(0x4a3526); UNDYED = paint(0xb3a78e); MOSS = paint(0x56602f); BLACKW = paint(0x23211f, 1.2); BRONZE = paint(0x9a6a2c); IRONT = tone(.75, .96, 1, 1.04); SILVER = paint(0xb9c0c4)
FIRE = glow(1., .46, .12); BLUEF = glow(.35, .75, 1.)


# ---------------------------------------------------------------- shapes this world needs
def loft(secs, lay=TIMBER, tint=(.5, .5, .5), closed=True, caps=True, uvs=1., sharp=40, two=False):
    """Skin over a row of outlines, each (k, 3), all with the same number of points. Closed outlines run anticlockwise seen from ahead (+ along the row)."""
    S = [np.asarray(s, float) for s in secs]; k = len(S[0]); m = TILE[lay]; P = np.array(S); n = len(S); ring = k + 1 if closed else k
    if closed: P = np.concatenate([P, P[:, :1]], 1)
    u = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P.mean(1), axis=0), axis=1))]); vv = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); tot = max(1., round(vv[:, -1].max() / m * uvs)) if closed else None
    T = []; idx = lambda i, j: i * ring + j
    for i in range(n - 1):
        for j in range(ring - 1): T += [(idx(i, j), idx(i, j + 1), idx(i + 1, j + 1)), (idx(i, j), idx(i + 1, j + 1), idx(i + 1, j))]
    V_ = P.reshape(-1, 3); T = np.array(T); fn = np.cross(V_[T[:, 1]] - V_[T[:, 0]], V_[T[:, 2]] - V_[T[:, 0]]); N = np.zeros_like(V_); [np.add.at(N, T[:, i], fn) for i in range(3)]
    if closed: N = N.reshape(n, ring, 3); s_ = N[:, 0] + N[:, -1]; N[:, 0] = s_; N[:, -1] = s_; N = N.reshape(-1, 3)
    UV = np.stack([(vv / np.maximum(1e-6, vv[:, -1:]) * tot if closed else vv / m * uvs), np.repeat(u[:, None] / m * uvs, ring, 1)], -1).reshape(-1, 2) + r_.random(2) * 3
    M = Mesh(V_, N, UV, T, lay, tint); out = [crease(M, sharp) if sharp < 180 else M]
    if closed and caps:
        for e, sg in ((0, -1), (n - 1, 1)):
            c = S[e]; o = c.mean(0); nn = unit(sum(np.cross(c[a] - o, c[(a + 1) % k] - o) for a in range(k))) * (1 if sg > 0 else -1); ax = np.argsort(np.abs(nn))[:2]; out.append(Mesh(np.vstack([o, c]), np.tile(nn, (k + 1, 1)), np.vstack([o, c])[:, ax] / m, [(0, 1 + a, 1 + (a + 1) % k) if sg > 0 else (0, 1 + (a + 1) % k, 1 + a) for a in range(k)], lay, tint))
    M = join(out); return join([M, M.copy(n=-M.n, t=M.t[:, ::-1])]) if two else M
def crease(M, deg):
    """Split the corners that are sharper than this, so flat stays flat."""
    fn = unit(np.cross(M.v[M.t[:, 1]] - M.v[M.t[:, 0]], M.v[M.t[:, 2]] - M.v[M.t[:, 0]])); c = math.cos(math.radians(deg)); key = np.round(M.v, 5); _, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.reshape(-1); inc = {}
    for f, tr in enumerate(M.t):
        for q in tr: inc.setdefault(wid[q], []).append(f)
    P, N, UV, T, mp, L_ = [], [], [], [], {}, []
    for f, tr in enumerate(M.t):
        o = []
        for q in tr:
            near = [g for g in inc[wid[q]] if fn[g] @ fn[f] > c]; nn = unit(fn[near].sum(0)); k = (q, tuple(np.round(nn, 2)))
            if k not in mp: mp[k] = len(P); P.append(M.v[q]); N.append(nn); UV.append(M.uv[q]); L_.append(q)
            o.append(mp[k])
        T.append(o)
    return Mesh(P, N, UV, T, M.l[L_], M.c[L_], M.w[L_], M.g[L_])
def rrect(w, h, r, k=3):
    """A rounded rectangle, anticlockwise, in x, y."""
    r = min(r, w / 2 * .98, h / 2 * .98); o = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(k): a = math.radians(a0 + 90 * i / (k - 1)); o.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return np.array(o)
def oval(a, b, k=12, p=2.): t = np.arange(k) / k * 2 * math.pi; return np.column_stack([np.sign(np.cos(t)) * np.abs(np.cos(t)) ** (2 / p) * a, np.sign(np.sin(t)) * np.abs(np.sin(t)) ** (2 / p) * b])
def spiral(c, r, turns, a0, x, y, n=18, r1=0.):
    """A flat curl round c in the plane of x and y."""
    u = np.linspace(0, 1, n); a = a0 + u * turns * 2 * math.pi; q = r + (r1 - r) * u; return V(*c) + np.outer(np.cos(a) * q, x) + np.outer(np.sin(a) * q, y)
def lump(r, seed=0, lay=ROCK, tint=(.5, .5, .5), sq=(1, .7, 1), n=2, jag=.0): m = rock(r, seed, lay, tint, 1, n); return m.scale(sq)
def cloth(P, lay=WOOL, tint=UNDYED, uvs=1.):
    """A sheet through a grid of points (n, k, 3), seen from both sides."""
    P = np.asarray(P, float); n, k = P.shape[:2]; return loft([P[i] for i in range(n)], lay, tint, closed=False, sharp=180, two=True, uvs=uvs)


# ---------------------------------------------------------------- household
def bench(l=1.8, h=.45, d=.32, tint=OAK): return join([box(l, .055, d, PLANKS, tint, bev=.012).at(0, h, 0)] + [box(.06, h, d * .85, TIMBER, tint, bev=.01).at(x * (l / 2 - .22), h / 2, 0) for x in (-1, 1)] + [box(l - .6, .06, .04, TIMBER, tint, bev=.01).at(0, h * .35, 0)])
def table(l=2.4, h=.78, d=.8, tint=OAK):
    o = [box(l, .06, d, PLANKS, tint, bev=.014).at(0, h, 0)]
    for x in (-1, 1): o += [beam((x * (l / 2 - .35), 0, z * d * .42), (x * (l / 2 - .35), h - .03, -z * d * .30), .07, .05, TIMBER, tint) for z in (-1, 1)]
    o.append(box(l - .8, .07, .05, TIMBER, tint, bev=.01).at(0, h * .47, 0)); return join(o)
def cask(r=.28, h=.72, tint=OAK, top=True):
    k = [(0, 0), (r * .86, 0), (r * .90, .02), (r * 1.0, h * .28), (r * 1.05, h * .5), (r * 1.0, h * .72), (r * .90, h - .02), (r * .86, h), (r * .82, h - .03), (0, h - (.035 if top else h * .9))]; o = [lathe(k, 14, PLANKS, tint, uvs=.7)]
    for y, q in ((.07, .925), (h * .3, 1.02), (h * .7, 1.02), (h - .07, .925)): o.append(lathe([(r * q - .004, y - .02), (r * q + .012, y - .02), (r * (q + .01) + .012, y + .02), (r * q - .004, y + .02)], 14, BARK, tone(.8, 1.1, .95, .8)))
    return join(o)
def tub(r=.4, h=.4): return cask(r, h, PINE, False)
def bowl(r=.11, h=.06, tint=OAK): return lathe([(0, 0), (r * .5, 0), (r * .85, h * .5), (r, h), (r * .92, h), (r * .75, h * .5), (0, h * .25)], 12, TIMBER, tint)
def cup(r=.04, h=.10, lay=TIMBER, tint=PINE): return lathe([(0, 0), (r * .8, 0), (r, h), (r * .88, h), (r * .7, h * .2), (0, h * .2)], 9, lay, tint)
def horn(tint=BONE, k=1.):
    P = smooth([(0, 0, 0), (.10, -.015, 0), (.20, .01, 0), (.28, .08, 0)], 5) * k; u = np.linspace(1, 0, len(P)); return join([tube(P, .034 * k * u ** .8 + .003, 9, LEATHER, tint, caps=False), cyl(.037 * k, .03 * k, .036 * k, 10, IRON, BRONZE, caps=0).rot(look((-1, 0, 0))).at(.02 * k, 0, 0)])
def platter(r=.2, tint=OAK): return lathe([(0, 0), (r * .7, 0), (r, .025), (r * .96, .035), (r * .7, .015), (0, .012)], 14, TIMBER, tint)
def loaf(): return lump(.12, 3, DAUB, paint(0x9a6a34), (1, .55, 1), 2)
def cheese(): return cyl(.12, .09, seg=12, lay=LEATHER, tint=paint(0xc49a45), bev=.015)
def ham(): return join([lathe([(0, 0), (.06, .02), (.11, .10), (.10, .20), (.05, .28), (.025, .30), (0, .30)], 10, LEATHER, paint(0x5e3622)), cyl(.018, .14, seg=6, lay=PAINT, tint=BONE).at(0, .28, 0)])
def fish(l=.34, tint=paint(0x8b949a)):
    x = np.linspace(-.5, .42, 8) * l; h = np.array([.07, .13, .16, .16, .13, .09, .05, .03]) * l; o = [loft([np.column_stack([np.full(8, a), oval(b * .42, b, 8)[:, ::-1]])[:, [0, 1, 2]] for a, b in zip(x, h)], PAINT, tint, sharp=180)]
    t = quad((.40 * l, .02 * l, 0), (.56 * l, .11 * l, 0), (.52 * l, 0, 0), (.56 * l, -.11 * l, 0), PAINT, tint, two=True); return join(o + [t])
def stack(r=.95, h=2.1):
    """Hay round a pole."""
    m = lathe([(0, 0), (r * .92, 0), (r * 1.04, h * .18), (r * 1.0, h * .42), (r * .8, h * .66), (r * .42, h * .86), (r * .10, h * .96), (0, h * .97)], 18, THATCH, tone(1.0, 1.05, 1., .8), sharp=60); n = fbm3(m.v * 2.6, 3)[:, None]; m = m.copy(v=m.v + np.asarray(m.n) * n * .16 * (m.v[:, 1:2] > .02)); return join([m, cyl(.04, .7, .03, 6, BARK, OAK).at(.02, h * .82, 0)])
def pot(r=.2, h=.24, tint=IRONT): return join([lathe([(0, 0), (r * .6, .01), (r, h * .4), (r * .95, h * .8), (r * .8, h * .95), (r * .9, h), (r * .8, h), (r * .72, h * .9), (r * .85, h * .5), (0, h * .15)], 14, IRON, tint), tube([(math.cos(a) * r * .9, h * .95 + math.sin(a) * r * .9, 0) for a in np.linspace(0, math.pi, 10)], .008, 5, IRON, tint)])
def basket(r=.24, h=.3, fill=None):
    o = [lathe([(0, 0), (r * .8, 0), (r, h), (r * .93, h), (r * .75, .03), (0, .03)], 14, WOOL, paint(0x9c7a44), uvs=.5)] + [tube([(math.cos(a) * r * q, y, math.sin(a) * r * q) for a in np.linspace(0, 2 * math.pi, 15)], .013, 5, WOOL, paint(0x7d5f33), caps=False) for y, q in ((.02, .82), (h * .5, .92), (h, .99))]
    if fill == 'fish': o += [fish(.3).at(r_.uniform(-.06, .06), h * (.75 + .06 * i), r_.uniform(-.08, .08), r_.uniform(0, 6)) for i in range(6)]
    if fill == 'wool': o += [lump(.1, i, FUR, paint(0xd8d2c2), (1, .8, 1), 1).at(math.cos(i * 1.7) * r * .45, h * .9, math.sin(i * 1.7) * r * .45) for i in range(5)]
    return join(o)
def chest(l=.95, d=.42, h=.45, tint=OAK, band=IRONT):
    prof = [(-d / 2, 0), (-d / 2, .10), (-d * .36, .165), (0, .19), (d * .36, .165), (d / 2, .10), (d / 2, 0)]; lid = loft([[(x, h + y, z) for z, y in prof] for x in (-l / 2 - .01, l / 2 + .01)], PLANKS, tint, sharp=30); o = [box(l, h, d, PLANKS, tint, bev=.012, grain=0).at(0, h / 2, 0), lid]
    for x in (-.32, 0, .32): o += [box(.045, h, .012, IRON, band, bev=.003).at(x * l, h / 2, d / 2 + .006), loft([[(x * l + e, h + y + .008, z * 1.02) for z, y in prof] for e in (-.022, .022)], IRON, band, sharp=30)]
    o.append(box(.12, .12, .02, IRON, band, bev=.006).at(0, h - .03, d / 2 + .012)); return join(o)
def bed(l=2.0, w=.95): return join([box(w, .10, l, PLANKS, OAK, bev=.01).at(0, .34, 0), box(w - .06, .16, l - .1, FUR, paint(0x8f7a5c), bev=.05).at(0, .46, 0)] + [box(.07, .8, .07, TIMBER, OAK, bev=.012).at(x * w / 2, .4, z * l / 2) for x in (-1, 1) for z in (-1, 1)] + [box(.05, .22, l, PLANKS, OAK, bev=.01, grain=2).at(x * w / 2, .42, 0) for x in (-1, 1)] + [box(w, .34, .05, CARVE, OAK, bev=.01, grain=0).at(0, .52, -l / 2)])
def loom(w=1.4, h=1.9):
    o = [beam((x * w / 2, 0, .12), (x * w / 2, h, -.12), .07, .06, TIMBER, OAK) for x in (-1, 1)] + [cyl(.045, w + .3, seg=8, lay=TIMBER, tint=OAK).rot(rotZ(-math.pi / 2)).at(-w / 2 - .15, h - .03, -.12), quad((-w / 2 + .1, h * .55, .015), (w / 2 - .1, h * .55, .015), (w / 2 - .1, h - .06, -.10), (-w / 2 + .1, h - .06, -.10), WOOL, WOAD, two=True)]
    for i in range(22): x = -w / 2 + .14 + i * (w - .28) / 21; o.append(tube([(x, h * .55, .015), (x, .32, .06)], .003, 3, WOOL, UNDYED, caps=False)); (i % 3 == 1) and o.append(lathe([(.008, 0), (.04, 0), (.045, .02), (.04, .04), (.008, .04)], 8, DAUB, paint(0x8a6b50)).rot(rotX(math.pi / 2)).at(x, .28, .05))
    return join(o)
def hide(w=1.2, l=1.6, tint=paint(0x6b533a), up=0.):
    a = np.linspace(0, 2 * math.pi, 19)[:-1]; k = 1 + .16 * np.cos(4 * a + .8) + .06 * np.sin(7 * a); pts = [(math.sin(t) * w / 2 * q, math.cos(t) * l / 2 * q) for t, q in zip(a, k)]; return join([poly(pts, .025 + up, FUR, tint), prism(pts, up, .025 + up, FUR, tint, caps=0)])
def rug(w, l, tint=MADDER): return join([box(w, .02, l, WOOL, tint, bev=.004, faces=55).at(0, .012, 0)] + [box(w * .96, .008, .10, WOOL, WELD, bev=0, faces=4).at(0, .02, z * l * .36) for z in (-1, 1)])
def hanging(w, h, tint=MADDER, tint2=WELD, wave=.05, lay=WOOL):
    """A cloth on a wall, hung from y = h down to 0, a stripe near the foot."""
    x = np.linspace(-w / 2, w / 2, 13); f = lambda y: [(a, y, wave * math.sin(a * 9 + 1) * (1.2 - y / h)) for a in x]; o = [cloth([f(0), f(h * .10)], lay, tint), cloth([f(h * .10), f(h * .2)], lay, tint2), cloth([f(h * .2), f(h * .6), f(h)], lay, tint)]; return join(o + [cyl(.02, w + .15, seg=6, lay=TIMBER, tint=OAK).rot(rotZ(-math.pi / 2)).at(-w / 2 - .07, h, 0)])
def anvil(): return join([cyl(.26, .5, seg=12, lay=BARK, tint=tone(.9), caps=2), cyl(.255, .01, seg=12, lay=TIMBER, tint=PINE).at(0, .5, 0), box(.13, .14, .13, IRON, IRONT, bev=.02).at(0, .57, 0), box(.32, .10, .13, IRON, SILVER, bev=.015).at(0, .67, 0), lathe([(0, 0), (.055, 0), (.03, .10), (0, .16)], 9, IRON, SILVER).rot(rotZ(-math.pi / 2)).at(.16, .67, 0)])
def bellows(): return join([box(.5, .04, .8, PLANKS, OAK, bev=.01).at(0, .4, 0), box(.5, .04, .8, PLANKS, OAK, bev=.01).at(0, .7, .02, 0, -.12), loft([rrect(.44, q, .08) @ np.array([[1, 0, 0], [0, 1, 0]]) + [0, .53, z] for z, q in ((-.38, .16), (0, .24), (.38, .30))], LEATHER, tone(.8), caps=True), cyl(.035, .4, .02, 8, IRON, IRONT).rot(rotX(-math.pi / 2)).at(0, .44, -.38)] + [box(.05, .4, .05, TIMBER, OAK, bev=.01).at(x * .2, .2, z * .32) for x in (-1, 1) for z in (-1, 1)])


# ---------------------------------------------------------------- fire and light (the flame itself is drawn by the game at the 'fire' places)
def torch(h=1.75):
    o = [cyl(.035, h, .028, 7, TIMBER, OAK)]
    for i in range(4): a = i * math.pi / 2 + .4; o.append(tube([(math.cos(a) * .03, h - .22, math.sin(a) * .03), (math.cos(a) * .075, h - .08, math.sin(a) * .075), (math.cos(a) * .085, h + .05, math.sin(a) * .085)], .007, 5, IRON, IRONT))
    o += [lathe([(.08, h - .06), (.09, h - .04), (.08, h - .02)], 10, IRON, IRONT), lump(.075, 2, BARK, tone(.4), (1, 1.1, 1), 1).at(0, h - .02, 0), lump(.05, 5, BARK, FIRE, (1, .8, 1), 1).lit(.9).at(0, h + .03, 0)]; return join(o)
def sconce(): return torch(.6).at(0, -.3, 0, 0, .42)
def lamp(tint=BLUEF): # a stone bowl with a wick, hung on three chains from y = 0 down .8
    o = [lathe([(0, -.86), (.10, -.85), (.16, -.78), (.17, -.74), (.13, -.74), (.10, -.79), (0, -.80)], 12, ROCK, tone(1.1)), cyl(.10, .02, seg=10, lay=PAINT, tint=tint, glow=.9).at(0, -.79, 0)] + [tube([(math.cos(a) * .15, -.75, math.sin(a) * .15), (0, -.08, 0)], .006, 4, IRON, IRONT, caps=False) for a in (0, 2.1, 4.2)]; return join(o + [cyl(.012, .1, seg=5, lay=IRON, tint=IRONT).at(0, -.09, 0)])
def hearth(l=4., w=1.0, seed=1):
    g = np.random.default_rng(seed); o = [box(l, .06, w, MUD, tone(.35), bev=.01).at(0, .02, 0)]; per = 2 * (l + w); n = int(per / .32)
    for i in range(n):
        s = i / n * per; x, z = (s - l / 2, -w / 2) if s < l else (l / 2, s - l - w / 2) if s < l + w else (l / 2 - (s - l - w), w / 2) if s < 2 * l + w else (-l / 2, w / 2 - (s - 2 * l - w)); o.append(lump(g.uniform(.14, .2), int(g.integers(20)), ROCK, tone(g.uniform(.6, .95)), (1, .75, 1), 1).at(x, .08, z, g.uniform(0, 6)))
    for i in range(int(l * 3)): x = g.uniform(-l / 2 + .2, l / 2 - .2); a = g.uniform(-.7, .7); o.append(cyl(g.uniform(.04, .07), .6, seg=7, lay=BARK, tint=tone(.4)).rot(rotZ(math.pi / 2)).at(x + .3, .12 + g.uniform(0, .12), g.uniform(-.2, .2), a))
    for i in range(int(l * 7)): o.append(lump(g.uniform(.04, .08), i % 9, BARK, FIRE if i % 3 else tone(.2), (1, .6, 1), 1).lit(.85 if i % 3 else 0).at(g.uniform(-l / 2 + .15, l / 2 - .15), .08, g.uniform(-w * .3, w * .3)))
    return join(o)
def woodpile(l=1.8, h=.9, seed=2):
    g = np.random.default_rng(seed); o = []
    for j in range(int(h / .15)):
        for i in range(int(l / .16)): r = g.uniform(.06, .08); o.append(cyl(r, .5, seg=7, lay=BIRCH if g.random() < .5 else BARK, tint=tone(g.uniform(.7, 1)), caps=0).rot(rotX(math.pi / 2)).at(-l / 2 + .08 + i * .16 + (j % 2) * .07, .08 + j * .145, -.25)); o.append(cyl(r, .004, seg=7, lay=TIMBER, tint=PALE, caps=2).rot(rotX(math.pi / 2)).at(-l / 2 + .08 + i * .16 + (j % 2) * .07, .08 + j * .145, .25))
    return join(o)


# ---------------------------------------------------------------- the shore
def rack(l=4.5, h=2.2, fish_=True, seed=1):
    g = np.random.default_rng(seed); o = []
    for x in (-l / 2, 0, l / 2): o += [cyl(.055, 2.5, .04, 7, BIRCH, tone(.8)).rot(euler(0, s * .26, 0)).at(x, 0, -s * .62) for s in (-1, 1)]
    for y, z in ((h, 0), (h * .72, .23), (h * .72, -.23)): o.append(cyl(.035, l + .5, seg=6, lay=BARK, tint=tone(1.1)).rot(rotZ(-math.pi / 2)).at(-l / 2 - .25, y, z))
    if fish_:
        f = fish(.42, paint(0xa99a78)).rot(rotZ(-math.pi / 2))
        for y, z in ((h, .0), (h * .72, .23), (h * .72, -.23)):
            for i in range(int(l / .24)): (g.random() < .85) and o.append(f.at(-l / 2 + .15 + i * .24, y - .22, z, g.uniform(-.5, .5) + (i % 2) * math.pi))
    return join(o)
def netdrape(l=3., h=1.4, tint=paint(0x6b5a3c), cell=.16, sag=.25, seed=3):
    """A net hung along x, from y = h down: strings, not a picture."""
    n = int(l / cell); m = int(h / cell); pt = lambda i, j: (i / n * l - l / 2, h - j / m * h * (1 - .12 * math.sin(i / n * 9)) - sag * math.sin(i / n * math.pi * 2) ** 2 * (1 - j / m), .10 * math.sin(i * .9 + j * .5) * j / m); o = []
    for i in range(n + 1): o.append(tube([pt(min(n, max(0, i + (j % 2))), j) for j in range(m + 1)], .005, 3, WOOL, tint, caps=False)); o.append(tube([pt(max(0, min(n, i - (j % 2))), j) for j in range(m + 1)], .005, 3, WOOL, tint, caps=False))
    o.append(tube([pt(i, 0) for i in range(n + 1)], .012, 5, WOOL, tint, caps=False)); o += [cyl(.045, .07, seg=7, lay=BIRCH, tint=tone(.9)).at(*pt(i, 0)) for i in range(1, n, 4)]; return join(o)
def coil(r=.24, n=4, rr=.02, tint=HEMP): return tube([(math.cos(i / 12 * 2 * math.pi) * (r + .012 * math.sin(i * 1.7)), rr + i / 12 * rr * 1.7, math.sin(i / 12 * 2 * math.pi) * (r + .012 * math.cos(i * 1.3))) for i in range(n * 12 + 1)], rr, 6, WOOL, tint)
def anchor(k=1.): # iron, a ring at the top, a wooden stock: as the Ladby one
    o = [box(.07, 1.5, .06, IRON, IRONT, bev=.012).at(0, .85, 0)]; a = np.linspace(-1.05, 1.05, 11); P = np.column_stack([np.sin(a) * .62, .62 - np.cos(a) * .58, a * 0]); o.append(tube(P, .045 - .02 * np.abs(a) / 1.05, 7, IRON, IRONT))
    for s in (-1, 1): o.append(box(.16, .16, .03, IRON, IRONT, bev=.006).rot(rotZ(s * .95 + math.pi / 4)).at(s * .53, .33, 0))
    o += [tube([(math.cos(t) * .11, 1.70 + math.sin(t) * .11, 0) for t in np.linspace(0, 2 * math.pi, 13)], .016, 6, IRON, IRONT, caps=False), cyl(.045, 1.4, seg=7, lay=TIMBER, tint=OAK).rot(rotX(math.pi / 2)).at(0, 1.45, -.7)]; return join(o).scale(k)
def chain(a, b, sag=0, link=.16, r=.022, tint=IRONT):
    a, b = V(a), V(b); Ln = np.linalg.norm(b - a); n = max(2, int(Ln * 1.03 / link)); o = []; u = np.linspace(0, 1, n); P = a + np.outer(u, b - a); P[:, 1] -= np.sin(u * math.pi) * sag
    for i in range(n - 1): d = P[i + 1] - P[i]; R = look(d) @ rotY((i % 2) * math.pi / 2); L_ = np.linalg.norm(d); ring = [(math.cos(t) * link * .28, math.sin(t) * L_ * .68, 0) for t in np.linspace(0, 2 * math.pi, 9)]; o.append(tube(ring, r, 5, IRON, tint, caps=False).rot(R).at(*((P[i] + P[i + 1]) / 2)))
    return join(o)
def stake(h=1.6, r=.05, tint=OAK): return join([cyl(r, h, r * .9, 7, BARK, tint, caps=0), lathe([(r * .9, h), (0, h + .14)], 7, TIMBER, PALE)])
def ironpost(h=2.2): return join([lathe([(0, 0), (.16, 0), (.16, .10), (.07, .16), (.055, h - .3), (.09, h - .26), (.09, h - .18), (.04, h - .12), (0, h)], 10, IRON, IRONT), tube([(math.cos(t) * .10, h - .22 + math.sin(t) * .10, .07) for t in np.linspace(0, 2 * math.pi, 11)], .014, 5, IRON, IRONT, caps=False)])
def pierpost(h=3.): return join([cyl(.13, h, .12, 9, BARK, tone(.6), caps=2).damp(.5), cyl(.135, .5, seg=9, lay=BARK, tint=paint(0x2f3a24)).at(0, 0, 0).damp(1)])
def fence(l=3., h=1.0, seed=0):
    """Wattle: withies woven round stakes."""
    g = np.random.default_rng(seed); n = int(l / .5) + 1; o = [cyl(.03, h + .12, .024, 6, BARK, tone(.9)).at(-l / 2 + i * l / (n - 1), 0, 0) for i in range(n)]
    for j in range(int(h / .085)): x = np.linspace(-l / 2 - .05, l / 2 + .05, n * 3); o.append(tube(np.column_stack([x, np.full(len(x), .06 + j * .085) + g.normal(0, .008, len(x)), .035 * np.cos((x + l / 2) / l * (n - 1) * math.pi + (j % 2) * math.pi)]), .017, 4, BARK, tone(g.uniform(.7, 1.2), 1.1, .97, .85), caps=False))
    return join(o)
def cart():
    o = [box(1.0, .06, 1.8, PLANKS, OAK, bev=.01).at(0, .62, 0)] + [box(.05, .36, 1.8, CARVE, OAK, bev=.01, grain=2).at(x * .5, .82, 0) for x in (-1, 1)] + [beam((x * .3, .6, .8), (x * .22, .75, 2.9), .06, None, TIMBER, OAK) for x in (-1, 1)]; o += [wheel(.55).at(x * .62, .55, -.1, math.pi / 2) for x in (-1, 1)]; o.append(cyl(.05, 1.4, seg=8, lay=TIMBER, tint=OAK).rot(rotZ(-math.pi / 2)).at(-.7, .55, -.1)); return join(o)
def wheel(r=.5, spokes=10, tint=OAK, tyre=IRONT):
    """Stands in the x-y plane round the origin."""
    a = np.linspace(0, 2 * math.pi, 25); o = [tube(np.column_stack([np.cos(a) * r * .9, np.sin(a) * r * .9, a * 0]), r * .075, 6, TIMBER, tint, caps=False), tube(np.column_stack([np.cos(a) * r * .97, np.sin(a) * r * .97, a * 0]), r * .05, 6, IRON, tyre, caps=False), cyl(r * .17, r * .5, r * .13, 10, TIMBER, tint).rot(rotX(math.pi / 2)).at(0, 0, -r * .25)]
    for i in range(spokes): q = i / spokes * 2 * math.pi; o.append(cyl(r * .045, r * .72, r * .035, 6, TIMBER, tint, caps=0).rot(rotZ(q)).at(-math.sin(q) * r * .15, math.cos(q) * r * .15, 0))
    return join(o)
def birch(h=6., seed=0):
    g = np.random.default_rng(seed); P = [(0, 0, 0)]; d = V(g.normal(0, .06), 1, g.normal(0, .06))
    for i in range(6): d = unit(d + V(g.normal(0, .09), .1, g.normal(0, .09))); P.append(tuple(V(*P[-1]) + d * h / 6))
    P = np.array(P); u = np.linspace(1, .12, len(P)); o = [tube(smooth(P, 2), np.interp(np.linspace(0, 1, 13), np.linspace(0, 1, 7), u) * .09 * h / 6, 7, BIRCH, tone(1.0))]
    for i in range(9): k = g.uniform(.35, .97); b = P[min(5, int(k * 6))] + (P[min(6, int(k * 6) + 1)] - P[min(5, int(k * 6))]) * (k * 6 % 1); a = g.uniform(0, 6.28); L_ = g.uniform(.6, 1.4) * h / 6 * (1.25 - k); Q = [b, b + V(math.cos(a) * L_ * .5, L_ * .5, math.sin(a) * L_ * .5), b + V(math.cos(a) * L_, L_ * .6, math.sin(a) * L_)]; o.append(tube(smooth(Q, 3), np.linspace(.022, .005, 7) * h / 6, 4, BARK, tone(.5))); o += [tube([Q[2 - (j % 2)], Q[2 - (j % 2)] + V(g.normal(0, .3), -g.uniform(.1, .5), g.normal(0, .3)) * h / 6], .004 * h / 6, 3, BARK, tone(.4), caps=False) for j in range(4)]
    return join(o)
def leaves(h=6., seed=0, tint=paint(0x6f7f33), n=60):
    """Clumps of small leaf cards for a birch of the same height and seed."""
    g = np.random.default_rng(seed + 50); v, nn, uv, t = [], [], [], []
    for i in range(n * 4): a = g.uniform(0, 6.28); y = g.beta(2, 1.6) * .75 + .3; r = (1.15 - y) * g.uniform(.3, 1) * .42 * h; c = V(math.cos(a) * r, y * h, math.sin(a) * r); q = euler(g.uniform(0, 6), g.uniform(-1, 1), g.uniform(0, 6)); s = g.uniform(.05, .11) * h / 6 * 1.6; k = len(v); [v.append(c + q @ V(x * s, 0, z * s)) for x, z in ((-.6, 0), (0, -1), (.6, 0), (0, 1))]; nn += [unit(c - V(0, h * .5, 0) + V(0, h * .3, 0))] * 4; uv += [(0, 0), (1, 0), (1, 1), (0, 1)]; t += [(k, k + 1, k + 2), (k, k + 2, k + 3), (k, k + 2, k + 1), (k, k + 3, k + 2)]
    return Mesh(v, nn, np.array(uv) * .2, t, GRASS, tint)


# ---------------------------------------------------------------- carving
def carved(h=3., w=.34, d=.12, tint=OAK): return box(w, h, d, CARVE, tint, bev=.02, grain=1).at(0, h / 2, 0)
def post(h=4., r=.17, tint=OAK, carve=True):
    o = [cyl(r * 1.02, h, r * .92, 12, TIMBER, tint, caps=0), lump(r * 1.5, 4, ROCK, tone(.8), (1, .4, 1), 1).at(0, 0, 0)]
    if carve: o += [cyl(r * 1.10, 1.1, r * 1.08, 12, CARVE, tint, bev=.02).at(0, 1.0, 0), lathe([(r, 2.12), (r * 1.22, 2.16), (r * 1.22, 2.24), (r, 2.28)], 12, TIMBER, tint), lathe([(r, .92), (r * 1.22, .95), (r * 1.22, 1.02), (r, 1.05)], 12, TIMBER, tint)]
    return join(o)
def beast(k=1., tint=OAK, lay=TIMBER, curl=True):
    """A gripping-beast's head on a long neck, looking along +Z: for stems, gables and high seats. Stands on y = 0, about 1.5 k high."""
    P = smooth([(0, 0, 0), (0, .45, .16), (0, .92, .10), (0, 1.22, .02), (0, 1.38, .20)], 6) * k; u = np.linspace(0, 1, len(P)); o = []; d = unit(np.gradient(P, axis=0)); secs = []
    for p, q, dd in zip(P, u, d): a, b = (.10 - .035 * q) * k, (.17 - .06 * q) * k; s = oval(a, b, 10); f = unit(np.cross((1, 0, 0), dd)); secs.append(p + np.outer(s[:, 0], (-1, 0, 0)) + np.outer(s[:, 1], f))
    o.append(loft(secs, lay, tint, sharp=180)); h = V(0, 1.38, .20) * k; head = []
    for z, w, t, y in ((-.10, .075, .10, .03), (.02, .10, .115, .02), (.14, .085, .085, .0), (.28, .055, .055, -.02), (.40, .045, .045, .01), (.46, .03, .04, .05)): head.append(h + np.column_stack([-oval(w, t, 10)[:, 0], oval(w, t, 10)[:, 1] + y, np.full(10, z)]) * k)
    o.append(loft(head, lay, tint, sharp=180)); o.append(loft([h + np.column_stack([-oval(w, t, 8)[:, 0], oval(w, t, 8)[:, 1] + y, np.full(8, z)]) * k for z, w, t, y in ((-.02, .06, .03, -.10), (.14, .055, .025, -.13), (.30, .04, .018, -.15), (.37, .02, .012, -.13))], lay, tint, sharp=180))
    for s in (-1, 1): o += [lathe([(0, -.012), (.032, -.008), (.034, .008), (.016, .02), (0, .022)], 9, PAINT, BRONZE).rot(rotZ(-s * math.pi / 2)).scale(k).at(*(h + V(s * .092, .045, .05) * k)), tube(h + spiral((s * .07, .12, -.10), .09, 1.2, .4, (0, 1, 0), (0, 0, -1), 12, .02) * k, np.linspace(.022, .008, 12) * k, 5, lay, tint)]
    if curl: o += [tube(h + spiral((0, .15, -.30 - i * .02), .16 - i * .03, .7, .3 + i, (0, 0, -1), (0, 1, 0), 12, .05) * k + V(0, -i * .22, .0) * k, np.linspace(.03, .008, 12) * k, 5, lay, tint) for i in range(3)]
    return join(o)
def runestone(h=2.4, seed=1):
    m = lump(1, seed, ROCK, tone(.95), (.55, 1.25, .2), 3).scale(h / 2.2).at(0, h * .45, 0); o = [m]; a = np.linspace(-2.4, 2.4, 26); b = np.column_stack([np.sin(a) * .36, h * .5 + np.cos(a) * h * .32, np.full(26, .235 * h / 2.2)]); o.append(tube(b, .02, 5, PAINT, MADDER, caps=True)); o.append(tube(b * [.72, 1, 1] + [0, -.02, .005], .012, 4, PAINT, MADDER)); return join(o)


# ---------------------------------------------------------------- ships: strakes laid over one another, sprung round the ribs
def ship(L_=20., B=4.2, D=1.5, rise=2.2, n=9, tint=TAR, inner=OAK, mast=True, sail=None, heads=True, shields=0, oars=0, thwarts=True, deck=True, stations=25, lay=PLANKS, sternup=None, ribs=True, furl=False):
    """A clinker hull along Z, keel at y = 0, the stem at +Z. Strakes are separate skins, each overlapping the one below."""
    u = np.linspace(-1, 1, stations); o = []; hw = lambda t: B / 2 * np.clip(1 - np.abs(t) ** 2.6, 0, 1) ** .72; stem = lambda t: np.clip((np.abs(t) - .55) / .45, 0, 1); keel = lambda t: D * .85 * stem(t) ** 2.6 * np.where(t > 0, 1, .95); sheer = lambda t: D + rise * .55 * np.abs(t) ** 3.2
    def rib(t, q):                                        # a point up the side: q 0 keel .. 1 rail
        w = hw(t); y0, y1 = keel(t), sheer(t); a = q ** .85 * math.pi * .5; sh = .22 + .78 * (1 - np.abs(t) ** 2); x = w * (np.sin(a) * (1 - .0 * q)) ** (1.0 / max(.35, sh)) ; y = y0 + (y1 - y0) * ((1 - np.cos(a)) * .75 + .25 * q); return x, y
    z = lambda t: t * L_ / 2
    for s in (-1, 1):
        for i in range(n):
            q0, q1 = i / n, (i + 1.12) / n; secs = []
            for t in u:
                a = V(*rib(t, q0)); b = V(*rib(t, min(1, q1))); d = b - a; nn = unit(V(d[1], -d[0])) if np.linalg.norm(d) > 1e-5 else V(1, 0); k = .028; a2 = a + nn * (.012 + k); b2 = b + nn * .012; secs.append([(s * a2[0], a2[1], z(t)), (s * b2[0], b2[1], z(t)), (s * (b2[0] - nn[0] * k), b2[1] - nn[1] * k, z(t)), (s * (a[0] - nn[0] * .01), a[1] - nn[1] * .01, z(t))])
            secs = [np.array(q) for q in secs]; secs = secs if s < 0 else [q[::-1] for q in secs]; m = loft(secs, lay, tint, sharp=30, uvs=1.0); c = m.c.copy(); inn = (m.n[:, 0] * s < 0); c[inn] = inner; k_ = .86 + .2 * ((i * 7) % 5) / 4; o.append(m.copy(c=np.clip(c * math.sqrt(k_), 0, 1), uv=m.uv[:, ::-1] if False else m.uv))
        o.append(tube([(s * (rib(t, 1)[0] + .02), rib(t, 1)[1] + .02, z(t)) for t in u], .05, 6, TIMBER, inner))
    K = [(0, keel(t) - .05, z(t)) for t in u]; o.append(tube(K, .075, 6, TIMBER, tint)); su = sternup or rise
    for e, up in ((1, rise), (-1, su)):                   # the stems sweep up and curl
        y0, z0 = float(keel(e * 1.)), e * L_ / 2; Q = smooth([(0, y0 - .05, z0 - e * .05), (0, y0 + up * .4, z0 + e * up * .30), (0, y0 + up * .95, z0 + e * up * .30), (0, y0 + up * 1.35, z0 + e * up * .12)], 6); o.append(tube(Q, np.linspace(.12, .07, len(Q)), 8, CARVE, tint)); (heads and e > 0) and o.append(beast(rise * .42, tint).at(0, y0 + up * 1.0, z0 + up * .16)); (heads and e < 0) and o.append(tube(V(0, y0 + up * 1.38, z0 - up * .32) + spiral((0, 0, 0), up * .22, 1.4, 0, (0, 0, 1), (0, 1, 0), 20, .03), np.linspace(.07, .025, 20), 6, TIMBER, tint))
    if ribs:
        for t in np.linspace(-.8, .8, max(5, int(L_ / 1.1))): P = [rib(t, q) for q in np.linspace(.02, .96, 7)]; o.append(tube([(-x * .96, y + .02, z(t)) for x, y in P[::-1]] + [(x * .96, y + .02, z(t)) for x, y in P], .035, 5, TIMBER, inner))
    if deck: dk = D * .36; ts = np.linspace(-.78, .78, 15); wd = [np.interp(dk, [rib(t, q)[1] for q in np.linspace(0, 1, 12)], [rib(t, q)[0] for q in np.linspace(0, 1, 12)]) for t in ts]; o += [poly([(-w * .97, z(t)) for t, w in zip(ts, wd)] + [(w * .97, z(t)) for t, w in zip(ts[::-1], wd[::-1])], dk, PLANKS, inner)]
    if thwarts: o += [box(2 * rib(t, .72)[0], .04, .22, TIMBER, inner, bev=.01).at(0, rib(t, .72)[1], z(t)) for t in np.linspace(-.62, .62, max(3, int(L_ / 2.2)))]
    if mast:
        mh = L_ * .52; o += [cyl(.13 * L_ / 20, mh, .07 * L_ / 20, 9, TIMBER, PINE).at(0, D * .1, 0), box(.5, .3, 1.6, TIMBER, inner, bev=.04).at(0, D * .36, 0), cyl(.07 * L_ / 20, B * 1.9, .06 * L_ / 20, 8, TIMBER, PINE).rot(rotZ(-math.pi / 2)).at(-B * .95, mh * (.92 if not furl else .5), .15)]
        for s in (-1, 1): o += [rope((0, mh * .98, 0), (s * hw(-.18), sheer(.18), z(-.18)), .018, .05), rope((0, mh * .98, 0), (s * hw(-.3), sheer(.3), z(-.3)), .018, .05)]
        o += [rope((0, mh * .98, 0), (0, sheer(.95), z(.95)), .02, .3), rope((0, mh * .98, 0), (0, sheer(.95), z(-.95)), .02, .3)]
        if sail:
            a, b = sail; ys = np.linspace(mh * .92, D + 1.1, 9); xs = np.linspace(-1, 1, 13); bl = L_ * .055
            for i in range(12): P = [[(x * B * .9 * (1 + .06 * (1 - (y - ys[-1]) / (ys[0] - ys[-1]))), y, .2 + bl * math.sin((y - ys[-1]) / (ys[0] - ys[-1]) * math.pi) ** .7 * (1 - .55 * x * x) + bl * .25 * (1 - (y - ys[-1]) / (ys[0] - ys[-1]))) for x in (xs[i], xs[i + 1])] for y in ys]; o.append(cloth(P, WOOL, a if (i // 2) % 2 else b, uvs=.35))
        elif furl: o.append(tube([(x, mh * .5 - .12 + .05 * math.sin(x * 5), .15) for x in np.linspace(-B * .85, B * .85, 14)], .13, 8, WOOL, UNDYED))
    cols = [MADDER, WELD, BLACKW, UNDYED]
    if shields:
        for s in (-1, 1):
            for i in range(shields): t = -.55 + 1.1 * i / max(1, shields - 1); o.append(shield(.42, cols[i % 4], cols[(i + 1) % 4]).at(s * (hw(t) + .10), sheer(t) + .04, z(t), s * math.pi / 2, 0, 0))
    if oars:
        for s in (-1, 1):
            for i in range(oars): t = -.5 + 1.0 * i / max(1, oars - 1); o.append(beam((s * hw(t) * .5, sheer(t) + .15, z(t)), (s * (hw(t) + 3.0), -.2, z(t) - .5), .06, None, TIMBER, PINE))
    return join(o)
def shield(r=.44, a=MADDER, b=UNDYED, k=0):
    """Round, planked, an iron boss, rawhide edge. Its face is +Z, round the origin."""
    o = []; n = 24
    for q in range(4): t = np.linspace(q * math.pi / 2, (q + 1) * math.pi / 2, n // 4 + 1); pts = [(0, 0)] + [(math.cos(x) * r, math.sin(x) * r) for x in t]; o.append(poly([(x, -y) for x, y in pts], .02, PLANKS, a if q % 2 else b, 1).rot(rotX(math.pi / 2)))
    m = lathe([(0, 0), (r, 0), (r + .012, .012), (r, .026), (r - .03, .026)], n, LEATHER, tone(1.2)).rot(rotX(math.pi / 2)); boss = lathe([(.115, .02), (.11, .03), (.085, .032), (.075, .06), (.045, .085), (0, .092)], 14, IRON, SILVER).rot(rotX(math.pi / 2)); o += [m, boss] + [lathe([(0, .036), (.012, .034), (.014, .026)], 6, IRON, SILVER).rot(rotX(math.pi / 2)).at(math.cos(x) * .10, math.sin(x) * .10, 0) for x in np.arange(6) * math.pi / 3]; return join(o)


# ---------------------------------------------------------------- houses
GAP = {}   # a door wider than most: GAP[its z] = half its width
def bow(l, w, t, k=.16): return w / 2 * (1 - k * t * t)      # half the width at t (-1..1) along a house: walls curve in to the ends
def longhouse(l=12., w=5.4, wall=1.9, ridge=4.6, door=(.0, 1), roof='thatch', walls='plank', tint=OAK, inside=True, posts=True, gable=True, over=.55, k=.18, doors=None, open_=(), smoke=True, stations=9, sagk=.03):
    """Along Z, ends at +-l/2. doors: [(z along the wall, side +1 or -1), ...] gaps 1.1 m wide in the long walls. Returns (outside, roof): the
    roof apart so a level can lift it off or keep it."""
    o, rf = [], []; ts = np.linspace(-1, 1, stations * 2 + 1); doors = doors if doors is not None else [(door[0], door[1])]; Z = ts * l / 2; WL = {'plank': (PLANKS, tint), 'daub': (DAUB, tone(1.05, 1.05, 1, .92)), 'turf': (GRASS, tone(.8)), 'stone': (STONE, tone(.9))}[walls]; th = {'plank': .09, 'daub': .16, 'turf': .7, 'stone': .5}[walls]; rl = {'thatch': (THATCH, tone(1.25, 1.1, 1, .8)), 'shake': (SHAKE, tone(.9, 1.05, 1, .92)), 'turf': (GRASS, tone(.95))}[roof]; rt = {'thatch': .28, 'shake': .08, 'turf': .3}[roof]
    ry = lambda t: ridge + l * sagk * t * t
    for s in (-1, 1):
        for a, b in zip(ts[:-1], ts[1:]):
            za, zb = a * l / 2, b * l / 2; cut = [d for d, sd in doors if sd == s and za - GAP.get(d, .55) - .01 < d < zb + GAP.get(d, .55) + .01]; segs = [(za, zb)]
            for d in cut: segs = [q for z0, z1 in segs for q in ((z0, min(z1, d - GAP.get(d, .55))), (max(z0, d + GAP.get(d, .55)), z1)) if q[1] - q[0] > .02]
            for z0, z1 in segs:
                x0, x1 = s * bow(l, w, z0 * 2 / l, k), s * bow(l, w, z1 * 2 / l, k); q = [(x0, z0), (x1, z1), (x1 + s * th, z1), (x0 + s * th, z0)]; o.append(prism([(x, z) for x, z in (q if s < 0 else q[::-1])], 0, wall, WL[0], WL[1], caps=2))
        for d, sd in doors:
            if sd != s: continue
            x = s * (bow(l, w, d * 2 / l, k) + th / 2); o += [box(th + .12, wall, .16, CARVE, tint, bev=.02, grain=1).at(x, wall / 2, d + e * (GAP.get(d, .55) + .05)) for e in (-1, 1)] + [box(th + .14, .16, 2 * GAP.get(d, .55) + .4, TIMBER, tint, bev=.02).at(x, wall + .02, d)]
        eave = [(s * (bow(l, w, t, k) + th + over), wall - .12 - over * .28, z) for t, z in zip(ts, Z)]
        E0 = [np.array(eave[i]) for i in range(len(ts))]; ends = [0, len(ts) - 1]
        secs = []
        for i, t in enumerate(ts):
            zz = Z[i] + (np.sign(t) * over * 1.1 if i in ends else 0); a = V(s * (bow(l, w, t, k) + th + over), wall - .10 - over * .30, zz); c = V(0, ry(t), zz); mid = (a + c) / 2 + V(s * .02, -.10, 0); nn = V(s * (c[1] - a[1]), abs(a[0]), 0); nn = nn / np.linalg.norm(nn) * rt; row = [a, mid, c, c + V(0, rt * 1.1, 0), mid + nn, a + nn]; secs.append(np.array(row if s < 0 else row[::-1]))
        m = loft(secs, rl[0], rl[1], sharp=38, uvs=1.); # run the straw and the shingles down the slope
        P = m.v; sl = np.hypot(np.abs(P[:, 0]) - .0, P[:, 1] - ridge); m = m.copy(uv=np.column_stack([P[:, 2] / TILE[rl[0]], -sl / TILE[rl[0]]])); under = m.n[:, 1] < -.2; m.l[under] = PLANKS; m.c[under] = DARK; rf.append(m)
    # the ridge: a cap, and the crossed boards at each gable
    rf.append(tube([(0, ry(t) + rt * 1.15, z + np.sign(t) * (over * 1.1 if abs(t) == 1 else 0)) for t, z in zip(ts, Z)], .15 if roof != 'shake' else .11, 7, rl[0] if roof == 'thatch' else TIMBER, rl[1] if roof == 'thatch' else tint))
    for e in (-1, 1):
        we = bow(l, w, 1, k); ze = e * l / 2; q = [(-we - th, 0), (we + th, 0), (we + th, wall - .05), (0, ry(1) - .05), (-we - th, wall - .05)]; gd = [d for d, sd in doors if sd == 2 * e]; hole = 1.0 if gd else 0
        if hole: # a door in the gable: build round it
            hh = min(2.2, wall + .5); parts = [[(-we - th, 0), (-hole, 0), (-hole, hh), (-we - th, wall - .05)], [(hole, 0), (we + th, 0), (we + th, wall - .05), (hole, hh)], [(-we - th, wall - .05), (-hole, hh), (hole, hh), (we + th, wall - .05), (0, ry(1) - .05)]]; o += [box(.2, hh, .26, CARVE, tint, bev=.02, grain=1).at(x * (hole + .06), hh / 2, ze) for x in (-1, 1)] + [box(2 * hole + .5, .22, .28, CARVE, tint, bev=.02, grain=0).at(0, hh + .06, ze)]
        else: parts = [q]
        for pp in parts: m = prism([(x, -y) for x, y in pp], -.05, .05, PLANKS if walls != 'daub' else DAUB, tint if walls != 'daub' else WL[1]).rot(rotX(math.pi / 2)); o.append(m.copy(uv=m.uv if walls == 'daub' else m.uv).at(0, 0, ze))
        if gable:
            for s in (-1, 1): a = V(s * (we + th + over), wall - .10 - over * .3, ze + e * over * 1.15); c = V(-s * .35, ry(1) + rt + .55, ze + e * over * 1.15); rf.append(beam(a, c, .24, .07, CARVE, tint, up=(0, 0, 1)))
    if inside and posts:
        for z in np.linspace(-l / 2 + 1.6, l / 2 - 1.6, max(2, round(l / 2.6))):
            t = z * 2 / l; x = bow(l, w, t, k) * .52; h = wall + (ry(t) - wall) * .46; o += [post(h, .11 + w * .008, tint, w > 6).at(s * x, 0, z) for s in (-1, 1)] + [beam((-x - .3, h, z), (x + .3, h, z), .16, .14, TIMBER, tint)]; rf += [beam((s * (bow(l, w, t, k) + .05), wall - .02, z), (0, ry(t) - .12, z), .12, .10, TIMBER, DARK, up=(0, 0, 1)) for s in (-1, 1)]
        for s in (-1, 1): rf.append(tube([(s * bow(l, w, t, k) * .52, wall + (ry(t) - wall) * .46 + .1, z) for t, z in zip(ts, Z)], .09, 6, TIMBER, DARK))
    return join(o), join(rf)
def housewalls(W, x, z, yaw, l, w, wall, doors, th=.12, k=.18, y=0., n=8, h=None):
    """The same house's walls as solid boxes."""
    c, s_ = math.cos(yaw), math.sin(yaw); pt = lambda a, b: (x + a * c + b * s_, z - a * s_ + b * c); ts = np.linspace(-1, 1, n + 1); h = h or wall
    for s in (-1, 1):
        for a, b in zip(ts[:-1], ts[1:]):
            segs = [(a * l / 2, b * l / 2)]
            for d, sd in doors:
                if sd == s: segs = [q for z0, z1 in segs for q in ((z0, min(z1, d - GAP.get(d, .55))), (max(z0, d + GAP.get(d, .55)), z1)) if q[1] - q[0] > .05]
            for z0, z1 in segs: xa, xb = s * (bow(l, w, z0 * 2 / l, k) + th / 2), s * (bow(l, w, z1 * 2 / l, k) + th / 2); mx, mz = (xa + xb) / 2, (z0 + z1) / 2; px, pz = pt(mx, mz); W.solid(px, pz, y, y + h, max(.12, th / 2 + .04), math.hypot(xb - xa, z1 - z0) / 2 + .02, yaw + math.atan2(xb - xa, z1 - z0), mat='wood', kind='wall')
    for e in (-1, 1):
        we = bow(l, w, 1, k) + th; gd = any(sd == 2 * e for _, sd in doors)
        for a, b in ([(-we, -1.0), (1.0, we)] if gd else [(-we, we)]): px, pz = pt((a + b) / 2, e * l / 2); W.solid(px, pz, y, y + h + .8, (b - a) / 2, .12, yaw, mat='wood', kind='wall')
