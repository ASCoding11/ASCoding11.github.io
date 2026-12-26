"""The freight elevator of Hale Meridian, on its way: bronze above, quilted pads below because the furniture costs more than the elevator, a cleaner's cart in the corner. Mission 16
rides it up as cleaners and falls down it slowly (js/rooms/quiet.js puts it where js/story/tower.js draws a plain one)."""
from kit import *; from stuff import *; from grand import *
W, H = 1.7, 2.7; BR = '#a9834a'
def make():
    R = Room('liftcar', at=(216.6, -1017.9, PI), props=['home', 'food'], h=H, name='FREIGHT'); R.hole = dict(w=.02, h=.02); R.inside = (np.array([-W + .04, .05, .05]), np.array([W - .04, H - .05, 2 * W - .05])); R.probe = (0, 1.6, W)
    R.solid(0, -.4, W, 3.8, .4, 3.8, 0, 'metal'); R.solid(0, H, W, 3.8, .3, 3.8, 0, 'metal')
    k = dict(h=H, th=.1); G = ('paint', '#8c7a58'); R.wall((-W, 2 * W), (W, 2 * W), *G, **k); R.wall((W, 2 * W), (W, 0), *G, **k); R.wall((-W, 0), (-W, 2 * W), *G, **k); R.wall((W, 0), (-W, 0), *G, **k)
    R.poly([(-W, 0), (W, 0), (W, 2 * W), (-W, 2 * W)], 0, 'rubber', '#5a5e5c'); R.poly([(-W, 0), (W, 0), (W, 2 * W), (-W, 2 * W)], H, 'paint', '#cfc6b2', up=False)
    for x, z, yaw in ((0, 2 * W, PI), (W, W, -PI / 2), (-W, W, PI / 2)):   # each wall: pads on hooks to the shoulder, a rail, bronze over it
        with R.frame(x, 0, z, yaw):
            for i in range(3): R.box((i - 1) * 1.1, .16, .035, 1.06, 1.42, .045, 'quilt', '#6a7f74', bevel=.015); [R.cyl((i - 1) * 1.1 + q * .42, 1.555, .05, .018, .012, 'brass', BR, n=10) for q in (-1, 0, 1)]
            R.box(0, 0, .02, 3.36, .15, .04, 'steel', '#8f9698', bevel=.004); R.box(0, 1.62, .02, 3.36, .05, .05, 'brass', BR, bevel=.006)
            for i in range(4): R.box((i - 1.5) * .83, 1.72, .012, .79, .82, .02, 'brass', '#8e6e3c', bevel=.006)
    with R.frame(0, 0, 0, 0):   # the doors, in front of you, and over them the only thing anybody looks at in an elevator
        for s in (-1, 1): R.box(s * .48, .01, .03, .95, 2.2, .04, 'steel', '#a2a8aa', bevel=.005); R.box(s * 1.06, 0, .05, .18, 2.32, .1, 'brass', BR, bevel=.01); R.box(s * 1.42, 0, .02, .54, H, .03, 'brass', '#8e6e3c', bevel=.006)
        R.box(0, 2.22, .05, 2.3, .12, .1, 'brass', BR, bevel=.01); im, d = pic(420, 90, '#0c0b09'); [text(d, (32 + i * 71, 45), t, font('Oswald', 34), '#ffb84a' if i == 5 else '#5a4422') for i, t in enumerate(('L', '20', '45', '70', '93', '94'))]; wallpic(R, im, 0, 2.5, .02, .98, .21, 0, glow=1.5)
        x = 1.42; R.box(x, .98, .04, .26, .72, .03, 'steel', '#b9bfc0', bevel=.006)
        for i in range(10): R.cyl(x + (-.055 if i % 2 else .055), 1.1 + (i >> 1) * .1, .055, .001, .001, 'brass', BR, n=4) if i < 0 else R.box(x + (-.055 if i % 2 else .055), 1.1 + (i >> 1) * .1, .058, .05, .05, .012, 'paint', '#f2e6c8', bevel=.01, glow=.25)
        R.box(x, 1.62, .058, .05, .05, .01, 'brass', BR, bevel=.012); R.box(x, 1.635, .064, .008, .022, .002, 'paint', '#0a0a0a', bevel=0)
        im = sign(300, 200, '#efe9da', [('1,800 KG', 'Oswald', '#26282a', .26, .24), ('or 24 persons', 'Oswald', '#26282a', .52, .13), ('or one of Mr. Hale\'s tables', 'PlayfairDisplay', '#8e2a1c', .78, .11)]); wallpic(R, im, -1.42, 1.6, .036, .36, .24, 0)
    for x in (-.55, .55): R.lamp((x - .28, H - .02, .5), (x + .28, H - .02, .5), (x + .28, H - .02, 2.9), (x - .28, H - .02, 2.9), 17, '#fff0d4', glow=2.2); [R.box(x + s * .31, H - .05, 1.7, .05, .05, 2.5, 'brass', BR, bevel=.004, skip='t') for s in (-1, 1)]
    # the cart: two bags, a bucket, mops, everything Hale's people walk past
    with R.frame(-1.12, 0, 2.8, .12):
        for y in (.18, .95): R.box(0, y, 0, .9, .03, .5, 'plastic', '#4a6a8a', bevel=.01)
        [R.tube([(a * .42, .06, b * .22), (a * .42, 1.15, b * .22)], .013, 'chrome', None, n=7) for a in (-1, 1) for b in (-1, 1)]; [R.tube([(a * .42, .05, b * .22 - .02), (a * .42, .05, b * .22 + .02)], .05, 'rubber', '#17181a', n=12) for a in (-1, 1) for b in (-1, 1)]
        R.box(.18, .22, 0, .42, .66, .4, 'plastic', '#c9a227', bevel=.05); [R.prop(n, -.32 + i * .16, .98, -.05 + .05 * i, i) for i, n in enumerate(('bleach_bottle', 'all_purpose_cleaner', 'multi_cleaner_bottle'))]; R.box(.22, .98, 0, .3, .12, .3, 'wool', '#e6e2d6', bevel=.03); R.solid(0, 0, 0, .9, 1.1, .5, 0, 'wood')
    R.prop('plastic_broom', -1.45, 0, 3.18, .4, tilt=-.1)
    for n, x, z, q in (('car', 0, 1.7, PI), ('car2', -1.0, 2.3, PI), ('car3', .9, .9, 1.6 - PI)): R.point(n, x, 0, z, q, kind='stand')
    return R
