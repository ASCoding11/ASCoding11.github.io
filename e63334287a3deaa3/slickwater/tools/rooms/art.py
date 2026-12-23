"""Pictures and objects for galleries, sale rooms and rich people's walls. Every one is made here from numbers: nobody else's work, nobody's likeness."""
from kit import *; from stuff import *
from grand import GILT, BRONZE
from PIL import ImageFilter
PI = math.pi
def _grain(im, seed, k=9):   # the weave and the brush
    r = np.random.default_rng(seed); a = np.asarray(im).astype(float); h, w = a.shape[:2]; n = r.normal(0, 1, (h, w)); n = (n + np.roll(n, 1, 1) + np.roll(n, 2, 1) + np.roll(n, 3, 1)) / 2; return Image.fromarray(np.clip(a + n[..., None] * k, 0, 255).astype(np.uint8))
def _mix(a, b, t): return tuple(int(x + (y - x) * t) for x, y in zip(a, b))
def painting(kind, w, h, seed=1):   # kind: sea, fields, blocks, still, city, rings, wood, veil, stripes, night
    r = np.random.default_rng(seed); W, H = int(w), int(h); im, d = pic(W, H, '#888888'); R_ = lambda a, b: a + (b - a) * r.random()
    if kind == 'sea':
        hz = H * R_(.38, .5); a, b = ((58, 74, 92), (226, 190, 140)) if seed % 2 else ((120, 140, 150), (222, 214, 190))
        for y in range(H): d.line([0, y, W, y], fill=_mix(a, b, y / hz) if y < hz else _mix((64, 92, 96), (20, 38, 48), (y - hz) / (H - hz)))
        for i in range(50): y = hz * R_(.1, .85); x = R_(-.1, 1) * W; L = R_(.08, .4) * W; d.ellipse([x, y, x + L, y + R_(2, H * .05)], fill=_mix(_mix(a, b, y / hz), (250, 236, 214), R_(.05, .4)))
        for i in range(260): y = hz + (H - hz) * r.random() ** 1.4; L = 3 + 26 * (y - hz) / (H - hz); x = r.random() * W; d.line([x, y, x + L, y - 1], fill=_mix((46, 76, 84), (232, 216, 180), r.random() ** 3), width=1 + int(2 * (y - hz) / (H - hz)))
        x, y, s = W * R_(.3, .7), hz + H * .1, H * .22; d.polygon([(x - s * .7, y - s * .12), (x + s * .75, y - s * .16), (x + s * .5, y + s * .1), (x - s * .5, y + s * .1)], fill='#2a1c14'); d.polygon([(x - s * .02, y - s * 1.3), (x - s * .02, y - s * .18), (x + s * .62, y - s * .22)], fill='#eadfc4'); d.polygon([(x - s * .08, y - s * 1.1), (x - s * .08, y - s * .18), (x - s * .55, y - s * .2)], fill='#d6c4a0')
    elif kind == 'fields':
        c = [((190, 62, 34), (232, 150, 52)), ((30, 62, 96), (110, 150, 160)), ((60, 26, 34), (170, 48, 40)), ((214, 190, 130), (238, 226, 196))][seed % 4]; a = np.zeros((H, W, 3)); y = np.arange(H)[:, None] / H; x = np.arange(W)[None] / W; s = R_(.5, .66); ed = lambda v, lo, hi, k=.02: 1 / (1 + np.exp(-(v - lo) / k)) / (1 + np.exp((v - hi) / k)); wob = .008 * np.sin(x * 40 + seed) + .006 * np.sin(x * 91); m1 = ed(y + wob, .06, s - .03) * ed(x, .06, .94); m2 = ed(y + wob, s + .03, .94) * ed(x, .06, .94); b = np.array(_mix(c[0], (20, 14, 14), .45), float); a[:] = b; a = a * (1 - m1[..., None]) + m1[..., None] * np.array(c[1]); a = a * (1 - m2[..., None]) + m2[..., None] * np.array(c[0]); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    elif kind == 'blocks':
        P = ['#c8452c', '#1f4e79', '#e6b63c', '#ece4d2', '#23211f', '#7a9a8c', '#d98a6a']; d.rectangle([0, 0, W, H], fill='#e9e1cf')
        for i in range(16): x, y = R_(-.1, .9) * W, R_(-.1, .9) * H; a = R_(0, PI); u, v = R_(.1, .42) * W, R_(.05, .3) * H; q = lambda p, t: (x + p * math.cos(a) - t * math.sin(a), y + p * math.sin(a) + t * math.cos(a)); d.polygon([q(0, 0), q(u, 0), q(u * R_(.7, 1), v), q(0, v)], fill=P[int(r.integers(7))])
        for i in range(5): x, y, s = R_(.1, .9) * W, R_(.1, .9) * H, R_(.03, .13) * W; d.ellipse([x - s, y - s, x + s, y + s], fill=P[int(r.integers(7))])
        for i in range(7): d.line([R_(0, W), R_(0, H), R_(0, W), R_(0, H)], fill='#23211f', width=int(R_(2, 6)))
    elif kind == 'still':
        for y in range(H): d.line([0, y, W, y], fill=_mix((44, 34, 28), (92, 70, 48), y / H))
        d.rectangle([0, H * .68, W, H], fill='#6a3a26'); d.polygon([(0, H * .68), (W, H * .68), (W * .8, H * .92), (W * .1, H * .9)], fill='#d8ccb0')
        x, y = W * .32, H * .7; d.polygon([(x - W * .04, y - H * .5), (x + W * .04, y - H * .5), (x + W * .04, y - H * .36), (x + W * .09, y - H * .28), (x + W * .09, y), (x - W * .09, y), (x - W * .09, y - H * .28), (x - W * .04, y - H * .36)], fill='#26402f'); d.line([x - W * .05, y - H * .25, x - W * .05, y - H * .05], fill='#8fae8c', width=3)
        for i in range(6): s = H * R_(.055, .085); a, b = W * R_(.46, .88), H * R_(.7, .8); c = [(196, 60, 36), (222, 150, 40), (150, 160, 60)][i % 3]; [d.ellipse([a - s * k + s * (1 - k) * -.4, b - s * k - s * (1 - k) * .4, a + s * k - s * (1 - k) * .4, b + s * k - s * (1 - k) * .4], fill=_mix(_mix(c, (30, 14, 8), .5), _mix(c, (255, 240, 200), .35), 1 - k)) for k in (1, .85, .68, .5, .32, .16)]
    elif kind in ('city', 'night'):
        n = kind == 'night'; a, b = ((14, 20, 44), (70, 52, 86)) if n else ((150, 172, 180), (240, 214, 170))
        for y in range(H): d.line([0, y, W, y], fill=_mix(a, b, y / H))
        for lay in range(3):
            x = -5; c = _mix((40, 34, 60) if n else (150, 146, 140), (8, 9, 18) if n else (62, 56, 58), lay / 2)
            while x < W:
                u = R_(.05, .13) * W; t = H * (R_(.3, .75) - lay * .13); d.rectangle([x, H - t, x + u, H], fill=c)
                for q in range(int(t / 9)):
                    for p in range(int(u / 7)): r.random() < (.35 if n else .12) and d.rectangle([x + 3 + p * 7, H - t + 5 + q * 9, x + 6 + p * 7, H - t + 9 + q * 9], fill='#f4c766' if n else '#e9e2cf')
                x += u + R_(0, 4)
    elif kind == 'rings':
        P = [('#17324a', '#e8b23c', '#d8482c', '#efe6d2'), ('#2b2b2b', '#e6ddc8', '#a83a2a', '#7a8f98')][seed % 2]; d.rectangle([0, 0, W, H], fill=P[3]); x, y = W * .5, H * .5; [d.ellipse([x - s, y - s, x + s, y + s], fill=P[i % 4]) for i, s in enumerate(np.linspace(min(W, H) * .47, 6, 13))]
        im.paste(im.crop((0, 0, W // 2, H)).rotate(180), (0, 0)); d.rectangle([W // 2 - 1, 0, W // 2 + 1, H], fill=P[0])
    elif kind == 'wood':
        for y in range(H): d.line([0, y, W, y], fill=_mix((206, 214, 190), (92, 110, 70), y / H))
        for i in range(26): k = (i // 9) / 2; x = r.random() * W; t = 3 + 13 * k * R_(.7, 1.2); c = _mix((168, 172, 156), (38, 32, 28), k); d.polygon([(x, 0), (x + t, 0), (x + t * 1.3, H * (.62 + .3 * k)), (x - t * .3, H * (.62 + .3 * k))], fill=c); [d.line([x, H * R_(.05, .4), x + R_(-60, 60), H * R_(0, .3)], fill=c, width=1 + int(2 * k)) for _ in range(3)]
        for i in range(420): x, y, s = r.random() * W, H * (.0 + .34 * r.random() ** 1.5), R_(2, 6); d.ellipse([x, y, x + s, y + s], fill=[(196, 120, 44), (214, 158, 60), (150, 80, 36), (120, 130, 60)][int(r.integers(4))])
        for i in range(260): x, y = r.random() * W, H * R_(.66, 1); d.line([x, y, x + R_(3, 12), y], fill=[(176, 104, 40), (120, 74, 34), (90, 96, 50)][int(r.integers(3))], width=2)
    elif kind == 'veil':
        c = [(214, 196, 178), (120, 150, 158), (196, 120, 96), (60, 74, 96)]; im = Image.new('RGB', (W, H), '#ece6da')
        for i in range(14): l = Image.new('L', (W, H), 0); e = ImageDraw.Draw(l); x, y = R_(-.2, .8) * W, R_(-.2, .8) * H; e.ellipse([x, y, x + R_(.3, .9) * W, y + R_(.2, .8) * H], fill=int(R_(60, 130))); im.paste(Image.new('RGB', (W, H), c[int(r.integers(4))]), (0, 0), l.filter(ImageFilter.GaussianBlur(W * .03)))
        d = ImageDraw.Draw(im)
        for i in range(3): p = [(R_(0, W), R_(0, H)) for _ in range(5)]; d.line(p, fill='#2a2622', width=int(R_(2, 5)), joint='curve')
    elif kind == 'stripes':
        P = ['#d8492e', '#efb43a', '#efe6d2', '#2b6a72', '#1e2a3c', '#e08a72', '#8aa88c']; x = 0
        while x < W: u = R_(.02, .09) * W; d.rectangle([x, 0, x + u, H], fill=P[int(r.integers(7))]); x += u
    return _grain(im, seed)
def hang(R, kind, x, y, z, w, h, yaw, seed=1, frame='gilt', px=170, label=True, light=0):   # on a wall, its middle at y; frame: gilt, black, thin, none
    im = painting(kind, w * px, h * px, seed)
    if frame == 'gilt': picture(R, im, x, y, z, w, h, yaw, frame='#c9a050', mat=0, surf='brass', size=(int(w * px * .8), int(h * px * .8)))
    else:
        with R.frame(x, 0, z, yaw):
            t = {'black': .035, 'thin': .015, 'none': 0}[frame]; R.box(0, y - h / 2 - t, .025, w + 2 * t, h + 2 * t, .05, 'paint', '#191816' if frame != 'none' else '#ded8cb', bevel=.002, skip='n'); R.decal(im, (-w / 2, y - h / 2, .052), (w / 2, y - h / 2, .052), (w / 2, y + h / 2, .052), (-w / 2, y + h / 2, .052), size=(int(w * px * .8), int(h * px * .8)))
    with R.frame(x, 0, z, yaw):
        if label: R.box(w / 2 + .16, y - h / 2 + .02, .005, .11, .07, .008, 'paper', '#f4f1e8', bevel=0, skip='n')
        if light: R.tube([(-min(w, .8) * .4, y + h / 2 + .2, .24), (min(w, .8) * .4, y + h / 2 + .2, .24)], .02, 'brass', GILT, n=8); R.tube([(0, y + h / 2 + .06, .03), (0, y + h / 2 + .2, .24)], .007, 'brass', GILT, n=5); R.spot((0, y + h / 2 + .19, .26), (0, -.93, -.36), light, '#ffe9c8', 62, .6, .04)
def ovoid(R, a, b, r, surf, tint, n=12, k=6):   # an egg from a to b
    a, b = np.array(a, float), np.array(b, float); t = (1 - np.cos(np.linspace(0, PI, k + 1))) / 2; R.tube([a + (b - a) * v for v in t], [max(.002, r * math.sin(PI * i / k) ** .8) for i in range(k + 1)], surf, tint, n=n, caps=False)
def gull(R, x, y, z, yaw, s=1):   # Lot 47: brass, gilded, looking down its beak
    G = '#f0c45a'
    with R.frame(x, y, z, yaw):
        q = lambda *p: tuple(v * s for v in p); R.box(0, 0, 0, .34 * s, .035 * s, .22 * s, 'walnut', '#3a2014', bevel=.004); R.lathe([(0, 0), (.1 * s, 0), (.085 * s, .03 * s), (.05 * s, .045 * s), (.02 * s, .06 * s)], 0, .035 * s, 0, 'brass', '#c9973a', 18)
        R.tube([q(-.27, .27, 0), q(-.2, .285, 0), q(-.1, .3, 0), q(.0, .315, 0), q(.09, .34, 0), q(.14, .385, 0), q(.16, .43, 0), q(.185, .455, 0), q(.215, .45, 0)], [v * s for v in (.006, .03, .072, .088, .078, .05, .044, .04, .012)], 'brass', G, n=16); R.tube([q(.2, .452, 0), q(.255, .445, 0), q(.285, .425, 0)], [.018 * s, .012 * s, .003 * s], 'brass', '#d8862e', n=8)
        for e in (-1, 1):
            P = np.array([[q(.1 - .0 * j, .36 + .0 * j, e * .05), q(-.02 - .02 * j, .37 - .012 * j, e * .075), q(-.16 - .05 * j, .335 - .02 * j, e * .06), q(-.33 - .02 * j, .30 - .03 * j, e * .02)] for j in range(1)]); a = P[0]; b = np.array([q(.09, .3, e * .078), q(-.03, .285, e * .092), q(-.17, .275, e * .075), q(-.33, .29, e * .02)]); g = np.array([a, (a + b) / 2 + np.array([0, 0, e * .014 * s]), b]); n = np.broadcast_to(np.array([0, .25, e * 1.0]) / 1.03, g.shape); uv = np.stack(np.meshgrid(np.linspace(0, .3, 4), np.linspace(0, .1, 3)), -1); R.grid(g if e < 0 else g[::-1], n, uv, 'brass', '#e2b24a', two=True)
            [R.tube([q(.02 - .11 * i, .3 - .012 * i, e * .094 - e * .008 * i), q(-.08 - .11 * i, .285 - .008 * i, e * .088 - e * .012 * i)], .004 * s, 'brass', '#a87a2a', n=4) for i in range(3)]; R.tube([q(.01, .1, e * .03), q(.015, .25, e * .04)], .009 * s, 'brass', '#d8862e', n=6); R.lathe([(.007 * s, 0), (0, .006 * s)], .19 * s, .462 * s, e * .037 * s, 'plastic', '#101010', 6)
def bear(R, x, z, yaw, s=1.0):   # stuffed, upright, holding a tray for umbrellas it never gets
    F = '#4a3222'; K = '#5a3e2a'
    with R.frame(x, 0, z, yaw):
        R.box(0, 0, 0, .8, .12, .7, 'walnut', '#3a2014', bevel=.01); y = .12; B = lambda a, b, r, t=F, n=12: ovoid(R, [v * s + (y if i == 1 else 0) for i, v in enumerate(a)], [v * s + (y if i == 1 else 0) for i, v in enumerate(b)], r * s, 'rug', t, n)
        B((0, .5, -.02), (0, 1.62, 0), .36); B((0, .75, .1), (0, 1.35, .13), .28, K); B((0, 1.45, .0), (0, 1.98, .05), .215); B((0, 1.68, .1), (0, 1.66, .38), .095, '#6d4e36', 10); R.lathe([(.03, 0), (.028, .02), (0, .03)], 0, y + 1.69 * s, .365 * s, 'plastic', '#120e0c', 8)
        for e in (-1, 1): B((e * .17, .02, .02), (e * .19, .78, -.02), .165); B((e * .17, .05, -.08), (e * .17, .05, .3), .1, F, 8); B((e * .3, 1.42, .02), (e * .4, 1.0, .22), .115); B((e * .4, 1.06, .16), (e * .24, 1.02, .52), .085); B((e * .13, 1.9, .0), (e * .19, 2.04, .0), .06, K, 8); R.lathe([(.016, 0), (0, .012)], e * .075 * s, y + 1.78 * s, .215 * s, 'plastic', '#0c0a0a', 6)
        R.cyl(0, y + 1.0 * s, .55 * s, .24, .02, 'brass', GILT, 20); R.solid(0, 0, 0, .7, 2.0, .7, 0, 'wood', cover=True)
def urn(R, x, y, z, s=1, tint='#dfe6e6', band='#2b4f86', kind=0):
    p = [[(0, 0), (.055, 0), (.05, .02), (.095, .1), (.11, .18), (.085, .25), (.045, .29), (.045, .33), (.065, .35), (.058, .35)], [(0, 0), (.06, 0), (.075, .05), (.08, .2), (.055, .28), (.03, .33), (.028, .4), (.045, .43), (.04, .43)], [(0, 0), (.04, 0), (.035, .03), (.12, .1), (.14, .15), (.135, .16), (.1, .11), (0, .06)]][kind]; R.lathe([(a * s, b * s) for a, b in p], x, y, z, 'laminate2', tint, 22)
    for k, h in ((1.012, .1), (1.012, .22)): q = np.interp(h, [b for a, b in p[2:7]], [a for a, b in p[2:7]]) if kind < 2 else 0; q and R.lathe([(q * s * k, h * s), (np.interp(h + .012, [b for a, b in p[2:7]], [a for a, b in p[2:7]]) * s * k, (h + .012) * s)], x, y, z, 'laminate2', band, 22)
def pedestal(R, name, x, z, yaw=0, w=.55, h=1.0, g=.55, tint='#e9e4d8', what=None, lot=None, seed=1):   # a plinth under a glass box that breaks; what(R): draws what stands in it, at the frame's origin
    with R.frame(x, 0, z, yaw):
        R.box(0, 0, 0, w - .06, .06, w - .06, 'paint', '#1d1c1a', bevel=0); R.box(0, .06, 0, w, h - .06, w, 'paint', tint, bevel=.006); R.solid(0, 0, 0, w, h, w, 0, 'wood', cover=True); a = w / 2 - .02
        if lot: im = sign(120, 60, '#f4f1e8', [(lot, 'PlayfairDisplay', '#26221c', .5, .6)]); R.decal(im, (-.09, h - .2, w / 2 + .002), (.09, h - .2, w / 2 + .002), (.09, h - .11, w / 2 + .002), (-.09, h - .11, w / 2 + .002), size=(60, 30))
        with R.part(name, (0, h, 0), kind='break', what='glass'):
            for p, q in (((-a, a), (a, a)), ((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a))): R.glass((p[0], h, p[1]), (q[0], h, q[1]), (q[0], h + g, q[1]), (p[0], h + g, p[1]))
            R.glass((-a, h + g, a), (a, h + g, a), (a, h + g, -a), (-a, h + g, -a)); [R.box(sx * a, h, sz * a, .008, g, .008, 'brass', BRONZE, bevel=0) for sx in (-1, 1) for sz in (-1, 1)]; R.solid(0, h, 0, w - .04, g, w - .04, 0, 'glass', see=True)
        if what:
            with R.part(name + '.loot', (0, h, 0), kind='loot'):
                with R.frame(0, h, 0): what(R)
def velvet(R): R.box(0, 0, 0, .4, .02, .4, 'velvet', '#4a1420', bevel=.004)
def mantelclock(R):
    velvet(R); R.box(0, .02, 0, .3, .05, .14, 'marble', '#2b2a28', bevel=.006); R.box(0, .07, 0, .2, .22, .11, 'brass', '#d8a94e', bevel=.012); R.lathe([(.1, 0), (.07, .05), (.02, .08), (.015, .11), (0, .12)], 0, .29, 0, 'brass', GILT, 14)
    with R.frame(0, .19, .057): R.tube([(0, 0, 0), (0, 0, .006)], .07, 'paper', '#f2ead6', n=18); R.tube([(0, 0, .009), (.03, .03, .009)], .003, 'plastic', '#141414', n=4); R.tube([(0, 0, .009), (-.012, .055, .009)], .0025, 'plastic', '#141414', n=4)
def crown(R):
    velvet(R); R.lathe([(.1, .02), (.103, .06), (.1, .07)], 0, 0, 0, 'brass', '#f0c45a', 24)
    for i in range(8): a = i * PI / 4; X, Z = .1 * math.cos(a), .1 * math.sin(a); R.tube([(X, .06, Z), (X * 1.12, .13, Z * 1.12), (X * 1.05, .17, Z * 1.05)], [.012, .008, .003], 'brass', '#f0c45a', n=6); R.lathe([(.011, 0), (.007, .012), (0, .016)], X * 1.05, .165, Z * 1.05, 'chrome', ('#c22a3c', '#2f6fd0', '#e9eef2')[i % 3], 6, glow=.15)
def seat(R, x, z, yaw, wood='#b98f45', cloth='#7a1f2a'):   # a sale room's gilt chair: light, there are many
    with R.frame(x, 0, z, yaw):
        R.box(0, .42, 0, .42, .05, .4, 'velvet', cloth, bevel=0, skip='b'); [R.box(a * .18, 0, .17, .026, .42, .026, 'brass', wood, bevel=0, skip='bt') for a in (-1, 1)]; [R.box(a * .18, 0, -.18, .026, .9, .026, 'brass', wood, bevel=0, skip='b') for a in (-1, 1)]; R.box(0, .8, -.18, .36, .08, .02, 'brass', wood, bevel=0); R.box(0, .58, -.18, .3, .16, .024, 'velvet', cloth, bevel=0)
