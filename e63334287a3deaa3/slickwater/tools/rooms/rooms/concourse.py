"""Grand Central, the main concourse: in from 42nd Street under the low tiled vault where a whisper runs round the corners, and out into the great hall: five bays of stone, a painted night sky with
its stars the wrong way round, three tall windows at each end over a balcony and its two stairs, the round booth with the four-faced clock, ticket windows under the departures board, gates to the
tracks, and the lost property office. A hall of our own after the real one (1913), a tenth smaller. js/rooms/concourse.js. x: + is west (Vanderbilt Avenue), z: + is north (the tracks).
Lamps: group A is the evening's light and the bulbs along the cornice, group B the little that burns all night. Daylight comes by R.window."""
from kit import *; from stuff import *; from grand import *; from art import gull
from rooms.church import sheet, headed, archring
from rooms.subway import fq
from PIL import ImageFilter
from shapely.geometry import Polygon, box as sbox
PI = math.pi; X = 38.0; Z0, Z1 = 10.6, 46.6; ZM = (Z0 + Z1) / 2; HW = 18.0; CY = 19.6; PD = 1.5; VW, VR = HW - PD - .1, 11.0; LR = 3.3; BX = (0, 14.4, -14.4, 28.8, -28.8); BW = 9.0
BY = 5.0; BD = 7.0; NS = 29; RI = BY / NS; RU = .31; SW = 5.0; SX = 7.0; PX, PH = 6.0, 3.0
ST = '#d0bfa2'; ST2 = '#c2ae8e'; MB = '#d8c9ae'; W = ('plaster', ST)
def stone(R, x, y, z, w, h, d, t=ST, **k): R.box(x, y, z, w, h, d, 'plaster', t, bevel=k.pop('bevel', .02), **k)
def night(k):   # one half of the painted sky: figures of our own along a golden road, backwards as everybody knows
    W_, H_ = 1000, 1120; im = Image.new('RGB', (W_, H_), '#3d8577'); r = np.random.default_rng(3 + k); a = np.array(im).astype(float); yy, xx = np.mgrid[0:H_, 0:W_]
    n = sum(np.sin(xx / p + q) * np.sin(yy / (p * 1.3) + q * 2) for p, q in ((61, 1), (147, 4), (33, 2))) * 3.2; e = np.abs(yy / H_ - .5) * 2; a = a * (1 - .16 * e)[..., None] + n[..., None]; im = Image.fromarray(a.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); G, GL = '#b59a58', '#7f9468'
    road = lambda x, o: (x, H_ * (.52 + .13 * math.sin((x + k * W_) / W_ * PI * .95 - .4)) + o)
    for o in (-46, 46): d.line([road(x, o) for x in range(0, W_ + 1, 20)], fill=GL, width=3)
    for x in range(0, W_, 40): d.line([road(x, -46), road(x, -34)], fill=GL, width=2)
    for y in (.16, .84): d.line([(x, H_ * y + 26 * math.sin(x / 260 + k)) for x in range(0, W_ + 1, 20)], fill='#5d8a72', width=2)
    def fig(cx, cy, s, L, stars):
        for P in L: d.line([(cx + x * s, cy + y * s) for x, y in P], fill=G, width=3, joint='curve')
        for x, y in stars:
            q = 7; d.polygon([(cx + x * s + (q if i % 2 == 0 else q * .35) * math.cos(i * PI / 4), cy + y * s + (q if i % 2 == 0 else q * .35) * math.sin(i * PI / 4)) for i in range(8)], fill='#f6dc92')
    arc = lambda cx, cy, a_, b_, t0=0, t1=2 * PI, n=18: [(cx + a_ * math.cos(t0 + (t1 - t0) * i / n), cy + b_ * math.sin(t0 + (t1 - t0) * i / n)) for i in range(n + 1)]
    crab = [arc(0, 0, .6, .42), arc(-.95, -.55, .3, .2, .6, 5.6), arc(.95, -.55, .3, .2, -2.4, 2.6), [(-.5, -.25), (-.8, -.4)], [(.5, -.25), (.8, -.4)]] + [[(s * .5, .1 + q * .15), (s * .9, .15 + q * .3), (s * 1.0, .4 + q * .3)] for s in (-1, 1) for q in range(3)]
    fish = lambda ox, oy, f: [[(ox + f * (.8 * math.cos(t)), oy + .3 * math.sin(t)) for t in np.linspace(0, 2 * PI, 20)], [(ox - f * .75, oy), (ox - f * 1.15, oy - .3), (ox - f * 1.15, oy + .3), (ox - f * .75, oy)], arc(ox + f * .5, oy - .05, .05, .05)]
    man = lambda ox, up=1: [arc(ox, -1.1, .17, .2), [(ox - .3, -.8), (ox + .3, -.8), (ox + .2, 0), (ox + .3, 1.1)], [(ox - .3, -.8), (ox - .2, 0), (ox - .3, 1.1)], [(ox - .2, 0), (ox + .2, 0)], [(ox + .3, -.8), (ox + .75, -.8 - .5 * up)], [(ox - .3, -.8), (ox - .7, -.3)]]
    bull = [arc(0, 0, .45, .55), [(-.4, -.35), (-.85, -.6), (-.95, -1.1)], [(.4, -.35), (.85, -.6), (.95, -1.1)], arc(-.18, -.1, .06, .06), arc(.18, -.1, .06, .06), arc(0, .35, .2, .1), [(-.4, .3), (-1.0, .9), (-1.7, .8)], [(.4, .3), (.9, 1.0), (.6, 1.5)]]
    horse = [[(-1.5, .9), (-1.1, .3), (-.3, .2), (.4, .1), (.8, -.7), (1.2, -.75), (1.45, -.45), (1.1, -.35), (.85, .3), (.6, .7), (1.2, 1.0)], [(-.3, .2), (-.9, -.9), (-.2, -.7), (.1, -1.1), (.35, -.4), (.4, .1)], [(-1.1, .3), (-1.0, 1.1), (-.6, 1.3)], [(.6, .7), (.3, 1.2)]]
    if k == 0: L = [(210, .53, 105, crab, [(0, 0), (-.95, -.75), (.95, -.75), (.4, .3)]), (500, .33, 125, man(-.55) + man(.6, -1), [(-.55, -1.1), (.6, -1.1), (-.25, 1.1), (.9, 1.1), (.2, -1.3)]), (800, .60, 130, bull, [(-.95, -1.1), (.95, -1.1), (.18, -.1), (-1.7, .8), (.6, 1.5)]), (250, .82, 100, horse, [(1.2, -.75), (-.9, -.9), (-1.5, .9)]), (780, .2, 95, fish(0, 0, 1), [(.8, 0), (-1.15, .3)])]
    else: L = [(170, .30, 150, man(0) + [[(.75, -1.3), (.55, -1.9), (.7, -2.1)], arc(-.95, -.2, .3, .7, 1.2, 5.0)], [(0, -1.1), (-.3, -.8), (.3, -.8), (-.2, 0), (0, 0), (.2, 0), (-.3, 1.1), (.3, 1.1)]), (470, .64, 125, fish(-.6, -.4, 1) + fish(.8, .5, -1) + [[(-1.7, -.4), (-1.9, .6), (0, 1.1), (2.0, .5)]], [(.2, -.4), (0, .5), (0, 1.1), (-1.9, .6)]), (800, .42, 130, horse, [(1.2, -.75), (-.9, -.9), (-1.5, .9), (.4, .1), (-.3, .2)]), (760, .82, 95, bull, [(-.95, -1.1), (.95, -1.1), (0, .35)]), (380, .14, 90, crab, [(0, 0), (.95, -.75)])]
    for cx, cy, s, P, q in L: fig(cx, cy * H_, s, P, q)
    for i in range(260): x, y, q = r.random() * W_, r.random() * H_, 1 + r.random() ** 3 * 3; d.ellipse([x - q, y - q, x + q, y + q], fill=('#e9cd84', '#b9b880', '#d9c078')[i % 3])
    return im.transpose(Image.FLIP_LEFT_RIGHT)
def daywin(w, h, nx, ny, seed=1):   # tall panes with the walks between the two skins of glass
    im = Image.new('RGB', (w, h), '#d9e6ee'); a = np.array(im).astype(float); g = np.linspace(1.04, .74, h)[:, None, None]; r = np.random.default_rng(seed); a = a * g; d = ImageDraw.Draw(im := Image.fromarray(a.clip(0, 255).astype(np.uint8)))
    for i in range(nx):
        for j in range(ny):
            if r.random() < .5: c = int(200 + r.random() * 40); q = 1 - .26 * j / ny; d.rectangle([i * w / nx, j * h / ny, (i + 1) * w / nx, (j + 1) * h / ny], fill=(int(c * q * .95), int(c * q), int(min(255, c * q * 1.05))))
    [d.line([i * w / nx, 0, i * w / nx, h], fill='#46525a', width=2) for i in range(nx + 1)]; [d.line([0, j * h / ny, w, j * h / ny], fill='#46525a', width=2) for j in range(ny + 1)]; return im
def corridor(seed):   # behind the glass between the piers: a passage on every floor, some with a lamp on
    im, d = pic(300, 400, '#2c2418'); r = np.random.default_rng(seed)
    for j in range(5):
        y = j * 80; g = .8 + .3 * r.random()
        for k in range(80): q = g * (.95 - .5 * k / 80); d.line([0, y + k, 300, y + k], fill=(int(150 * q), int(118 * q), int(74 * q)))
        d.rectangle([0, y + 70, 300, y + 80], fill='#1e1912')
        for i in range(6):
            x = i * 50 + 25
            if r.random() < .55: d.ellipse([x - 16, y + 4, x + 16, y + 22], fill='#d8b276'); d.ellipse([x - 6, y + 8, x + 6, y + 17], fill='#fff0c8')
            elif r.random() < .6: d.rectangle([x - 14, y + 26, x + 14, y + 70], fill='#3a2c1c'); d.rectangle([x - 9, y + 30, x + 9, y + 48], fill='#a88450')
    im = im.filter(ImageFilter.GaussianBlur(1.2)); d = ImageDraw.Draw(im)
    [d.line([i * 25, 0, i * 25, 400], fill='#17130e', width=6 if i % 4 == 0 else 2) for i in range(13)]; [d.line([0, j * 26.7, 300, j * 26.7], fill='#17130e', width=5 if j % 3 == 0 else 2) for j in range(16)]; return im
def board(k):   # the departures, in lamps
    im, d = pic(1000, 134, '#0b0c0c'); A = '#ffb63a'; T = [('6:02', 'HARLEM-125 ST', '23'), ('6:09', 'POUGHKEEPSIE', '31'), ('6:15', 'STAMFORD', '17'), ('6:20', 'WHITE PLAINS', '26'), ('6:27', 'NEW HAVEN', '19'), ('6:33', 'YONKERS', '38'), ('6:41', 'ELSEWHERE', '9'), ('6:44', 'SOUTHEAST', '24'), ('6:50', 'BREWSTER', '33'), ('6:58', 'HOME', '1'), ('7:02', 'DANBURY', '14'), ('7:09', 'RYE', '21')]
    for c in range(3):
        x = 14 + c * 330; d.rectangle([x, 4, x + 312, 26], fill='#1d2a24'); f = font('Oswald', 17); [text(d, (x + q, 15), s, f, '#e8e4d6', 'lm') for q, s in ((8, 'TIME'), (78, 'DESTINATION'), (258, 'TRACK'))]
        for j in range(3): t, n, g = T[(k * 4 + c * 3 + j) % 12]; y = 46 + j * 32; f = font('Oswald', 26); text(d, (x + 8, y), t, f, A, 'lm'); text(d, (x + 78, y), n, f, A, 'lm'); text(d, (x + 268, y), g, f, A, 'lm')
    return im
def platform(k):   # down the stairs to a train: a lit car, a low ceiling, dark at the end
    im, d = pic(240, 330, '#17140f'); vx, vy = 120, 150; d.polygon([(0, 330), (240, 330), (vx + 14, vy + 16), (vx - 14, vy + 16)], fill='#5d564a'); d.polygon([(0, 0), (240, 0), (vx + 14, vy - 18), (vx - 14, vy - 18)], fill='#2c2822')
    d.polygon([(0, 60), (0, 330), (24, 330), (vx - 12, vy + 16), (vx - 12, vy - 10)], fill='#a9b0b2'); [d.polygon([(a, 60 + a * .72 + 26), (a + w, 60 + (a + w) * .72 + 26), (a + w, 330 - (a + w) * 1.36 - 90 + a * .3), (a, 330 - a * 1.36 - 90 + a * .3)], fill='#ffe9b4') for a, w in ((4, 22), (34, 16), (58, 11), (76, 7))]
    [d.ellipse([vx + s * 14 * q - 5 * q, vy - 22 * q - 3 * q, vx + s * 14 * q + 5 * q, vy - 22 * q + 3 * q], fill='#ffeec4') for q in (1, 2, 3.4, 5.4) for s in (.6,)]; d.line([(240, 300), (vx + 12, vy + 15)], fill='#e0b83a', width=5); return im
def flag():
    im, d = pic(380, 200, '#f1ede2'); [d.rectangle([0, i * 200 / 13, 380, (i + 1) * 200 / 13], fill='#a8242f') for i in range(0, 13, 2)]; d.rectangle([0, 0, 152, 7 * 200 / 13], fill='#24345e')
    for j in range(9):
        for i in range(6 if j % 2 == 0 else 5): x, y = 13 + i * 25.3 + (12.6 if j % 2 else 0), 10.5 + j * 10.9; d.polygon([(x + (4.4 if q % 2 == 0 else 1.8) * math.sin(q * PI / 5), y - (4.4 if q % 2 == 0 else 1.8) * math.cos(q * PI / 5)) for q in range(10)], fill='#f1ede2')
    return im
def bulbs(R, a, b, y, z, step=.82):   # bare bulbs along a cornice, in a wall's own frame
    n = max(1, round((b - a) / step)); [R.lathe([(.03, 0), (.085, .05), (.1, .11), (.07, .18), (0, .21)], a + (i + .5) * (b - a) / n, y, z, 'paint', '#ffe3ae', 6, glow=5, lamp='A') for i in range(n)]
def cornice(R, a, b, z):   # z: the face it stands on
    m, w = (a + b) / 2, b - a; stone(R, m, CY - 1.7, z + .06, w, .7, .12, ST2, skip='ewnb'); stone(R, m, CY - 1.0, z + .18, w, .3, .36, ST, skip='ewn'); stone(R, m, CY - .7, z + .3, w, .28, .6, ST, skip='ewn'); stone(R, m, CY - .42, z + .24, w, .42, .48, ST2, skip='ewn'); bulbs(R, a, b, CY - .42, z + .56)
    n = max(1, round(w / 1.2)); [R.box(a + (i + .5) * w / n, CY - .98, z + .42, .34, .26, .16, 'plaster', ST2, bevel=0, skip='nb') for i in range(n)]
def globe(R, x, y, z, up):   # a ball of bulbs on a long rod
    R.tube([(x, y + .9, z), (x, up, z)], .025, 'brass', BRONZE, n=6, caps=False); R.lathe([(0, -.75), (.3, -.68), (.6, -.36), (.7, 0), (.6, .36), (.3, .68), (0, .75)], x, y, z, 'paint', '#ffe4b4', 14, glow=1.5, lamp='A'); [R.tube([(x + math.cos(t) * .73 * math.cos(a), y + .78 * math.sin(t), z + math.cos(t) * .73 * math.sin(a)) for t in np.linspace(-PI / 2, PI / 2, 11)], .022, 'brass', GILT, n=5, caps=False) for a in np.arange(8) * PI / 4]
    R.tube([(x + .76 * math.cos(a), y, z + .76 * math.sin(a)) for a in np.linspace(0, 2 * PI, 25)], .04, 'brass', GILT, n=6, caps=False); R.lathe([(.05, .75), (.2, .78), (.1, .9), (.04, 1.0)], x, y, z, 'brass', GILT, 12); R.lathe([(0, -.95), (.06, -.9), (.12, -.76), (0, -.72)], x, y, z, 'brass', GILT, 10); R.spot((x, y - .8, z), (0, -1, 0), 5, '#ffe2b8', 178, .6, .5)
def side(R, north):   # a long wall in its own frame: the hall is on +z
    with R.frame(0, 0, Z1 if north else Z0, PI if north else 0):
        top = CY - 1.7
        for i, xp in enumerate((7.2, -7.2, 21.6, -21.6, 36.0, -36.0)):
            w = 5.4 if i < 4 else 4.8; xm = xp if i < 4 else (35.7 if xp > 0 else -35.7); stone(R, xm, 0, PD / 2 - .1, w, top + .1, PD + .2, ST, skip='nb', bevel=.05); R.box(xm, 0, PD / 2 + .06, w + .12, .9, PD + .12, 'marble', '#b79f7c', bevel=.02, skip='nb'); R.solid(xm, 0, PD / 2, w, CY, PD, 0, 'stone'); courses(R, (xm + w / 2, PD), (xm - w / 2, PD), .9, top, .86, '#a88f66', .006)
            stone(R, xm, top - .55, PD / 2 + .05, w + .1, .5, PD + .1, ST2, skip='n'); stone(R, xm, 5.6, PD / 2 + .04, w + .08, .22, PD + .08, ST2, skip='n')
        stone(R, 0, top, PD / 2, 2 * X, CY - top - .02, PD, ST, skip='nbew', bevel=0); cornice(R, -X, X, PD); R.solid(0, 0, -.2, 2 * X, CY, .4, 0, 'stone') if north else None
        for b, xc in enumerate(BX):
            a0, a1 = xc - BW / 2 - .06, xc + BW / 2 + .06; low = PH + 2.2 if not north and b in (0, 1, 3) else 0; F = [(a0, 0 if low == 0 else low), (a1, low), (a1, top), (a0, top)]; wx, y0, y1 = 3.2, 8.0, 16.6
            with R.upright(0, back=True): R.poly([(-x, y) for x, y in F], 0, 'plaster', ST2, cut=sbox(-xc - wx, y0, -xc + wx, y1))
            fq(R, (a0, top, 0), (a1, top, 0), (a1, top, PD), (a0, top, PD), (xc, 5, .5), 'plaster', ST)   # (b 1 and 3 have a room behind them) (the soffit under the beam)
            wallpic(R, corridor(b + 9 * north), xc, (y0 + y1) / 2, -.36, 2 * wx + .3, y1 - y0 + .3, 0, size=(200, 290), key=f'cor{(b + north) % 4}', glow=.8, off=0)
            [fq(R, (xc + s * wx, y0, 0), (xc + s * wx, y1, 0), (xc + s * wx, y1, -.35), (xc + s * wx, y0, -.35), (xc, 10, 0), 'plaster', ST) for s in (-1, 1)]; fq(R, (xc - wx, y1, 0), (xc + wx, y1, 0), (xc + wx, y1, -.36), (xc - wx, y1, -.36), (xc, 5, 0), 'plaster', ST2); fq(R, (xc - wx, y0, 0), (xc + wx, y0, 0), (xc + wx, y0, -.35), (xc - wx, y0, -.35), (xc, 20, 0), 'plaster', ST); [stone(R, xc + s * (wx + .16), y0 - .1, .05, .32, y1 - y0 + .4, .1, ST, skip='n') for s in (-1, 1)]; stone(R, xc, y1, .07, 2 * wx + .9, .45, .14, ST, skip='n'); stone(R, xc, y0 - .3, .1, 2 * wx + .8, .3, .2, ST, skip='n')
            globe(R, xc, 11.4, 1.5, top); (tracks_(R, xc, b) if north else tickets(R, xc, b) if b else None)
            # the ledge over the windows and gates, with its balustrade
            stone(R, xc, 5.6, .75, BW, .22, PD, ST2, skip='newb' if low else 'new'); R.box(xc, 6.62, 1.25, BW, .12, .28, 'marble', MB, bevel=.02, skip='ew'); [R.lathe([(.055, 0), (.055, .06), (.04, .12), (.075, .3), (.035, .56), (.055, .72), (.055, .8)], a0 + .25 + k * BW / 24, 5.82, 1.25, 'marble', MB, 6) for k in range(24)]
def tracks_(R, xc, b):   # two arched gates to a bay, each with its number
    end = abs(xc) > 28; sg = 1 if xc > 0 else -1
    for j, e in enumerate((2.35, -2.35) if not end else (-sg * 1.9,)):
        x, n = xc + e, 17 + ((b * 2 + j) * 7) % 22; w, h = 2.7, 3.9; key = f'pf{(b + j) % 2}'
        headed(R, platform(0), x, .02, h, .03, w, 0, .75, 'pf'); archring(R, x, h - w / 2, .02, 0, w / 2, .26, .14, 'marble', MB, foot=h - w / 2); im = sign(300, 60, '#2a2118', [(f'TRACK {n}', 'PlayfairDisplay', '#f0cf86', .5, .62)], border='#c39a52'); wallpic(R, im, x, 4.62, .12, 1.9, .38, 0, size=(170, 34), glow=.5, key=f'tr{n}'); R.box(x, 4.4, .06, 2.1, .46, .1, 'brass', BRONZE, bevel=.02)
        if not (b == 0 and j == 0): R.box(x, 0, .1, w - .1, .12, .05, 'iron', '#2b2a27', bevel=0); [R.box(x - w / 2 + .14 + i * (w - .28) / 13, .1, .1, .026, 2.62 + .75 * math.sin(PI * (i + .5) / 14), .026, 'iron', '#2b2a27', bevel=0, skip='b') for i in range(14)]; [R.box(x, y, .1, w - .1, .05, .04, 'brass', BRONZE, bevel=0) for y in (1.0, 2.5)]
    tx = xc if not end else xc + sg * .75; R.box(tx, 0, .1, .5, 3.4, .2, 'marble', MB, bevel=.02, skip='nb'); im = sign(180, 260, '#f0ead8', [('TIMETABLES', 'Oswald', '#22466a', .1, .09), ('NEW HAVEN', 'Oswald', '#a8242f', .3, .08), ('HARLEM', 'Oswald', '#24345e', .45, .08), ('HUDSON', 'Oswald', '#2f6b3f', .6, .08), ('if in doubt, wait', 'PlayfairDisplay', '#2a2118', .85, .06)], border='#22466a'); wallpic(R, im, tx, 2.0, .2, .42, .62, 0, size=(110, 160), key='tt')
    R.lamp((xc - 3.8, 5.55, .5), (xc + 3.8, 5.55, .5), (xc + 3.8, 5.55, .62), (xc - 3.8, 5.55, .62), 7, '#ffd9a0'); R.lamp((xc - .8, 5.55, .7), (xc + .8, 5.55, .7), (xc + .8, 5.55, .82), (xc - .8, 5.55, .82), 9, '#ffd9a0', group='B')
def tickets(R, xc, b):
    f = 1.2; lost = b == 3; end = abs(xc) > 28; sg = 1 if xc > 0 else -1; bx, bw = (xc - sg * 1.2, 6.3) if end else (xc, 8.7); door_ = (xc - 2.6 - .5, xc - 2.6 + .5)   # (an end bay is half behind the block under its balcony)
    n = 5; W_ = 1.12; O = [xc + (i - 2) * 1.7 for i in range(n)]; holes = []
    if lost: holes = [(xc + BW / 2 - door_[1], xc + BW / 2 - door_[0], 0, 2.2)]; O = [xc - .7, xc + 1.0]
    elif end: O = O[1:]
    elif b == 1: holes = [(xc + BW / 2 - O[2] - W_ / 2, xc + BW / 2 - O[2] + W_ / 2, 1.12, 2.75)]
    R.wall((xc + BW / 2, f), (xc - BW / 2, f), 'marble', MB, h=5.6, th=.25, holes=holes, jamb=('marble', '#b79f7c')); R.box(xc if not lost else xc + 1.2, 0, f + .05, BW if not lost else 6.6, 1.0, .1, 'marble', '#a08a68', bevel=.015, skip='n')
    for i, x in enumerate(O):
        real = b == 1 and i == 2; R.box(x, 1.0, f + .16, 1.42, .08, .42, 'marble', '#e6dcc8', bevel=.02); [R.box(x + s * .64, 1.08, f + .05, .12, 1.95, .12, 'brass', BRONZE, bevel=.015) for s in (-1, 1)]; R.box(x, 2.78, f + .05, 1.4, .3, .13, 'brass', BRONZE, bevel=.015); im = sign(220, 46, '#2a2118', [('TICKETS' if i != 3 else 'CLOSED', 'PlayfairDisplay', '#f0cf86', .5, .66)]); wallpic(R, im, x, 2.93, f + .12, 1.0, .2, 0, size=(110, 23), glow=.7, key='tk' if i != 3 else 'tkc')
        if not real: R.quad((x - W_ / 2, 1.12, f + .012), (x + W_ / 2, 1.12, f + .012), (x + W_ / 2, 2.76, f + .012), (x - W_ / 2, 2.76, f + .012), 'paint', '#e8b468' if i != 3 else '#3a2c1a', glow=.8 if i != 3 else 0, lamp='A')
        with R.frame(x, 0, f + .05): bars(R, -W_ / 2, W_ / 2, 1.4 if real else 1.12, 2.78, 0, .112, .008, GILT)
    R.box(bx, 4.02, f + .1, bw, 1.32, .2, 'brass', BRONZE, bevel=.02, skip='n'); wallpic(R, board(b), bx, 4.68, f + .2, bw - .2, 1.14 if not end else .98, 0, size=(1000, 134), glow=1.6, key=f'bd{b % 3}'); R.lamp((bx - bw * .41, 3.98, f + .05), (bx + bw * .41, 3.98, f + .05), (bx + bw * .41, 3.98, f + .17), (bx - bw * .41, 3.98, f + .17), 7, '#ffd9a0')
    if b == 1:   # the clerk's box behind the third window
        q = ('panelling', '#8a5f3a'); a, c, k = xc + 1.7, xc - 1.7, -1.6; R.wall((a, f - .25), (a, k), *q, h=2.9); R.wall((a, k), (c, k), *q, h=2.9); R.wall((c, k), (c, f - .25), *q, h=2.9); R.poly([(c, k), (a, k), (a, f), (c, f)], 0, 'oak', '#8a6238'); R.poly([(c, k), (a, k), (a, f - .25), (c, f - .25)], 2.9, 'plaster', '#e0d4b8', up=False); R.wall((c, f - .251), (a, f - .251), *q, h=2.9, th=.001, solid=None, holes=[(1.7 - W_ / 2, 1.7 + W_ / 2, 1.12, 2.75, 'nojamb')])
        R.box(xc, .98, .62, 3.0, .06, .6, 'oak', '#7a4e2a', bevel=.01); R.prop('CashRegister_01', xc + .95, 1.04, .62, 0, s=.7); [R.box(xc - .5 - i * .16, 1.04, .6, .12, .08 + .03 * (i % 2), .14, 'paper', ('#e8c25a', '#c8472f', '#5f9ea8')[i % 3], bevel=0) for i in range(5)]; pendant(R, xc, 2.9, -.5, .5, .16, '#2f4a3c', 3)
def west(R, s):   # an end of the hall in its own frame (x along it, +z into the hall): windows, balcony, two stairs. s: +1 Vanderbilt Avenue, -1 De Pew Place
    with R.frame(s * X, 0, ZM, -s * PI / 2):
        C3 = (0, 10.4, -10.4); w, y0, y1 = 6.6, 7.0, 18.9; r0 = w / 2; t = np.linspace(0, PI, 25); head = lambda xc, m=0: [(xc - r0, y0)] + [(xc - r0 * math.cos(a), y1 - r0 + r0 * math.sin(a)) for a in t] + [(xc + r0, y0)]
        a = np.linspace(0, PI, 41); prof = [(-HW, 0), (HW, 0), (HW, CY)] + [(VW * math.cos(q), CY + VR * math.sin(q)) for q in a] + [(-HW, CY)]
        with R.upright(0, back=True): R.poly(prof, 0, 'plaster', ST, cut=Polygon(head(0)).union(Polygon(head(10.4))).union(Polygon(head(-10.4))))
        for xc in C3:
            P = np.array(head(xc) + [(xc - r0, y0)]); c = np.array([xc, 13.]); N = c - P; N = np.stack([N[:, 0], N[:, 1], 0 * N[:, 0]], -1); N /= np.linalg.norm(N, axis=1, keepdims=True)
            for i in range(len(P) - 1): fq(R, (*P[i], 0), (*P[i + 1], 0), (*P[i + 1], -.8), (*P[i], -.8), (xc, 13, -.4), 'plaster', ST2)
            archring(R, xc, y1 - r0, 0, 0, r0, .45, .12, 'plaster', ST2, n=20, foot=y1 - r0 - y0); stone(R, xc, y0 - .35, .1, w + 1.2, .35, .3, ST2, skip='n')
            for i in range(1, 6): x = xc - r0 + i * w / 6; h = y1 - r0 + math.sqrt(max(0, r0 * r0 - (x - xc) ** 2)); R.box(x, y0, -.62, .1 if i % 2 else .16, h - y0, .12, 'iron', '#3a3f3a', bevel=0, skip='tb')
            for j in range(1, 8): y = y0 + j * 1.62; q = r0 if y < y1 - r0 else math.sqrt(max(.01, r0 * r0 - (y - y1 + r0) ** 2)); R.box(xc, y, -.62, 2 * q, .1, .14, 'iron', '#3a3f3a', bevel=0, skip='ew')
            R.window((xc - r0, y0, -.7), (xc + r0, y0, -.7), (xc + r0, y1 - .6, -.7), (xc - r0, y1 - .6, -.7), (6, 8), .6); headed(R, 'x', xc, y0, y1, -.83, w, 0, 0, 'dw').tint = np.array((.05, .07, .11))
        [stone(R, x, BY, .22, 2.9, CY - 1.7 - BY, .44, ST, skip='nb') for x in (5.2, -5.2)]; [stone(R, x, BY, .22, 3.6, CY - 1.7 - BY, .44, ST, skip='nb') for x in (16.1, -16.1)]; cornice(R, -HW + PD, HW - PD, .44); stone(R, 0, CY - 1.7, .22, 2 * HW, 1.7, .44, ST, skip='newtb', bevel=0)
        for k, c_, rr in ((.985, GILT, .1), (.86, ST2, .16), (.84, GILT, .05)): R.tube([(VW * k * math.cos(q), CY + VR * k * math.sin(q), .12) for q in a], rr, 'plaster' if c_ == ST2 else 'brass', c_, n=6, caps=False)
        for q in np.linspace(.12, PI - .12, 15): R.lathe([(0, 0), (.1, 0), (.42, 0), (.46, .06), (.3, .1), (.12, .16), (0, .17)], 0, 0, 0, 'plaster', ST2, 10) if False else R.box(VW * .925 * math.cos(q), CY + VR * .925 * math.sin(q) - .3, .05, .6, .6, .1, 'plaster', ST2, bevel=.05, skip='n')
        # the balcony: a block of stone, a floor, arches in its front
        R.poly([(-HW, 0), (HW, 0), (HW, BD), (-HW, BD)][::-1], BY, 'marble', '#cdbb9c'); R.solid(0, 0, BD / 2, 2 * HW, BY, BD, 0, 'stone'); stone(R, 0, BY - .5, BD + .02, 2 * HW, .5, .3, ST2, skip='newb')
        with R.upright(BD, back=True): R.poly([(-HW, 0), (HW, 0), (HW, BY - .4), (-HW, BY - .4)], 0, 'marble', MB)
        for i, (x, n_) in enumerate(((13.2, 'TO DE PEW PLACE' if s < 0 else 'TO VANDERBILT HALL'), (0, 'LOWER LEVEL'), (-13.2, 'SUBWAY'))):
            headed(R, platform(0), x, .02, 3.5, BD + .03, 3.0, 0, .35 if i != 1 else .2, 'pf') if i else None; archring(R, x, 2.0, BD + .02, 0, 1.5, .28, .16, 'marble', '#b79f7c', foot=2.0); im = sign(520, 56, '#2a2118', [(n_, 'PlayfairDisplay', '#f0cf86', .5, .6)], border='#c39a52'); wallpic(R, im, x, 4.12, BD + .06, 3.4, .37, 0, size=(300, 33), glow=.7, key='sg' + n_[:6]); R.box(x, 3.9, BD + .02, 3.6, .44, .07, 'brass', BRONZE, bevel=.015, skip='n'); R.spot((x, 3.8, BD + .9), (0, -1, 0), 5, '#ffd9a0', 120, .8, .1)
            if i: R.box(x, .1, BD + .1, 2.9, .06, .05, 'brass', BRONZE, bevel=0); [R.box(x - 1.38 + q * .23, .1, BD + .1, .03, 2.0 + 1.4 * math.sin(PI * (q + .5) / 13), .03, 'iron', '#2b2a27', bevel=0, skip='b') for q in range(13)]
        # glazed doors to the street
        headed(R, 'x', 13.2, .02, 3.5, BD + .03, 3.0, 0, 0, 'pf').tint = np.array((.12, .1, .08)); [(R.box(13.2 + e * .66, .02, BD + .07, 1.24, 2.35, .06, 'brass', BRONZE, bevel=.015, skip='nb'), R.quad((13.2 + e * .66 - .48, .35, BD + .104), (13.2 + e * .66 + .48, .35, BD + .104), (13.2 + e * .66 + .48, 2.2, BD + .104), (13.2 + e * .66 - .48, 2.2, BD + .104), 'paint', '#ffd9a0', glow=.9, lamp='A'), R.box(13.2 + e * .12, 1.0, BD + .13, .03, .5, .04, 'brass', GILT, bevel=.008)) for e in (-1, 1)]
        def rail_(x0, x1, z):
            n = max(1, round((x1 - x0) / .36)); m = (x0 + x1) / 2; R.box(m, BY, z, x1 - x0, .14, .3, 'marble', '#b79f7c', bevel=.01); R.box(m, BY + .92, z, x1 - x0, .13, .34, 'marble', MB, bevel=.02); [R.lathe([(.055, 0), (.045, .1), (.08, .28), (.035, .55), (.055, .78)], x0 + (i + .5) * (x1 - x0) / n, BY + .14, z, 'marble', MB, 6) for i in range(n)]; R.solid(m, BY, z, x1 - x0, 1.05, .3, 0, 'stone', cover=True)
        e = SW / 2 + .2; rail_(-HW, -SX - e, BD - .2); rail_(-SX + e, SX - e, BD - .2); rail_(SX + e, HW, BD - .2)
        for q in (-1, 1):
            xc = q * SX
            for i in range(NS):
                y = BY - (i + 1) * RI; z = BD + i * RU; R.quad((xc - SW / 2, y, z), (xc + SW / 2, y, z), (xc + SW / 2, y + RI, z), (xc - SW / 2, y + RI, z), 'marble', '#b8a688')
                if i < NS - 1: R.quad((xc - SW / 2, y, z + RU + .02), (xc + SW / 2, y, z + RU + .02), (xc + SW / 2, y, z), (xc - SW / 2, y, z), 'marble', '#d6c8ae'); R.solid(xc, 0, z + RU / 2, SW, y, RU, 0, 'stone')
            zf = BD + (NS - 1) * RU; yf = lambda z: max(0, BY - (z - BD) / RU * RI)
            for e_ in (-1, 1):
                xi, xo = xc + e_ * SW / 2, xc + e_ * (SW / 2 + .36); H = 1.05; P = [(BD - .35, BY), (BD, BY), (zf, 0), (zf + .5, 0)]
                for (za, ya), (zb, yb) in zip(P, P[1:]):
                    fq(R, (xi, max(0, ya - .5), za), (xi, max(0, yb - .5), zb), (xi, yb + H, zb), (xi, ya + H, za), (xc, 2, (za + zb) / 2), 'marble', MB); fq(R, (xo, 0, za), (xo, 0, zb), (xo, yb + H, zb), (xo, ya + H, za), (xo + e_ * 9, 2, (za + zb) / 2), 'marble', MB)
                    m = (xi + xo) / 2; g = .27; fq(R, (m - g, ya + H + .1, za), (m + g, ya + H + .1, za), (m + g, yb + H + .1, zb), (m - g, yb + H + .1, zb), (m, 99, (za + zb) / 2), 'marble', '#e6dcc8'); [fq(R, (m + k * g, ya + H - .04, za), (m + k * g, yb + H - .04, zb), (m + k * g, yb + H + .1, zb), (m + k * g, ya + H + .1, za), (m + k * 9, (ya + yb) / 2 + H, (za + zb) / 2), 'marble', '#e6dcc8') for k in (-1, 1)]
                stone_ = zf + .75; R.box((xi + xo) / 2, 0, stone_, .62, 1.35, .62, 'marble', MB, bevel=.03, solid='stone'); R.lathe([(.12, 1.35), (.16, 1.42), (.06, 1.5), (.05, 1.75), (.12, 1.82)], (xi + xo) / 2, 0, stone_, 'brass', GILT, 12); R.lathe([(.05, 1.82), (.14, 1.86), (.21, 1.95), (.245, 2.07), (.235, 2.19), (.18, 2.29), (.1, 2.35), (0, 2.37)], (xi + xo) / 2, 0, stone_, 'paint', '#ffe6bd', 16, glow=2.2, lamp='A'); R.spot(((xi + xo) / 2, 2.3, stone_), (0, 1, 0), 2.2, '#ffdca4', 179, .4, .2) if e_ * q > 0 else None
                k = 12; [R.solid((xi + xo) / 2, 0, BD - .2 + (i + .5) * (zf + .5 - BD) / k, .36, yf(BD - .2 + i * (zf + .5 - BD) / k) + H, (zf + .5 - BD) / k + .02, 0, 'stone', cover=True) for i in range(k)]
        # a way out on the balcony, in the middle under the big window: only to Vanderbilt Avenue; over there a kiosk that is always shut
        R.box(0, BY, .3, 3.4, 2.0, .3, 'brass', BRONZE, bevel=.03, skip='nb'); [R.quad((e * .82 - .68, BY + .2, .46), (e * .82 + .68, BY + .2, .46), (e * .82 + .68, BY + 1.85, .46), (e * .82 - .68, BY + 1.85, .46), 'paint', '#ffd9a0', glow=.8, lamp='A') for e in (-1, 1)]; im = sign(420, 50, '#2a2118', [('VANDERBILT AVENUE' if s > 0 else 'CLOSED SINCE 1986', 'PlayfairDisplay', '#f0cf86', .5, .6)]); wallpic(R, im, 0, BY + 1.94, .46, 2.4, .1 * 2, 0, size=(260, 31), glow=.7, key=f'van{s}'); [stone(R, x, BY, .7, .9, .5, .6, '#b79f7c', solid='stone') for x in (9.0, -9.0)]
        [R.spot((x, CY - 1.9, 1.2), (0, -1, .15), 9, '#ffe4c2', 75, .7, .3) for x in (-13, -5, 5, 13)]
def vault(R):
    R.prints['sky0'] = (night(0), (1000, 1120)); R.prints['sky1'] = (night(1), (1000, 1120)); t = np.linspace(0, PI, 15); xs = sorted({round(c - LR * math.cos(a), 4) for c in BX for a in t} | {float(X), float(-X), 7.2, -7.2, 21.6, -21.6, 34.0, -34.0}); m = 27
    def h(x): return max((math.sqrt(max(0, LR * LR - (x - c) ** 2)) if abs(x - c) < LR else 0) for c in BX)
    for k in (0, 1):
        q = [x for x in xs if (x <= 1e-6 if k == 0 else x >= -1e-6)]; P = np.zeros((m, len(q), 3)); N = np.zeros_like(P); uv = np.zeros((m, len(q), 2))
        for i, x in enumerate(q):
            a0 = math.asin(h(x) / VR); a = a0 + (PI - 2 * a0) * np.linspace(0, 1, m); P[:, i] = np.stack([0 * a + x, CY + VR * np.sin(a), ZM - VW * np.cos(a)], -1); n = np.stack([0 * a, -np.sin(a) / VR, np.cos(a) / VW], -1); N[:, i] = n / np.linalg.norm(n, axis=1, keepdims=True); uv[:, i, 0] = (x + X * (1 - k)) / X; uv[:, i, 1] = a / PI
        f = sheet(R, P, N, 'plaster', None, uv=uv, print_=f'sky{k}')
    day = Image.fromarray(np.array(daywin(420, 210, 10, 5, 7)))
    with R.part('day', (0, 0, 0), kind='thing'):
        for c in BX:
            for nn in (0, 1):
                with R.frame(c, CY, Z1 if nn else Z0, PI if nn else 0): headed(R, day, 0, 0, LR, .42, 2 * LR, 0, 1.5 if nn == 0 else 1.0, 'lu')
        for s in (-1, 1):
            with R.frame(s * X, 0, ZM, -s * PI / 2): [headed(R, daywin(330, 595, 12, 22, 3), x, 7.0, 18.9, -.8, 6.6, 0, 1.45, 'dw') for x in (0, 10.4, -10.4)]
    for c in BX:
        for nn in (0, 1):
            with R.frame(c, CY, Z1 if nn else Z0, PI if nn else 0):
                headed(R, 'x', 0, 0, LR, .4, 2 * LR, 0, 0, 'lu').tint = np.array((.05, .07, .11)); xx = -LR * np.cos(t); yy = LR * np.sin(t); zz = PD + .1 + VW * (1 - np.sqrt(np.maximum(0, 1 - (yy / VR) ** 2)))
                sheet(R, [np.stack([xx, yy, 0 * t + .4], -1), np.stack([xx, yy, zz], -1)], np.stack([np.stack([-xx, -yy, 0 * t], -1) / LR] * 2), 'plaster', '#d9c08f'); R.tube([(x, y, z + .02) for x, y, z in zip(xx, yy, zz)], .09, 'brass', GILT, n=6, caps=False); R.window((-LR * .8, .1, .5), (LR * .8, .1, .5), (LR * .8, LR * .72, .5), (-LR * .8, LR * .72, .5), (6, 3), .5); fq(R, (-LR, .0, .4), (LR, .0, .4), (LR, .0, PD + .2), (-LR, .0, PD + .2), (0, 9, 1), 'plaster', ST2)
                R.tube([(0, 0, .46), (0, LR, .46)], .05, 'iron', '#3a3f3a', n=4, caps=False); [R.tube([(0, 0, .46), (-LR * math.cos(q), LR * math.sin(q), .46)], .035, 'iron', '#3a3f3a', n=4, caps=False) for q in (PI / 6, PI / 3, 2 * PI / 3, 5 * PI / 6)]
    r = np.random.default_rng(8)   # stars with a lamp behind them
    for i in range(64): x = (r.random() * 2 - 1) * (X - 2); a = .45 + r.random() * (PI - .9); y, z = CY + VR * math.sin(a) - .05, ZM - VW * math.cos(a); s = .05 + .07 * r.random() ** 2; e = A3(0, math.cos(a) * VR, math.sin(a) * VW); e /= np.linalg.norm(e); c = A3(x, y, z) + A3(0, -math.sin(a), math.cos(a)) * .06; fq(R, c - A3(s, 0, 0), c - e * s, c + A3(s, 0, 0), c + e * s, (x, CY, ZM), 'paint', '#fff0c4', glow=3, lamp='B')
    # the cornice lights the sky from below, and the hall
    for z, d in ((Z0 + PD + .75, 1), (Z1 - PD - .75, -1)):
        for i in range(8): x0, x1 = -X + 1 + i * 9.4, -X + 1 + i * 9.4 + 8.4; q = [(x0, CY - .1, z), (x1, CY - .1, z), (x1, CY - .1, z + .25), (x0, CY - .1, z + .25)]; R.lamp(*q[::-1], 17, '#ffecd6', show=False); R.lamp(*[(a, CY - .75, c) for a, b, c in q], 12, '#ffecd6', show=False)
    for s in (-1, 1): q = [(s * (X - .9), CY - .1, Z0 + 3), (s * (X - .9), CY - .1, Z1 - 3), (s * (X - 1.15), CY - .1, Z1 - 3), (s * (X - 1.15), CY - .1, Z0 + 3)]; R.lamp(*(q if s > 0 else q[::-1]), 17, '#ffecd6', show=False)
    for x in (-24, -8, 8, 24): R.spot((x, CY - 1, ZM - 13), (0, -1, .55), 36, '#ffeeda', 62, .8, .4); R.spot((x, CY - 1, ZM + 13), (0, -1, -.55), 36, '#ffeeda', 62, .8, .4); R.spot((x, CY - 1, ZM), (0, -1, 0), 16, '#ffe0b8', 72, .9, .4, group='B')
def booth_(R):   # in the middle: marble, brass, glass, and on its roof the clock with four faces (its hands are js/rooms/concourse.js)
    with R.frame(0, 0, ZM):
        L = lambda p, s, c, n=40, **k: R.lathe(p, 0, 0, 0, s, c, n, **k); L([(2.5, 0), (2.5, .16), (2.4, .2)], 'marble', '#6a5a48'); L([(2.4, .2), (2.36, .24), (2.36, .94), (2.42, 1.0)], 'marble', '#d9ccb4'); L([(2.42, 1.0), (2.56, 1.03), (2.56, 1.1), (1.95, 1.1), (1.95, 1.0)], 'marble', '#e8dfcd'); R.lathe([(1.95, 0), (1.95, 1.05)], 0, 0, 0, 'oak', '#8a6440', 32, inside=True); L([(2.2, 1.1), (2.24, 1.13), (2.2, 1.17)], 'brass', GILT)
        for i in range(12): a = i * PI / 6; R.tube([(2.2 * math.cos(a), 1.12, 2.2 * math.sin(a)), (2.2 * math.cos(a), 2.42, 2.2 * math.sin(a))], .028, 'brass', GILT, n=8, caps=False)
        for i in range(12): a, b = i * PI / 6, (i + 1) * PI / 6; p = lambda q, y: (2.2 * math.cos(q), y, 2.2 * math.sin(q)); R.glass(p(b, 1.45), p(a, 1.45), p(a, 2.3), p(b, 2.3)); im = sign(300, 60, '#1c1713', [(('INFORMATION', 'ASK ANYTHING')[i % 3 == 1], 'PlayfairDisplay', '#f3d48c', .5, .62)]); c, m = math.cos(a + PI / 12), math.sin(a + PI / 12); wallpic(R, im, 2.19 * c, 2.56, 2.19 * m, 1.02, .2, PI / 2 - (a + PI / 12), size=(150, 30), glow=1.1, key='inf' + str(int(i % 3 == 1)), off=.03)
        L([(2.18, 2.4), (2.3, 2.42), (2.3, 2.46), (2.16, 2.47)], 'brass', GILT); L([(2.16, 2.47), (2.16, 2.68)], 'walnut', '#3a2616'); L([(2.16, 2.68), (2.36, 2.72), (2.4, 2.8), (2.3, 2.86), (1.6, 2.95), (.9, 3.02), (.5, 3.05)], 'brass', BRONZE); R.lathe([(2.16, 2.42), (0, 2.42)], 0, 0, 0, 'plaster', '#e6d6b4', 24)
        for i in range(8): a = (i + .5) * PI / 4; R.lathe([(.04, 0), (.05, .05), (.1, .09), (.132, .16), (.128, .23), (.09, .29), (0, .32)], 2.22 * math.cos(a), 2.84, 2.22 * math.sin(a), 'paint', '#ffe6bd', 14, glow=2.4, lamp='A')
        R.lathe([(.42, 0), (.42, 2.42)], 0, 0, 0, 'panelling', '#7a5434', 16); [(R.box(2.08 * math.sin(a) * 1.0, 1.1, 2.08 * math.cos(a), .3, .1 + .05 * (i % 3), .16, 'paper', ('#e8dcc0', '#c8472f', '#4f7f8a', '#e8c25a')[i % 4], yaw=a, bevel=0)) for i, a in enumerate((.5, .95, 2.2, 2.7, 3.7, 4.3, 5.6))]; R.spot((0, 2.35, 0), (0, -1, 0), 7, '#ffd9a0', 179, .4, .8); R.spot((0, 3.4, 0), (0, 1, 0), 5, '#ffd9a0', 179, .4, .8)
        L([(.5, 3.05), (.42, 3.1), (.2, 3.2), (.16, 3.4), (.26, 3.5), (.3, 3.56), (.14, 3.62)], 'brass', GILT, 20); L([(.14, 3.62), (.36, 3.7), (.52, 3.9), (.56, 4.12), (.52, 4.34), (.36, 4.54), (.14, 4.62), (.2, 4.68), (.1, 4.78), (.16, 4.88), (.08, 5.0), (0, 5.12)], 'brass', GILT, 24)
        im, d = pic(300, 300, '#f6e9c6'); d.ellipse([6, 6, 294, 294], outline='#8a6a30', width=6); f = font('PlayfairDisplay', 32); [text(d, (150 + 112 * math.sin(i * PI / 6), 150 - 112 * math.cos(i * PI / 6)), 'XII I II III IIII V VI VII VIII IX X XI'.split()[i], f, '#1c1814') for i in range(12)]; [d.line([150 + 134 * math.sin(i * PI / 30), 150 - 134 * math.cos(i * PI / 30), 150 + 141 * math.sin(i * PI / 30), 150 - 141 * math.cos(i * PI / 30)], fill='#1c1814', width=2) for i in range(60)]
        for i in range(4):
            with R.frame(0, 4.12, 0, i * PI / 2):
                headed_ = np.linspace(0, 2 * PI, 25); P = np.zeros((2, 25, 3)); P[1, :, 0] = .43 * np.cos(headed_); P[1, :, 1] = .43 * np.sin(headed_); P[..., 2] = .6; R.prints.setdefault('dial', (im, (230, 230))); g = R.grid(P[:, ::-1] if False else P[::-1], np.broadcast_to((0, 0, 1.), P.shape), np.stack([P[::-1][..., 0] / .86 + .5, P[::-1][..., 1] / .86 + .5], -1), 'paper', None, print_='dial', glow=.3)
                R.tube([(.46 * math.cos(q), .46 * math.sin(q), .6) for q in headed_], .035, 'brass', GILT, n=6, caps=False); R.lathe([(.47, .3)] * 1 + [(.47, .6)], 0, 0, 0, 'brass', GILT, 4) if False else None
                with R.upright(.6, back=True): R.lathe([(.47, -.22), (.47, 0)], 0, 0, 0, 'brass', GILT, 24)
        R.solid(0, 0, 0, 4.7, 4.9, 2.4, 0, 'stone', cover=True); R.solid(0, 0, 0, 4.7, 4.9, 2.4, PI / 2, 'stone', cover=True); R.solid(0, 0, 0, 4.7, 4.9, 2.4, PI / 4, 'stone', cover=True); R.solid(0, 0, 0, 4.7, 4.9, 2.4, -PI / 4, 'stone', cover=True)
def hall(R):   # under the low vault, from the street to the great hall
    T = '#c79f6c'; n = 18; a = np.linspace(0, PI, n + 1); H = PH; rise = 1.7; prof = np.stack([PX * np.cos(a), H + rise * np.sin(a)], -1); ze = Z0
    R.poly([(-PX, .2), (PX, .2), (PX, ze), (-PX, ze)], 0, 'marble', '#cbb997'); nn = np.stack([-np.cos(a) * rise, -np.sin(a) * PX, 0 * a], -1); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    # two groins crossing: the vault along z, and across it a bay with arches at the sides
    sheet(R, [np.stack([prof[:, 0], prof[:, 1], 0 * a + z], -1) for z in np.linspace(.2, ze - .5, 9)], np.stack([nn] * 9), 'whitetiles', T)
    for s in (-1, 1): R.wall(*(((-PX, .2), (-PX, ze)) if s < 0 else ((PX, ze), (PX, .2))), 'marble', '#bfa883', h=H, dado=(1.1, 'marble', '#8f7a5c', '#b79f7c'), skirt=(.18, '#4a3c2c'))
    with R.upright(.2, back=True): R.poly([(-PX, 0), (PX, 0)] + [tuple(p) for p in prof], 0, 'whitetiles', T, cut=sbox(-3.0, 0, 3.0, 3.0))
    for z in (.45, 3.5, 6.8, ze - .75): R.tube([(p[0] * .985, p[1] - .05, z) for p in prof], .16, 'whitetiles', '#a9824f', n=6, caps=False); [R.box(s * (PX - .2), 0, z, .5, H, .5, 'marble', '#bfa883', bevel=.03, solid='stone', skip='b') for s in (-1, 1)]; [R.box(s * (PX - .2), H - .2, z, .62, .2, .62, 'marble', MB, bevel=.03) for s in (-1, 1)]
    # crossing ribs in the middle bay, where the whispers go
    for s in (-1, 1): R.tube([(PX * .96 * math.cos(q) * s, H + (rise - .06) * math.sin(q), 3.5 + 3.3 * (1 - math.cos(q)) / 2) for q in a], .1, 'whitetiles', '#a9824f', n=6, caps=False)
    entrance(R, .2, 0, 'm', 'FORTY-SECOND STREET', PX, H, '#cdb995'); [pendant(R, 0, H + rise, z, 1.1, .3, GILT, 4, shape='bell', angle=88) for z in (2.0, 5.15, 8.4)]; R.spot((0, 3.4, 5.1), (0, -1, 0), 4, '#ffd9a0', 88, .8, .2, group='B')
    im = sign(300, 210, '#efe4c8', [('THE WHISPERING HALL', 'PlayfairDisplay', '#2a2118', .2, .13), ('Face the corner. Say something.', 'PlayfairDisplay', '#2a2118', .48, .1), ('Somebody across the hall', 'PlayfairDisplay', '#2a2118', .66, .09), ('now knows it.', 'PlayfairDisplay', '#2a2118', .82, .09)], border='#8a6a30'); wallpic(R, im, PX, 1.75, 5.15, .9, .62, -PI / 2, size=(220, 154))
    # the mouth into the hall, and the wall of the great hall over it
    with R.upright(Z0, back=True): R.poly([(-4.5, 0), (4.5, 0), (4.5, PH + 2.2), (-4.5, PH + 2.2)], 0, 'marble', MB, cut=sbox(-4.0, 0, 4.0, 2.8).union(Point(0, 2.8).buffer(1, 32).intersection(sbox(-9, 2.8, 9, 9)) if False else Polygon([(4.0 * math.cos(q), 2.8 + 1.6 * math.sin(q)) for q in np.linspace(0, PI, 25)])))
    q = np.linspace(0, PI, 21); ar = np.stack([4.0 * np.cos(q), 2.8 + 1.6 * np.sin(q)], -1); sheet(R, [np.stack([ar[:, 0], ar[:, 1], 0 * q + Z0 - .5], -1), np.stack([ar[:, 0], ar[:, 1], 0 * q + Z0], -1)], np.stack([np.stack([-np.cos(q), -np.sin(q), 0 * q], -1)] * 2), 'marble', '#b79f7c'); [R.box(s * 5.0, 0, Z0 - .25, 2.0, 2.8, .5, 'marble', '#bfa883', bevel=0, skip='bt' + 'n', solid='stone') for s in (-1, 1)]
    with R.upright(Z0 - .5): R.poly([(-PX, 0), (PX, 0)] + [tuple(p) for p in prof], 0, 'whitetiles', T, cut=sbox(-4.0, 0, 4.0, 2.8).union(Polygon([(x, y) for x, y in ar])))
    R.tube([(1.02 * x, y + .1, Z0 + .06) for x, y in ar], .14, 'marble', '#b79f7c', n=6, caps=False); im = sign(700, 70, '#2a2118', [('TO 42ND STREET', 'PlayfairDisplay', '#f0cf86', .5, .62)], border='#c39a52'); wallpic(R, im, 0, 4.86, Z0 + .03, 3.6, .36, 0, size=(300, 30), glow=.7)
def lost(R):   # behind the fourth bay: everything anybody ever left on a train
    x0, x1, z0, z1 = 25.2, 33.0, 3.6, Z0 + .95; h = 3.3; q = ('paint', '#8f9a7a'); k = dict(h=h, dado=(1.1, 'walnut', '#5a3a22', '#6e4a2c'), skirt=(.12, '#241810')); dx = 28.8 - 2.6
    R.poly([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], 0, 'lino', '#7a6a4c'); R.poly([(dx - .6, z1 - .02), (dx + .6, z1 - .02), (dx + .6, z1 + .3), (dx - .6, z1 + .3)], -.003, 'marble', '#8f7a5c'); R.poly([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], h, 'plaster', '#d0c4a4', up=False); R.wall((x0, z0), (x0, z1), *q, **k); R.wall((x1, z1), (x1, z0), *q, **k); R.wall((x1, z0), (x0, z0), *q, **k); R.wall((x0, z1), (x1, z1), *q, th=.001, solid=None, holes=[(dx - .5 - x0, dx + .5 - x0, 0, 2.2)], **k)
    door(R, 'lost', dx, Z0 + 1.08, 0, .98, 2.16, 'wired', '#5a3a22', 'walnut', side=1, swing=1.4); im = sign(420, 60, '#2a2118', [('LOST PROPERTY', 'PlayfairDisplay', '#f0cf86', .5, .62)], border='#c39a52'); wallpic(R, im, dx, 2.62, Z0 + 1.2, 1.7, .25, 0, size=(210, 30), glow=.7); im = sign(200, 90, '#efe6cf', [('Back in 5 minutes', 'PlayfairDisplay', '#2a1a10', .36, .2), ('(since Tuesday)', 'PlayfairDisplay', '#2a1a10', .72, .14)]); wallpic(R, im, dx + .85, 1.62, Z0 + 1.2, .4, .18, 0, size=(150, 68))
    r = np.random.default_rng(12); C = ('#6a3a1e', '#2b3a55', '#7a1d22', '#3f4a35', '#a07a48', '#23262c', '#5a4a6a')
    def case(x, y, z, yaw, s=1., c=None): c = c or C[int(r.integers(7))]; w, d, h_ = .62 * s, .2 * s, .44 * s; R.box(x, y, z, w, h_, d, 'leather', c, yaw=yaw, bevel=.02); R.box(x, y + h_, z, .16, .03, .03, 'leather', '#2a1a10', yaw=yaw, bevel=.006)
    for zz, ya in ((z0 + .3, 0),):
        hs = rack(R, x0 + 2.2, zz, ya, 4.0, .5, 2.5, 5, '#6d5a3a', 'oak'); rack(R, x0 + 6.0, zz, ya, 3.0, .5, 2.5, 5, '#6d5a3a', 'oak')
        for y in hs[:-1]: [case(x0 + .55 + i * .7, y, zz + .02, (r.random() - .5) * .2, .8 + .2 * r.random()) for i in range(6) if r.random() < .85]; [R.box(x0 + 4.75 + i * .42, y, zz, .3, .16 + .14 * r.random(), .3, 'paint', C[int(r.integers(7))], yaw=(r.random() - .5) * .5, bevel=.03) for i in range(6) if r.random() < .8]
    with R.frame(x0 + .5, 0, 8.0):   # the umbrellas
        R.box(0, 0, 0, .6, .62, 1.7, 'walnut', '#4a2e1c', bevel=.012, solid='wood'); [(lambda x, z, c, t: (R.tube([(x, .4, z), (x + t[0], 1.02, z + t[1])], .035, 'wool', c, n=6), R.tube([(x + t[0], 1.02, z + t[1]), (x + t[0] * 1.2, 1.16, z + t[1] * 1.2), (x + t[0] * 1.2 + .05, 1.2, z + t[1] * 1.2), (x + t[0] * 1.2 + .08, 1.14, z + t[1] * 1.2)], .012, 'walnut', '#8a5a30', n=5)))((r.random() - .5) * .44, (r.random() - .5) * 1.5, ('#16181c', '#16181c', '#7a1d22', '#24345e', '#2f5a3f')[int(r.integers(5))], (r.random(2) - .5) * .14) for _ in range(34)]
    table(R, 29.6, 7.6, 0, 2.6, .8, .95, 'oak', '#7a5a34', 'walnut', '#4a2e1c'); R.solid(29.6, 0, 7.6, 2.6, .95, .8, 0, 'wood', cover=True); desk_lamp(R, 28.7, .95, 7.6, 2.4); gull(R, 30.5, .95, 7.55, .6, .8); [case(32.6, i * .46, 7.0 + (i % 2) * .05, PI / 2, 1.05) for i in range(3)]; [case(32.62, i * .42, 6.1, PI / 2 + .1, .95) for i in range(2)]
    with R.frame(29.55, .95, 7.62), R.part('loot.case', (0, 0, 0), kind='thing'): R.box(0, 0, 0, .5, .11, .36, 'leather', '#2a1a12', bevel=.02, yaw=.2); [R.box(s * .16, .02, .19 - s * .03, .05, .06, .02, 'brass', GILT, yaw=.2, bevel=.004) for s in (-1, 1)]
    R.lathe([(.05, 0), (.06, .5), (.09, .8), (.2, 1.05), (.36, 1.16), (.37, 1.18), (.3, 1.15), (.1, .95), (0, .9)], 32.2, 0, 9.9, 'brass', '#c89a48', 20); R.tube([(32.2 + .22 * math.cos(q), .42 + .26 * math.sin(q), 9.9) for q in np.linspace(0, 2 * PI, 17)], .05, 'brass', '#c89a48', n=8, caps=False); [strip(R, x, h, z, 0, 1.2, 15, '#fff0d4') for x in (27.4, 31.0) for z in (5.4, 9.0)]; downlight(R, 29.4, h, 7.4, 2.5, group='B')
    im = sign(240, 170, '#efe6cf', [('FOUND THIS WEEK', 'Oswald', '#7a1d22', .14, .12), ('umbrellas: 211', 'PlayfairDisplay', '#2a1a10', .34, .1), ('gloves, left: 48', 'PlayfairDisplay', '#2a1a10', .5, .1), ('tuba: 1', 'PlayfairDisplay', '#2a1a10', .66, .1), ('owners: 3', 'PlayfairDisplay', '#2a1a10', .82, .1)]); wallpic(R, im, x1, 1.8, 8.6, .8, .56, -PI / 2, size=(200, 142))
def make():
    R = Room('concourse', at=(894, 205.4, PI), props=['garage'], h=CY, name=''); R.hole = dict(w=.02, h=.02); R.inside = (np.array([-X + .1, .05, .25]), np.array([X - .1, CY + VR - .3, Z1 - .1])); R.probe = (0, 6.0, ZM - 6); R.roof = [(CY + VR, [(-X - 1, .3), (X + 1, .3), (X + 1, Z1 + 1), (-X - 1, Z1 + 1)])]
    for k_, im_, sz in (('pf', platform(0), (240, 330)), ('dw', daywin(330, 595, 12, 22, 3), (330, 595)), ('lu', daywin(420, 210, 10, 5, 7), (420, 210))): R.prints[k_] = (im_, sz)
    R.solid(0, -.4, ZM / 2 + 12, 2 * X + 4, .4, Z1 + 6, 0, 'stone')
    # ---- the floor: pale marble in big slabs, a darker line between them
    R.poly([(-X, Z0), (X, Z0), (X, Z1), (-X, Z1)], 0, 'marble', '#c9b6a4'); [R.quad((-31, .004, z + .09), (31, .004, z + .09), (31, .004, z - .09), (-31, .004, z - .09), 'marble', '#8d7259') for z in np.arange(Z0 + 3, Z1 - 1, 6.0)]; [R.quad((x - .09, .005, Z1 - 1.6), (x + .09, .005, Z1 - 1.6), (x + .09, .005, Z0 + 1.6), (x - .09, .005, Z0 + 1.6), 'marble', '#8d7259') for x in np.arange(-28.8, 29, 7.2)]
    side(R, 0); side(R, 1); [west(R, s) for s in (-1, 1)]; vault(R); booth_(R); hall(R); lost(R)
    with R.frame(0, 13.6, ZM + 9): [R.decal(flag(), (-s * 4.6, 0, s * .01), (s * 4.6, 0, s * .01), (s * 4.6, 4.8, s * .01), (-s * 4.6, 4.8, s * .01), size=(380, 200), key='flag', glow=.22) for s in (-1, 1)]; R.tube([(-4.8, 4.85, 0), (4.8, 4.85, 0)], .05, 'brass', GILT, n=6); [R.tube([(x, 4.85, 0), (x, 16.0, 0)], .012, 'steel', '#4a4a4a', n=4, caps=False) for x in (-4.4, 4.4)]
    [camera(R, f'cam{i}', x, 7.4, z, q) for i, (x, z, q) in enumerate(((7.2, Z0 + PD + .02, .4), (-21.6, Z1 - PD - .02, PI + .4)))]
    for n_, x, y, z, q in (('front', 0, 0, 1.7, 0), ('mouth', 0, 0, Z0 + 2.2, 0), ('counter', 14.4, 0, Z0 + 2.3, PI), ('clerk', 14.4, 0, Z0 + .05, 0), ('till', 14.4, 0, Z0 + 2.0, PI), ('info', 0, 0, ZM - 3.2, 0), ('man', 0, 0, ZM - 1.25, PI), ('gate', -2.35, 0, Z1 - 1.0, 0), ('lex', -X + BD + 1.2, 0, ZM - 13.2, -PI / 2), ('van', X - 1.6, BY, ZM, PI / 2), ('whisper', PX - 1.0, 0, 2.0, PI / 2), ('lost', 26.2, 0, Z0 + 2.4, PI), ('case', 29.5, 0, 8.6, PI), ('balcony', X - 3.5, BY, ZM + 7, -PI / 2), ('east', -X + 3.5, BY, ZM - 7, PI / 2), ('clock', 0, 4.12, ZM, 0)): R.point(n_, x, y, z, q)
    return R
