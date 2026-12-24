"""What stands on a shop's shelves: made-up brands with their own labels, set out in facings the way a shopkeeper does. All drawn here."""
from kit import *; from stuff import *
PI = math.pi
# name: (kind, width, height, depth in metres, ground, second colour, words in lines, a drawing)
P = {
    'oat': ('box', .19, .28, .065, '#e2a72e', '#7a2d16', ('OAT', 'LOOPS'), 'ring'), 'star': ('box', .19, .28, .065, '#2f6fb5', '#ffe07a', ('STAR', 'FLAKES'), 'star'), 'berry': ('box', .18, .26, .06, '#8a3a7c', '#ffd7ea', ('BERRY', 'BITS'), 'dots'),
    'cracker': ('box', .15, .21, .06, '#b8342a', '#fff0cf', ('PIER', 'CRACKERS'), 'square'), 'pasta': ('box', .09, .26, .045, '#1f4f8f', '#ffffff', ('MOTT ST', 'PASTA'), 'lines'), 'rice': ('box', .12, .19, .05, '#e9762b', '#fff6d8', ('UPTOWN', 'RICE'), 'dots'),
    'tea': ('box', .13, .08, .07, '#3b6b45', '#f3e6b8', ('FERRY', 'TEA'), 'leaf'), 'suds': ('box', .17, .24, .07, '#26a0c4', '#ffffff', ('BRIGHT', 'SUDS'), 'dots'), 'tissue': ('box', .23, .11, .11, '#9fc4d8', '#30506a', ('CLOUD 9',), 'lines'),
    'chips': ('bag', .2, .28, .09, '#d23b2a', '#ffe36b', ('BRIDGE', 'CHIPS'), 'disc'), 'green': ('bag', .2, .28, .09, '#3f8d3c', '#fff2a8', ('BRIDGE', 'SOUR'), 'disc'), 'blue': ('bag', .2, .28, .09, '#2a5fae', '#ffffff', ('BRIDGE', 'SALT'), 'disc'), 'pretzel': ('bag', .17, .25, .08, '#8b5a2b', '#ffe9c0', ('KNOTS',), 'ring'), 'cookie': ('bag', .16, .22, .07, '#5a3524', '#f7d79a', ('STOOP', 'COOKIES'), 'disc'), 'bread': ('bag', .13, .13, .28, '#e6c48a', '#b23a26', ('LOAF',), 'lines'),
    'beans': ('can', .075, .11, .075, '#8f2f25', '#fff0cf', ('BOROUGH', 'BEANS'), 'dots'), 'tuna': ('can', .085, .045, .085, '#2b5b8c', '#ffffff', ('TUGBOAT',), 'lines'), 'soup': ('can', .068, .1, .068, '#d9d2c0', '#a02c22', ('SOUP',), 'ring'), 'corn': ('can', .075, .11, .075, '#3f7d3a', '#ffe36b', ('CORN',), 'dots'), 'tomato': ('can', .1, .12, .1, '#b32a20', '#f7e7b6', ('ROMA',), 'disc'),
    'cola': ('bottle', .066, .23, .066, '#5b1f1a', '#e9e2d0', ('ZIP',), 'lines'), 'orange': ('bottle', .066, .23, .066, '#e07a1f', '#ffffff', ('FIZZ',), 'disc'), 'lime': ('bottle', .066, .23, .066, '#7fb23a', '#1f4f2a', ('LIMO',), 'disc'), 'water': ('bottle', .065, .22, .065, '#a9cfe0', '#1f5f9a', ('SPRING',), 'lines'), 'milk': ('carton', .095, .24, .095, '#eef0ee', '#2a63a8', ('MILK',), 'lines'), 'juice': ('carton', .095, .22, .095, '#f0b23a', '#ffffff', ('SUNNY', 'SIDE'), 'disc'),
    'plaster': ('box', .11, .13, .035, '#e9ecea', '#c0392b', ('PATCH', 'UP'), 'square'), 'cough': ('box', .07, .15, .06, '#7a2a4a', '#ffd7e4', ('COFF', 'OFF'), 'disc'), 'vita': ('bottle', .07, .13, .07, '#e9ecea', '#e07a1f', ('VITA', 'MOST'), 'disc'), 'shampoo': ('bottle', .07, .21, .07, '#3f8f8a', '#f4f1e4', ('SUDSY',), 'lines'), 'tooth': ('box', .19, .045, .04, '#e9ecea', '#1f6fb0', ('GRIN',), 'lines'), 'sun': ('bottle', .065, .18, .065, '#e8a52c', '#ffffff', ('SHADE',), 'disc'), 'cotton': ('box', .16, .14, .09, '#8fc0dc', '#ffffff', ('SOFTY',), 'dots'), 'sleep': ('box', .09, .11, .04, '#27305a', '#e8dca0', ('NODDER',), 'ring'),
    'gum': ('box', .08, .03, .05, '#39a7a0', '#ffffff', ('MINT',), 'lines'), 'choc': ('box', .055, .03, .13, '#6a2a5a', '#ffd76a', ('BAR',), 'lines'), 'battery': ('box', .08, .11, .02, '#23262b', '#e8a52c', ('VOLT',), 'lines'),
}
def label(n):
    k, w, h, d, bg, c2, words, art = P[n]; H = 150; W = max(48, int(H * w / h)) if h > .06 else 150; H = H if h > .06 else int(150 * h / w); im, g = pic(W, H, bg); cx, cy = W / 2, H * .68; r = min(W * .36, H * .2)
    if art == 'disc': g.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c2)
    elif art == 'ring': g.ellipse([cx - r, cy - r, cx + r, cy + r], outline=c2, width=max(3, int(r * .42)))
    elif art == 'star': g.polygon([(cx + math.sin(i * PI / 5) * r * (1.15 if i % 2 == 0 else .5), cy - math.cos(i * PI / 5) * r * (1.15 if i % 2 == 0 else .5)) for i in range(10)], fill=c2)
    elif art == 'dots': [g.ellipse([cx + (i - 1) * r * .75 - r * .3, cy + (j - .5) * r * .85 - r * .3, cx + (i - 1) * r * .75 + r * .3, cy + (j - .5) * r * .85 + r * .3], fill=c2) for i in range(3) for j in range(2)]
    elif art == 'square': g.rectangle([cx - r, cy - r * .8, cx + r, cy + r * .8], fill=c2)
    elif art == 'leaf': g.ellipse([cx - r, cy - r * .5, cx + r, cy + r * .5], fill=c2)
    else: [g.rectangle([W * .08, H * (.62 + .1 * i), W * .92, H * (.66 + .1 * i)], fill=c2) for i in range(3)]
    b = H * .46 / len(words); 
    for i, s in enumerate(words): text(g, (cx, H * .06 + b * (i + .5)), s, fit(g, s, ('ArchivoBlack', 'Anton', 'BebasNeue')[sum(map(ord, n)) % 3], W * .9, b * .86), c2)
    return im
def one(R, n, x, y, z, yaw=0, side=True):   # one of it, its label towards +z; x, z its middle
    k, w, h, d, bg, c2, words, art = P[n]; key = 'g_' + n
    if key not in R.prints: im = label(n); R.prints[key] = (im, (max(20, im.size[0] // 2), max(16, im.size[1] // 2)))
    with R.frame(x, y, z, yaw):
        if k == 'box':
            R.box(0, 0, 0, w, h, d, 'paper', bg, bevel=0, skip='nb' if side else 'nbwe'); R.decal(key, (-w / 2, 0, d / 2 + .0008), (w / 2, 0, d / 2 + .0008), (w / 2, h, d / 2 + .0008), (-w / 2, h, d / 2 + .0008))
        elif k == 'bag':
            a, b, f = w / 2, h, d / 2; Q = np.array([[[-a, 0, .01], [0, 0, .014], [a, 0, .01]], [[-a, b * .5, 0], [0, b * .5, f], [a, b * .5, 0]], [[-a, b, .004], [0, b, .006], [a, b, .004]]]); e = lambda v: v / np.linalg.norm(v); N = np.array([[e(np.array([s * .75, u, 1.0])) for s in (-1, 0, 1)] for u in (-.45, 0, .45)]); f_ = R.grid(Q, N, np.array([[[i / 2, j / 2] for i in range(3)] for j in range(3)]), 'plastic', None, print_=key)
        elif k == 'can': R.lathe([(w / 2, 0), (w / 2, h), (w / 2, h), (w * .42, h), (0, h - .004)], 0, 0, 0, 'steel', '#c9ccca', 10); R.lathe([(w / 2 + .0006, h * .06), (w / 2 + .0006, h * .94)], 0, 0, 0, 'paper', bg, 10); a = w * .33; R.decal(key, (-a, h * .06, w * .39), (a, h * .06, w * .39), (a, h * .94, w * .39), (-a, h * .94, w * .39))
        elif k == 'bottle': r = w / 2; R.lathe([(r * .9, 0), (r, h * .06), (r, h * .55), (r * .8, h * .7), (r * .38, h * .88), (r * .38, h * .92)], 0, 0, 0, 'plastic', bg, 9); R.lathe([(r * .46, h * .9), (r * .46, h), (0, h)], 0, 0, 0, 'plastic', c2, 7); a = r * .72; R.decal(key, (-a, h * .2, r * .92), (a, h * .2, r * .92), (a, h * .52, r * .92), (-a, h * .52, r * .92))
        else: R.box(0, 0, 0, w, h * .8, d, 'paper', bg, bevel=0, skip='nb'); R.decal(key, (-w / 2, 0, d / 2 + .0008), (w / 2, 0, d / 2 + .0008), (w / 2, h * .8, d / 2 + .0008), (-w / 2, h * .8, d / 2 + .0008)); a, b, t = w / 2, h * .8, h; R.quad((-a, b, a), (a, b, a), (a, t, 0), (-a, t, 0), 'paper', c2); R.quad((-a, b, a), (-a, t, 0), (-a, b, -a), (-a, b, -a), 'paper', bg); R.quad((a, b, a), (a, b, -a), (a, t, 0), (a, t, 0), 'paper', bg)
FOOD = ('oat', 'star', 'berry', 'cracker', 'pasta', 'rice', 'tea', 'beans', 'soup', 'corn', 'tomato', 'tuna'); SNACK = ('chips', 'green', 'blue', 'pretzel', 'cookie', 'chips', 'cracker'); HOUSE = ('suds', 'tissue', 'suds', 'tea', 'soup'); HEALTH = ('plaster', 'cough', 'sleep', 'vita', 'plaster', 'cotton'); BATH = ('shampoo', 'tooth', 'sun', 'shampoo', 'cotton', 'tissue'); COLD = ('cola', 'orange', 'lime', 'water', 'cola', 'milk', 'juice')
def row(R, x0, x1, y, z, hmax, kinds, r, gap=.012, holes=.05):   # a shelf's front edge from x0 to x1 at height y, labels towards +z: two to four of a thing, now and then a gap
    x = x0; last = None
    while True:
        c = [k for k in kinds if P[k][2] < hmax and k != last]
        if not c: return
        n = c[int(r.integers(len(c)))]; last = n; w, h, d = P[n][1:4]; m = int(r.integers(2, 5)) if w < .15 else int(r.integers(2, 4))
        for i in range(m):
            if x + w > x1: return
            if r.random() > holes:
                up = 1 + (P[n][0] in ('can', 'box') and h < .13) * (2 * (h + .002) < hmax) * (r.random() < .8)
                for u in range(up): one(R, n, x + w / 2, y + u * (h + .001), z - d / 2 - r.random() * .02, (r.random() - .5) * .1, side=i in (0, m - 1))
            x += w + gap * (.4 + r.random())
def gondola(R, x, z, yaw, L, h=1.5, w=.86, kinds=(FOOD, SNACK), tint='#d8d6cc', seed=1):   # a double shelf with its ends; x, z its middle, its length along the frame's z
    r = np.random.default_rng(seed); lv = [.14, .5, .84, 1.16]; lv = [v for v in lv if v < h - .2]
    with R.frame(x, 0, z, yaw):
        R.solid(0, 0, 0, w, h, L, 0, 'metal', cover=True); R.box(0, 0, 0, w - .06, .13, L, 'paint', '#4a4a48', bevel=.003); R.box(0, .13, 0, .03, h - .13, L, 'pegboard', tint, bevel=0); R.box(0, h, 0, .05, .03, L, 'paint', tint, bevel=.004)
        for s in (-1, 1): R.box(0, .13, s * (L / 2 - .012), w * .8, h - .13, .024, 'paint', tint, bevel=.003)
        for s, ks in zip((-1, 1), kinds):
            for i, y in enumerate(lv):
                d = w / 2 - .02 - i * .045; R.box(s * (d / 2 + .01), y - .02, 0, d, .02, L - .05, 'paint', tint, bevel=.002); R.box(s * (d + .012), y - .035, 0, .006, .036, L - .05, 'plastic', '#f2f0e6', bevel=0)
                with R.frame(0, 0, 0, s * PI / 2): row(R, -L / 2 + .05, L / 2 - .05, y, d + .005, (lv[i + 1] if i + 1 < len(lv) else h + .22) - y - .03, ks, r)
                for k in range(int(L / .5)): u = -L / 2 + .25 + k * .5 + r.random() * .1; q = s * (d + .016); a, b = (u + .03, u - .03) if s > 0 else (u - .03, u + .03); R.quad((q, y - .033, a), (q, y - .033, b), (q, y - .001, b), (q, y - .001, a), 'paper', ('#fff36b', '#ffffff', '#ffffff')[k % 3])
def cooler(R, x, z, yaw, n=4, w=.72, h=2.05, d=.75, kinds=COLD, seed=3, name=None):   # upright glass doors, lit inside; x, z the middle of its back, it faces +z
    r = np.random.default_rng(seed); L = n * w
    with R.frame(x, 0, z, yaw):
        R.solid(0, 0, d / 2, L + .1, h, d, 0, 'metal'); R.box(0, 0, .02, L, h, .04, 'plastic', '#e9eceb', bevel=0)
        for s in (-1, 1): R.box(s * (L / 2 + .03), 0, d / 2, .06, h, d, 'paint', '#2b2d30', bevel=.006)
        R.box(0, 0, d / 2, L, .16, d, 'paint', '#2b2d30', bevel=.004); R.box(0, h - .3, d / 2, L, .3, d, 'paint', '#2b2d30', bevel=.004)
        im = sign(700, 90, '#1f5fa8', [('COLD DRINKS   ·   MILK   ·   JUICE', 'Anton', '#ffffff', .52, .62)]); R.decal(im, (-L / 2 + .05, h - .26, d + .003), (L / 2 - .05, h - .26, d + .003), (L / 2 - .05, h - .05, d + .003), (-L / 2 + .05, h - .05, d + .003), size=(430, 44), glow=.9, key='coolsign')
        for i in range(n + 1): X = -L / 2 + i * w; R.box(X, .16, d - .03, .05, h - .46, .05, 'steel', bevel=.004)
        for y in (.18, .56, .92, 1.27): 
            R.box(0, y - .015, .04 + (d - .16) / 2, L - .02, .012, d - .16, 'steel', '#b9bdbd', bevel=0); row(R, -L / 2 + .06, L / 2 - .06, y, d - .14, .33, kinds, r, .006, .04); row(R, -L / 2 + .08, L / 2 - .06, y, d - .24, .33, kinds, r, .006, .0) if y < 1 else None
        for i in range(n): X = -L / 2 + (i + .5) * w; R.lamp((X - w * .4, h - .305, d - .06), (X - w * .4, h - .305, d - .13), (X + w * .4, h - .305, d - .13), (X + w * .4, h - .305, d - .06), 7, '#e6f1ff', group='A'); R.lights.append({**R.lights[-1], 'E': R.lights[-1]['E'] * .6, 'g': 'B'}); R.glass((X - w / 2, .17, d - .01), (X + w / 2, .17, d - .01), (X + w / 2, h - .31, d - .01), (X - w / 2, h - .31, d - .01)); R.tube([(X + w * .36, .85, d), (X + w * .36, .85, d + .035), (X + w * .36, 1.25, d + .035), (X + w * .36, 1.25, d)], .009, 'chrome', n=6)
FRUIT = {'apple': ('#a8231d', .038), 'lemon_': ('#e6c12f', .034), 'orange_': ('#e07b1c', .04), 'lime_': ('#5d9a2e', .032), 'plum': ('#4a2140', .03), 'tomato_': ('#c4301f', .037), 'pear': ('#a9b04a', .038)}
def fruitbox(R, x, y, z, w, d, kind, seed=1, tilt=0, out=False, lite=False):   # a crate of fruit, heaped (lite: a quarter of the triangles, for a hall full of them)
    r = np.random.default_rng(seed); o = 'out:' if out else ''; col, rr = FRUIT[kind]; c0 = np.array([int(col[i:i + 2], 16) for i in (1, 3, 5)])
    with R.frame(x, y, z):
        for s in (-1, 1): R.box(s * (w / 2 - .006), 0, 0, .012, .11, d, o + 'ply', '#b99a6a', bevel=0); R.box(0, 0, s * (d / 2 - .006), w, .1, .012, o + 'ply', '#b99a6a', bevel=0)
        R.box(0, .05, 0, w - .02, .01, d - .02, o + 'paper', '#3f6b3f', bevel=0); g = rr * 2.02
        for lay in ((0,) if lite else range(2)):
            nx, nz = int((w - .03) / g) - lay, int((d - .03) / g) - lay
            for i in range(nx):
                for j in range(nz):
                    if lay and r.random() < .3: continue
                    k = .85 + .25 * r.random(); c = '#%02x%02x%02x' % tuple(int(min(255, v * k)) for v in c0); R.lathe([(rr * math.sin(a), rr * (1 - math.cos(a)) * .95) for a in ((1.0, 1.75, 2.55, PI) if lite else (.5, 1.2, 1.9, 2.7, PI))], (i - (nx - 1) / 2) * g + r.random() * .006, .06 + lay * rr * 1.5 + (rr * (.3 + .5 * r.random()) if lite else 0), (j - (nz - 1) / 2) * g + r.random() * .006, o + 'plastic', c, (5 if rr < .036 else 6) if lite else 7)
