"""The stacks of the Public Library: seven floors of cast iron with no windows, books to the ceiling, a small railway that carries them up to the reading room, and one cage for what is
worth more than the building. One of the seven is built. You come in from Bryant Park by the door the books use. js/rooms/stacks.js has the pages, the train and the cage."""
from kit import *; from stuff import *; from grand import *
X0, X1 = -8.6, 8.6; Z0, Z1 = .3, 13.6; H = 2.62; IR = '#a9b5a2'; IRD = '#7d8a79'; BR = '#b8924c'; W = ('paint', '#e6e0cc')
LV = [.1, .47, .84, 1.21, 1.58, 1.95]
def spines(seed, n=1024, h=96):   # one shelf of books, seen from the front
    r = np.random.default_rng(seed); im = Image.new('RGB', (n, h), '#120e0b'); d = ImageDraw.Draw(im); x = 0; C = '#5b2b25 #27384a #3f4a35 #7a6a48 #2b2723 #8b3a2a #b9ab88 #3a2f4a #1f3d3a #94763c #6e6a62 #6a3f28 #46525c'.split(); run = 0
    while x < n:
        if run <= 0: run = r.integers(3, 14); c = C[r.integers(len(C))]; w0 = r.integers(9, 26); h0 = h * (.66 + .26 * r.random()); gilt = r.random() < .6
        if r.random() < .03: x += int(r.integers(6, 30)); run = 0; continue
        w = int(w0 + r.integers(-1, 2)); t = h - h0 + r.integers(-2, 3); k = tuple(int(int(c[i:i + 2], 16) * (.85 + .25 * r.random())) for i in (1, 3, 5)); d.rectangle([x, t, x + w - 2, h], fill=k); d.line([x, t, x, h], fill=tuple(min(255, int(q * 1.35)) for q in k)); d.line([x + w - 2, t, x + w - 2, h], fill=tuple(int(q * .55) for q in k))
        g = '#c9a75a' if gilt else '#d9d0b8'; [d.line([x + 2, t + y, x + w - 4, t + y], fill=g) for y in ((8, 11, 30) if gilt else (14,))]; w > 13 and d.rectangle([x + 3, t + 15, x + w - 6, t + 25], outline=g); d.rectangle([x + 2, h - 14, x + w - 4, h - 7], fill='#e6dfca'); x += w; run -= 1
    return im
SP = None
def stack(R, x, z0, z1, sides=(-1, 1), seed=0):   # one run of shelving along z, books on both sides
    n = max(1, round((z1 - z0) / .92)); b = (z1 - z0) / n; zm = (z0 + z1) / 2; L = z1 - z0
    for i in range(n + 1): R.box(x, 0, z0 + i * b, .46, H, .035, 'iron', IR, bevel=.004)
    for z in (z0, z1): s = -1 if z == z0 else 1; R.box(x, 0, z + s * .03, .54, 2.3, .03, 'iron', IR, bevel=.012); [R.box(x, y0, z + s * .047, .32, hh, .008, 'iron', IR, bevel=.01) for y0, hh in ((.22, .7), (1.02, .42), (1.98, .22))]; R.lathe([(.27, 2.3), (.2, 2.34), (.06, 2.4), (0, 2.41)], x, 0, z + s * .02, 'iron', IR, 14, arc=(PI / 2, 3 * PI / 2) if s < 0 else (-PI / 2, PI / 2))
    R.box(x, 0, zm, .42, .1, L, 'iron', IRD, bevel=0); R.box(x, H - .14, zm, .3, .14, L, 'iron', IR, bevel=0); R.box(x, .1, zm, .03, H - .24, L, 'iron', IRD, bevel=0)
    r = np.random.default_rng(seed + 100)
    for j, y in enumerate(LV):
        R.box(x, y - .012, zm, .46, .016, L, 'iron', IR, bevel=0)
        for s in sides:
            for i in range(n):
                k = int(r.integers(0, 9)); a, c = z0 + i * b + .02, z0 + (i + 1) * b - .02; X = x + s * .205; P = [(X, y + .006, c), (X, y + .006, a), (X, y + .318, a), (X, y + .318, c)] if s > 0 else [(X, y + .006, a), (X, y + .006, c), (X, y + .318, c), (X, y + .318, a)]; R.decal(SP[k], *P, key=f'sp{k}')
    R.solid(x, 0, zm, .5, H, L, 0, 'wood')
def make():
    global SP; SP = [spines(i, 512, 160) for i in range(9)]
    R = Room('stacks', at=(457.4, 321, PI / 2), props=['home', 'food', 'garage'], h=H, name=''); R.hole = dict(w=.02, h=.02); R.inside = (np.array([X0 + .05, .05, Z0 + .05]), np.array([X1 - .05, H - .05, Z1 - .05])); R.probe = (.6, 1.6, 6.6)
    kw = dict(h=H, th=.1); R.wall((X1, Z0), (X0, Z0), *W, **kw, holes=[(X1 - 6.9, X1 - 5.9, 0, 2.1)]); R.wall((X0, Z0), (X0, Z1), *W, **kw); R.wall((X0, Z1), (X1, Z1), *W, **kw); R.wall((X1, Z1), (X1, Z0), *W, **kw)
    R.poly([(X0, Z0 - .4), (X1, Z0 - .4), (X1, Z1), (X0, Z1)], 0, 'marble', '#bfc2b4'); R.poly([(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)], H, 'paint', '#efece0', up=False); R.solid(0, -.3, 7, 18, .3, 15, 0, 'stone'); R.solid(0, H, 7, 18, .3, 15, 0, 'stone')
    # iron beams, a slab of glass between them as in the old floors above, lamps on pull chains in every aisle
    [R.box(0, H - .1, z, X1 - X0, .1, .1, 'iron', IR, bevel=0) for z in (2.35, 5.4, 8.45, 11.2)]
    XS = [-7.35, -5.75, -4.15, -2.55, -.95, .65, 2.25]
    for i, x in enumerate(XS): stack(R, x, 2.2, 5.9, seed=i); stack(R, x, 8.1, 12.4, seed=i + 20)
    for i, x in enumerate([-8.2] + [x + .8 for x in XS]):
        for z in (3.1, 5.0, 9.0, 11.2):
            if i == 0: continue
            on = (i * 3 + int(z)) % 4 != 1; R.tube([(x, H, z), (x, H - .16, z)], .006, 'brass', BR, n=5); R.lathe([(.09, 0), (.085, .012), (.03, .05), (.012, .07)], x, H - .23, z, 'enamel', '#2f4a3c', 14); R.lathe([(0, 0), (.022, .012), (.026, .03), (.012, .05)], x, H - .245, z, 'paint', '#ffe6b8', 8, glow=4 if on else .1); R.tube([(x + .03, H - .2, z), (x + .03, H - .62, z)], .002, 'brass', BR, n=3); on and R.spot((x, H - .25, z), (0, -1, 0), 4.4, '#ffe6bd', 86, .8, r=.05)
            on and (i + int(z)) % 3 == 0 and R.spot((x, H - .25, z), (0, -1, 0), 1.6, '#ffe0ae', 86, .8, r=.05, group='B')
    for z in (7.0,): [strip(R, x, H, z, PI / 2, 1.2, 9) for x in (-6.4, -2.4, 1.4)]; [strip(R, 5.7, H, z, PI / 2, 1.2, 8) for z in (3.4, 7.0)]; [strip(R, x, H, 1.25, PI / 2, 1.2, 6) for x in (-1.6, 1.8)]; strip(R, 7.9, H, 11.9, 0, 1.2, 5); strip(R, -4.4, H, 1.25, PI / 2, 1.2, 2.4, group='B')
    # aisle ends: brass numbers
    for i, x in enumerate(XS):
        for z, q in ((5.9 + .055, 0), (8.1 - .055, PI)): im = sign(200, 130, '#efe6cc', [(f'{"KLMNOPQ"[i]}{"" if z < 7 else "x"}', 'PlayfairDisplay', '#2a2018', .34, .42), (f'{4100 + i * 317}–{4100 + i * 317 + 316}', 'Oswald', '#6b4a2a', .78, .2)], border='#8a6a3a'); wallpic(R, im, x, 1.7, z, .2, .13, q, off=.006, size=(110, 72))
    # ---- the page's desk where the aisles meet: slips, a lamp, a tube that swallows them
    dx, dz = 5.0, 5.2; table(R, dx, dz, PI / 2, 1.9, .85, .76, 'oak'); R.solid(dx, 0, dz, .85, .78, 1.9, 0, 'wood', cover=True); desk_lamp(R, dx + .1, .77, dz - .65, 2.6); R.spot((dx, 1.1, dz - .6), (0, -1, 0), 2.0, '#ffd9a0', 120, .8, r=.08, group='B'); [R.box(dx - .1 + (i % 2) * .22, .765, dz + i * .13 - .1, .13, .004 + i * .004, .2, 'paper', '#efe6cc', yaw=.2 * i, bevel=0) for i in range(5)]; books(R, dx + .1, .77, dz + .62, -PI / 2, .4, 3, .24); mug(R, dx - .25, .77, dz - .3, '#3f5a50'); R.prop('dining_chair_02', dx + .85, 0, dz, -PI / 2 + .2, solid='wood')
    for k in range(3): R.tube([(X1 - .1, 1.0, 4.4 + k * .16), (X1 - .1, H - .05, 4.4 + k * .16)], .045, 'brass', BR, n=10); R.lathe([(.06, 0), (.06, .12), (.045, .14)], X1 - .1, .92, 4.4 + k * .16, 'brass', '#8e6e3c', 10)
    im = sign(520, 360, '#efe6cc', [('SILENCE IS NOT REQUIRED', 'Oswald', '#2a2018', .2, .13), ('Nobody can hear you', 'PlayfairDisplay', '#7c1f1c', .5, .17), ('Return the ladder', 'Oswald', '#2a2018', .8, .11)], border='#8a6a3a'); wallpic(R, im, X1, 1.65, 6.4, .8, .55, -PI / 2)
    # the card catalogue nobody has the heart to throw away: brass pulls by the hundred
    for z in (1.9, 3.1):
        R.box(X1 - .24, .32, z, .46, 1.12, 1.14, 'oak', '#8a6238', bevel=.01); R.box(X1 - .26, 1.44, z, .52, .04, 1.2, 'oak', '#9c7244', bevel=.008); [R.box(X1 - .24, 0, z + q * .5, .4, .32, .06, 'oak', '#6e4c2a', bevel=.006) for q in (-1, 1)]; R.solid(X1 - .24, 0, z, .48, 1.5, 1.14, 0, 'wood', cover=True); g = Image.new('RGB', (480, 480), '#6e4a28'); d = ImageDraw.Draw(g); [(d.rectangle([4 + i * 60, 4 + j * 48, 56 + i * 60, 46 + j * 48], fill=('#a5743f', '#9c6c39', '#ad7c46')[(i * 3 + j) % 3]), d.rectangle([14 + i * 60, 9 + j * 48, 46 + i * 60, 24 + j * 48], fill='#efe4c6', outline='#c9a050', width=2), d.ellipse([25 + i * 60, 29 + j * 48, 35 + i * 60, 39 + j * 48], fill='#d9b45a')) for i in range(8) for j in range(10)]; wallpic(R, g, X1 - .47, .88, z, 1.1, 1.08, -PI / 2, off=.004, key='cards', size=(420, 420))
    pipes(R, (X0 + .16, 2.3, .5), (X0 + .16, 2.3, Z1 - .2), .06, tint='#b9b4a0'); pipes(R, (X0 + .5, 2.42, Z1 - .14), (3.9, 2.42, Z1 - .14), .045, tint='#b9b4a0'); [R.box(x, .9, Z0 + .05, 1.5, 1.3, .04, 'corkboard', '#b98f5a', bevel=.004) for x in (3.2,)]; [R.box(3.2 - .5 + (i % 4) * .33, 1.05 + (i // 4) * .55, Z0 + .076, .2, .28, .003, 'paper', ('#efe6cc', '#d9e0e0', '#efdcae')[i % 3], yaw=0, bevel=0) for i in range(8)]
    # ---- the book train: a rail under the ceiling round the open floor, two red cars, a lift for the heavy ones
    rail = [(3.55, 1.6), (7.9, 1.6), (7.9, 8.0), (3.55, 8.0)]
    for a, b in zip(rail, rail[1:] + rail[:1]): R.box((a[0] + b[0]) / 2, 2.16, (a[1] + b[1]) / 2, abs(a[0] - b[0]) + .16 or .16, .05, abs(a[1] - b[1]) + .16 or .16, 'steel', '#a9b0ae', bevel=.004)
    [R.tube([(x, 2.2, z), (x, H, z)], .012, 'steel', '#7d8785', n=6) for x in (3.55, 5.7, 7.9) for z in (1.6, 8.0)] + [R.tube([(x, 2.2, 4.8), (x, H, 4.8)], .012, 'steel', '#7d8785', n=6) for x in (3.55, 7.9)]
    for k in range(3):
        with R.frame(4.2 + k * .62, 2.21, 1.6), R.part(f'car{k}', (0, 0, 0), kind='thing'): R.box(0, .03, 0, .5, .2, .26, 'enamel', '#a83226', bevel=.03); R.box(0, .2, 0, .42, .05, .19, 'paper', '#d9cda8', bevel=.01); [R.lathe([(.03, -.012), (.03, .012)], a * .17, .015, 0, 'rubber', '#17181a', 8) for a in (-1, 1)]; R.box(0, .1, .131, .3, .05, .003, 'brass', BR, bevel=0)
    R.box(X1 - .3, 0, 8.9, .6, 2.2, .9, 'steel', '#7d8785', bevel=.01); R.box(X1 - .605, .75, 8.9, .012, .8, .7, 'steel', '#3b4543', bevel=.004); R.solid(X1 - .3, 0, 8.9, .6, 2.2, .9, 0, 'metal'); im = sign(300, 100, '#1d3a30', [('BOOKS ONLY', 'Oswald', '#e2bd62', .5, .5)]); wallpic(R, im, X1 - .6, 1.85, 8.9, .5, .16, -PI / 2, off=.014)
    # ---- a cart of returns, a ladder on wheels, crates
    with R.frame(3.6, 0, 6.9, .5):
        for y in (.2, .6, 1.0): R.box(0, y, 0, .9, .025, .42, 'oldplanks', '#7a5a3c', bevel=.004)
        [R.box(a * .45, .1, 0, .03, 1.1, .42, 'oldplanks', '#6a4c32', bevel=.006) for a in (-1, 1)]; [R.lathe([(.05, -.015), (.05, .015)], a * .38, .05, b * .15, 'rubber', '#17181a', 10) for a in (-1, 1) for b in (-1, 1)]; books(R, 0, .625, .02, 0, .8, 5, .27); books(R, -.1, 1.025, .02, 0, .55, 8, .25); R.solid(0, 0, 0, .92, 1.2, .44, 0, 'wood', cover=True)
    with R.frame(-1.75, 0, 4.6, 0):
        [R.tube([(s * .2, .05, .5), (s * .17, 1.9, -.1)], .02, 'oldplanks', '#7a5a3c', n=6) for s in (-1, 1)]; [R.box(0, .25 + i * .3, .43 - i * .097, .38, .025, .1, 'oldplanks', '#7a5a3c', bevel=.003) for i in range(6)]; R.solid(0, 0, .3, .42, 1.2, .5, 0, 'wood')
    # ---- the cage: mesh, a lock, a plan chest, the atlas on a cradle under one lamp
    cx0, cz0 = 4.1, 9.6; G = '#7d8785'
    def mesh(a, b):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); q = math.atan2(-(b[1] - a[1]), b[0] - a[0])
        with R.frame((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, q): [R.box(0, y, 0, L, .04, .04, 'steel', G, bevel=0) for y in (.02, 1.2, H - .06)]; [R.tube([(-L / 2 + i * L / round(L / .11), 0, 0), (-L / 2 + i * L / round(L / .11), H, 0)], .006, 'steel', G, n=4, caps=False) for i in range(round(L / .11) + 1)]; R.solid(0, 0, 0, L, H, .06, 0, 'metal', see=True)
    mesh((cx0, Z1), (cx0, cz0)); mesh((cx0, cz0), (5.5, cz0)); mesh((6.42, cz0), (X1, cz0)); R.box(5.96, 2.12, cz0, .92, .04, .05, 'steel', G, bevel=0); [R.tube([(5.56 + i * .1, 2.14, cz0), (5.56 + i * .1, H, cz0)], .006, 'steel', G, n=4, caps=False) for i in range(9)]; R.solid(5.96, 2.12, cz0, .92, .5, .06, 0, 'metal', see=True)
    door(R, 'cage', 5.96, cz0, PI, .92, 2.1, 'steel', '#6d7774', 'paint', side=1, swing=1.45, lock='The cage is locked')
    R.box(6.4, 0, 12.0, 1.5, .92, 1.0, 'oak', '#8a6238', bevel=.012); [R.box(6.4, .1 + j * .13, 11.494, 1.36, .115, .012, 'oak', '#9c7244', bevel=.004) for j in range(6)]; [R.box(6.4 + s * .4, .15 + j * .13, 11.484, .09, .02, .012, 'brass', BR, bevel=.004) for j in range(6) for s in (-1, 1)]; R.solid(6.4, 0, 12.0, 1.5, .95, 1.0, 0, 'wood', cover=True)
    R.box(6.4, .92, 12.0, .9, .05, .6, 'velvet', '#3a1a1e', bevel=.02)
    with R.frame(6.4, .975, 12.0, PI), R.part('loot.atlas', (0, 0, 0), kind='thing'):
        R.box(0, 0, 0, .82, .035, .54, 'leather', '#4a2c1c', bevel=.008); [R.box(s * .2, .035, 0, .385, .03, .5, 'paper', '#e6d8b4', bevel=.008) for s in (-1, 1)]
        im = Image.new('RGB', (760, 480), '#e3d3aa'); d = ImageDraw.Draw(im); r = np.random.default_rng(12); d.line([380, 0, 380, 480], fill='#b9a274', width=6)   # an island that isn't there any more, drawn by somebody seasick
        P = [(250 + 150 * math.sin(a) * (.55 + .3 * r.random()) - a * 6, 240 - 190 * math.cos(a) * (.8 + .16 * r.random())) for a in np.linspace(0, 2 * PI, 26)[:-1]]; d.polygon(P, fill='#cdbf86', outline='#5b3a24'); [d.arc([420 + i * 30, 60 + (i * 97) % 340, 470 + i * 30, 80 + (i * 97) % 340], 180, 360, fill='#7a9a94', width=3) for i in range(10)]; [d.line([600, 380, 600 + 60 * math.sin(a), 380 - 60 * math.cos(a)], fill='#8b3a2a', width=3) for a in np.linspace(0, 2 * PI, 17)]; d.text((560, 60), 'Mannahatta', font=font('PlayfairDisplay', 44), fill='#5b3a24', anchor='mm')
        R.decal(im, (-.39, .067, .24), (.39, .067, .24), (.39, .067, -.24), (-.39, .067, -.24), size=(420, 265))
    for g, e in (('A', 6), ('B', 4)): R.spot((6.4, H - .08, 11.5), (0, -.96, .26), e, '#fff0d6', 34, .5, r=.04, group=g)
    rack(R, X1 - .3, 11.6, -PI / 2, 2.6, .45, 2.0, 5, '#6d7672', 'oldplanks'); [books(R, X1 - .32, .62 + j * .46, 10.9 + k * .75, -PI / 2, .6, 40 + j * 3 + k, .3) for j in range(3) for k in range(2)]
    # ---- the door the books use, and a lobby of one meter
    door(R, 'out', 6.4, Z0 - .05, PI, .98, 2.08, 'steel', '#4a5a50', 'paint', side=1, swing=1.45, lock='It opens on the park'); frame(R, 6.4, Z0 - .05, 0, 1.0, 2.1, .12, '#4a5a50', 'paint'); exitsign(R, 6.4, 2.3, Z0 + .03, 0); R.prop('plastic_broom', 7.6, 0, .5, .3, tilt=-.1); crates(R, 8.1, .9, 0, (1, 3)); switch(R, 5.6, 1.2, Z0, 0)
    footdirt(R, (X0, Z0), (X0, Z1)); footdirt(R, (X1, Z1), (X1, Z0)); footdirt(R, (X0, Z1), (4.0, Z1))
    for n, x, z, q in (('door', 6.4, 1.25, 0), ('clerk', dx + .8, dz, -PI / 2), ('counter', dx - .85, dz, PI / 2), ('cagedoor', 5.96, cz0 - .75, 0), ('atlas', 6.4, 11.0, 0), ('aisle', -1.75, 7.0, PI / 2), ('dov', .25, 7.0, 0), ('shelf', -3.35, 10.2, PI / 2), ('r0', 3.6, 1.25, -PI / 2), ('r1', -7.95, 1.25, 0), ('r2', -7.95, 7.0, 0), ('r3', -7.95, 13.0, PI / 2), ('r4', 3.4, 13.0, PI), ('r5', 3.3, 7.9, PI)): R.point(n, x, 0, z, q, kind='stand')
    return R
