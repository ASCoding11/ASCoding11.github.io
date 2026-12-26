"""The Public Library's main reading room, after the real one (1911), a tenth smaller: up from Fifth Avenue through the catalogue room, past the delivery desk behind its carved screen, and out into the
north hall: red tiles, long tables with brass lamps, books to the ceiling's foot, painted clouds between gilded beams. js/rooms/library.js. x: + is south, z: + is west (the park).
One walks the north half; the south hall is there above the screen (ceiling, windows, lamps), its doors are shut.
Lamps: group A the chandeliers and the tables' lamps, group B what burns after closing. Daylight comes by R.window."""
from kit import *; from stuff import *; from grand import *
from rooms.church import headed, archring
from rooms.subway import fq
from rooms.stacks import spines
from rooms.museum import glowline
from PIL import ImageFilter
from shapely.geometry import Polygon
from shapely.ops import unary_union
PI = math.pi; X = 43.0; Z0, Z1 = 10.0, 34.0; ZM = 22.0; H = 15.6; SCR = 5.7; BAYS = [0] + [s * (10.2 + 7 * k) for k in range(5) for s in (-1, 1)]; WW, WY0, WY1 = 4.2, 6.3, 12.9
GF = 3.05; GD = 1.25; SD = .6   # the gallery: its floor, how far it stands out; the shelves under it
WD, WM, WK = '#7d5434', '#64412a', '#432a1a'; ST, ST2 = '#e2d6bb', '#d2c4a4'; TX = [-9.6 - 2.95 * i for i in range(11)]; TL = 7.0; TZ = (ZM - 1.85 - TL / 2, ZM + 1.85 + TL / 2); GO = '#b98d40'
def wood(R, x, y, z, w, h, d, t=WD, **k): return R.box(x, y, z, w, h, d, 'walnut', t, bevel=k.pop('bevel', .008), **k)
def stone(R, x, y, z, w, h, d, t=ST, **k): R.box(x, y, z, w, h, d, 'plaster', t, bevel=k.pop('bevel', .02), **k)
# ------------------------------------------------------------------ pictures
def sky(k, w=560, h=380):   # painted clouds at evening, going brown with age
    r = np.random.default_rng(40 + k); yy, xx = np.mgrid[0:h, 0:w] / h; n = 0
    for o in range(6): q = 2 ** o; g = Image.fromarray(r.random((int(3 * q) + 3, int(4 * q) + 3)).astype(np.float32)).resize((w, h), Image.BICUBIC); n = n + np.asarray(g) * .6 ** o
    n = (n - n.min()) / (n.max() - n.min()); c = np.clip((n - .36) * 2.0, 0, 1)[..., None]; lit = np.clip((n - np.roll(n, 14, 0)) * 5 + .55, 0, 1)[..., None]; blue = np.array([112, 134, 146.]) * (1.06 - .22 * yy[..., None]); cl = np.array([142, 122, 114.]) * (1 - lit) + np.array([222, 204, 176.]) * lit; a = blue * (1 - c) + cl * c; e = np.minimum(np.minimum(xx, w / h - xx), np.minimum(yy, 1 - yy)); a = a * (.62 + .38 * np.clip(e * 6, 0, 1))[..., None]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))
def gilt(d, P, w=4, c='#c99a48'): d.line([(x + 2, y + 2) for x, y in P], fill='#1d110a', width=w, joint='curve'); d.line(P, fill=c, width=w, joint='curve'); d.line([(x - 1, y - 1) for x, y in P], fill='#e8c57c', width=1)
def leaf(d, cx, cy, a, L, W, c='#b98a3e'): P = [(cx + math.cos(a) * L * t - math.sin(a) * W * s * math.sin(PI * t) , cy + math.sin(a) * L * t + math.cos(a) * W * s * math.sin(PI * t)) for s, T in ((1, np.linspace(0, 1, 7)), (-1, np.linspace(1, 0, 7))) for t in T]; d.polygon([(x + 2, y + 2) for x, y in P], fill='#1d110a'); d.polygon(P, fill=c); d.line([(cx, cy), (cx + math.cos(a) * L * .9, cy + math.sin(a) * L * .9)], fill='#ecca84', width=1)
def relief(im, k=1.0):   # carved, not painted: lit from one side, darker in the hollows, rubbed gold
    a = np.asarray(im).astype(float); h = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(2.2))).astype(float); g = (np.roll(h, 2, 0) - np.roll(h, -2, 0)) + (np.roll(h, 2, 1) - np.roll(h, -2, 1)); r = np.random.default_rng(1); n = np.asarray(Image.fromarray(r.random((im.height // 9, im.width // 9)).astype(np.float32)).resize(im.size, Image.BICUBIC)); a = a * (.62 + .42 * n)[..., None] * k - g[..., None] * np.array([.62, .5, .3]); return Image.fromarray(a.clip(0, 255).astype(np.uint8))
def rosette():   # one square field of the ceiling
    im = Image.new('RGB', (200, 200), '#33201a'); d = ImageDraw.Draw(im); [d.rectangle([q, q, 199 - q, 199 - q], outline=c, width=w) for q, c, w in ((3, '#6a4a28', 5), (14, '#1d110a', 4), (22, '#8a662f', 3))]
    for sx in (0, 1):
        for sy in (0, 1): [leaf(d, 30 + sx * 140, 30 + sy * 140, (PI / 4 + sx * PI / 2) * (1 if not sy else -1) + o, 30, 6, '#7c5a2c') for o in (-.5, 0, .5)]
    d.ellipse([38, 38, 162, 162], fill='#2a1810', outline='#8a662f', width=4)
    for n_, L, W, c, o in ((12, 56, 11, '#7c5a2c', 0), (8, 42, 12, '#97712f', .2), (6, 26, 10, '#ab8440', 0)): [leaf(d, 100, 100, i * 2 * PI / n_ + o, L, W, c) for i in range(n_)]
    d.ellipse([89, 89, 111, 111], fill='#b8904a', outline='#3a2412', width=2); return relief(im)
def scroll():   # a running branch, for the long friezes
    im = Image.new('RGB', (480, 120), '#40261a'); d = ImageDraw.Draw(im); [d.line([0, y, 480, y], fill=c, width=3) for y, c in ((4, '#a87c3a'), (115, '#a87c3a'), (10, '#1d110a'), (109, '#1d110a'))]
    gilt(d, [(x, 60 + 26 * math.sin(x / 480 * 4 * PI)) for x in range(0, 481, 8)], 5)
    for i in range(4):
        cx, s = 60 + i * 120, 1 if i % 2 else -1; gilt(d, [(cx + (30 - t * 3.6) * math.cos(t * .9 + i * PI), 60 + s * 6 + (30 - t * 3.6) * math.sin(t * .9 + i * PI) * .9) for t in np.linspace(0, 7.4, 26)], 4); [leaf(d, cx, 60 + s * 6, a, 17, 6, '#d8ac58') for a in np.arange(6) * PI / 3]; leaf(d, cx + 50, 60, s * .8, 30, 9); leaf(d, cx + 50, 60, PI + s * .8, 30, 9)
    return relief(im, .95)
def cartouche():   # a shield between two wings and garlands
    im = Image.new('RGB', (480, 300), '#4a2c1a'); d = ImageDraw.Draw(im); [d.rectangle([q, q, 479 - q, 299 - q], outline=c, width=w) for q, c, w in ((5, '#a87c3a', 4), (15, '#1d110a', 4))]
    for s in (-1, 1): [leaf(d, 240 + s * 34, 150, (0 if s > 0 else PI) + s * (-1.05 + i * .24), 176 - i * 15, 13, ('#b98a3e', '#c99a48')[i % 2]) for i in range(8)]; gilt(d, [(240 + s * (40 + 170 * t), 212 + 46 * math.sin(PI * t)) for t in np.linspace(0, 1, 20)], 9); [leaf(d, 240 + s * (40 + 170 * t), 212 + 46 * math.sin(PI * t), PI / 2, 24, 9) for t in np.linspace(.08, .92, 7)]
    P = [(240 + x, 150 + y) for x, y in ((-46, -62), (0, -78), (46, -62), (50, 0), (34, 46), (0, 74), (-34, 46), (-50, 0))]; d.polygon([(x + 4, y + 4) for x, y in P], fill='#1d110a'); d.polygon(P, fill='#8c5a30'); gilt(d, P + P[:1], 6); d.polygon([(206, 128), (240, 138), (274, 128), (274, 172), (240, 182), (206, 172)], fill='#efe3c4'); d.line([(240, 138), (240, 182)], fill='#6d4224', width=3); [d.line([(240 + s * 6, 144 + i * 8), (240 + s * 29, 136 + i * 8)], fill='#9a8460', width=2) for i in range(5) for s in (-1, 1)]; return relief(im, .92)
def daywin(w, h, park, seed):   # what stands outside: towers in the haze over the park's trees, or the court's other wall
    r = np.random.default_rng(seed); s = 2; im = Image.new('RGB', (w * s, h * s)); d = ImageDraw.Draw(im); W_, H_ = w * s, h * s; [d.line([0, y, W_, y], fill=(int(204 + 22 * y / H_), int(220 + 12 * y / H_), int(238 - 4 * y / H_))) for y in range(H_)]
    if park:
        for k, (n, c, lo) in enumerate(((7, (186, 200, 214), .30), (5, (160, 172, 184), .5))):
            x = -20
            while x < W_: q = int(W_ * (.12 + .16 * r.random())); t = int(H_ * (lo + .22 * r.random())); d.rectangle([x, t, x + q, H_], fill=c); [d.rectangle([x + 6 + i * 13, t + 10 + j * 17, x + 12 + i * 13, t + 20 + j * 17], fill=tuple(int(v * .87) for v in c)) for i in range(max(0, (q - 12) // 13)) for j in range(int((H_ - t) / 17))]; x += q + int(r.integers(0, 30))
        for _ in range(1500): x, q = r.random() * W_, 8 + r.random() * 22; y = H_ * (.93 + .09 * r.random()) - 18 * math.sin(x / 47.); g = .7 + .5 * r.random(); g *= .55 + .45 * min(1, (H_ - y) / (H_ * .1)); d.ellipse([x - q * .6, y - q * .5, x + q * .6, y + q * .5], fill=(int(128 * g), int(140 * g), int(112 * g)))
    else:
        d.rectangle([0, H_ * .34, W_, H_], fill='#d6d0c0'); [d.rectangle([0, y, W_, y + 8], fill='#bdb6a4') for y in (H_ * .34, H_ * .40)]; [(d.rectangle([W_ * (i + .5) / 3 - 40, H_ * .52, W_ * (i + .5) / 3 + 40, H_], fill='#8f979c'), d.ellipse([W_ * (i + .5) / 3 - 40, H_ * .52 - 40, W_ * (i + .5) / 3 + 40, H_ * .52 + 40], fill='#8f979c')) for i in range(3)]
    return im.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.1))
def crystal():   # strings of cut glass with the bulbs behind them
    im = Image.new('RGB', (512, 64), '#d8a75c'); d = ImageDraw.Draw(im); r = np.random.default_rng(8)
    for i in range(64):
        x = i * 8; b = .72 + .28 * math.cos(i * PI / 4); [d.ellipse([x, y, x + 7, y + 9], fill=tuple(int(v * b * (.8 + .3 * r.random())) for v in (255, 238, 196)), outline='#a8743a') for y in range(0, 64, 9)]
    return im
def lantern():   # behind the screen's panes: a lit passage, people and shelves as shadows in old glass
    im = Image.new('RGB', (180, 200)); d = ImageDraw.Draw(im); [d.line([0, y, 180, y], fill=tuple(int(v * (1.02 - .55 * (y / 200) ** 1.3)) for v in (226, 176, 104))) for y in range(200)]; r = np.random.default_rng(4)
    for x, y, q in ((40, 26, 26), (132, 34, 20)): [d.ellipse([x - q * k, y - q * k, x + q * k, y + q * k], fill=c) for k, c in ((1, '#ecc27a'), (.6, '#f8dca0'), (.3, '#fff2d0'))]
    d.rectangle([0, 128, 180, 200], fill='#7a5228'); [d.rectangle([i * 9, 134 + int(r.integers(0, 12)), i * 9 + 7, 164], fill=('#8a4a2c', '#5b5a3c', '#a07a40', '#4a3a30')[int(r.integers(4))]) for i in range(20)]; [d.rectangle([i * 9, 172 + int(r.integers(0, 10)), i * 9 + 7, 198], fill=('#6a3a24', '#4b4a34', '#80602f', '#3a2e28')[int(r.integers(4))]) for i in range(20)]
    d.ellipse([88, 84, 108, 108], fill='#6a4826'); d.polygon([(80, 200), (82, 118), (98, 108), (114, 118), (118, 200)], fill='#5a3c22'); return im.filter(ImageFilter.GaussianBlur(3))
def land(k):   # small landscapes: a sky, hills or water, one thing in them
    im = sky(6 + k, 400, 480); d = ImageDraw.Draw(im); a = np.asarray(im).astype(float) * 1.25; im = Image.fromarray(a.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); r = np.random.default_rng(70 + k)
    for j, c in enumerate(((112, 124, 118), (104, 112, 78), (84, 82, 50))): y0 = 290 + j * 52; d.polygon([(0, 480)] + [(x, y0 + 26 * math.sin(x / (60 + 30 * j) + k * 2 + j) + 6 * r.random()) for x in range(0, 401, 10)] + [(400, 480)], fill=c)
    x = 90 + k * 40; (d.polygon([(x, 300), (x + 40, 300), (x + 40, 236), (x + 20, 214), (x, 236)], fill='#cdb892') if k % 2 else [d.ellipse([x + 30 * math.cos(t) - 26, 262 + 26 * math.sin(t) - 24, x + 30 * math.cos(t) + 26, 262 + 26 * math.sin(t) + 24], fill=c) for t, c in ((0, '#4c5432'), (2, '#5e683c'), (4, '#6d7646'))]); return im.filter(ImageFilter.GaussianBlur(1))
def drawers():   # the card catalogue: a hundred small brass pulls
    im = Image.new('RGB', (420, 420), WK); d = ImageDraw.Draw(im)
    for j in range(10):
        for i in range(7): x, y = i * 60, j * 42; c = 128 + (i * 7 + j * 13) % 5 * 4; d.rectangle([x + 2, y + 2, x + 57, y + 39], fill=(c, int(c * .62), int(c * .35))); d.line([x + 2, y + 2, x + 57, y + 2], fill='#b9834e', width=2); d.line([x + 2, y + 39, x + 57, y + 39], fill='#3a2212', width=2); d.rectangle([x + 15, y + 8, x + 45, y + 19], fill='#efe6cd', outline='#a8813c', width=2); d.line([x + 20, y + 13, x + 38, y + 13], fill='#5a4a3a'); d.ellipse([x + 24, y + 24, x + 36, y + 34], fill='#c39a4c', outline='#5a3c18')
    return im
def harbour():   # the map in the glass case: our own, of a town at the point of an island, as somebody might have drawn it in 1660
    im = Image.new('RGB', (900, 620), '#dcc698'); a = np.array(im).astype(float); r = np.random.default_rng(5); n = np.asarray(Image.fromarray(r.random((24, 34)).astype(np.float32)).resize((900, 620), Image.BICUBIC)); a *= (.88 + .2 * n)[..., None]; im = Image.fromarray(a.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); I = '#4a2f1c'; d.rectangle([14, 14, 886, 606], outline=I, width=3); d.rectangle([22, 22, 878, 598], outline=I, width=1)
    P = [(60, 60), (190, 78), (330, 66), (500, 92), (640, 140), (742, 210), (800, 300), (770, 372), (660, 430), (520, 470), (360, 486), (190, 478), (60, 500)]; d.polygon(P, fill='#c3b27c'); d.line(P, fill=I, width=3, joint='curve')
    for q in range(1, 6): d.line([(x + q * 7 * (1 if x > 400 else .3), y + q * 7 * (1 if y > 280 else -1)) for x, y in P], fill='#8aa0a0', width=1)
    d.line([(300, 66), (300, 486)], fill=I, width=5); [d.rectangle([294, y, 306, y + 10], fill=I) for y in range(72, 480, 34)]
    for i in range(7):
        for j in range(6):
            x, y = 340 + i * 58, 120 + j * 56 + (i % 2) * 8
            if 180 < y + i * 9 < 470 - i * 14 or i < 4: [(d.rectangle([x + k * 15, y, x + k * 15 + 11, y + 12], fill=('#a8553a', '#b9743f')[(i + j + k) % 2], outline=I)) for k in range(3)]; d.ellipse([x + 6, y + 18, x + 20, y + 32], fill='#6f8250'); d.ellipse([x + 26, y + 19, x + 38, y + 31], fill='#7d8e58')
    d.polygon([(700, 240), (742, 226), (760, 262), (748, 300), (704, 292)], fill='#b9a27a', outline=I); d.rectangle([716, 250, 740, 278], fill='#8c4a30', outline=I); d.line([(728, 250), (728, 214)], fill=I, width=2); d.polygon([(728, 214), (750, 220), (728, 227)], fill='#c8772f')
    for x, y, q in ((820, 470, 1.3), (640, 540, 1), (850, 180, .9)): d.polygon([(x - 26 * q, y), (x + 26 * q, y), (x + 18 * q, y + 12 * q), (x - 18 * q, y + 12 * q)], fill='#6d4224', outline=I); [d.polygon([(x + o * q, y - 4), (x + o * q, y - 34 * q), (x + (o + 15) * q, y - 9 * q)], fill='#f0e4c4', outline=I) for o in (-16, 2)]
    d.rectangle([60, 520, 420, 590], fill='#ead9ae', outline=I, width=2); text(d, (240, 545), 'THE TOWN AT THE POINT', font('PlayfairDisplay', 25), I); text(d, (240, 573), 'as it lay in the year 1660', font('PlayfairDisplay', 16), I); [d.line([(500 + 40 * math.cos(t), 550 + 40 * math.sin(t)), (500, 550)], fill=I, width=2 if i % 2 == 0 else 1) for i, t in enumerate(np.arange(8) * PI / 4)]; return im
def ticketboard():   # the numbers whose books have come up; the lit ones are a part of their own
    im, d = pic(560, 220, '#17120d'); [d.rectangle([14 + i * 90, 50 + j * 54, 94 + i * 90, 98 + j * 54], fill='#251c14', outline='#5a4022', width=2) for i in range(6) for j in range(3)]; text(d, (280, 26), 'YOUR BOOK IS HERE', font('PlayfairDisplay', 26), '#d8ac58'); [text(d, (54 + i * 90, 75 + j * 54), str(201 + i + j * 6), font('Oswald', 30), '#6b5230') for i in range(6) for j in range(3)]; return im
# ------------------------------------------------------------------ things
def shelf(R, xa, xb, y0, n, dep, seed, z=0, h=.335, foot=True, top=True):   # an open bookcase in a wall's own frame, its back at z: n boards of books between uprights
    w = xb - xa; m = max(1, round(w / 1.9)); b = w / m; zf = z + dep; r = np.random.default_rng(seed); y1 = y0 + n * h + .08
    wood(R, (xa + xb) / 2, y0, z + dep / 2, w, .09 if foot else .04, dep, WM, skip='nb', bevel=0)
    for j in range(n):
        y = y0 + .09 + j * h; wood(R, (xa + xb) / 2, y - .024, z + dep / 2, w, .024, dep - .01, WD, skip='newb' if j == 0 else 'new', bevel=0)
        for i in range(m): k = int(r.integers(0, 10)); a, c = xa + i * b + .03, xa + (i + 1) * b - .03; R.decal(f'bk{k}', (a, y, zf - .07), (c, y, zf - .07), (c, y + h - .025, zf - .07), (a, y + h - .025, zf - .07))
    [wood(R, xa + i * b, y0, z + dep / 2 + .006, .07, y1 - y0, dep, WD, skip='ntb', bevel=.004) for i in range(m + 1)]
    if top: wood(R, (xa + xb) / 2, y1, z + dep / 2 + .02, w + .1, .1, dep + .06, WD, skip='n', bevel=.015)
    return y1
def rail(R, xa, xb, y, z):   # the gallery's bronze railing
    m, w = (xa + xb) / 2, xb - xa; n = round(w / .17); R.box(m, y + .93, z, w, .05, .07, 'brass', '#6f5630', bevel=.012, skip='ew'); R.box(m, y + .1, z, w, .03, .04, 'iron', '#3a3026', bevel=0, skip='ew'); R.box(m, y + .74, z, w, .025, .035, 'iron', '#3a3026', bevel=0, skip='ew')
    [R.box(xa + (i + .5) * w / n, y + .1, z, .018, .84 if i % 6 else .86, .018, 'iron', '#3a3026', bevel=0, skip='tb') for i in range(n)]; [R.box(xa + i * w / max(1, round(w / 3.5)), y, z, .07, 1.02, .07, 'brass', '#6f5630', bevel=.01, skip='b') for i in range(max(1, round(w / 3.5)) + 1)]
def tlamp(R, x, z, y=.78):   # a brass reading lamp: a turned foot, a wide shade
    R.lathe([(0, 0), (.095, 0), (.1, .02), (.045, .05), (.02, .09), (.028, .16), (.014, .22), (.012, .42)], x, y, z, 'brass', '#a8843e', 8); R.lathe([(.205, .33), (.2, .345), (.095, .5), (.03, .515), (0, .53)], x, y, z, 'brass', '#b7903f', 12); R.lathe([(.198, .336), (.09, .49), (0, .49)], x, y, z, 'paint', '#ffe2ae', 12, glow=2.2, lamp='A', inside=True); R.spot((x, y + .4, z), (0, -1, 0), 1.0, '#ffdca6', 62, .35, .05)
def chair(R, x, z, yaw):   # bent wood: a round back, four legs. It faces yaw
    with R.frame(x, 0, z, yaw):
        O = WM; R.box(0, .435, 0, .43, .035, .41, 'walnut', WD, bevel=0); [R.box(sx * .18, 0, sz * .17, .036, .435, .036, 'walnut', O, bevel=0, skip='tb') for sx in (-1, 1) for sz in (-1, 1)]
        a = np.linspace(-1.25, 1.25, 6); q = lambda rr, y: [(math.sin(t) * rr, y + .05 * math.cos(t), -math.cos(t) * rr * .92 + .06) for t in a]; N = [(-math.sin(t), 0, math.cos(t)) for t in a]; uv = np.stack(np.meshgrid(np.linspace(0, .3, 6), [0, .05]), -1)
        R.grid([q(.235, .74), q(.235, .84)], [N, N], uv, 'walnut', WD); R.grid([q(.265, .74)[::-1], q(.265, .84)[::-1]], [[(-n[0], 0, -n[2]) for n in N[::-1]]] * 2, uv, 'walnut', WD); R.grid([q(.235, .84), q(.265, .84)], np.broadcast_to((0, 1., 0), (2, 6, 3)), uv, 'walnut', WD)
        [R.box(sx * .1, .47, -.17, .035, .32, .02, 'walnut', O, bevel=0, skip='tb', tilt=-.08) for sx in (-1, 0, 1)]; [R.box(sx * .2, .47, .02, .03, .29, .03, 'walnut', O, bevel=0, skip='tb') for sx in (-1, 1)]
def table_(R, x, zc, k):   # a long table across the hall: a thick oak top on three carved trestles, four lamps, what people have in front of them
    e = -1 if zc < ZM else 1; r = np.random.default_rng(900 + k); R.box(x, .7, zc, 1.22, .075, TL, 'walnut', '#8f5c34', bevel=.014, turn=True); R.box(x, .6, zc, .98, .1, TL - .5, 'walnut', WM, bevel=0, skip='tb', turn=True); R.solid(x, 0, zc, 1.3, .78, TL, 0, 'wood', cover=True)
    for i, z in enumerate((zc - e * (TL / 2 - .34), zc, zc + e * (TL / 2 - .34))):
        R.box(x, 0, z, .96, .1, .3, 'walnut', WM, bevel=.012, skip='b'); R.box(x, .1, z, .74, .5, .16, 'walnut', WD, bevel=.01, skip='tb'); 
        if i == 0: [R.lathe([(.05, .1), (.1, .16), (.085, .3), (.05, .44), (.08, .52), (.1, .6)], x + s * .4, 0, z, 'walnut', WD, 8) for s in (-1, 1)]; R.box(x, .22, z - e * .09, .34, .28, .02, 'walnut', '#9a6a3c', bevel=.008, skip='b')
    [tlamp(R, x, zc - TL / 2 + (i + .5) * TL / 4) for i in range(4)]
    for i in range(5):
        for s in (-1, 1):
            z = zc - TL / 2 + (i + .5) * TL / 5; out = .10 * r.random(); chair(R, x + s * (.80 + out), z, -s * PI / 2 + (r.random() - .5) * .3); q = r.random(); px = x + s * .36
            if q < .3: R.box(px, .776, z, .30, .02, .23, 'paper', '#efe7d2', yaw=PI / 2 + (r.random() - .5) * .4, bevel=0, skip='b'); R.box(px, .795, z, .012, .003, .23, 'paper', '#a89a80', yaw=PI / 2, bevel=0, skip='b')
            elif q < .5: [R.box(px + (r.random() - .5) * .03, .776 + j * .034, z + .1, .17, .032, .24, 'paper', ('#5b2b25', '#27384a', '#3f4a35', '#94763c', '#7a6a48')[int(r.integers(5))], yaw=(r.random() - .5) * .5, bevel=0, skip='b') for j in range(int(r.integers(1, 5)))]
            elif q < .62: R.box(px + s * .03, .776, z, .22, .014, .32, 'steel', '#8d9296', bevel=0, skip='b'); R.box(px - s * .09, .786, z, .012, .21, .32, 'plastic', '#26282b', bevel=0, tilt=0)
def chandelier_(R, x, z, n=14, fine=True):   # three rings of glass under a bronze crown, on chains from the ceiling
    y = 7.7; G = '#ffe6b4'; R.lathe([(1.02, .0), (1.06, .04), (1.06, .1), (.98, .14)], x, y, z, 'brass', '#a07a38', n)
    for r1, r0, y1, y0 in ((1.02, .96, .02, -.17), (.72, .62, -.2, -.42), (.42, .25, -.44, -.72)): a_ = np.linspace(0, 2 * PI, n + 1); Q = np.array([(r0 * .78, y0 - .05), (r0, y0), (r1, y1)]); R.grid(np.stack([x + np.outer(Q[:, 0], np.sin(a_)), np.repeat(y + Q[:, 1:], n + 1, 1), z + np.outer(Q[:, 0], np.cos(a_))], -1), np.stack([np.tile(np.sin(a_), (3, 1)), np.full((3, n + 1), -.3), np.tile(np.cos(a_), (3, 1))], -1), np.stack(np.meshgrid(np.linspace(0, 1, n + 1), [0, .15, 1]), -1), 'paper', None, print_='cry', glow=2.4, lamp='A'); R.lathe([(r1 + .015, y1 - .02), (r1 + .015, y1 + .03)], x, y, z, 'brass', '#a07a38', n)
    R.lathe([(0, -.95), (.07, -.9), (.1, -.8), (.03, -.72)], x, y, z, 'brass', GILT, 8); R.lathe([(0, .02), (1.0, .02)][::-1], x, y, z, 'brass', '#7a5c2c', n) if fine else None
    if fine: [R.lathe([(0, .1), (.05, .15), (.055, .2), (0, .27)], x + 1.02 * math.cos(a), y, z + 1.02 * math.sin(a), 'paint', '#fff0cc', 5, glow=5, lamp='A') for a in np.arange(20) * PI / 10]
    R.lathe([(.05, 3.0), (.16, 3.1), (.1, 3.3), (.03, 3.4)], x, y, z, 'brass', '#a07a38', 8); [R.tube([(x + .98 * math.cos(a), y + .1, z + .98 * math.sin(a)), (x + .1 * math.cos(a), y + 3.12, z + .1 * math.sin(a))], .012, 'brass', '#6f5630', n=4, caps=False) for a in np.arange(6) * PI / 3]; R.tube([(x, y + 3.3, z), (x, H - .3, z)], .018, 'brass', '#6f5630', n=4, caps=False)
    R.spot((x, y - 1.3, z), (0, -1, 0), 17, '#ffe4bc', 89, .8, .25); R.spot((x, y + .75, z), (0, 1, 0), 9, '#ffdca6', 80, .7, .4)
# ------------------------------------------------------------------ the hall
def longwall(R, west):   # in its own frame: the hall on +z
    with R.frame(0, 0, Z1 if west else Z0, PI if west else 0):
        t = np.linspace(0, PI, 21); r0 = WW / 2; sg = 1 if west else -1   # sg: how the frame's x runs against the room's
        head = lambda xc, g=0: [(xc - r0 - g, WY0 - g)] + [(xc - (r0 + g) * math.cos(a), WY1 - r0 + (r0 + g) * math.sin(a)) for a in t] + [(xc + r0 + g, WY0 - g)]
        cuts = [Polygon([(-x, y) for x, y in head(b)]) for b in BAYS]
        if not west: cuts.append(Polygon([(-1.3, 0), (1.3, 0), (1.3, 4.0), (-1.3, 4.0)]))
        with R.upright(0, back=True):
            for a, b in ((-X, -SCR), (-SCR, SCR), (SCR, X)): R.poly([(a, 0), (b, 0), (b, H), (a, H)], 0, 'plaster', ST, cut=unary_union(cuts))
        for b in BAYS:
            P = np.array(head(b) + [(b - r0, WY0)]); inside = b * -sg < 0 or b == 0
            for i in range(len(P) - 1): fq(R, (*P[i], 0), (*P[i + 1], 0), (*P[i + 1], -.75), (*P[i], -.75), (b, 10, -.4), 'plaster', ST2)
            archring(R, b, WY1 - r0, 0, 0, r0 + .12, .5, .16, 'plaster', ST, n=18, foot=0); archring(R, b, WY1 - r0, 0, 0, r0 + .04, .1, .22, 'plaster', ST2, n=18, foot=0); [stone(R, b + s * (r0 + .4), WY0 - .3, .08, .62, WY1 - r0 - WY0 + .1, .16, ST, skip='nb') for s in (-1, 1)]; [stone(R, b + s * (r0 + .4), WY1 - r0 - .25, .12, .74, .28, .26, ST2, skip='n') for s in (-1, 1)]; stone(R, b, WY1 + .06, .2, .42, .72, .34, ST2, skip='n', bevel=.05)
            for i in range(1, 6): x = b - r0 + i * WW / 6; h = WY1 - r0 + math.sqrt(max(0, r0 * r0 - (x - b) ** 2)); R.box(x, WY0, -.6, .1 if i == 3 else .05, h - WY0, .08, 'iron', '#23282a', bevel=0, skip='tbn')
            for j in range(1, 8): y = WY0 + j * .86; q = r0 if y < WY1 - r0 else math.sqrt(max(.01, r0 * r0 - (y - WY1 + r0) ** 2)); R.box(b, y, -.6, 2 * q, .05 if j != 5 else .1, .08, 'iron', '#23282a', bevel=0, skip='ewn')
            R.window((b - r0, WY0, -.54), (b + r0, WY0, -.54), (b + r0, WY1 - .5, -.54), (b - r0, WY1 - .5, -.54), (6, 8), 2.0 if west else 1.5); headed(R, 'x', b, WY0, WY1, -.74, WW, 0, 0, 'dwp' if west else 'dwc').tint = np.array((.035, .05, .085)); R.G2.append((R.M[-1].copy(), lambda b=b: headed(R, 'x', b, WY0, WY1, -.72, WW, 0, 1.35 if west else 1.1, 'dwp' if west else 'dwc')))
        # flat piers between the bays, their joints, a moulding, the cornice
        for p in [s * (6.7 + 7 * k) for k in range(6) for s in (-1, 1)]:
            x = min(max(p, -X + .55), X - .55); w = 1.5 if abs(p) < X - 1 else 1.1; stone(R, x, GF, .09, w, 10.5 - .0, .18, ST, skip='nb')
        for a, b in [(b0 + r0 + .74, b1 - r0 - .74) for b0, b1 in zip(sorted(BAYS)[:-1], sorted(BAYS)[1:])]: courses(R, (b, .0), (a, .0), 5.0, 13.2, .56, '#8c7c5e', .004)
        stone(R, 0, 13.55, .1, 2 * X, .12, .2, ST2, skip='new'); stone(R, 0, 14.35, .16, 2 * X, .16, .32, ST2, skip='new'); stone(R, 0, 14.72, .3, 2 * X, .2, .6, ST, skip='new'); stone(R, 0, 14.92, .38, 2 * X, .7, .76, ST2, skip='newt'); n = 120; [R.box(-X + (i + .5) * 2 * X / n, 14.51, .3, .3, .21, .28, 'plaster', ST2, bevel=0, skip='nt') for i in range(n)]
        # shelves, the gallery over them, more books under the windows. Only in the hall one walks in
        lo, hi = (SCR + .3, X) if sg > 0 else (-X, -SCR - .3)
        for a, b in ([(lo, hi)]):
            shelf(R, a, b, 0, 8, SD, 11 + west, h=.34, top=False); R.solid((a + b) / 2, 0, SD / 2, b - a, GF, SD, 0, 'wood'); wood(R, (a + b) / 2, 2.82, GD / 2, b - a, .23, GD, WD, skip='nt', bevel=.02); R.quad((a, GF, GD), (b, GF, GD), (b, GF, 0), (a, GF, 0), 'oak', WD); rail(R, a, b, GF, GD - .06)
            glowline(R, (a + .3, 2.8, SD + .1), (a + .3, 2.8, SD + .18), (b - .3, 2.8, SD + .18), (b - .3, 2.8, SD + .1), 5, '#ffdca6')
        for b in BAYS:
            if lo < b < hi: shelf(R, b - 2.3, b + 2.3, GF, 7, .34, int(abs(b) * 10) + 3 * west, h=.36)
            if lo < b < hi and b + 3.5 * sg < hi and b + 3.5 * sg > lo: x = b + 3.5 * sg; wood(R, x, GF, .24, 1.1, 2.3, .12, WM, skip='nb'); [wood(R, x, GF + yy, .3, .74, hh, .03, WD, skip='n', bevel=.012) for yy, hh in ((.2, .8), (1.15, .95))]
def endwall(R, s):   # s: -1 the north end, where the aisle ends in a door under an arch; +1 far away over the screen
    with R.frame(s * X, 0, ZM, -s * PI / 2):
        W2 = (Z1 - Z0) / 2; t = np.linspace(0, PI, 21); r0 = 2.7; y0, y1 = 4.2, 12.6; A = [(-r0, y0)] + [(-r0 * math.cos(a), y1 - r0 + r0 * math.sin(a)) for a in t] + [(r0, y0)]
        with R.upright(0, back=True): R.poly([(-W2, 0), (W2, 0), (W2, H), (-W2, H)], 0, 'plaster', ST, cut=Polygon(A))
        P = np.array(A + [(-r0, y0)]); [fq(R, (*P[i], 0), (*P[i + 1], 0), (*P[i + 1], -.6), (*P[i], -.6), (0, 9, -.3), 'plaster', ST2) for i in range(len(P) - 1)]; headed(R, 'x', 0, y0, y1, -.55, 2 * r0, 0, 0, 'dwc').tint = np.array((.24, .21, .17))
        [R.box(-r0 + i * r0 / 4, y0, -.45, .05 if i % 2 else .1, y1 - r0 + math.sqrt(max(0, r0 * r0 - (-r0 + i * r0 / 4) ** 2)) - y0, .07, 'iron', '#23282a', bevel=0, skip='tbn') for i in range(1, 8)]; [R.box(0, y0 + j * .95, -.45, 2 * (r0 if y0 + j * .95 < y1 - r0 else math.sqrt(max(.01, r0 * r0 - (y0 + j * .95 - y1 + r0) ** 2))), .05, .07, 'iron', '#23282a', bevel=0, skip='ewn') for j in range(1, 9)]
        archring(R, 0, y1 - r0, 0, 0, r0 + .1, .55, .18, 'plaster', ST, n=20, foot=0); [stone(R, q * (r0 + .4), y0, .09, .64, y1 - r0 - y0, .18, ST, skip='nb') for q in (-1, 1)]; stone(R, 0, y1 + .05, .22, .5, .85, .36, ST2, skip='n', bevel=.05); [stone(R, q * 6.4, GF, .12, 2.2, 10.5, .24, ST, skip='nb') for q in (-1, 1)]; [courses(R, (b, 0), (a, 0), 5.0, 13.2, .56, '#8c7c5e', .004) for a, b in ((-W2 + .3, -7.5), (-5.3, -3.5), (3.5, 5.3), (7.5, W2 - .3))]
        for y, h, d, c in ((13.55, .12, .2, ST2), (14.35, .16, .32, ST2), (14.72, .2, .6, ST), (14.92, .7, .76, ST2)): stone(R, 0, y, d / 2, 2 * W2, h, d, c, skip='new')
        [R.box(-W2 + (i + .5) * 2 * W2 / 34, 14.51, .3, .3, .21, .28, 'plaster', ST2, bevel=0, skip='nt') for i in range(34)]
        if s > 0: return
        for a, b in ((-W2 + SD, -1.9), (1.9, W2 - SD)): shelf(R, a, b, 0, 8, SD, 77 + int(a), h=.34, top=False); wood(R, (a + b) / 2, 2.82, SD / 2 + .05, b - a, .4, SD + .16, WD, skip='n', bevel=.02); R.solid((a + b) / 2, 0, SD / 2, b - a, 3.2, SD, 0, 'wood'); glowline(R, (a + .3, 2.8, SD + .1), (a + .3, 2.8, SD + .16), (b - .3, 2.8, SD + .16), (b - .3, 2.8, SD + .1), 5, '#ffdca6')
        portal(R, 0, .35, 'STAFF', True)
def portal(R, x, z, name, shut, both=False):   # a carved door-case with a round pediment; its middle on x, its depth round z
    for s in (-1, 1): wood(R, x + s * 1.28, 0, z, .62, 3.2, .7, WD, skip='b', bevel=.02); R.lathe([(.13, 0), (.13, .1), (.1, .16), (.105, 1.2), (.085, 2.3), (.13, 2.42), (.13, 2.5)], x + s * 1.28, .55, z + .4, 'walnut', WM, 10); wood(R, x + s * 1.28, 0, z + .42, .42, .55, .3, WD, skip='bn'); R.solid(x + s * 1.28, 0, z, .62, 3.2, .9, 0, 'wood')
    for s in ((-1, 1) if both else ()): R.lathe([(.13, 0), (.13, .1), (.1, .16), (.105, 1.2), (.085, 2.3), (.13, 2.42), (.13, 2.5)], x + s * 1.28, .55, z - .4, 'walnut', WM, 10); wood(R, x + s * 1.28, 0, z - .42, .42, .55, .3, WD, skip='bs')
    wood(R, x, 2.75, z, 1.96, .45, .6, WM, skip=''); wood(R, x, 3.2, z, 3.5, .34, .98, WD, bevel=.03); wood(R, x, 3.54, z, 3.7, .1, 1.14, WD, bevel=.03); a = np.linspace(0, PI, 15)
    for f in ((1, -1) if both else (1,)):
        with R.frame(x, 3.64, z, 0 if f > 0 else PI):
            with R.upright(.34, back=True): R.poly([(-1.72, 0)] + [(-1.72 * math.cos(q), .95 * math.sin(q)) for q in a] + [(1.72, 0)], 0, 'walnut', WD)
            R.lathe([(0, 0), (.3, 0), (.34, .05), (.2, .08), (0, .1)], 0, 0, 0, 'walnut', WM, 12) if False else R.box(0, .18, .37, .9, .5, .06, 'walnut', WM, bevel=.03, skip='n')
        im = sign(520, 90, '#2a190d', [(name, 'PlayfairDisplay', '#e6be6c', .5, .58)], '#a8813c'); R.decal(im, *[(x + f * p, 2.8 + q, z + f * .305) for p, q in ((-.9, 0), (.9, 0), (.9, .31), (-.9, .31))], size=(260, 45), key='pt' + name[:6], glow=.35)
    P = [(-1.76 * math.cos(q), .99 * math.sin(q)) for q in a]; [R.quad(*[(x + p[0], 3.64 + p[1], zz) for p, zz in ((P[i], z + .42), (P[i + 1], z + .42), (P[i + 1], z - .42 if both else z - .35), (P[i], z - .42 if both else z - .35))], 'walnut', WD) for i in range(14)]
    [R.grid([[(x + p[0], 3.64 + p[1], z + f * .42) for p in P], [(x + p[0] * .9, 3.64 + p[1] * .88, z + f * .42) for p in P]][:: 1 if f > 0 else -1], np.broadcast_to((0, 0, f * 1.), (2, 15, 3)), np.stack(np.meshgrid(np.linspace(0, 2, 15), [0, .1]), -1), 'walnut', WM) for f in ((1, -1) if both else (1,))]
    if shut:
        for s in (-1, 1): wood(R, x + s * .485, 0, z, .95, 2.75, .08, WM, skip='tb'); [[wood(R, x + s * .485, y, z + f * .045, .68, h, .03, WD, bevel=.014, skip='b') for y, h in ((.25, .8), (1.2, 1.3))] for f in ((1, -1) if both else (1,))]; [R.box(x + s * .09, 1.0, z + f * .07, .035, .3, .04, 'brass', GILT, bevel=.008) for f in ((1, -1) if both else (1,))]
        R.solid(x, 0, z, 2, 2.75, .2, 0, 'wood')
def screen(R, s):   # the carved screen between the middle and a hall, seen from both sides
    with R.frame(s * SCR, 0, ZM, PI / 2):   # (x here: + is the avenue's side)
        portal(R, 7.5, 0, 'NORTH HALL' if s < 0 else 'SOUTH HALL', s > 0, True); portal(R, -7.5, 0, 'STAFF' if s < 0 else 'MAPS', True, True)
        for a, b in ((-12, -9.09), (9.09, 12)): wood(R, (a + b) / 2, 0, 0, b - a, 3.5, .4, WD, skip='b'); wood(R, (a + b) / 2, 3.5, 0, b - a + .1, .14, .6, WD, bevel=.02); R.solid((a + b) / 2, 0, 0, b - a, 3.6, .4, 0, 'wood'); [[wood(R, (a + b) / 2 + o, y, f * .21, 1.1, h, .03, WM, bevel=.014, skip='b') for o in (-.68, .68) for y, h in ((.25, .9), (1.35, 1.9))] for f in (-1, 1)]
        n = 7; L = 11.82; b = L / n; wood(R, 0, 0, 0, L, .14, .56, WM, skip='bew', bevel=.02); wood(R, 0, .14, 0, L, .92, .4, WD, skip='bew'); wood(R, 0, 1.06, 0, L, .08, .54, WD, skip='ew', bevel=.02); wood(R, 0, 2.95, 0, L, .12, .5, WM, skip='ew', bevel=.02); wood(R, 0, 3.07, 0, L, .36, .42, WD, skip='ewb'); wood(R, 0, 3.43, 0, L, .14, .74, WD, skip='ew', bevel=.03); R.solid(0, 0, 0, L, 3.55, .5, 0, 'wood')
        [R.box(-L / 2 + (i + .5) * L / 60, 3.35, f * .27, .1, .08, .1, 'walnut', WM, bevel=0, skip='nt' if f > 0 else 'st') for i in range(60) for f in (-1, 1)]
        for i in range(n):
            xc = -L / 2 + (i + .5) * b
            for f in (1, -1):
                with R.frame(xc, 0, 0, 0 if f > 0 else PI): wood(R, 0, .28, .205, b - .5, .62, .03, WM, bevel=.016, skip='b'); R.box(0, .42, .225, b - .8, .34, .02, 'walnut', '#9a6a3c', bevel=.01, skip='b'); archring(R, 0, 2.95 - (b - .42) / 2 - .04, .16, 0, (b - .42) / 2, .1, .06, 'walnut', WD, n=10, foot=0); R.quad((-b / 2 + .1, 1.14, .1), (b / 2 - .1, 1.14, .1), (b / 2 - .1, 2.95, .1), (-b / 2 + .1, 2.95, .1), 'paper', None, uv=np.array([[[0, 0], [1, 0]], [[0, 1], [1, 1]]], float), print_='lan', glow=.62, lamp='A'); [R.box(o * (b - .3) / 2, 1.14, .13, .03, 1.81, .03, 'walnut', WM, bevel=0, skip='tbn') for o in (-.5, 0, .5)]; [R.box(0, y, .13, b - .2, .03, .03, 'walnut', WM, bevel=0, skip='ewn') for y in (1.6, 2.06, 2.5)]
        [R.lathe([(.12, 0), (.12, .06), (.085, .12), (.09, .8), (.075, 1.6), (.12, 1.7), (.12, 1.8)], -L / 2 + i * b, 1.14, f * .16, 'walnut', WM, 8) for i in range(n + 1) for f in (-1, 1)]
        wood(R, 0, 3.57, 0, 1.5, .14, .5, WD, bevel=.02)   # the clock on top
        for f in (1, -1):
            with R.frame(0, 4.3, 0, 0 if f > 0 else PI):
                with R.upright(0, back=True): R.cyl(0, 0, 0, .56, .2, 'walnut', WD, 20); R.lathe([(.5, .2), (.56, .2), (.54, .26), (.48, .26), (.46, .2)], 0, 0, 0, 'brass', GILT, 20)
                R.prints.setdefault('clk', (clockface(), (170, 170))); headed_(R, 'clk', .47, .215)
        [wood(R, q * .62, 3.71, 0, .3, .34, .34, WD, bevel=.05) for q in (-1, 1)]
def clockface():
    im, d = pic(340, 340, '#efe6cf'); d.ellipse([6, 6, 334, 334], outline='#3a2212', width=6); N = 'XII I II III IIII V VI VII VIII IX X XI'.split(); [text(d, (170 + 128 * math.sin(i * PI / 6), 170 - 128 * math.cos(i * PI / 6)), n, font('PlayfairDisplay', 32), '#2a190d') for i, n in enumerate(N)]; return im
def headed_(R, key, r, z): a = np.linspace(0, 2 * PI, 25); P = np.stack([np.zeros((25, 3)), np.stack([r * np.cos(a), r * np.sin(a), 0 * a], -1)])[::-1]; P[..., 2] = z; f = R.grid(P[:, ::-1] if False else P, np.broadcast_to((0, 0, 1.), P.shape), np.stack([P[..., 0] / 2 / r + .5, P[..., 1] / 2 / r + .5], -1), 'paper', None, print_=key, glow=0); return f
def ceiling(R):
    dn = lambda key, x0, x1, z0, z1, y, g=0: R.decal(key, (x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), glow=g)
    R.poly([(-X, Z0), (X, Z0), (X, Z1), (-X, Z1)], H, 'walnut', '#4a2c1a', up=False); BC = '#5c371f'
    def ring(x0, x1, z0, z1, w, h, y, c=BC, g=True):   # a frame hanging under y, a gilt bead along its inner edge
        a, b = (x0 + x1) / 2, (z0 + z1) / 2; [wood(R, a, y - h, z, x1 - x0, h, w, c, skip='tew', bevel=0) for z in (z0 + w / 2, z1 - w / 2)]; [wood(R, x, y - h, b, w, h, z1 - z0 - 2 * w, c, skip='tns', bevel=0) for x in (x0 + w / 2, x1 - w / 2)]
        if g: [R.box(a, y - h - .03, z, x1 - x0 - 2 * w + .1, .06, .06, 'brass', GO, bevel=0, skip='tew') for z in (z0 + w, z1 - w)]; [R.box(x, y - h - .03, b, .06, .06, z1 - z0 - 2 * w, 'brass', GO, bevel=0, skip='tns') for x in (x0 + w, x1 - w)]
    zs = (Z0 + .7, Z0 + 2.95, Z0 + 5.2, Z1 - 5.2, Z1 - 2.95, Z1 - .7); n = 34; b = (2 * X - 1.4) / n   # two rows of rosettes along each side, the great panels between them
    for z in (zs[2], zs[3]): wood(R, 0, H - .62, z, 2 * X, .62, .5, BC, skip='tew', bevel=0); [R.box(0, H - .65, z + s * .22, 2 * X, .06, .07, 'brass', GO, bevel=0, skip='tew') for s in (-1, 1)]
    for z in (zs[1], zs[4]): wood(R, 0, H - .4, z, 2 * X, .4, .26, BC, skip='tew', bevel=0)
    for i in range(n + 1): x = -X + .7 + i * b; [wood(R, x, H - .4, (z0 + z1) / 2, .26, .4, z1 - z0, BC, skip='tns', bevel=0) for z0, z1 in ((zs[0], zs[2]), (zs[3], zs[5]))]
    for i in range(n):
        x0 = -X + .7 + i * b + .13; [dn('ros', x0, x0 + b - .26, z0 + .1, z1 - .1, H - .06) for z0, z1 in ((zs[0], zs[1]), (zs[1], zs[2]), (zs[3], zs[4]), (zs[4], zs[5]))]
    z0, z1 = zs[2] + .25, zs[3] - .25
    for k in range(-2, 3):
        c = k * 16.4; w = 5.9; ring(c - w, c + w, z0, z1, .5, .62, H); [dn('scr', c - w + .5 + i * 2.18, c - w + .5 + (i + 1) * 2.18, zz, zz + 1.05, H - .08) for i in range(5) for zz in (z0 + .5, z1 - 1.55)]; ring(c - w + 1.1, c + w - 1.1, z0 + 1.55, z1 - 1.55, .42, .42, H); [dn('ros', xx, xx + 1.45, z0 + 2.0 + q * 1.68, z0 + 2.0 + (q + 1) * 1.68, H - .1) for xx in (c - w + 1.55, c + w - 3.0) for q in range(5)]; ring(c - w + 2.9, c + w - 2.9, z0 + 1.95, z1 - 1.95, .3, .3, H, '#6d4224'); dn(f'sky{(k + 2) % 3}', c - w + 3.2, c + w - 3.2, z0 + 2.25, z1 - 2.25, H - .12, .28)
        if k < 2: m = c + 8.2; g = 2.3; ring(m - g, m + g, z0, z1, .3, .5, H); [dn('car', m - 1.95, m + 1.95, z0 + .4 + q * 4.27, z0 + .4 + q * 4.27 + 3.9, H - .1) for q in range(3)]; [wood(R, m, H - .5, z0 + .35 + q * 4.27 - .02, 2 * g, .5, .22, BC, skip='tew', bevel=0) for q in (1, 2)]
    for s in (-1, 1): m = s * (X - 2.0); ring(m - 1.6, m + 1.6, z0, z1, .3, .5, H); [dn('car', m - 1.25, m + 1.25, z0 + .4 + q * 4.27, z0 + .4 + q * 4.27 + 3.9, H - .1) for q in range(3)]
def northhall(R):
    q = PI / 4; uv = lambda P: np.array([[(x * math.cos(q) + z * math.sin(q), -x * math.sin(q) + z * math.cos(q)) for x, z in r] for r in P]) / 1.2
    def red(x0, x1, z0, z1): P = [[(x0, z1), (x1, z1)], [(x0, z0), (x1, z0)]]; R.quad((x0, 0, z1), (x1, 0, z1), (x1, 0, z0), (x0, 0, z0), 'quarry', '#7f4f3c', uv=uv(P))
    a, b = -X, -SCR; e0, e1 = ZM - 1.75, ZM + 1.75; M = '#cfc3ac'
    for z0, z1 in ((Z0, Z0 + 2.4), (Z0 + 2.85, e0 - .5), (e0, e1), (e1 + .5, Z1 - 2.85), (Z1 - 2.4, Z1)): red(a, b, z0, z1)
    for z0, z1 in ((Z0 + 2.4, Z0 + 2.85), (e0 - .5, e0), (e1, e1 + .5), (Z1 - 2.85, Z1 - 2.4)): R.quad((a, 0, z1), (b, 0, z1), (b, 0, z0), (a, 0, z0), 'marble', M)
    red(-SCR, SCR, Z0, Z1); [R.quad((-SCR, .004, z + .12), (SCR, .004, z + .12), (SCR, .004, z - .12), (-SCR, .004, z - .12), 'marble', M) for z in (13.2, 15.8, 24.2)]; R.quad((SCR, 0, Z1), (X, 0, Z1), (X, 0, Z0), (SCR, 0, Z0), 'plaster', '#6b4630')
    k = 0
    for i, x in enumerate(TX):
        for z in TZ: table_(R, x, z, k); k += 1
    [chandelier_(R, x, z, 14 if x < 9 else 8, x < 9) for x in BAYS for z in (ZM - 5.6, ZM + 5.6)]
    # the glass case at the end of the aisle, with the old map in it
    x = -X + 3.6; wood(R, x, 0, ZM, .8, .12, 1.25, WM, bevel=.015); wood(R, x, .12, ZM, .7, .62, 1.15, WD); wood(R, x, .74, ZM, .82, .07, 1.27, WM, bevel=.015); R.box(x, .81, ZM, .72, .03, 1.16, 'velvet', '#3f2430', bevel=0); R.solid(x, 0, ZM, .82, 1.15, 1.27, 0, 'wood'); im = sign(420, 110, '#efe6cf', [('THE TOWN AT THE POINT', 'PlayfairDisplay', '#2a190d', .32, .34), ('drawn in 1660, stolen twice, returned once', 'PlayfairDisplay', '#6d4224', .72, .2)], '#a8813c'); R.decal(im, (x + .355, .5, ZM + .32), (x + .355, .5, ZM - .32), (x + .355, .66, ZM - .32), (x + .355, .66, ZM + .32), size=(220, 58), key='lbl')
    with R.part('case.map.loot', (x, .85, ZM), kind='thing'):
        R.box(x, .85, ZM, .56, .012, .98, 'wood' if False else 'walnut', '#3a2212', bevel=0, skip='b'); R.decal(harbour(), (x + .25, .864, ZM + .45), (x + .25, .864, ZM - .45), (x - .25, .864, ZM - .45), (x - .25, .864, ZM + .45), size=(520, 360), key='map')
    with R.part('case.map', (x, .84, ZM), kind='break'):
        w, d, y0, y1 = .39, .61, .84, 1.12; [R.glass(*q_, kind='pane') for q_ in (((x + w, y0, ZM + d), (x + w, y0, ZM - d), (x + w, y1, ZM - d), (x + w, y1, ZM + d)), ((x - w, y0, ZM - d), (x - w, y0, ZM + d), (x - w, y1, ZM + d), (x - w, y1, ZM - d)), ((x - w, y0, ZM + d), (x + w, y0, ZM + d), (x + w, y1, ZM + d), (x - w, y1, ZM + d)), ((x + w, y0, ZM - d), (x - w, y0, ZM - d), (x - w, y1, ZM - d), (x + w, y1, ZM - d)), ((x - w, y1, ZM + d), (x + w, y1, ZM + d), (x + w, y1, ZM - d), (x - w, y1, ZM - d)))]; R.solid(x, .84, ZM, .8, .3, 1.24, 0, 'glass', see=True)
    [R.box(x + a_ * .39, .81, ZM + b_ * .61, .02, .31, .02, 'brass', GILT, bevel=0) for a_ in (-1, 1) for b_ in (-1, 1)]; R.spot((x + .3, 4.6, ZM), (-.06, -1, 0), 16, '#ffe6bc', 11, .3, .04, 'B')
    # a trolley of books on its way back to the shelves
    with R.frame(-6.42, 0, 26.4, PI / 2): [wood(R, 0, y, 0, .9, .03, .42, WD) for y in (.2, .55, .9)]; [wood(R, q_ * .44, .1, 0, .03, .95, .42, WM) for q_ in (-1, 1)]; [books(R, 0, y, 0, 0, .82, 5 + i, .25) for i, y in enumerate((.23, .58, .93))]; [R.cyl(a_ * .38, 0, b_ * .16, .05, .1, 'rubber', '#222222', 8) for a_ in (-1, 1) for b_ in (-1, 1)]; R.solid(0, 0, 0, .95, 1.1, .46, 0, 'wood')
def middle(R):   # the delivery desk
    for s in (-1, 1):   # long benches with carved ends, where one waits for a number
        with R.frame(s * 4.75, 0, 20.0, -s * PI / 2): wood(R, 0, .4, .02, 4.4, .06, .5, WD, bevel=.015); wood(R, 0, .46, -.24, 4.4, .85, .06, WD, tilt=-.07); wood(R, 0, 1.3, -.28, 4.5, .07, .12, WM, bevel=.02); [wood(R, x, 0, 0, .1, .75, .58, WM, bevel=.03, skip='b') for x in (-2.2, 0, 2.2)]; R.solid(0, 0, -.02, 4.5, .9, .6, 0, 'wood', cover=True)
    z = 25.0; wood(R, 0, 0, z, 8.4, .1, .82, WM, skip='b'); wood(R, 0, .1, z, 8.3, .92, .74, WD, skip='b'); R.box(0, 1.02, z, 8.6, .06, .94, 'walnut', '#8f5c34', bevel=.018); R.solid(0, 0, z, 8.6, 1.08, .9, 0, 'wood', cover=True); [wood(R, -3.45 + i * 1.38, .2, z - .385, 1.12, .68, .03, WM, bevel=.016, skip='bs') for i in range(6)]; [wood(R, s * 4.65, 0, z + .3, .5, 1.3, .3, WD) or R.solid(s * 4.65, 0, z + .3, .7, 1.3, .3, 0, 'wood') for s in (-1, 1)]
    for s in (-1, 1): wood(R, s * 4.0, 1.08, z, .2, 1.9, .2, WD, bevel=.02); R.lathe([(.12, 0), (.12, .06), (.08, .12), (.085, 1.0), (.07, 1.7), (.12, 1.84)], s * 4.0, 1.08, z - .02, 'walnut', WM, 10)
    wood(R, 0, 2.95, z, 8.6, .3, .9, WD, bevel=.03); wood(R, 0, 3.25, z, 8.8, .1, 1.05, WD, bevel=.03); glowline(R, (-3.8, 2.94, z - .3), (3.8, 2.94, z - .3), (3.8, 2.94, z + .3), (-3.8, 2.94, z + .3), 5, '#ffe0b0'); im = sign(900, 80, '#2a190d', [('DELIVERY DESK', 'PlayfairDisplay', '#e6be6c', .5, .66)]); R.decal(im, (1.6, 2.98, z - .455), (-1.6, 2.98, z - .455), (-1.6, 3.24, z - .455), (1.6, 3.24, z - .455), size=(450, 40), key='dd', glow=.5)
    [tlamp(R, x, z, 1.08) for x in (-2.7, 2.7)]; [R.box(x, 1.08, z - .1, .3, .05 + .04 * i, .22, 'paper', c, bevel=0, skip='b', yaw=.2 * i) for i, (x, c) in enumerate(((-1.7, '#5b2b25'), (-1.25, '#27384a'), (1.5, '#efe6cd')))]; wood(R, .55, 1.08, z - .2, .34, .1, .2, WM); [R.box(.55, 1.17, z - .26 + i * .03, .26, .06, .004, 'paper', '#f4eeda', bevel=0) for i in range(5)]; R.lathe([(0, 0), (.05, 0), (.052, .008), (.035, .03), (.01, .04), (.008, .055)], -.5, 1.08, z - .25, 'brass', GILT, 12)
    # behind it: shelves of what has come up, the little lift, the number board over all
    with R.frame(0, 0, 29.2, PI):
        [shelf(R, a, b, 0, 8, .5, 60 + int(a), h=.34, top=False) for a, b in ((-4.6, -.8), (.8, 4.6))]; wood(R, 0, 2.8, .28, 9.4, .16, .62, WD, bevel=.02); wood(R, 0, 0, .24, 1.6, 2.8, .48, WM, skip='nb'); R.box(0, .95, .47, 1.0, 1.1, .03, 'steel', '#6f6a5e', bevel=.01, skip='n'); [R.box(0, y, .49, 1.0, .02, .02, 'steel', '#3f3c36', bevel=0) for y in (1.3, 1.65)]; im = sign(200, 40, '#2a190d', [('STACKS', 'PlayfairDisplay', '#e6be6c', .5, .6)]); wallpic(R, im, 0, 2.3, .49, .8, .16, 0, size=(120, 24), key='stk', glow=.4); R.solid(0, 0, .25, 9.4, 3, .5, 0, 'wood')
        wood(R, 0, 2.96, .2, 3.3, 1.4, .24, WD, bevel=.03); wallpic(R, ticketboard(), 0, 3.66, .325, 2.9, 1.14, 0, size=(560, 220), key='tb', glow=.55, off=.004)
        with R.part('lit', (0, 3.66, .34), kind='thing'): x, y = -1.45 + 2.9 * 54 / 560 + 2.9 * 90 * 2 / 560, 3.66 + .57 - 1.14 * (75 + 54 * 2) / 220; im = sign(160, 96, '#ffbe4a', [('215', 'Oswald', '#3a1f08', .5, .66)]); R.decal(im, (x - .2, y - .115, .34), (x + .2, y - .115, .34), (x + .2, y + .115, .34), (x - .2, y + .115, .34), size=(80, 48), key='lit', glow=4)
    for s in (-1, 1): R.quad(*[(s * 4.7, y, zz) for y, zz in (((0, 29.2), (0, 34), (3.4, 34), (3.4, 29.2)) if s < 0 else ((0, 34), (0, 29.2), (3.4, 29.2), (3.4, 34)))], 'walnut', WD)
    for s in (-1, 1): wood(R, s * 5.05, 0, 28.96, .75, 3.0, .12, WD); R.solid(s * 5.1, 0, 28.96, .9, 3, .2, 0, 'wood')
    R.spot((0, 2.9, 27), (0, -1, 0), 5, '#ffe0b0', 80, .6, .2); R.spot((0, 5.5, 19), (0, -1, 0), 2.2, '#ffe0b0', 70, .6, .2, 'B')
def catalogue(R):   # the room before it: a marble floor, card catalogues along the walls, a lamp of glass
    A, C = 5.6, 6.0; P = ('plaster', '#e0d6c0'); R.quad((-A, 0, Z0), (A, 0, Z0), (A, 0, 0), (-A, 0, 0), 'marble', '#c6b9a2'); [R.quad((x - .07, .004, Z0 - .5), (x + .07, .004, Z0 - .5), (x + .07, .004, .4), (x - .07, .004, .4), 'marble', '#7d5a45') for x in (-4.4, -1.6, 1.6, 4.4)]; [R.quad((-A, .004, z + .07), (A, .004, z + .07), (A, .004, z - .07), (-A, .004, z - .07), 'marble', '#7d5a45') for z in (.9, 4.6, 8.4)]
    R.wall((A, 0), (-A, 0), *P, h=C); R.wall((A, Z0 - .5), (A, 0), *P, h=C); R.wall((-A, 0), (-A, Z0 - .5), *P, h=C); R.wall((-A, Z0 - .5), (A, Z0 - .5), *P, h=C, th=.49, holes=[(A - 1.3, A + 1.3, 0, 4.0)], jamb=('plaster', ST2)); R.poly([(-A, 0), (A, 0), (A, Z0 - .5), (-A, Z0 - .5)], C, 'plaster', '#cdbb93', up=False)
    [wood(R, x, C - .3, 4.75, .3, .3, Z0 - .5, '#5c371f', skip='tns', bevel=0) for x in (-3.3, 0, 3.3)]; [wood(R, 0, C - .34, z, 2 * A, .34, .3, '#5c371f', skip='tew', bevel=0) for z in (1.8, 4.75, 7.7)]; [R.decal('ros', (x0, C - .02, z0), (x0 + 2.6, C - .02, z0), (x0 + 2.6, C - .02, z0 + 2.6), (x0, C - .02, z0 + 2.6)) for x0 in (-5.95 + 1.0, -2.95, .35, 2.9 + .55) for z0 in (2.05, 5.0) if x0 + 2.6 < A]
    for s in (-1, 1):
        with R.frame(s * A, 0, 4.75, -s * PI / 2):
            wood(R, 0, 0, .3, 7.4, .5, .6, WM, skip='nb'); [R.decal('drw', (-3.6 + i * 1.8, .5, .56), (-1.8 + i * 1.8, .5, .56), (-1.8 + i * 1.8, 2.2, .56), (-3.6 + i * 1.8, 2.2, .56)) for i in range(4)]; [wood(R, -3.65 + i * 1.825, .5, .3, .1, 1.72, .58, WD, skip='nb') for i in range(5)]; wood(R, 0, 2.2, .3, 7.6, .14, .7, WD, skip='n', bevel=.02); R.solid(0, 0, .3, 7.4, 2.3, .6, 0, 'wood')
            [R.quad(*[(x + p, 3.0 + q, .012) for p, q in ((-1.0, 0), (1.0, 0), (1.0, 2.4), (-1.0, 2.4))], 'plaster', ST2) for x in (-2.5, 0, 2.5)]; [picture(R, land(i + (s > 0) * 3), x, 4.2, .02, 1.5, 1.8, 0, frame='#a8813c', size=(200, 240), key=f'cp{i}{s > 0}') for i, x in enumerate((-2.5, 0, 2.5))]
    im = sign(1200, 130, '#d8caa8', [('A GOOD BOOK IS THE PRECIOUS', 'PlayfairDisplay', '#6b4312', .28, .4), ('LIFE-BLOOD OF A MASTER SPIRIT', 'PlayfairDisplay', '#6b4312', .74, .4)]); R.decal(im, (2.6, 4.5, Z0 - .512), (-2.6, 4.5, Z0 - .512), (-2.6, 5.05, Z0 - .512), (2.6, 5.05, Z0 - .512), size=(800, 87), key='ins', glow=.2); [stone(R, q * 1.5, 0, Z0 - .56, .4, 4.0, .12, ST2, skip='sb') for q in (-1, 1)]; stone(R, 0, 4.0, Z0 - .58, 3.6, .3, .18, ST2, skip='s')
    with R.frame(0, 0, 0):   # bronze doors down to the avenue
        R.box(0, 0, .06, 3.2, 3.3, .1, 'brass', '#5f4a2a', bevel=.02, skip='n'); [(R.box(q * .72, .08, .13, 1.3, 2.75, .06, 'brass', '#7a6034', bevel=.015, skip='n'), [R.box(q * .72, y, .17, 1.0, h, .03, 'brass', '#8f7140', bevel=.02, skip='n') for y, h in ((.25, .75), (1.12, .75), (1.99, .7))], R.box(q * .14, 1.1, .2, .04, .4, .05, 'brass', GILT, bevel=.01)) for q in (-1, 1)]; im = sign(520, 70, '#2a190d', [('DOWN TO FIFTH AVENUE', 'PlayfairDisplay', '#e6be6c', .5, .6)]); wallpic(R, im, 0, 3.0, .12, 2.0, .27, 0, size=(260, 35), key='dfa', glow=.6)
    y = 4.4; R.lathe([(.0, -.3), (.35, -.24), (.6, 0), (.62, .05)], 0, y, 4.75, 'paint', '#ffdca0', 24, glow=1.25, lamp='A'); R.lathe([(.6, .04), (.66, .06), (.6, .1), (0, .1)], 0, y, 4.75, 'brass', '#a07a38', 16); [R.tube([(.6 * math.cos(a), y + .08, 4.75 + .6 * math.sin(a)), (0, C - .34, 4.75)], .012, 'brass', '#6f5630', n=4, caps=False) for a in (0, 2.09, 4.19)]; R.spot((0, y - .75, 4.75), (0, -1, 0), 19, '#ffeed6', 89, .8, .2); R.spot((0, y + .5, 4.75), (0, 1, 0), 5, '#ffe4bc', 80, .8, .2); [R.spot((q * 4.6, C - .5, z), (q * .25, -1, 0), 4, '#ffe4bc', 60, .6, .1) for q in (-1, 1) for z in (2.25, 4.75, 7.25)]; R.spot((0, C - .5, 1.2), (0, -1, 0), 1.6, '#ffe0b0', 70, .6, .1, 'B')
    wood(R, 3.1, 0, 8.0, 1.5, .1, .7, WM); wood(R, 3.1, .1, 8.0, 1.4, .82, .6, WD); R.box(3.1, .92, 8.0, 1.6, .05, .8, 'walnut', '#8f5c34', bevel=.015); R.solid(3.1, 0, 8.0, 1.6, 1.0, .8, 0, 'wood', cover=True); tlamp(R, 3.55, 8.0, .97); [R.box(2.9 + i * .02, .97, 7.95, .24, .012, .32, 'paper', '#efe6cd', yaw=.1 * i, bevel=0) for i in range(3)]
def make():
    R = Room('library', at=(541.6, 320.9, -PI / 2), h=H, name=''); R.glassy = 12; R.G2 = []; R.hole = dict(w=.02, h=.02); R.inside = (np.array([-X + .1, .05, .1]), np.array([X - .1, H - .1, Z1 - .1])); R.probe = (-22, 4.2, ZM); R.roof = [(H + .6, [(-X - 1, -.3), (X + 1, -.3), (X + 1, Z1 + 1), (-X - 1, Z1 + 1)])]
    for k in range(10): R.prints[f'bk{k}'] = (spines(200 + k, 900, 124), (600, 83))
    for k_, im, sz in [('ros', rosette(), (150, 150)), ('scr', scroll(), (280, 70)), ('cry', crystal(), (512, 64)), ('lan', lantern(), (180, 200)), ('car', cartouche(), (300, 188)), ('dwp', daywin(210, 330, True, 3), (210, 330)), ('dwc', daywin(210, 330, False, 4), (210, 330)), ('drw', drawers(), (360, 360))] + [(f'sky{k}', sky(k), (420, 285)) for k in range(3)]: R.prints[k_] = (im, sz)
    R.solid(0, -.4, 17, 2 * X + 4, .4, 40, 0, 'stone'); [R.solid(0, 0, z, 2 * X, H, .3, 0, 'stone') for z in (Z1 + .15,)]; [R.solid(s * (X + 1.3) / 2, 0, Z0 - .3, X - 1.3, H, .5, 0, 'stone') for s in (-1, 1)]; [R.solid(s * (X + .15), 0, ZM, .3, H, 24, 0, 'stone') for s in (-1, 1)]
    [longwall(R, w) for w in (0, 1)]; [endwall(R, s) for s in (-1, 1)]; [screen(R, s) for s in (-1, 1)]; ceiling(R); northhall(R); middle(R); catalogue(R)
    with R.part('day', (0, 0, 0), kind='thing'):
        for m, f in R.G2: R.M.append(m); f(); R.M.pop()
    camera(R, "cam0", -X + SD + .1, 3.45, 17.4, PI / 2 - .5)
    for n_, x, y, z, q in (('front', 0, 0, 1.1, 0), ('mouth', 0, 0, Z0 + 1.4, 0), ('counter', 0, 0, 24.1, 0), ('clerk', 0, 0, 26.2, PI), ('north', -SCR - 1.4, 0, 14.5, -PI / 2), ('south', SCR - 1.0, 0, 14.5, PI / 2), ('case.map', -X + 4.55, 0, ZM, -PI / 2), ('aisle', -9, 0, ZM, -PI / 2), ('seat', TX[2] + 1.28, 0, ZM + 2.55, -PI / 2), ('catalog', -4.5, 0, 4.75, -PI / 2), ('shelf', -20.7, 0, Z1 - 1.6, 0), ('end', -X + 2.2, 0, ZM + 2.4, PI / 2), ('bench', 3.9, 0, 20, -PI / 2), ('clock0', -SCR, 4.3, ZM, 0), ('clock1', SCR, 4.3, ZM, 0)): R.point(n_, x, y, z, q)
    return R
