"""Things that make a plain room look lived in, all built here in code. x runs left and z in, as everywhere in the kit; a yaw of 0 looks along +z."""
from kit import *; from stuff import *
from PIL import ImageColor
from shapely.geometry import box as sbox

# ------------------------------------------------------------------ floors and walls
def ringfloor(R, pts, inner, w, surf, tint, edge, strips=None, brass='#a98a4a', y=0):
    """a floor with a darker band set in from the walls, as terrazzo is laid. inner: the band's outside (x0, z0, x1, z1), w wide; strips: how far apart the thin brass lines run inside it"""
    x0, z0, x1, z1 = inner; o = sbox(*inner); i = sbox(x0 + w, z0 + w, x1 - w, z1 - w)
    R.poly(pts, y, surf, tint, cut=o.difference(i)); R.poly([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y, surf, edge, cut=i)
    if not strips: return
    a, b, c, d = x0 + w, z0 + w, x1 - w, z1 - w; e = .004
    line = lambda p, q, r, s: R.quad((p, y + .0015, s), (r, y + .0015, s), (r, y + .0015, q), (p, y + .0015, q), 'brass', brass)
    for v in (x0, a, c, x1): line(v - e, z0, v + e, z1)
    for v in (z0, b, d, z1): line(x0, v - e, x1, v + e)
    n = max(1, round((c - a) / strips)); m = max(1, round((d - b) / strips))
    for k in range(1, n): u = a + (c - a) * k / n; line(u - e, b, u + e, d)
    for k in range(1, m): u = b + (d - b) * k / m; line(a, u - e, c, u + e)

def floorsign(R, s, x, z, w, h, yaw=0, f='Oswald', col='#2c3a34'):   # words painted on the floor and half worn off
    im, d = pic(w * 420, h * 420); text(d, (im.width / 2, im.height / 2), s, fit(d, s, f, im.width * .94, im.height * .8), col)
    r = np.random.default_rng(len(s)); a = np.asarray(im).astype(float); g = np.asarray(Image.fromarray((r.random((9, 26)) * 255).astype(np.uint8)).resize(im.size, 3)).astype(float)[..., None] / 255
    stain(R, Image.fromarray((255 - (255 - a) * np.clip(.25 + 1.1 * g, 0, .9)).astype(np.uint8)), x, z, w, h, yaw, y=.0035, size=(int(w * 200), int(h * 200)))

def mat(R, x, z, w, d, yaw=0, tint='#26282a'):   # a ribbed rubber mat
    with R.frame(x, 0, z, yaw):
        R.box(0, 0, 0, w, .012, d, 'rubber', tint, bevel=.004); n = int(d / .09)
        for i in range(n): R.box(0, .012, -d / 2 + (i + .5) * d / n, w - .08, .004, .035, 'rubber', tint, bevel=.001)

def blind(R, x, y, z, w, drop, yaw=0, tint='#cdbd94'):   # a roller blind pulled part of the way down; x, y, z: the middle of its roller
    with R.frame(x, y, z, yaw):
        R.tube([(-w / 2, 0, 0), (w / 2, 0, 0)], .022, 'paper', tint, n=10); R.quad((-w / 2 + .02, -drop, .02), (w / 2 - .02, -drop, .02), (w / 2 - .02, 0, .02), (-w / 2 + .02, 0, .02), 'velvet', tint, two=True)
        R.box(0, -drop - .012, .02, w - .04, .024, .01, 'oak', '#8a6238', bevel=.003); R.tube([(.0, -drop - .012, .02), (.0, -drop - .13, .02)], .0025, 'paper', '#d8d0b8', n=5); R.lathe([(0, 0), (.012, .006), (.012, .014), (0, .02)], 0, -drop - .15, .02, 'oak', '#8a6238', 8)
        for s in (-1, 1): R.box(s * (w / 2 + .012), -.03, -.005, .012, .06, .05, 'steel', '#8c8778', bevel=.003)

def fan(R, x, y, z, drop=.45, r=.62, tint='#4a3524', yaw=.3):   # a ceiling fan that has stopped; y: the ceiling
    R.lathe([(.07, 0), (.065, -.04), (.02, -.06)], x, y, z, 'brass', '#8a7038', 12); R.tube([(x, y - .05, z), (x, y - drop, z)], .013, 'brass', '#8a7038', n=8)
    R.lathe([(.02, .06), (.1, .04), (.115, -.02), (.1, -.08), (.05, -.12), (0, -.125)], x, y - drop, z, 'brass', '#8a7038', 16)
    for k in range(4):
        with R.frame(x, y - drop - .03, z, yaw + k * PI / 2): R.box(.17, -.004, 0, .16, .008, .05, 'brass', '#8a7038', bevel=.002); R.box(.24 + r / 2, 0, 0, r, .009, .135, 'walnut', tint, bevel=.003, tilt=.16)

# ------------------------------------------------------------------ pictures
def portrait(name, years, seed, hat='cap', bg='#6e6350'):   # a sitter from the shoulders up, drawn as an old brown photograph
    r = np.random.default_rng(seed); W, H = 220, 290; im, d = pic(W, H, bg); g = Image.radial_gradient('L').resize((W, H)); im = Image.composite(Image.new('RGB', (W, H), '#2a241b'), im, g.point(lambda v: int(v * .85))); d = ImageDraw.Draw(im)
    sk = ('#c9a98a', '#a57f60', '#7d5a42', '#d8bfa4')[int(r.integers(4))]; k = lambda c, f: tuple(int(v * f) for v in ImageColor.getrgb(c)); x = W / 2 + r.integers(-6, 7); w = 30 + r.integers(-3, 6); y = 122
    d.polygon([(x - 88, 292), (x - 80, 214), (x - 26, 186), (x + 26, 186), (x + 80, 214), (x + 88, 292)], fill='#1f2431'); d.polygon([(x - 18, 184), (x + 18, 184), (x, 226)], fill='#d8d2c0'); d.polygon([(x - 5, 192), (x + 5, 192), (x + 7, 236), (x, 246), (x - 7, 236)], fill='#14161c')
    if hat not in ('none', 'grey', 'bald'):   # an officer, with or without the cap: buttons and a badge; the others: a suit's lapels
        for q in range(4): d.ellipse([x + 22 - 3, 232 + q * 15, x + 22 + 3, 238 + q * 15], fill='#b99a4e')
        d.polygon([(x - 52, 226), (x - 40, 222), (x - 36, 236), (x - 46, 244), (x - 55, 238)], fill='#c9a850')
    else:
        for s in (-1, 1): d.polygon([(x + s * 20, 186), (x + s * 40, 206), (x + s * 34, 220), (x + s * 42, 224), (x + s * 4, 288), (x, 246)], fill='#39404f'); d.line([(x + s * 42, 224), (x + s * 4, 288)], fill='#12151d', width=3)
        d.polygon([(x - 7, 230), (x + 7, 230), (x, 247)], fill='#14161c')
    d.rectangle([x - 14, y + 30, x + 14, y + 68], fill=k(sk, .72)); d.ellipse([x - w, y - 40, x + w, y + 48], fill=sk); d.pieslice([x - w, y - 40, x + w, y + 48], -80, 80, fill=k(sk, .86)); d.ellipse([x - w - 5, y - 6, x - w + 6, y + 16], fill=k(sk, .8)); d.ellipse([x + w - 6, y - 6, x + w + 5, y + 16], fill=k(sk, .7))
    for s in (-1, 1): d.line([(x + s * 6, y - 10), (x + s * 20, y - 12 + r.integers(-2, 3))], fill='#2c2118', width=4); d.ellipse([x + s * 13 - 3, y - 4, x + s * 13 + 3, y + 2], fill='#1c1612')
    d.polygon([(x, y - 2), (x + 6, y + 14), (x - 3, y + 15)], fill=k(sk, .7)); m = r.integers(3); d.line([(x - 10, y + 27), (x + 10, y + 27 - m)], fill=k(sk, .45), width=3)
    if r.random() < .55: d.polygon([(x - 16, y + 22), (x, y + 16), (x + 16, y + 22), (x + 13, y + 26), (x - 13, y + 26)], fill='#3a2c20')
    if hat == 'cap': d.ellipse([x - w - 14, y - 66, x + w + 14, y - 26], fill='#191d28'); d.rectangle([x - w - 2, y - 44, x + w + 2, y - 26], fill='#10131b'); d.pieslice([x - w - 4, y - 40, x + w + 4, y - 14], 180, 360, fill='#0b0c10'); d.ellipse([x - 8, y - 56, x + 8, y - 38], fill='#c9a850')
    elif hat is None: d.pieslice([x - w - 2, y - 46, x + w + 2, y + 10], 180, 360, fill='#2c2118')
    else:   # hair with a parting, grey, or only what is left over the ears
        h = '#2c2118' if hat == 'none' else '#b9b2a4'
        for s in (-1, 1): d.ellipse([x + s * w - 9, y - 26, x + s * w + 9, y + 12], fill=h)
        d.ellipse([x - w + 5, y - 38, x + w - 5, y + 30], fill=sk) if hat == 'bald' else d.chord([x - w - 3, y - 50, x + w + 3, y + 14], 192, 342, fill=h)
        for s in (-1, 1): d.line([(x + s * 6, y - 10), (x + s * 20, y - 12)], fill=h, width=4); d.ellipse([x + s * 13 - 3, y - 4, x + s * 13 + 3, y + 2], fill='#1c1612')
    im = im.filter(ImageFilter.GaussianBlur(1.1)); a = np.asarray(im).astype(float); l = a.mean(2, keepdims=True); a = (a * .45 + l * np.array([1.0, .9, .74]) * .6) + r.normal(0, 5, (H, W, 1)); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    out, d = pic(W + 24, H + 74, '#d9ceb0'); out.paste(im, (12, 12)); text(d, (out.width / 2, H + 31), name, fit(d, name, 'PlayfairDisplay', W, 26), '#2c261b'); text(d, (out.width / 2, H + 56), years, fit(d, years, 'PlayfairDisplay', W, 20), '#5a4d38'); return out

def beatmap(w, h, seed, title, foot, pins=70):   # a wall map of a few made-up blocks with pins in it
    r = np.random.default_rng(seed); im, d = pic(w, h, '#e6dfc6'); m = 18; T = int(h * .1)
    d.rectangle([m, T, w - m, h - T], fill='#cfd6c4', outline='#4a4334', width=3); xs, x = [], m + 12
    while x < w - m - 30: b = int(r.integers(38, 74)); xs.append((x, min(x + b, w - m - 10))); x += b + (13 if r.random() < .75 else 22)
    y = T + 10; k = 0
    while y < h - T - 20:
        b = int(r.integers(19, 26)); k += 1
        for p, q in xs:
            d.rectangle([p, y, q, y + b], fill='#a9c39a' if r.random() < .06 else ('#efe9d4' if r.random() < .8 else '#e0d3ae'), outline='#8d8570')
        y += b + 9
    d.line([(m, h * .78), (w * .4, h * .55), (w * .62, h * .5), (w - m, h * .22)], fill='#f0c95a', width=9); q = [(w * .14, h * .2), (w * .8, h * .16), (w * .86, h * .74), (w * .3, h * .84)]; d.line(q + q[:1], fill='#a8321f', width=5)
    for i in range(pins):
        a, b = (r.normal(w * .55, w * .06), r.normal(h * .45, h * .07)) if i < pins * .55 else (r.uniform(w * .1, w * .9), r.uniform(h * .18, h * .82)); c = '#b3271c' if r.random() < .8 else '#2456a0'
        d.ellipse([a - 3, b - 1, a + 7, b + 9], fill='#7d7762'); d.ellipse([a - 5, b - 5, a + 5, b + 5], fill=c); d.ellipse([a - 3, b - 4, a, b - 1], fill='#f0d8cc')
    text(d, (w / 2, T * .52), title, fit(d, title, 'Oswald', w * .9, T * .62), '#2c261b'); text(d, (w / 2, h - T * .5), foot, fit(d, foot, 'CourierPrime', w * .9, T * .46), '#5a3a2a'); return im

def rules(w, h, head, lines, bg='#efe8d2', ink='#23211c', bar='#33463c'):   # a printed notice: a bar with its heading, then lines
    im, d = pic(w, h, bg); b = int(h * .17); d.rectangle([0, 0, w, b], fill=bar); text(d, (w / 2, b * .52), head, fit(d, head, 'Oswald', w * .88, b * .62), '#efe6c8'); n = len(lines); s = min(fit(d, l, 'CourierPrime', w * .88, (h - b) / n * .6).size for l in lines)
    for i, l in enumerate(lines): text(d, (w * .06, b + (h - b) * (i + .55) / n), l, font('CourierPrime', s), ink, 'lm')
    return im

# ------------------------------------------------------------------ things that stand about
def pigeonholes(R, x, y, z, yaw, nx, ny, cw=.2, ch=.15, dep=.24, seed=1, tint='#7a4d2c'):   # a rack of open boxes with papers in most of them; y: its foot, z: the wall
    r = np.random.default_rng(seed); W, H = nx * cw + .02, ny * ch + .02
    with R.frame(x, y, z, yaw):
        R.quad((-W / 2, 0, .006), (W / 2, 0, .006), (W / 2, H, .006), (-W / 2, H, .006), 'oak', '#4a2f1b')
        for i in range(nx + 1): R.box(-W / 2 + .01 + i * cw, 0, dep / 2, .016, H, dep, 'oak', tint, bevel=.002)
        for j in range(ny + 1): R.box(0, j * ch + (.002 if j else 0), dep / 2 - .002, W, .016, dep, 'oak', tint, bevel=.002)
        R.box(0, H, dep / 2 + .012, W + .05, .03, dep + .03, 'oak', tint, bevel=.006)
        for i in range(nx):
            for j in range(ny):
                u, v = -W / 2 + .01 + (i + .5) * cw, j * ch + .019; q = r.random()
                if q < .2: continue
                if q < .72: R.box(u + r.uniform(-.008, .008), v, dep * .5 + r.uniform(-.02, .035), cw * .74, .012 + r.random() * .06, dep * .8, 'paper', ('#e9e2cd', '#e2d3a4', '#d9c9c0', '#efe9da')[int(r.integers(4))], yaw=r.uniform(-.05, .05), bevel=.002)
                else:
                    for k in range(int(r.integers(1, 4))): a, b = r.uniform(-.05, .05), v + .02 + (.028 if k == 2 else 0); R.tube([(u + (k - 1) * .036 + a * .2, b, .04), (u + (k - 1) * .036 + a * .3, b, dep + r.uniform(-.03, .05))], .015, 'paper', '#e6dcc0', n=8)

def watercooler(R, x, z, yaw, tint='#cfcabb'):   # an old office cooler with the bottle upside down in it
    with R.frame(x, 0, z, yaw):
        R.box(0, 0, 0, .33, .94, .32, 'enamel', tint, bevel=.018, solid='metal'); R.box(0, .7, .165, .2, .1, .02, 'steel', '#9a9a94', bevel=.004); R.box(0, .56, .19, .24, .02, .1, 'steel', '#8c8c86', bevel=.004)
        for s, c in ((-.045, '#2456a0'), (.045, '#b3271c')): R.tube([(s, .76, .17), (s, .76, .205), (s, .73, .212)], .008, 'chrome', n=7); R.box(s, .768, .195, .02, .012, .02, 'plastic', c, bevel=.003)
        R.lathe([(.06, .94), (.066, .97), (.13, 1.05), (.137, 1.1), (.134, 1.18), (.138, 1.26), (.134, 1.33), (.1, 1.385), (0, 1.39)], 0, 0, 0, 'plastic', '#a9c9d4', 20); R.tube([(.19, .5, .02), (.19, .86, .02)], .036, 'plastic', '#e2dfd4', n=12)
        R.lathe([(.028, 0), (.036, .085), (.033, .085), (.026, .004)], -.07, .58, .19, 'paper', '#efece0', 10)

def flagpole(R, x, z, yaw, col='#2b3a55', band='#c9a050', h=2.5):   # a flag that hangs straight down in its own folds
    with R.frame(x, 0, z, yaw):
        R.lathe([(0, 0), (.17, 0), (.17, .025), (.12, .05), (.04, .07), (.022, .16)], 0, 0, 0, 'brass', '#96783a', 20); R.tube([(0, .1, 0), (0, h, 0)], .013, 'walnut', '#5a3a22', n=8); R.lathe([(0, 0), (.026, .02), (.03, .045), (.014, .075), (0, .13)], 0, h, 0, 'brass', '#b08d44', 10)
        U, V = np.meshgrid(np.linspace(0, 1, 40), np.linspace(0, 1, 14)); a = U * 2 * PI * 3.2; wd = .05 + .13 * V ** .8; X = .02 + U * wd * 1.5; Z = np.sin(a) * (.012 + .035 * V) + .01; Y = h - .06 - V * 1.32 - .1 * U * (1 - V) * 1.6 - .05 * np.sin(U * 9) * V
        P = np.stack([X, Y, Z], -1)[::-1]; gy, gx = np.gradient(P, axis=0), np.gradient(P, axis=1); N = np.cross(gx, gy); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
        uv = np.stack([U, 1 - V], -1)[::-1]; k = 3; R.grid(P[k - 1:], N[k - 1:], uv[k - 1:], 'velvet', col, two=True); R.grid(P[:k], N[:k], uv[:k], 'velvet', band, two=True)

def typewriter(R, x, y, z, yaw, tint='#23282a'):
    with R.frame(x, y, z, yaw):
        R.box(0, .01, -.03, .34, .06, .3, 'enamel', tint, bevel=.02); R.box(0, .07, -.09, .3, .07, .16, 'enamel', tint, bevel=.025); R.tube([(-.2, .155, -.1), (.2, .155, -.1)], .02, 'rubber', '#17181a', n=12); R.box(0, .13, -.14, .36, .03, .03, 'chrome', bevel=.006)
        for s in (-1, 1): R.tube([(s * .2, .155, -.1), (s * .225, .155, -.1)], .017, 'plastic', '#111214', n=12)
        R.quad((-.1, .16, -.082), (.1, .16, -.082), (.1, .33, -.13), (-.1, .33, -.13), 'paper', '#efeadb', two=True)
        for j in range(4):
            for i in range(10): R.cyl(-.135 + i * .029 + j * .007, .068 + (3 - j) * .012, .1 - (3 - j) * .032, .0095, .007, 'plastic', '#d8d2c0' if (i + j) % 9 else '#8a2a20', n=7)

def paperstack(R, x, y, z, w, d, h, yaw=0, seed=1, tint='#e9e2cd'):   # sheets that nobody squared up
    r = np.random.default_rng(seed); u = 0
    while u < h: t = min(.008 + r.random() * .02, h - u + .002); R.box(x + r.uniform(-.008, .008), y + u, z + r.uniform(-.008, .008), w, t, d, 'paper', (tint, '#f0ead8', '#ddd2b2')[int(r.integers(3))], yaw=yaw + r.uniform(-.07, .07), bevel=.001); u += t

def bell(R, x, y, z): R.lathe([(.05, 0), (.05, .008), (.043, .012)], x, y, z, 'walnut', '#3a2418', 14); R.lathe([(.042, .014), (.04, .026), (.026, .042), (.005, .049), (.005, .056), (.009, .058), (0, .062)], x, y, z, 'brass', '#d0ac58', 16)

def stamps(R, x, y, z, yaw=0, seed=1):   # rubber stamps on their round stand
    R.lathe([(.05, 0), (.05, .008), (.006, .012), (.006, .13), (0, .134)], x, y, z, 'steel', '#5a5e60', 12); R.lathe([(.055, .1), (.055, .104)], x, y, z, 'steel', '#5a5e60', 12)
    for k in range(6): a = yaw + k * 1.047; R.lathe([(0, 0), (.011, 0), (.011, .02), (.005, .03), (.005, .045), (.01, .055), (.009, .07), (0, .076)], x + math.cos(a) * .058, y + .022, z + math.sin(a) * .058, 'oak', ('#8a2a20', '#7a4d2c', '#23282a')[k % 3], 8)

def newspaper(R, x, y, z, yaw=0, head='CITY LOSES KEYS', w=.29, d=.38):   # folded once and left behind
    im, D = pic(290, 380, '#d9d5c6'); text(D, (145, 26), 'THE MORNING LEDGER', fit(D, 'THE MORNING LEDGER', 'PlayfairDisplay', 260, 26), '#26241f'); D.line([(14, 46), (276, 46)], fill='#26241f', width=2); text(D, (145, 74), head, fit(D, head, 'Oswald', 262, 42), '#1a1916')
    r = np.random.default_rng(len(head)); D.rectangle([14, 104, 180, 214], fill='#8b877c'); D.polygon([(14, 214), (70, 140), (110, 190), (140, 160), (180, 214)], fill='#57544c')
    for c in range(3):
        for i in range(24):
            Y = 108 + i * 11 if c == 2 else 226 + i * 11
            if Y < 366: D.line([(14 + c * 90, Y), (14 + c * 90 + 60 + r.integers(0, 18), Y)], fill='#77736a', width=3)
    R.box(x, y, z, w, .012, d, 'paper', '#cfcab9', yaw=yaw, bevel=.003); q = rot(yaw); p = lambda a, b: q @ np.array([a, 0, b]) + [x, y + .0135, z]; R.decal(im, p(-w / 2, d / 2), p(w / 2, d / 2), p(w / 2, -d / 2), p(-w / 2, -d / 2), size=(145, 190), key='news-' + head)

def fedora(R, x, y, z, yaw=0, tint='#4a4238'):
    with R.frame(x, y, z, yaw): R.lathe([(.15, .012), (.155, .016), (.145, .02), (.1, .008), (.092, .02), (.09, .03)], 0, 0, 0, 'velvet', tint, 22); R.lathe([(.092, .01), (.0925, .042)], 0, 0, 0, 'velvet', '#1d1b18', 22); R.lathe([(.09, .04), (.084, .09), (.07, .112), (.035, .1), (0, .096)], 0, 0, 0, 'velvet', tint, 22)

def umbrellas(R, x, z, cols=('#22252b', '#5b2b25', '#22252b', '#2f4a3c'), seed=1):   # a stand of them by a door
    r = np.random.default_rng(seed); R.lathe([(0, .012), (.112, .02), (.118, .52), (.132, .52), (.125, .5), (.12, .04), (.128, .03), (.128, 0)], x, 0, z, 'brass', '#7a6234', 18)
    R.solid(x, 0, z, .26, .52, .26, 0, 'metal')
    for i, c in enumerate(cols):
        a = i * 6.283 / len(cols) + r.uniform(-.3, .3); f, g = (x + math.cos(a + 2.6) * .05, .03, z + math.sin(a + 2.6) * .05), (x + math.cos(a) * .085, .78, z + math.sin(a) * .085); L = lambda t: tuple(f[k] + (g[k] - f[k]) * t for k in range(3))
        R.tube([L(0), L(.12), L(.8), L(.86)], .018, 'velvet', c, n=8); R.tube([L(.84), L(1), (g[0], g[1] + .05, g[2]), (g[0] + math.cos(a) * .03, g[1] + .08, g[2] + math.sin(a) * .03), (g[0] + math.cos(a) * .06, g[1] + .05, g[2] + math.sin(a) * .06)], .008, 'walnut', '#5a3a22', n=7)
def panel(R, x, z, yaw, w, y0, y1, tint='#ebe6da', m=.045, d=.022):   # a moulding laid on a wall as a frame: its middle on the wall, the wall facing yaw
    with R.frame(x, 0, z, yaw):
        for a, b, c, e in ((0, y0, w, m), (0, y1 - m, w, m), (-w / 2 + m / 2, y0 + m, m, y1 - y0 - 2 * m), (w / 2 - m / 2, y0 + m, m, y1 - y0 - 2 * m)): R.box(a, b, d / 2, c, e, d, 'paint', tint, bevel=.007, skip='n')
def rail(R, x, z, yaw, w, y, tint='#ebe6da', h=.06, d=.035): 
    with R.frame(x, 0, z, yaw): R.box(0, y, d / 2, w, h, d, 'paint', tint, bevel=.012, skip='n')
def flowers(R, x, y, z, s=1, col='#e8e0d2', leaf='#54683f', glass='#7f9a92', n=11, seed=1):   # a vase with cut flowers leaning out of it
    r = np.random.default_rng(seed); R.lathe([(0, .0), (.05, .0), (.075, .06), (.07, .14), (.038, .2), (.05, .235), (.044, .235), (.03, .2), (.03, .16)], x, y, z, 'enamel', glass, 18) if s == 1 else R.lathe([(a * s, b * s) for a, b in ((0, 0), (.05, 0), (.075, .06), (.07, .14), (.038, .2), (.05, .235), (.044, .235), (.03, .2), (.03, .16))], x, y, z, 'enamel', glass, 18)
    for i in range(n):
        a = i * 2.4 + r.uniform(-.3, .3); l = r.uniform(.05, .17) * s; h = (r.uniform(.4, .56) - l * .5) * s; p0 = (x, y + .19 * s, z); p1 = (x + math.cos(a) * l * .45, y + h * .7, z + math.sin(a) * l * .45); p2 = (x + math.cos(a) * l, y + h, z + math.sin(a) * l)
        R.tube([p0, p1, p2], .0035 * s, 'leather', leaf, n=5, caps=False); q = r.uniform(.022, .032) * s
        R.lathe([(0, -.2 * q), (.7 * q, .1 * q), (1.0 * q, .9 * q), (.8 * q, 1.7 * q), (.35 * q, 2.1 * q), (0, 2.0 * q)], *p2, 'velvet', col, 9)
        if i % 2: b = a + 1.2; c, e = math.cos(b), math.sin(b); w = .016 * s; m = tuple(p0[k] * .5 + p1[k] * .5 for k in range(3)); t_ = (m[0] + c * .12 * s, m[1] + .12 * s, m[2] + e * .12 * s); g = (m[0] + c * .06 * s, m[1] + .085 * s, m[2] + e * .06 * s); R.quad(m, (g[0] - e * w, g[1], g[2] + c * w), t_, (g[0] + e * w, g[1], g[2] - c * w), 'leather', leaf); R.quad(m, (g[0] + e * w, g[1], g[2] - c * w), t_, (g[0] - e * w, g[1], g[2] + c * w), 'leather', leaf)
def magazine(R, x, y, z, yaw, title, col, seed=1):   # lying shut, a cover drawn here
    r = np.random.default_rng(seed); f, d = pic(180, 236, col); d.rectangle([14, 62, 166, 222], fill=tuple(int(v) for v in r.uniform(90, 215, 3))); d.ellipse([40 + r.uniform(-14, 14), 88, 128, 180], fill=tuple(int(v) for v in r.uniform(40, 235, 3))); text(d, (90, 34), title, fit(d, title, 'AbrilFatface', 150, 40), '#f4efe4')
    with R.frame(x, y, z, yaw): R.box(0, 0, 0, .21, .007, .276, 'paper', '#efeae0', bevel=0); R.decal(f, (-.105, .0076, .138), (.105, .0076, .138), (.105, .0076, -.138), (-.105, .0076, -.138), key='mag' + title)
def corkboard(R, x, y, z, yaw, w, h, notes, seed=1, frame='#6b4a30'):   # a board of notices, each pinned by somebody else: (heading, lines, paper, ink)
    k = 420; W, H = int(w * k), int(h * k); r = np.random.default_rng(seed); im, d = pic(W, H, '#b08a5a')
    for _ in range(W * H // 60): a, b = r.random() * W, r.random() * H; d.ellipse([a, b, a + 2, b + 2], fill=('#9a7548', '#c39e6c', '#8a673d')[int(r.integers(3))])
    n = len(notes); nx = max(1, round((n * w / h / .8) ** .5)); ny = -(-n // nx)
    for i, (head, lines, paper, ink) in enumerate(notes):
        cw, ch = W / nx, H / ny; pw, ph = int(cw * r.uniform(.74, .88)), int(ch * r.uniform(.74, .9)); q, e = pic(pw, ph, paper); f = fit(e, head, 'Oswald', pw * .84, int(ph * .24)); e.text((pw / 2, ph * .2), head, font=f, fill=ink, anchor='mm')
        for j, l in enumerate(lines): g = fit(e, l, 'SpecialElite', pw * .84, int(ph * .105)); e.text((pw / 2, ph * (.42 + j * .145)), l, font=g, fill='#2a2a28', anchor='mm')
        if i % 3 == 1: [e.line([(pw * t / 7, ph * .86), (pw * t / 7, ph)], fill='#8a8a84', width=1) for t in range(1, 7)]; e.rectangle([pw * 2 / 7, ph * .86, pw * 3 / 7, ph], fill='#a07c4c'); e.line([(0, ph * .86), (pw, ph * .86)], fill='#a9a9a0', width=1)
        t = r.uniform(-5, 5); m = Image.new('L', q.size, 255).rotate(t, expand=True, resample=Image.BICUBIC); q = q.rotate(t, expand=True, resample=Image.BICUBIC); a = int((i % nx + .5) * cw - q.width / 2); b = int((i // nx + .5) * ch - q.height / 2)
        im.paste(Image.new('RGB', q.size, '#6d5030'), (a + 3, b + 4), m); im.paste(q, (a, b), m); u, v = a + q.width / 2, b + 9; d.ellipse([u - 5, v - 5, u + 5, v + 5], fill=('#c0392b', '#2f5f8f', '#d8a53a')[i % 3])
    picture(R, im, x, y, z, w, h, yaw, frame=frame, mat=0, size=(W, H))
def bottles(R, x, y, z, yaw, L, seed=1):   # a shelf's worth of washing powder and softener, turned as people put them back
    r = np.random.default_rng(seed); K = ('#c0392b', '#2f6fb0', '#e0a92e', '#3f8a5c', '#d8628a', '#e8e6de'); u = -L / 2 + .08
    with R.frame(x, y, z, yaw):
        while u < L / 2 - .08:
            c, k = K[int(r.integers(6))], K[int(r.integers(6))]; a = r.uniform(-.3, .3)
            if r.random() < .5: w, h = r.uniform(.12, .17), r.uniform(.17, .25); R.box(u, 0, r.uniform(-.01, .02), w, h, .075, 'paper', c, yaw=a, bevel=.003); R.box(u, h * .42, .03, w * .7, h * .3, .03, 'paper', '#f2efe4', yaw=a, bevel=.002)
            else: w = .1; h = r.uniform(.2, .26); R.lathe([(.045, 0), (.05, .02), (.05, h * .62), (.022, h * .84), (.022, h * .87)], u, 0, 0, 'plastic', c, 12); R.lathe([(.026, h * .86), (.026, h), (0, h)], u, 0, 0, 'plastic', k, 10)
            u += w + r.uniform(.02, .13)
def cart(R, x, z, yaw, cloth=('#e9e4d6', '#2f5f8f', '#c0392b')):   # a wire basket on wheels with a bar to hang shirts from
    with R.frame(x, 0, z, yaw):
        W, D, a, b = .3, .24, .34, .74; P = lambda y, k=1: [(-W * k, y, -D * k), (W * k, y, -D * k), (W * k, y, D * k), (-W * k, y, D * k)]; [R.tube(P(y, k), .009, 'chrome', '#c9cdcd', n=6, closed=True) for y, k in ((a, .86), (.54, .94), (b, 1))]
        for i in range(9): u = -1 + i / 4; [R.tube([(u * W * .86, a, s * D * .86), (u * W, b, s * D)], .004, 'chrome', '#c9cdcd', n=4) for s in (-1, 1)]
        for i in range(1, 6): v = -1 + i / 3; [R.tube([(s * W * .86, a, v * D * .86), (s * W, b, v * D)], .004, 'chrome', '#c9cdcd', n=4) for s in (-1, 1)]
        R.box(0, a, 0, W * 1.7, .01, D * 1.7, 'steel', '#a9adad', bevel=0)
        for s in (-1, 1): R.tube([(s * W * .86, .09, 0), (s * W * .86, a, 0), (s * W, b, 0), (s * W, 1.72, 0)], .011, 'chrome', '#c9cdcd', n=7); [R.lathe([(.0, -.012), (.045, -.012), (.045, .012), (0, .012)], s * W * .84, .045, t * D * .8, 'rubber', '#2a2c2e', 10) for t in (-1, 1)]; R.tube([(s * W * .84, .07, -D * .8), (s * W * .84, .09, 0), (s * W * .84, .07, D * .8)], .011, 'chrome', '#c9cdcd', n=6)
        R.tube([(-W, 1.72, 0), (W, 1.72, 0)], .011, 'chrome', '#c9cdcd', n=7); [heap(R, (-.07, .08, -.02)[i], a + .01 + i * .09, (-.03, .04, 0)[i], (.42, .4, .36)[i], (.2, .2, .19)[i], (.36, .34, .32)[i], c, 20 + i, .5 * i) for i, c in enumerate(cloth)]
        R.solid(0, 0, 0, .64, .78, .52, 0, 'metal')
def heap(R, x, y, z, w, h, d, col, seed=1, yaw=0, nu=18, nv=6, surf='wool'):   # clothes dropped in a heap: a soft dome with creases running over it, not two alike
    r = np.random.default_rng(seed); u = np.linspace(0, 2 * PI, nu + 1); v = np.linspace(0, 1, nv + 1); U, V = np.meshgrid(u, v); X, Z = np.cos(U) * np.cos(V * PI / 2) ** .7, np.sin(U) * np.cos(V * PI / 2) ** .7; Y = np.sin(V * PI / 2); F = 0
    for i in range(5): a, f, p = r.uniform(0, PI), r.uniform(4, 8.5), r.uniform(0, 6); F = F + (1 - 2 * np.abs(np.sin((X * math.cos(a) + Z * math.sin(a)) * f / 2 + Y * r.uniform(-1, 1) + p))) * (.055, .05, .04, .035, .03)[i] * 1.6
    lump = 1 + .16 * np.sin(U * 2 + r.uniform(0, 6)) + .1 * np.sin(U * 3 + r.uniform(0, 6)); k = 1 + F; P = np.stack([X * k * lump * w / 2, np.maximum(0, Y * k * h * (1 + .22 * X * r.uniform(-1, 1))), Z * k * lump * d / 2], -1); P[:, -1] = P[:, 0]; P[-1] = P[-1].mean(0)
    du = np.gradient(P, axis=1); du[:, 0] = du[:, -1] = (P[:, 1] - P[:, -2]) / 2; N = np.cross(np.gradient(P, axis=0), du); N /= np.maximum(1e-9, np.linalg.norm(N, axis=-1, keepdims=True)); s = np.sign((N * (P - [0, h * .3, 0])).sum()) or 1; N = N * s; N[-1] = [0, 1, 0]
    t = np.stack([X * w, Z * d], -1) * 1.5 + r.random(2)   # drawn from the outside only: rows and columns must turn the way quad's do
    if s > 0: P, N, t = P[:, ::-1], N[:, ::-1], t[:, ::-1]
    with R.frame(x, y, z, yaw): R.grid(P, N, t, surf, col, two=True)
