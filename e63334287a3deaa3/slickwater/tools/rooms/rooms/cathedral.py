"""St Patrick's Cathedral, after the real one (1879), a tenth smaller: in from Fifth Avenue under the organ, seven bays of clustered pillars with pointed arches, a gallery of small arches, blue windows
and ribbed vaults over them, the crossing, a bronze canopy over the altar, five tall windows in the round end. js/rooms/cathedral.js. x: + is left walking in (north), z: + is east (Madison Avenue).
Its origin is 42 m in (MID): a place is kept in 16 bits and reaches 64 m either way. Everything pointed comes from one curve: f(u), an equilateral arch from its top (u = 0) to its foot (u = 1); a vault's height at any place is f of whichever way is nearer to a ridge.
Lamps: group A the hanging lamps and the lights along the gallery, group B candles and what burns all night. Daylight comes by R.window."""
from kit import *; from stuff import *; from grand import *
from rooms.church import sheet, candle
from rooms.subway import fq
from PIL import ImageFilter
from shapely.geometry import Polygon
from shapely.ops import unary_union
PI = math.pi; MID = 42.0; A = 6.6; A2 = 7.8; AO = 14.2; B = 7.2; HB = B / 2; Z0 = .6; ZC0 = Z0 + 7 * B; ZC1 = ZC0 + 11.0; ZE = ZC1 + 2 * B; SP, RI_ = 19.5, 10.0; TOP = SP + RI_; ASP, ARI = 10.0, 5.6; TX_ = 18.6
ST, ST2, ST3 = '#d3c19c', '#c2ad84', '#a8946f'; WD, WM = '#5a3820', '#3f2614'; BZ, GO = '#8a6a34', '#eac065'; BAYS = [Z0 + (i + .5) * B for i in range(7)]; CH = [ZC1 + (i + .5) * B for i in range(2)]; WARM = '#ffe2b6'
def f(u): u = np.clip(np.abs(u), 0, 1); return np.sqrt(np.maximum(0, 4 - (1 + u) ** 2)) / math.sqrt(3)
def arch(hw, sp, ri, n=7, y0=None, g=0, xc=0):   # a pointed arch's outline from its left foot over the point to its right foot; g: grown by so much
    t = np.linspace(0, PI / 3, n + 1); u = 1 - (2 * np.cos(t) - 1); u = 1 - u; L = [(xc - (hw + g) * v, sp + (ri + g * 1.35) * float(f(v))) for v in u]; P = L + [(2 * xc - x, y) for x, y in L[-2::-1]]; return P if y0 is None else [(P[0][0], y0)] + P + [(P[-1][0], y0)]
def stone(R, x, y, z, w, h, d, t=ST, **k): R.box(x, y, z, w, h, d, 'plaster', t, bevel=k.pop('bevel', .02), **k)
def wood(R, x, y, z, w, h, d, t=WD, **k): R.box(x, y, z, w, h, d, 'walnut', t, bevel=k.pop('bevel', .008), **k)
def wallp(R, P, z, tint, cut=None):   # an outline (x, y) standing at z, facing +z
    with R.upright(z, back=True): return R.poly([(-x, y) for x, y in P], 0, 'plaster', tint, cut=cut)
def pg(P): return Polygon([(-x, y) for x, y in P])
def soffit(R, P, z0, z1, tint=ST2):   # the inside of an opening from z0 to z1 along the outline P: smooth
    P = np.asarray(P, float); T = np.gradient(P, axis=0); N = np.stack([T[:, 1], -T[:, 0], 0 * T[:, 0]], -1); N /= np.linalg.norm(N, axis=1, keepdims=True); c = P.mean(0); s = np.sign(((c - P) * N[:, :2]).sum(1)); N *= s[:, None]; q = lambda z: np.column_stack([P, np.full(len(P), z)]); sheet(R, [q(z0), q(z1)], np.stack([N, N]), 'plaster', tint)
def mould(R, P, z, r, tint=ST2, n=5): R.tube([(x, y, z) for x, y in P], r, 'plaster', tint, n=n, caps=False)
def pict(R, key, P, z, glow, tint=None, lamp=None):   # a picture that fills a pointed outline
    P = np.asarray(P, float); x0, y0 = P.min(0); x1, y1 = P.max(0); m = len(P) // 2; L, Q = P[:m + 1], P[::-1][:m + 1]; G = np.stack([L, Q], 1); G = np.concatenate([G, np.zeros((len(G), 2, 1)) + z], -1); g = R.grid(G, np.broadcast_to((0, 0, 1.), G.shape), np.stack([(G[..., 0] - x0) / (x1 - x0), (G[..., 1] - y0) / (y1 - y0)], -1), 'paper', None, print_=key, glow=glow, **({'lamp': lamp} if lamp else {}))
    if tint: g.tint = np.array(tint)
    return g
def web(R, xc, zc, a, b, sp, ri, nt=6, ns=8, tint=ST, skip=''):   # four webs of a vault over a bay of 2a by 2b
    for k, (ux, uz) in enumerate(((1, 0), (-1, 0), (0, 1), (0, -1))):
        if 'ewns'[k] in skip: continue
        t = np.linspace(0, 1, nt + 1)[:, None]; s = np.linspace(-1, 1, ns + 1)[None]; T_ = np.broadcast_to(t, (nt + 1, ns + 1)); S_ = t * s; X = (ux * T_ + (1 - abs(ux)) * S_) * a + xc; Z = (uz * T_ + (1 - abs(uz)) * S_) * b + zc; Y = sp + ri * f(S_); P = np.stack([X, Y, Z], -1)
        sl = -np.sign(S_) * (1 + np.abs(S_)) / np.sqrt(np.maximum(.02, 4 - (1 + np.abs(S_)) ** 2)) / math.sqrt(3) * ri; N = np.stack([np.zeros_like(Y) if ux else sl / a, -np.ones_like(Y), sl / b if ux else np.zeros_like(Y)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True); w = b if ux else a
        c = np.cross(P[-1, ns // 2 + 1] - P[-1, ns // 2 - 1], P[-1, ns // 2] - P[0, ns // 2]); uv = np.stack([S_ * w, T_ * (a if ux else b)], -1) / SURF['plaster'][0]
        if np.dot(c, (0, -1., 0)) < 0: P, N, uv = P[:, ::-1], N[:, ::-1], uv[:, ::-1]
        R.grid(P, N, uv, 'plaster', tint)
def ribs(R, xc, zc, a, b, sp, ri, r=.11, extra=True, n=6):   # along the groins, two more in every web, a boss where they meet
    y = lambda u, v: sp + ri * float(f(min(abs(u), abs(v)))); L = [((sx, sz), (0, 0)) for sx in (-1, 1) for sz in (-1, 1)] + ([((sx, sz), e) for sx in (-1, 1) for sz in (-1, 1) for e in ((sx * .52, 0), (0, sz * .52))] if extra else [])
    for (u0, v0), (u1, v1) in L: R.tube([(xc + a * (u0 + (u1 - u0) * t), y(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t) - r * .5, zc + b * (v0 + (v1 - v0) * t)) for t in np.linspace(0, 1, n + 1)], r if (u1, v1) == (0, 0) else r * .7, 'plaster', ST2, n=5, caps=False)
    if extra: R.tube([(xc - a, sp + ri - r * .4, zc), (xc + a, sp + ri - r * .4, zc)], r * .7, 'plaster', ST2, n=5, caps=False); R.tube([(xc, sp + ri - r * .4, zc - b), (xc, sp + ri - r * .4, zc + b)], r * .7, 'plaster', ST2, n=5, caps=False)
    R.lathe([(0, -.22), (.2, -.16), (.3, -.04), (.22, .06)], xc, sp + ri - .1, zc, 'brass', GO, 8)
# ------------------------------------------------------------------ pictures
BL = ['#1c3c96', '#2a56c0', '#14286c', '#3f7ad0', '#1f4aa8']; RD, YL, GR = ['#9c1c26', '#c23a34'], ['#e8b648', '#f4dc90'], ['#2a7a48', '#5a9a50']
def stained(w, h, n, seed, kind=0):   # n tall lights under a pointed head: small deep-coloured pieces, a chain of framed scenes in each, circles above. Ours
    r = np.random.default_rng(seed); s = 3; W_, H_ = w * s, h * s; im = Image.new('RGB', (W_, H_), '#07080c'); d = ImageDraw.Draw(im); q = 9; BAR = '#2a241c'; dim = lambda c, k: tuple(int(min(255, int(c[i:i + 2], 16) * k)) for i in (1, 3, 5)); JW = ['#7c1420', '#a8461c', '#c79428', '#1f6a4a', '#5a2a78', '#b8c4d8']
    def bits(x0, y0, x1, y1, cols, k0=.45, k1=1.15, q=q):
        for y in np.arange(y0, y1, q):
            for x in np.arange(x0, x1, q): c = cols[int(r.integers(len(cols)))]; e = r.integers(-2, 3, 8); d.polygon([(x + e[0], y + e[1]), (x + q - 2 + e[2], y + e[3]), (x + q - 2 + e[4], y + q - 2 + e[5]), (x + e[6], y + q - 2 + e[7])], fill=dim(c, k0 + (k1 - k0) * r.random()))
    bits(0, 0, W_, H_, BL * 4 + JW[:3]); b = W_ / n; top = H_ * (.30 if kind == 0 else .26)
    for i in range(n):
        x0, x1 = i * b + 6, (i + 1) * b - 6; cx = (x0 + x1) / 2; bits(x0, top, x0 + 12, H_, JW[:3] + BL[:2], q=8); bits(x1 - 12, top, x1, H_, JW[:3] + BL[:2], q=8); m = max(2, int((H_ - top) / (b * 1.25))); ph = (H_ - top) / m; g = b * .31
        for j in range(m):
            cy = top + (j + .5) * ph; hh = ph * .40; P = [(cx + g * math.cos(t) * (1 if (i + j) % 2 else abs(math.cos(t)) ** .3), cy + hh * math.sin(t)) for t in np.linspace(0, 2 * PI, 25)[:-1]]; d.polygon(P, fill=dim(BL[(i + 2 * j) % 5], .5)); 
            for k in range(5):   # a few people close together, seen from far away: robes, not faces
                x = cx + (k - 2) * g * .34 + r.integers(-3, 4); f_ = hh * (.75 + .35 * r.random()); c = JW[int(r.integers(6))]; y1 = cy + hh * .62; ww = g * .2; d.polygon([(x - ww, y1), (x - ww * .7, y1 - f_ * .8), (x, y1 - f_), (x + ww * .7, y1 - f_ * .8), (x + ww, y1)], fill=dim(c, .5 + .45 * r.random()), outline='#07080c'); d.line([(x, y1), (x + 2, y1 - f_ * .75)], fill=dim(c, 1.1), width=2); e = max(2, g * .085); d.ellipse([x - e, y1 - f_ - e * 2, x + e, y1 - f_], fill='#b08a66', outline='#07080c')
            d.line(P + [P[0]], fill=dim(JW[(i + j) % 3], .95), width=4); [d.ellipse([x - 4, cy + ph * .5 - 4, x + 4, cy + ph * .5 + 4], fill=dim(JW[2], 1.1)) for x in (cx - g * .8, cx + g * .8)]
        for y in np.arange(top, H_, ph / 2): d.line([(x0, y), (x1, y)], fill='#07080c', width=3)
        d.line([(x0 - 6, top + 6), (x0, top - b * .12), (x0 + b * .2, top - b * .5), (cx, top - b * .8), (x1 - b * .2, top - b * .5), (x1, top - b * .12), (x1 + 6, top + 6)], fill=BAR, width=11, joint='curve')
    for i in range(1, n): d.rectangle([i * b - 7, top - 6, i * b + 7, H_], fill=BAR)
    def ring(cx, cy, q_):
        d.ellipse([cx - q_, cy - q_, cx + q_, cy + q_], outline=BAR, width=10)
        for k, t in enumerate(np.arange(6) * PI / 3): x, y = cx + q_ * .52 * math.cos(t), cy + q_ * .52 * math.sin(t); d.ellipse([x - q_ * .27, y - q_ * .27, x + q_ * .27, y + q_ * .27], outline=BAR, width=7); d.ellipse([x - q_ * .1, y - q_ * .1, x + q_ * .1, y + q_ * .1], fill=dim(JW[k % 3], 1))
        d.ellipse([cx - q_ * .2, cy - q_ * .2, cx + q_ * .2, cy + q_ * .2], fill=dim(JW[2], 1), outline=BAR, width=5)
    ring(W_ / 2, top * .47, min(W_ * .2, top * .32)); [ring(W_ / 2 + s_ * W_ * .29, top * .86 - b * .5, min(W_, top) * .11) for s_ in (-1, 1)] if n > 2 else None
    return im.resize((w, h), Image.LANCZOS)
def rose(n=300):
    s = n; im = Image.new('RGB', (2 * s, 2 * s), '#2a241c'); d = ImageDraw.Draw(im); r = np.random.default_rng(12); C = s
    for k in range(3000): a, q = r.random() * 2 * PI, s * .97 * math.sqrt(r.random()); c = BL[int(r.integers(5))] if r.random() < .84 else ('#7c1420', '#a8461c', '#c79428', '#5a2a78')[int(r.integers(4))]; x, y = C + q * math.cos(a), C + q * math.sin(a); d.regular_polygon((x, y, 11), 4, int(r.integers(90)), fill=c)
    for i in range(16):
        a = i * PI / 8; d.line([(C + s * .2 * math.cos(a), C + s * .2 * math.sin(a)), (C + s * .66 * math.cos(a), C + s * .66 * math.sin(a))], fill='#2a241c', width=13); a += PI / 16; x, y = C + s * .8 * math.cos(a), C + s * .8 * math.sin(a); d.ellipse([x - s * .145, y - s * .145, x + s * .145, y + s * .145], outline='#2a241c', width=12, fill=BL[i % 3]); [d.ellipse([x + s * .062 * math.cos(b) - s * .045, y + s * .062 * math.sin(b) - s * .045, x + s * .062 * math.cos(b) + s * .045, y + s * .062 * math.sin(b) + s * .045], fill=('#7c1420', '#c79428', '#1f6a4a', '#5a2a78')[i % 4]) for b in np.arange(4) * PI / 2]; x, y = C + s * .5 * math.cos(a), C + s * .5 * math.sin(a); d.ellipse([x - s * .05, y - s * .05, x + s * .05, y + s * .05], fill='#c79428')
    d.ellipse([C - s * .22, C - s * .22, C + s * .22, C + s * .22], fill='#2a241c'); d.ellipse([C - s * .18, C - s * .18, C + s * .18, C + s * .18], fill=BL[1]); [d.ellipse([C + s * .09 * math.cos(b) - s * .06, C + s * .09 * math.sin(b) - s * .06, C + s * .09 * math.cos(b) + s * .06, C + s * .09 * math.sin(b) + s * .06], fill=RD[i % 2]) for i, b in enumerate(np.arange(6) * PI / 3)]; [d.ellipse([C - q, C - q, C + q, C + q], outline='#2a241c', width=12) for q in (s * .97, s * .655)]; return im.resize((n, n), Image.LANCZOS)
def leaves():   # what is carved round a pillar's head
    im = Image.new('RGB', (384, 128), '#8c7a58'); d = ImageDraw.Draw(im); r = np.random.default_rng(3)
    for row, y, q in ((0, 40, 30), (1, 96, 34)):
        for i in range(13):
            x = i * 32 + row * 16 - 8; [d.ellipse([x + dx * q - q * .32, y + dy * q - q * .32, x + dx * q + q * .32, y + dy * q + q * .32], fill=tuple(int(v * g) for v in (222, 206, 172)), outline='#6d5c3e') for (dx, dy), g in zip(((-.42, .1), (.42, .1), (-.24, -.36), (.24, -.36), (0, -.1), (0, .4)), (.82, .9, .9, 1.0, 1.05, .8))]; d.line([(x, y - q * .5), (x, y + q * .7)], fill='#7d6b4a', width=2)
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(1))).astype(float); return Image.fromarray(a.clip(0, 255).astype(np.uint8))
def tracery():   # a screen of small wooden arches, seen dark against the light behind it
    im = Image.new('RGB', (256, 256), '#1c110a'); d = ImageDraw.Draw(im)
    for i in range(4): x = i * 64; d.rectangle([x + 8, 92, x + 56, 250], fill='#3a2514'); d.polygon([(x + 8, 94), (x + 12, 66), (x + 32, 42), (x + 52, 66), (x + 56, 94)], fill='#3a2514'); [d.line([(x + 8 + k * 12, 100), (x + 8 + k * 12, 250)], fill='#6a4526', width=3) for k in range(5)]; d.ellipse([x + 22, 60, x + 42, 80], outline='#7c5430', width=4); d.line([(x + 1, 0), (x + 1, 256)], fill='#7c5430', width=6); d.polygon([(x + 0, 40), (x + 32, 4), (x + 64, 40), (x + 58, 40), (x + 32, 12), (x + 6, 40)], fill='#7c5430')
    [d.line([(0, y), (256, y)], fill='#7c5430', width=6) for y in (3, 252)]; return im
def floortile():
    im = Image.new('RGB', (240, 240), '#d9ccb0'); d = ImageDraw.Draw(im); d.rectangle([0, 0, 239, 239], outline='#7a4a3a', width=10); d.polygon([(120, 22), (218, 120), (120, 218), (22, 120)], fill='#54695a'); d.polygon([(120, 44), (196, 120), (120, 196), (44, 120)], fill='#e2d8c0'); d.regular_polygon((120, 120, 44), 8, 22, fill='#7a4a3a'); d.regular_polygon((120, 120, 28), 4, 0, fill='#d9ccb0'); return im
# ------------------------------------------------------------------ pieces
def pillar(R, x, z, h=10.0, k=1.0):   # a core and eight round shafts, a moulded foot, leaves at the head
    q8 = (PI / 8, 2 * PI + PI / 8); L = lambda pr, t=ST2, n=16, **o: R.lathe(pr, x, 0, z, 'plaster', t, n, **o); L([(1.18 * k, 0), (1.18 * k, .46), (1.12 * k, .52)], n=8, arc=q8); L([(1.12 * k, .52), (.9 * k, .521)], n=8, arc=q8); L([(.98 * k, .52), (1.04 * k, .6), (.98 * k, .7), (.92 * k, .76), (.96 * k, .84), (.88 * k, .92)]); L([(.68 * k, .9), (.68 * k, h - 1.02)], ST3, 12)
    for i in range(8): a = i * PI / 4; r = (.215 if i % 2 == 0 else .15) * k; R.tube([(x + .69 * k * math.sin(a), y, z + .69 * k * math.cos(a)) for y in (.86, 3.8, 6.6, h - 1.0)], r, 'plaster', ST, n=8, caps=False)
    L([(.9 * k, h - 1.12), (.97 * k, h - 1.06), (.9 * k, h - .98)])
    for o in (0, PI): aa = np.linspace(o, o + PI, 11); q = lambda rr, y: np.stack([x + rr * k * np.sin(aa), np.full(11, y), z + rr * k * np.cos(aa)], -1); nn = np.stack([np.sin(aa), 0 * aa - .3, np.cos(aa)], -1); R.grid([q(.88, h - 1.0), q(.98, h - .5), q(1.2, h - .16)], np.stack([nn] * 3), np.stack(np.meshgrid(np.linspace(0, 1, 11), [0, .55, 1]), -1), 'paper', None, print_='cap')
    L([(1.2 * k, h - .16), (1.3 * k, h - .12), (1.3 * k, h), (0, h)], n=8, arc=q8); R.solid(x, 0, z, 1.75 * k, h, 1.75 * k, 0, 'stone')
def screen(R, a, b, c, d, n, v=1.0):   # the wooden screen's picture n times side by side
    a, b, c, d = [np.asarray(q, float) for q in (a, b, c, d)]
    for i in range(n): t, u = i / n, (i + 1) / n; R.quad(a + (b - a) * t, a + (b - a) * u, d + (c - d) * u, d + (c - d) * t, 'paper', None, uv=np.array([[[0, 1 - v], [1, 1 - v]], [[0, 1], [1, 1]]], float), print_='tra')
def saint(R, x, y, z, yaw, h=1.7, c='#e2d8c4', gold=False):   # somebody in a long robe under a small canopy
    with R.frame(x, y, z, yaw):
        k = h / 1.7; a = np.linspace(0, 2 * PI, 13); fold = 1 + .10 * np.cos(6 * a); L = [(.25, 0), (.22, .5), (.19, .9), (.235, 1.2), (.21, 1.36), (.08, 1.44)]; P = np.array([[(q * k * fold[i] * math.sin(t), yy * k, q * k * .72 * fold[i] * math.cos(t)) for i, t in enumerate(a)] for q, yy in L]); N = np.array([[(math.sin(t), .1, math.cos(t)) for t in a]] * 6); surf = 'brass' if gold else 'plaster'; R.grid(P, N, np.stack(np.meshgrid(a, [q[1] for q in L]), -1), surf, c); R.lathe([(.05, 1.42), (.095, 1.5), (.105, 1.58), (.08, 1.68), (0, 1.73)], 0, 0, .01, surf, c, 8) if k == 1 else R.lathe([(.05 * k, 1.42 * k), (.1 * k, 1.52 * k), (.1 * k, 1.62 * k), (0, 1.73 * k)], 0, 0, .01, surf, c, 8); R.box(0, .92 * k, .17 * k, .26 * k, .1 * k, .08 * k, surf, c, bevel=.02)
        R.lathe([(0, -.5), (.12, -.36), (.3, -.08), (.32, 0), (0, 0)], 0, 0, 0, 'plaster', ST2, 8); R.lathe([(0, 1.96 * k), (.33, 1.98 * k), (.38, 2.04 * k), (.38, 2.26 * k), (.3, 2.32 * k), (.15, 2.38 * k), (.09, 2.85 * k), (.13, 2.9 * k), (0, 3.15 * k)], 0, 0, 0, 'plaster', ST2, 6)
def hanging(R, x, y, z, top, s=1.0):   # a bronze ring of bulbs
    R.tube([(x, y + .5 * s, z), (x, top, z)], .014, 'brass', '#5f4a26', n=4, caps=False); R.lathe([(.44 * s, 0), (.48 * s, .05), (.48 * s, .13), (.4 * s, .2), (.12 * s, .34), (.05 * s, .5)], x, y, z, 'brass', BZ, 12); R.lathe([(0, -.06), (.44 * s, 0)][::-1], x, y, z, 'brass', '#5f4a26', 12)
    [R.lathe([(0, -.13), (.06, -.08), (.075, -.02), (.05, .04)], x + q * math.cos(t), y - .02, z + q * math.sin(t), 'paint', '#ffeccc', 6, glow=6, lamp='A') for q, m in ((.36 * s, 8), (.14 * s, 3)) for t in np.arange(m) * 2 * PI / m]; R.spot((x, y - .35, z), (0, -1, 0), 8.5, WARM, 86, .8, .12); R.spot((x, y + .75, z), (0, 1, 0), 5, WARM, 80, .8, .12)
def pew(R, x, z, w):
    R.box(x, .42, z, w, .04, .4, 'oak', '#76532f', bevel=0, skip='ew'); R.box(x, .46, z - .2, w, .48, .035, 'oak', '#76532f', bevel=0, skip='ewb', tilt=-.1); R.box(x, .92, z - .235, w, .05, .08, 'oak', '#5e3a1e', bevel=.012, skip='ew'); R.box(x, .1, z - .05, w, .32, .02, 'oak', '#4a2c16', bevel=0, skip='ewtb'); R.box(x, .1, z + .32, w - .2, .05, .14, 'velvet', '#6a1f24', bevel=0, skip='ewb')
    [R.box(x + s * w / 2, 0, z - .02, .06, .92, .52, 'oak', '#5e3a1e', bevel=.012, skip='b') for s in (-1, 1)]; R.solid(x, 0, z - .08, w + .05, .94, .56, 0, 'wood', cover=True)
def rack(R, x, z, yaw, seed):   # candles in red glasses, five steps of them
    with R.frame(x, 0, z, yaw):
        r = np.random.default_rng(seed); R.box(0, 0, 0, 1.7, .62, .8, 'oak', WD, bevel=.012, skip='b'); R.solid(0, 0, 0, 1.75, 1.0, .85, 0, 'wood', cover=True); im = sign(300, 60, '#efe6cf', [('A CANDLE · TWO DOLLARS', 'PlayfairDisplay', '#2a190d', .5, .42)], '#a8813c'); wallpic(R, im, 0, .36, .402, .8, .16, 0, size=(160, 32), key='cd')
        for j in range(5):
            y = .62 + j * .07; zz = .3 - j * .15; R.box(0, y, zz, 1.66, .07, .15, 'brass', '#6a5228', bevel=0, skip='bn')
            for i in range(13): lit = r.random() < .72; R.lathe([(.03, 0), (.043, .075)], -.77 + i * .128, y + .07, zz, 'paint', '#d8301c' if lit else '#4a1412', 5, glow=3.2 if lit else 0, lamp='B' if lit else None); R.lathe([(.036, 0), (0, .02)] if lit else [(.036, 0), (0, .001)], -.77 + i * .128, y + .125, zz, 'paint', '#ffc46a' if lit else '#2a1010', 5, glow=9 if lit else 0, lamp='B' if lit else None)
        R.spot((0, 1.5, .1), (0, -1, 0), .9, '#ff9a5a', 80, .8, .2, 'B')
def shrine(R, k):   # carved marble behind a side altar: three niches under steep gables, somebody in each, needles between them
    M = '#e6dcc6'; R.box(0, 1.1, .1, 3.1, 1.5, .2, 'marble', '#d6c8aa', bevel=.02, skip='nb'); R.box(0, 2.6, .12, 3.2, .1, .28, 'marble', M, bevel=.02, skip='n')
    for q, w, h in ((0, .52, 1.75), (-1.02, .4, 1.3), (1.02, .4, 1.3)):
        y = 2.7; P = arch(w, y + h * .55, h * .4, 4, y0=y, xc=q); pict(R, 'niche', P, .06, 0); R.tube([(a, b, .16) for a, b in P], .055, 'marble', M, n=5, caps=False); t = y + h * 1.42; R.tube([(q - w - .08, y + h * .72, .16), (q, t, .16), (q + w + .08, y + h * .72, .16)], .06, 'marble', M, n=4, caps=False); R.lathe([(.03, 0), (.09, .1), (.03, .2), (0, .42)], q, t - .02, .16, 'marble', M, 5); figure(R, q, y, .2, h * .74, ('#efe7d6', '#e2d6bc')[k % 2] if q or k % 2 else GO, not q and not k % 2)
        [R.box(q + e * w * .55, y + h * .98, .14, .05, .05, .05, 'marble', M, bevel=.01) for e in (-1, 1)]
    for x, h in ((-1.5, 2.0), (-.56, 2.7), (.56, 2.7), (1.5, 2.0)): R.box(x, 2.7, .14, .13, h * .62, .18, 'marble', M, bevel=.015, skip='nb'); R.lathe([(.12, 0), (.12, .06), (.07, .1), (.02, h * .5), (.05, h * .53), (0, h * .62)], x, 2.7 + h * .62, .15, 'marble', M, 4)
def figure(R, x, y, z, h, c, gold=False):
    k = h / 1.7; a = np.linspace(-PI / 2, PI / 2, 9); fold = 1 + .12 * np.cos(6 * a); L = [(.25, 0), (.21, .6), (.18, .95), (.235, 1.2), (.2, 1.36), (.07, 1.44)]; surf = 'brass' if gold else 'marble'; R.grid([[(x + q * k * fold[i] * math.sin(t), y + yy * k, z + q * k * .8 * fold[i] * math.cos(t)) for i, t in enumerate(a)] for q, yy in L], [[(math.sin(t), .1, math.cos(t)) for t in a]] * 6, np.stack(np.meshgrid(a, [q[1] for q in L]), -1), surf, c); R.lathe([(.05 * k, 1.42 * k), (.1 * k, 1.52 * k), (.1 * k, 1.63 * k), (0, 1.74 * k)], x, y, z, surf, c, 7)
def altar(R, x, z, yaw, k):   # a side altar: a step, a table, carved marble behind it
    with R.frame(x, 0, z, yaw): stone(R, 0, 0, .75, 3.6, .16, 1.5, ST2, skip='nb'); R.box(0, .16, .5, 2.4, .95, .7, 'marble', '#e2d9c6', bevel=.02, skip='nb'); R.box(0, 1.11, .52, 2.6, .08, .82, 'marble', '#efe8d8', bevel=.015, skip='n'); [R.box(q * .8, .3, .86, .66, .62, .03, 'marble', '#b9a47c', bevel=.02, skip='n') for q in (-1, 0, 1)]; shrine(R, k); [candle(R, q, 1.19, .42, .34) for q in (-1.0, -.72, .72, 1.0)]; R.solid(0, 0, .6, 3.4, 1.3, 1.3, 0, 'stone'); R.spot((0, 3.8, 1.9), (0, -.6, -1), 3.2, WARM, 34, .5, .06)
# ------------------------------------------------------------------ the building
def navewall(R, s, zc, choir=False):   # one bay of the wall over the pillars
    with R.frame(s * A, 0, zc, -s * PI / 2):
        lo = arch(2.62, ASP, 4.55, y0=0); cl = arch(2.05, 23.6, 3.6, y0=20.3); tri = [arch(.55, 17.75, .75, 4, y0=16.35, xc=x) for x in (-2.25, -.75, .75, 2.25)]; wallp(R, arch(HB, SP, RI_, 8, y0=0), 0, ST, unary_union([pg(P) for P in [lo, cl] + tri]))
        soffit(R, arch(2.62, ASP, 4.55), 0, -1.2); mould(R, arch(2.62, ASP, 4.55, g=.02), .02, .12); mould(R, arch(2.62, ASP, 4.55, g=.34), .03, .13); mould(R, arch(2.62, ASP, 4.55, g=.62), .0, .1, ST3)
        for P in tri: soffit(R, P[1:-1], 0, -.5, ST2); [fq(R, (x, P[0][1], 0), (x, P[1][1], 0), (x, P[1][1], -.5), (x, P[0][1], -.5), (P[len(P) // 2][0], 17, -.2), 'plaster', ST2) for x in (P[0][0], P[-1][0])]; mould(R, P[1:-1], .02, .06, ST2, 4)
        R.quad((-3.0, 16.35, -.5), (3.0, 16.35, -.5), (3.0, 18.6, -.5), (-3.0, 18.6, -.5), 'plaster', '#3a3024'); [R.lathe([(.11, 0), (.07, .1), (.07, 1.2), (.12, 1.4)], x, 16.35, .02, 'plaster', ST2, 6) for x in (-3.0, -1.5, 0, 1.5, 3.0)]; [stone(R, 0, y, .06, B, .2, .16, ST2, skip='new') for y in (16.0, 19.35)]
        soffit(R, cl[1:-1], 0, -.55, ST2); [fq(R, (q * 2.05, 20.3, 0), (q * 2.05, 23.6, 0), (q * 2.05, 23.6, -.55), (q * 2.05, 20.3, -.55), (0, 22, -.2), 'plaster', ST2) for q in (-1, 1)]; fq(R, (-2.05, 20.3, 0), (2.05, 20.3, 0), (2.05, 20.3, -.55), (-2.05, 20.3, -.55), (0, 23, -.2), 'plaster', ST2); mould(R, arch(2.05, 23.6, 3.6, g=.16), .02, .1); glassy(R, cl, -.5, 'cl', 20.3, .55)
        for q in (-1, 1): R.tube([(q * HB, ASP - .1, .12), (q * HB, SP - .3, .12)], .2, 'plaster', ST, n=6, caps=False); R.lathe([(.2, -.5), (.26, -.3), (.42, 0), (0, 0)], q * HB, SP, .1, 'plaster', ST2, 8)
        if choir: R.quad((-HB, 0, -1.18), (HB, 0, -1.18), (HB, 14.8, -1.18), (-HB, 14.8, -1.18), 'plaster', ST3)
        else:
            with R.frame(0, 0, -(A2 - A), PI): wallp(R, arch(HB, ASP, ARI, 7), 0, ST, pg(arch(2.62, ASP, 4.55, y0=8))); mould(R, arch(2.62, ASP, 4.55, g=.2), .02, .12)
def glassy(R, P, z, key, y0, sky):   # stained glass in a pointed opening: dark by night, lit by day; its daylight comes into the room
    x0, x1 = P[0][0], P[-1][0]; y1 = max(y for _, y in P); pict(R, key, P, z - .02, 0, (.10, .11, .15)); R.G2.append((R.M[-1].copy(), lambda: pict(R, key, P, z, 1.25))); R.window((x0 + .1, y0, z + .03), (x1 - .1, y0, z + .03), (x1 - .1, y1 - (y1 - y0) * .16, z + .03), (x0 + .1, y1 - (y1 - y0) * .16, z + .03), (3, 4), sky)
def outer(R, s, zc, i):   # the aisle's outside wall: a tall window over an altar, candles or a wooden box
    with R.frame(s * AO, 0, zc, -s * PI / 2):
        P = arch(1.55, 10.2, 2.9, y0=5.4); wallp(R, arch(HB, ASP, ARI, 7, y0=0), 0, ST, pg(P)); soffit(R, P[1:-1], 0, -.5); [fq(R, (q * 1.55, 5.4, 0), (q * 1.55, 10.2, 0), (q * 1.55, 10.2, -.5), (q * 1.55, 5.4, -.5), (0, 8, -.2), 'plaster', ST2) for q in (-1, 1)]; fq(R, (-1.55, 5.4, 0), (1.55, 5.4, 0), (1.55, 5.4, -.5), (-1.55, 5.4, -.5), (0, 8, -.2), 'plaster', ST2); mould(R, arch(1.55, 10.2, 2.9, g=.2), .02, .12); [R.tube([(q * 1.78, 5.2, .02), (q * 1.78, 10.2, .02)], .12, 'plaster', ST2, n=5, caps=False) for q in (-1, 1)]; glassy(R, P, -.44, f'sg{i % 4}', 5.4, .75); stone(R, 0, 5.02, .1, B, .22, .22, ST2, skip='new'); stone(R, 0, 0, .06, B, .5, .14, ST3, skip='newb'); courses(R, (HB, 0), (-HB, 0), .6, 5.0, .62, '#a89878', .004)
        for q in (-1, 1): R.tube([(q * HB, .5, .1), (q * HB, ASP - .3, .1)], .24, 'plaster', ST, n=8, caps=False); R.lathe([(.24, -.6), (.3, -.35), (.48, 0), (0, 0)], q * HB, ASP, .05, 'plaster', ST2, 8)
    R.solid(s * (AO + .15), 0, zc, .3, 15, B, 0, 'stone')
def west(R):   # the avenue's end: the doors under the organ loft, pipes, the rose over them
    wallp(R, arch(A, SP, RI_, 12, y0=0), .02, ST, pg([(4.0 * math.cos(t), 22.6 + 4.0 * math.sin(t)) for t in np.linspace(0, 2 * PI, 33)[:-1]])); a = np.linspace(0, 2 * PI, 33); P = [(4.0 * math.cos(t), 22.6 + 4.0 * math.sin(t)) for t in a]; soffit(R, P, .02, -.5); mould(R, [(4.15 * math.cos(t), 22.6 + 4.15 * math.sin(t)) for t in a], .06, .16)
    def disc(z, g, tint=None):
        Q = np.array(P); G = np.stack([np.zeros((33, 2)) + (0, 22.6), Q]); G = np.concatenate([G, np.zeros((2, 33, 1)) + z], -1)[::-1]; o = R.grid(G, np.broadcast_to((0, 0, 1.), G.shape), np.stack([G[..., 0] / 8 + .5, (G[..., 1] - 22.6) / 8 + .5], -1), 'paper', None, print_='rose', glow=g)
        if tint: o.tint = np.array(tint)
    disc(-.42, 0, (.10, .11, .15)); R.G2.append((R.M[-1].copy(), lambda: disc(-.4, 1.3))); R.window((-3.2, 19.4, -.34), (3.2, 19.4, -.34), (3.2, 25.8, -.34), (-3.2, 25.8, -.34), (4, 4), .5)
    for s in (-1, 1): R.quad(*[(x, y, .02) for x, y in ((min(s * A, s * AO), 0), (max(s * A, s * AO), 0), (max(s * A, s * AO), 16), (min(s * A, s * AO), 16))], 'plaster', ST); R.solid(0, 0, -.2, 2 * AO, 16, .4, 0, 'stone') if s > 0 else None; stone(R, s * 10.6, 0, .12, 3.5, 4.3, .22, ST2, skip='nb'); [R.box(s * 10.6 + q * .72, .02, .26, 1.4, 3.6, .1, 'brass', '#7a6034', bevel=.02, skip='nb') for q in (-1, 1)]; [R.box(s * 10.6 + q * .72, y, .33, 1.1, 1.4, .05, 'brass', '#98783e', bevel=.02, skip='n') for q in (-1, 1) for y in (.35, 1.95)]; saint(R, s * 10.6, 5.9, .45, 0, 2.2)
    Y, D = 8.2, 4.6; wood(R, 0, Y, D / 2 + .05, 2 * A - .3, .3, D, WM, skip='n'); [wood(R, x, Y - .32, D / 2 + .05, .24, .32, D, WM, skip='nt') for x in np.linspace(-6, 6, 7)]; wood(R, 0, Y - .5, D - .1, 2 * A - .3, .55, .3, WD, skip='ew'); screen(R, (-A + .3, Y + .32, D + .06), (A - .3, Y + .32, D + .06), (A - .3, Y + 1.5, D + .06), (-A + .3, Y + 1.5, D + .06), 6, .5); wood(R, 0, Y + 1.5, D, 2 * A - .3, .12, .3, WD, skip='ew'); wood(R, 0, Y + .3, D, 2 * A - .4, 1.2, .1, WM, skip='tb')
    for s in (-1, 1): [wood(R, s * x, 0, D - .1, .34, Y - .4, .34, WD, skip='b', bevel=.03) for x in (5.9, 2.35)]; [R.solid(s * x, 0, D - .1, .4, Y, .4, 0, 'wood') for x in (5.9, 2.35)]; [R.tube([(s * 2.35, Y - 2.0, D - .1), (s * (2.35 - e * .75), Y - .9, D - .1), (s * (2.35 - e * 1.7), Y - .45, D - .1)], .09, 'walnut', WD, n=5) for e in (-1, 1)]
    # the organ: a case like a small city, its pipes
    wood(R, 0, Y + .3, 1.7, 10.4, 2.6, 1.6, WM, skip='nb')
    for x, w, h, n in ((0, 2.6, 6.0, 9), (-2.35, 1.7, 7.6, 5), (2.35, 1.7, 7.6, 5), (-4.2, 1.7, 9.4, 5), (4.2, 1.7, 9.4, 5)):
        y0 = Y + 2.9; wood(R, x, y0, 1.5, w + .1, h + .5, .9, WM, skip='nb'); wood(R, x, y0 + h + .4, 1.6, w + .5, .28, 1.4, WD, bevel=.03); [wood(R, x + q * (w / 2 + .1), y0, 2.0, .16, h + .5, .3, WD, skip='b') for q in (-1, 1)]; [R.lathe([(.02, 0), (.42 * w / n, .5), (.42 * w / n, h * (.98 - .22 * (1 - abs(i - (n - 1) / 2) / (n / 2)) * (1 if n > 5 else -.8)) - .3)], x - w / 2 + (i + .5) * w / n, y0 + .05, 2.12, 'steel', '#c9c4b6', 8) for i in range(n)]; [R.lathe([(.2, 0), (.24, .1), (.1, .3), (.16, .5), (0, 1.5)], x + q * (w / 2 + .1), y0 + h + .68, 1.8, 'walnut', WD, 6) for q in (-1, 1)]; R.tube([(x - w / 2, y0 + h + .68, 2.1), (x, y0 + h + 1.6, 2.1), (x + w / 2, y0 + h + .68, 2.1)], .09, 'walnut', WD, n=5)
    # bronze doors
    stone(R, 0, 0, .12, 5.2, 6.2, .22, ST2, skip='nb'); [R.box(q * 1.02, .02, .26, 2.0, 5.2, .1, 'brass', '#7a6034', bevel=.02, skip='nb') for q in (-1, 1)]; [R.box(q * 1.02 + e * .47, y, .33, .8, 1.35, .05, 'brass', '#98783e', bevel=.02, skip='n') for q in (-1, 1) for e in (-1, 1) for y in (.3, 1.85, 3.4)]; [R.box(q * .14, 1.05, .36, .04, .5, .06, 'brass', GILT, bevel=.01) for q in (-1, 1)]; im = sign(520, 64, '#cdbd9c', [('FIFTH AVENUE', 'PlayfairDisplay', '#5a4220', .5, .62)]); wallpic(R, im, 0, 5.72, .235, 2.4, .3, 0, size=(260, 32), key='out')
    [R.spot((x, Y - .6, 2.4), (0, -1, 0), 4.5, WARM, 75, .7, .1) for x in (-3.4, 0, 3.4)]; [R.spot((x, Y + 1.8, D - .3), (0, .55, -1), 7, WARM, 62, .7, .1) for x in (-3.6, 0, 3.6)]
def transept(R, s):
    zc = (ZC0 + ZC1) / 2; hb = 5.5; xm = (A + TX_) / 2; a = (TX_ - A) / 2; web(R, s * xm, zc, a, hb, SP, RI_); ribs(R, s * xm, zc, a, hb, SP, RI_)
    with R.frame(s * TX_, 0, zc, -s * PI / 2):
        P = arch(3.3, 19.4, 5.6, y0=9.4); wallp(R, arch(hb, SP, RI_, 10, y0=0), 0, ST, pg(P)); soffit(R, P[1:-1], 0, -.6); [fq(R, (q * 3.3, 9.4, 0), (q * 3.3, 19.4, 0), (q * 3.3, 19.4, -.6), (q * 3.3, 9.4, -.6), (0, 14, -.2), 'plaster', ST2) for q in (-1, 1)]; fq(R, (-3.3, 9.4, 0), (3.3, 9.4, 0), (3.3, 9.4, -.6), (-3.3, 9.4, -.6), (0, 14, -.2), 'plaster', ST2); mould(R, arch(3.3, 19.4, 5.6, g=.25), .03, .16); glassy(R, P, -.52, 'tr', 9.4, .8); stone(R, 0, 8.8, .12, 2 * hb, .3, .3, ST2, skip='new'); R.solid(0, 0, -.15, 2 * hb, 20, .3, 0, 'stone'); courses(R, (hb, 0), (-hb, 0), .6, 8.8, .7, '#a89878', .004); altar(R, 0, .02, 0, 1 + s); [mould(R, arch(.8, 6.7, 1.3, 5, y0=5.2, xc=x), .03, .09) for x in np.arange(-4.5, 5, 1.8)]; stone(R, 0, 5.0, .08, 2 * hb, .2, .2, ST2, skip='new')
    for z, q in ((ZC0, 1), (ZC1, -1)):   # its two side walls; the aisle opens into it through the first
        with R.frame(s * xm, 0, z, 0 if q > 0 else PI): cut = pg(arch(2.9, ASP, 4.5, y0=0, xc=(s * (11.0 - xm)) * (1 if q > 0 else -1))) if q > 0 else None; wallp(R, arch(a, SP, RI_, 9, y0=0), 0, ST, cut); stone(R, 0, 16.0, .06, 2 * a, .2, .16, ST2, skip='new'); stone(R, 0, 19.35, .06, 2 * a, .2, .16, ST2, skip='new'); (mould(R, arch(2.9, ASP, 4.5, g=.2, xc=s * (11.0 - xm)), .03, .14) if q > 0 else (saint(R, 0, 3.0, .4, 0, 2.4), courses(R, (a, 0), (-a, 0), .6, 15.8, .7, '#a0906c', .004))); R.solid(-s * 0 + (s * 5.0 if q > 0 else 0) if q > 0 else 0, 0, -.15, 2.4 if q > 0 else 2 * a, 16, .3, 0, 'stone')
def apse(R):
    n = 5; V_ = [(A * math.cos(i * PI / n), ZE + A * math.sin(i * PI / n)) for i in range(n + 1)]; C = np.array([0, TOP, ZE])
    for i in range(n):
        (x0, z0), (x1, z1) = V_[i], V_[i + 1]; mx, mz = (x0 + x1) / 2, (z0 + z1) / 2; w = math.hypot(x1 - x0, z1 - z0); yaw = math.atan2(-mx, ZE - mz)
        with R.frame(mx, 0, mz, yaw):
            P = arch(1.25, 24.2, 2.6, y0=12.6); wallp(R, arch(w / 2, SP + 1.5, RI_ - 1.5, 6, y0=0), 0, ST, pg(P)); soffit(R, P[1:-1], 0, -.4); [fq(R, (q * 1.25, 12.6, 0), (q * 1.25, 24.2, 0), (q * 1.25, 24.2, -.4), (q * 1.25, 12.6, -.4), (0, 18, -.2), 'plaster', ST2) for q in (-1, 1)]; mould(R, arch(1.25, 24.2, 2.6, g=.18), .02, .1); glassy(R, P, -.34, 'ap', 12.6, .9); stone(R, 0, 11.9, .1, w, .24, .24, ST2, skip='new'); Q = arch(1.3, 8.2, 2.3, y0=1.0); mould(R, Q, .03, .12); pict(R, 'tra2', Q, .02, 0)
        t = np.linspace(0, 1, 7)[:, None]; s = np.linspace(-1, 1, 7)[None]; ex, ez = (x1 - x0) / 2, (z1 - z0) / 2; X = t * (mx + s * ex); Z = ZE + t * (mz - ZE + s * ez); Y = SP + 1.5 + (RI_ - 1.5) * f(t * np.abs(s)); G = np.stack([X, Y, Z], -1); N = np.broadcast_to((-(mx) * .25 / A, -1., -(mz - ZE) * .25 / A), G.shape); uv = np.stack([np.broadcast_to(s * w / 2 * t, X.shape), np.broadcast_to(t * A, X.shape)], -1) / SURF['plaster'][0]
        if np.dot(np.cross(G[-1, 4] - G[-1, 2], G[-1, 3] - G[0, 3]), (0, -1, 0)) < 0: G, uv = G[:, ::-1], uv[:, ::-1]
        R.grid(G, N, uv, 'plaster', ST)
    for x, z in V_: R.tube([(x * t, SP + 1.5 + (RI_ - 1.5) * float(f(t)) - .05, ZE + (z - ZE) * t) for t in np.linspace(0, 1, 9)], .13, 'plaster', ST2, n=5, caps=False); R.tube([(x * .98, 0, ZE + (z - ZE) * .98), (x * .98, SP + 1.5, ZE + (z - ZE) * .98)], .2, 'plaster', ST, n=6, caps=False)
    [R.quad(*([(x, y, ZE - .02) for x, y in ((min(s * 6.4, s * 7.9), 0), (max(s * 6.4, s * 7.9), 0), (max(s * 6.4, s * 7.9), 14.8), (min(s * 6.4, s * 7.9), 14.8))][::-1]), 'plaster', ST3) for s in (-1, 1)]
    R.lathe([(0, -.3), (.3, -.22), (.45, -.04), (.3, .06)], 0, TOP - .1, ZE, 'brass', GO, 10); R.solid(0, 0, ZE + 5.2, 14, 20, .5, 0, 'stone')
def canopy(R):   # bronze over the altar: four posts, pointed arches, a tower of open work
    z = ZC1 + 5.4; Y = 1.5; G = (('brass', GO)); w = 2.5
    for i, (y, zf, wd) in enumerate(((0, ZC1 - 4.4, 13.0), (.17, ZC1 - 4.0, 13.0), (.34, ZC1 - 3.6, 13.0), (.51, ZC1 - 3.2, 13.0), (.68, ZC1 + 1.4, 12.4), (.85, ZC1 + 1.8, 12.4), (1.02, ZC1 + 2.2, 12.4), (1.19, ZC1 + 2.6, 12.4))): d = ZE + 1.5 - zf; R.box(0, y, zf + d / 2, wd, .17, d, 'marble', ('#cfc2a8', '#d9cdb4')[i % 2], bevel=.012, skip='bn')
    R.poly([(-3.0, ZC1 - 4.42), (3.0, ZC1 - 4.42), (3.0, ZC1 + 1.4), (-3.0, ZC1 + 1.4)], .684, 'rug', '#7a2422') if False else R.box(0, .684, ZC1 - .9, 4.2, .012, 4.4, 'rug', '#6e2422', bevel=0, skip='b')
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, zz = sx * w, z + sz * 2.0; R.lathe([(.42, 0), (.42, .3), (.3, .4), (.36, .55), (.22, .7), (.2, 3.4), (.28, 3.5), (.2, 3.65), (.19, 6.4), (.36, 6.8), (.36, 6.95), (0, 6.95)], x, Y - .1, zz, *G, 10); R.lathe([(.26, 6.95), (.2, 8.6), (.3, 8.7), (.05, 10.4), (.12, 10.5), (0, 10.8)], x, Y, zz, *G, 6); [R.tube([(x + .22 * math.cos(t), Y + .7, zz + .22 * math.sin(t)), (x + .22 * math.cos(t), Y + 6.4, zz + .22 * math.sin(t))], .035, *G, n=4, caps=False) for t in np.arange(4) * PI / 2 + .78]
    for yaw, hw, off in ((0, w, 2.0), (PI, w, 2.0), (PI / 2, 2.0, w), (-PI / 2, 2.0, w)):
        with R.frame(0, Y, z, yaw):
            for g, r in ((0, .1), (-.25, .06)): R.tube([(x_, y_, off) for x_, y_ in arch(hw + g, 6.7, hw * 1.25 + g, 6)], r, *G, n=5, caps=False)
            top = 6.7 + hw * 1.25; R.tube([(-hw, 7.0, off), (0, top + 2.0, off), (hw, 7.0, off)], .09, *G, n=5, caps=False); [R.lathe([(0, 0), (.1, .1), (0, .28)], q * hw * t, 7.0 + (top - 5.0) * (1 - t), off, *G, 4) for q in (-1, 1) for t in (.2, .4, .6, .8)]; R.lathe([(.05, 0), (.13, .2), (.04, .4), (0, .9)], 0, top + 1.95, off, *G, 6); c = np.arange(0, 2 * PI + .1, PI / 5); R.tube([(.38 * math.cos(t), top + .75 + .38 * math.sin(t), off) for t in c], .05, *G, n=4, caps=False)
    R.lathe([(1.5, 9.4), (1.5, 9.6), (1.0, 9.9), (.95, 12.4), (1.1, 12.5), (1.1, 12.7), (.75, 12.9), (.12, 16.6), (.2, 16.7), (.05, 16.9), (0, 17.6)], 0, Y, z, *G, 8); [R.tube([(1.0 * math.cos(t), Y + 9.7, z + 1.0 * math.sin(t)), (1.0 * math.cos(t), Y + 13.4, z + 1.0 * math.sin(t))], .08, *G, n=4) for t in np.arange(8) * PI / 4]; [R.tube([(sx * w, Y + 7.0, z + sz * 2.0), (sx * .9, Y + 9.8, z + sz * .8)], .1, *G, n=4, caps=False) for sx in (-1, 1) for sz in (-1, 1)]
    R.box(0, 1.36, z, 3.0, .95, 1.1, 'marble', '#efe8d8', bevel=.02); R.box(0, 2.31, z, 3.3, .09, 1.3, 'marble', '#f4eee0', bevel=.015); [R.box(q * .95, 1.5, z - .57, .8, .66, .04, 'marble', '#c4ae84', bevel=.02, skip='s') for q in (-1, 0, 1)]; [candle(R, q, 2.4, z + .1, .5, .03) for q in (-1.3, -.95, .95, 1.3)]; R.spot((0, Y + 6.3, z), (0, -1, 0), 14, '#ffe0a8', 40, .5, .1, 'B'); [R.spot((s * 5.4, 3.0, z - 6.5), (-s * .55, .6, .7), 22, WARM, 42, .7, .1) for s in (-1, 1)]; R.spot((0, 17, z - 5), (0, -.8, .5), 30, WARM, 40, .7, .1)
    for s in (-1, 1): [R.spot((s * 5.6, 15.8, zz), (-s * .5, -.9, .1), 26, WARM, 40, .6, .1) for zz in (ZC1 - 1, ZC1 + 8)]; screen(R, *([(s * (A - .5), y, zz) for y, zz in (((1.36, ZC1 + 1.0), (1.36, ZE - .6), (5.6, ZE - .6), (5.6, ZC1 + 1.0)) if s > 0 else ((1.36, ZE - .6), (1.36, ZC1 + 1.0), (5.6, ZC1 + 1.0), (5.6, ZE - .6)))]), 4)
    # the rail before the steps
    zr = ZC1 - 5.2; [(R.box(s * 3.9, 0, zr, 4.9, .14, .34, 'marble', ST3, bevel=.012, skip='b'), R.box(s * 3.9, .86, zr, 5.0, .1, .36, 'marble', '#e6dcc6', bevel=.02), [R.lathe([(.06, 0), (.045, .1), (.075, .28), (.04, .55), (.06, .72)], s * 3.9 - 2.35 + i * .294, .14, zr, 'marble', '#e2d6bc', 6) for i in range(17)]) for s in (-1, 1)]; [R.box(q * .7, .1, zr, 1.3, .8, .05, 'brass', BZ, bevel=.02) for q in (-1, 1)]; R.solid(0, 0, zr, 2 * TX_, .98, .4, 0, 'stone', cover=True); [R.tube([(s * 6.4, .85, zr), (s * (TX_ - .1), .85, zr)], .03, 'brass', BZ, n=5) for s in (-1, 1)]; [R.lathe([(.16, 0), (.03, .08), (.03, .9), (.05, .94), (0, 1.0)], s * x, 0, zr, 'brass', BZ, 8) for s in (-1, 1) for x in (8.6, 11.0, 13.4, 15.8, 18.2)]
def pulpit(R):
    x, z = 5.0, ZC0 + 2.0; R.solid(x, 0, z, 2.0, 3.4, 2.0, 0, 'stone'); [R.lathe([(.13, 0), (.13, .12), (.09, .2), (.09, 1.35), (.16, 1.6)], x + .62 * math.cos(t), 0, z + .62 * math.sin(t), 'marble', '#b7a27c', 8) for t in np.arange(6) * PI / 3]; R.lathe([(.3, 0), (.3, 1.6)], x, 0, z, 'marble', '#d8ccb2', 8); R.lathe([(.85, 1.58), (1.1, 1.75), (1.05, 1.85), (1.05, 2.8), (1.15, 2.86), (1.15, 2.98), (.95, 3.0), (.95, 1.9), (0, 1.9)], x, 0, z, 'marble', '#e2d8c2', 8, arc=(PI / 8, 2 * PI + PI / 8)); [saint(R, x + 1.03 * math.sin(t), 1.95, z + 1.03 * math.cos(t), t, .62, '#efe6d2') for t in ()]; [R.box(x + 1.0 * math.sin(t), 1.98, z + 1.0 * math.cos(t), .5, .68, .03, 'marble', '#b9a47c', yaw=t, bevel=.02) for t in np.arange(8) * PI / 4]
    R.lathe([(1.35, 5.1), (1.45, 5.15), (1.45, 5.45), (1.3, 5.5), (0, 5.62)], x, 0, z, 'walnut', WD, 16); R.lathe([(0, 5.08), (1.35, 5.1)][::-1], x, 0, z, 'walnut', WM, 16); [R.box(x + 1.45 * math.sin(t), 5.45, z + 1.45 * math.cos(t), .3, .26, .06, 'walnut', WD, yaw=t, bevel=0) for t in np.arange(16) * PI / 8]; R.tube([(x + .9, 1.9, z), (x + 1.05, 3.6, z), (x + .9, 5.1, z)], .09, 'walnut', WM, n=6)
def make():
    R = Room('cathedral', at=(604.0 + MID, -444.7, PI / 2), props=['robed@marble'], h=ASP, name=''); R.glassy = 9; R.G2 = []; R.hole = dict(w=.02, h=.02); R.inside = (np.array([-TX_ + .1, .05, .15 - MID]), np.array([TX_ - .1, TOP - .4, ZE + 5 - MID])); R.probe = (0, 7.0, 26 - MID)
    R.roof = [(TOP + .6, [(-TX_ - 1, -.6 - MID), (TX_ + 1, -.6 - MID), (TX_ + 1, ZE + A + 1 - MID), (-TX_ - 1, ZE + A + 1 - MID)])]
    for k, im, sz in [(f'sg{i}', stained(150, 380, 3, 20 + i), (150, 380)) for i in range(4)] + [('cl', stained(200, 320, 4, 31), (170, 272)), ('ap', stained(110, 640, 2, 33, 2), (110, 640)), ('tr', stained(300, 700, 5, 35), (270, 630)), ('rose', rose(), (300, 300)), ('cap', leaves(), (384, 128)), ('tra', tracery(), (220, 220)), ('tra2', tracery(), (150, 260)), ('tile', floortile(), (150, 150)), ('niche', Image.new('RGB', (8, 8), '#7d6c4c'), (8, 8))]: R.prints[k] = (im, sz)
    with R.frame(0, 0, -MID): fill(R)
    return R
def fill(R):
    R.solid(0, -.4, 40, 2 * TX_ + 4, .4, 96, 0, 'stone')
    zl = [(-AO, AO, 0, ZC0), (-TX_, TX_, ZC0, ZC1), (-A - 1.2, A + 1.2, ZC1, ZE + A)]; [R.quad((a, 0, z1), (b, 0, z1), (b, 0, z0), (a, 0, z0), 'marble', '#cdbfa2') for a, b, z0, z1 in zl]
    for z in np.arange(2.2, ZC1 - 6, 1.9): R.decal('tile', (-.8, .004, z + .8), (.8, .004, z + .8), (.8, .004, z - .8), (-.8, .004, z - .8))
    [R.quad((s * x - .1, .003, ZC0 - .5), (s * x + .1, .003, ZC0 - .5), (s * x + .1, .003, 1.0), (s * x - .1, .003, 1.0), 'marble', '#6d4a3a') for s in (-1, 1) for x in (1.02, 8.9, 13.2)]; [R.quad((-TX_, .003, z + .1), (TX_, .003, z + .1), (TX_, .003, z - .1), (-TX_, .003, z - .1), 'marble', '#6d4a3a') for z in (ZC0 + .7, ZC1 - 6.0)]
    # pillars, walls, vaults
    [pillar(R, s * 7.2, Z0 + i * B, k=1.0 if i < 7 else 1.25) for s in (-1, 1) for i in range(1, 8)]; [pillar(R, s * 7.2, ZC1 + i * B, k=1.25 if i == 0 else 1.0) for s in (-1, 1) for i in range(2)]
    for s in (-1, 1): [navewall(R, s, z) for z in BAYS]; [navewall(R, s, z, True) for z in CH]; [outer(R, s, z, i + (s > 0) * 2) for i, z in enumerate(BAYS)]
    for z in BAYS + CH: web(R, 0, z, A, HB, SP, RI_); ribs(R, 0, z, A, HB, SP, RI_)
    zc = (ZC0 + ZC1) / 2; web(R, 0, zc, A, 5.5, SP, RI_, 8, 8); ribs(R, 0, zc, A, 5.5, SP, RI_, .15, n=8)
    for z in [Z0 + i * B for i in range(8)] + [ZC1 + i * B for i in range(3)]: R.tube([(x, y - .05, z) for x, y in arch(A, SP, RI_, 8)], .2, 'plaster', ST2, n=6, caps=False)
    for s in (-1, 1):
        for i, z in enumerate(BAYS): web(R, s * 11.0, z, 3.2, HB, ASP, ARI, 4, 6); ribs(R, s * 11.0, z, 3.2, HB, ASP, ARI, .1, False, 5); R.tube([(s * 11.0 + x, y - .05, z + HB) for x, y in arch(3.2, ASP, ARI, 6)], .16, 'plaster', ST2, n=5, caps=False)
        transept(R, s); [R.tube([(s * A, y - .05, zc + x) for x, y in arch(5.5, SP, RI_, 9)], .26, 'plaster', ST2, n=6, caps=False)]
        for i, z in enumerate(BAYS): hanging(R, s * 6.7, 8.6, z, 14.4)
        [R.spot((s * 6.2, 15.7, z), (-s * .35, 1, 0), 9, WARM, 62, .7, .1) for z in BAYS + CH]; [R.spot((s * 11, 8.2, z), (0, -1, 0), 2.4, '#ffc890', 80, .7, .2, 'B') for z in BAYS[::2]]
        for i, z in enumerate(BAYS[1:]): (altar(R, s * AO, z, -s * PI / 2, i) if i % 2 == 0 else rack(R, s * (AO - .55), z, -s * PI / 2, i * 3 + (s > 0)))
        R.solid(s * (TX_ + .15), 0, zc, .3, 20, 11, 0, 'stone'); R.solid(s * 11, 0, ZC1 + .2, 9, 16, .4, 0, 'stone')
    # wooden boxes by the last window: three doors, a curtain
    for s in (-1, 1):
        with R.frame(s * AO, 0, BAYS[0], -s * PI / 2): wood(R, 0, 0, .7, 3.0, 2.9, 1.3, WM, skip='nb', bevel=.02); wood(R, 0, 2.9, .7, 3.2, .16, 1.5, WD, bevel=.03); [wood(R, x, .1, 1.36, .82, 2.3, .05, WD, skip='n', bevel=.015) for x in (-.98, .98)]; R.box(0, .1, 1.35, .84, 2.3, .03, 'velvet', '#5e1c20', bevel=0, skip='n'); [wood(R, x, 0, 1.38, .14, 2.9, .12, WD, skip='nb') for x in (-1.46, -.49, .49, 1.46)]; [R.tube([(x - .5, 2.98, 1.3), (x, 3.7, 1.3), (x + .5, 2.98, 1.3)], .06, 'walnut', WD, n=5) for x in (-1, 0, 1)]; R.solid(0, 0, .7, 3.1, 3, 1.4, 0, 'wood')
    with R.frame(0, 0, Z0 - .04): west(R)
    apse(R); canopy(R); pulpit(R); z = 8.4
    while z < ZC0 - 2.2: [pew(R, s * 3.42, z, 4.5) for s in (-1, 1)]; z += 1.12
    R.prop('robed@marble', 15.6, 1.25, ZC0 + 1.0, 0, s=1.15); stone(R, 15.6, 0, ZC0 + 1.0, 1.2, 1.25, 1.2, ST2, solid='stone'); [saint(R, s * 6.05, 6.0, z_, -s * PI / 2, 2.0) for s in (-1, 1) for z_ in (ZC0 + .2, ZC1 - .2)]
    with R.frame(1.9, 0, 6.6, PI - .4): wood(R, 0, 0, 0, .5, 1.1, .4, WD, skip='b'); im = sign(300, 400, '#efe6cf', [('WELCOME', 'PlayfairDisplay', '#5a2a20', .14, .12), ('please walk softly', 'PlayfairDisplay', '#2a190d', .32, .065), ('organ practice', 'PlayfairDisplay', '#2a190d', .5, .07), ('every evening at six', 'PlayfairDisplay', '#2a190d', .6, .06), ('closed after nine', 'PlayfairDisplay', '#2a190d', .82, .06)], '#a8813c'); R.decal(im, (-.24, 1.12, .2), (.24, 1.12, .2), (.24, 1.5, -.12), (-.24, 1.5, -.12), size=(210, 280), key='wel'); R.solid(0, 0, 0, .55, 1.4, .45, 0, 'wood')
    with R.part('day', (0, 0, MID), kind='thing'):
        for m, f_ in R.G2: R.M.append(m); f_(); R.M.pop()
    for n_, x, y, z_, q in (('front', 0, 0, 1.4, 0), ('mouth', 0, 0, 7.2, 0), ('usher', 2.9, 0, 6.4, PI - .5), ('candles', AO - 1.5, 0, BAYS[2], PI / 2), ('candles2', -AO + 1.5, 0, BAYS[4], -PI / 2), ('pew', 0, 0, 8.4 + 1.12 * 12 + .5, 0), ('rail', 0, 0, ZC1 - 6.4, 0), ('north', 14.5, 0, zc - 1.5, PI / 2), ('south', -14.5, 0, zc - 1.5, -PI / 2), ('box', -AO + 2.4, 0, BAYS[0], -PI / 2), ('robed', 15.6, 0, ZC0 + 2.4, PI), ('organ', 0, 0, 7.6, PI), ('pipes', 0, 13, 3.0, 0)): R.point(n_, x, y, z_, q)
