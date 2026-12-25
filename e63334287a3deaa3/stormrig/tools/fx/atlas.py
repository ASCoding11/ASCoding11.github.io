"""The picture sheet every particle in the game uses: 4 x 4 tiles. python atlas.py <out.webp> <foam.webp>
Red is how thick the thing is; green and blue are which way its surface faces (so smoke is lit from the side the light is on,
whichever way the puff is turned). Smoke and fire are marched through real 3D noise rather than drawn.
 0 glow  1 flash  2 3 smoke  4 chip  5 ring  6 shock  7 splash  8 9 billow  10 streak  11 arc  12 scorch  13 foam  14 ripple  15 ember"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
N = 256; R = np.random.default_rng(5)
y, x = np.mgrid[0:N, 0:N]; X = (x + .5) / N * 2 - 1; Y = 1 - (y + .5) / N * 2; r = np.hypot(X, Y); a = np.arctan2(Y, X)
sm = lambda e0, e1, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - e0) / (e1 - e0), 0, 1))
def fade(d, e=.9): return d * sm(1.0, e, r)
def noise3(n, f, seed):
    g = np.random.default_rng(seed); out = 0; amp = 1.
    for k in range(4):
        m = f * 2 ** k + 2; t = g.random((m, m, m)); c = np.linspace(.5, m - 1.5, n); C = np.stack(np.meshgrid(c, c, c, indexing='ij')); out = out + amp * map_coordinates(t, C, order=1); amp *= .52
    return out / 1.93
def puff(seed, lumps, spread, hard, thin=.16, rough=.62, fine=5):
    n = 128; g = np.random.default_rng(seed); c = np.linspace(-1, 1, n); Z3, Y3, X3 = np.meshgrid(c, c, c, indexing='ij'); d = np.full((n,) * 3, -9.)
    for i in range(lumps):
        p = g.normal(0, spread, 3); p *= min(1, .5 / (np.linalg.norm(p) + 1e-6)); q = g.uniform(.26, .44) * (1 - .25 * np.linalg.norm(p)); d = np.maximum(d, q - np.sqrt((X3 - p[0]) ** 2 + (Y3 - p[1]) ** 2 + (Z3 - p[2]) ** 2))
    d = d + (noise3(n, fine, seed + 50) - .5) * rough; den = np.clip(d * hard, 0, 1); den[np.sqrt(X3 ** 2 + Y3 ** 2 + Z3 ** 2) > .93] = 0
    T = np.exp(-np.cumsum(den, 0) * thin); al = 1 - T[-1]; vis = np.concatenate([np.ones((1, n, n)), T[:-1]]) - T        # what the eye sees at each depth
    gz, gy, gx = np.gradient(gaussian_filter(d, 1.6)); L = np.sqrt(gx ** 2 + gy ** 2 + gz ** 2) + 1e-6; nx = (vis * -gx / L).sum(0) / (al + 1e-3); ny = (vis * -gy / L).sum(0) / (al + 1e-3)
    up = lambda v: np.asarray(Image.fromarray(v[::-1].astype('f4')).resize((N, N), Image.BICUBIC)); return fade(np.clip(up(al), 0, 1), .8), up(nx), up(ny)
flat = np.zeros((N, N)); T = [None] * 16
T[0] = (np.exp(-r * r * 5.2) * sm(1, .75, r), X, Y)
f = np.zeros((N, N))
for i in range(13):
    an = i / 13 * 2 * np.pi + R.uniform(-.2, .2); L = R.uniform(.45, .95) if i % 3 else .96; w = R.uniform(.05, .11); u = X * np.cos(an) + Y * np.sin(an); v = -X * np.sin(an) + Y * np.cos(an); f += np.clip(1 - u / L, 0, 1) ** 1.3 * np.exp(-(v / (w * np.clip(1.1 - u / L, .05, 1))) ** 2) * (u > 0)
T[1] = (fade(np.clip(f + np.exp(-r * r * 22) * 1.4, 0, 1)), X, Y)
T[2] = puff(11, 10, .24, 3.2, .062, 1.05, 6); T[3] = puff(23, 12, .26, 3.0, .062, 1.1, 6); T[8] = puff(37, 13, .23, 5.5, .075, .9, 6); T[9] = puff(52, 13, .24, 5.5, .075, .9, 6)
pts = np.array([[-.55, -.28], [-.1, -.7], [.62, -.36], [.5, .42], [-.18, .66], [-.66, .3]]); ins = np.ones((N, N))
for i in range(6): p, q = pts[i], pts[(i + 1) % 6]; ins *= sm(-.012, .012, -((q[0] - p[0]) * (-Y - p[1]) - (q[1] - p[1]) * (X - p[0])) * -1)
T[4] = (ins, np.where(X + Y * .6 > .05, .6, -.5) * ins, np.where(Y - X * .4 > .1, .7, -.4) * ins)
n1 = np.interp(a, np.linspace(-np.pi, np.pi, 65), np.r_[(q := gaussian_filter(R.random(64), 1.2, mode='wrap')), q[0]])
n2 = np.interp(a, np.linspace(-np.pi, np.pi, 129), np.r_[(q := gaussian_filter(R.random(128), 2.2, mode='wrap')), q[0]]); n2 = (n2 - n2.min()) / np.ptp(n2)
T[5] = (np.clip(np.exp(-np.abs((r - .86 - (n1 - .5) * .05) / (.03 + .05 * n2)) ** 1.6) * (.35 + .65 * n2) + .22 * sm(.35, .84, r) * sm(.88, .8, r) * n2, 0, 1) * sm(1, .95, r), X, Y); T[6] = (fade(np.clip(np.exp(-((r - .82 - (n1 - .5) * .10) / .05) ** 2) + sm(.2, .85, r) * sm(.9, .8, r) * .35 * (n1 + .3), 0, 1), .95), X, Y)
# a throw of water, flying up the picture: torn sheets at a broad foot that soon come apart into drops, the big ones in front, a breath of mist
f = np.zeros((N, N)); up = (Y + .9) / 1.8; n0 = noise3(N, 9, 91)[40]; n0 = (n0 - n0.min()) / np.ptp(n0); n5 = noise3(N, 22, 92)[40]; n5 = (n5 - n5.min()) / np.ptp(n5)
for i in range(26):
    x0 = R.normal(0, .17); tx = x0 * 1.7 + R.normal(0, .16); ty = R.uniform(-.45, .30); bend = R.normal(0, .16); t = np.clip((Y + .86) / (ty + .86), 0, 1); cx = x0 + (tx - x0) * t + bend * t * (1 - t); w = R.uniform(.014, .050) * (1.1 - .85 * t)
    f = np.maximum(f, np.exp(-((X - cx) / w) ** 2) * sm(0, .22, t) * sm(1., .72, t) * sm(.34, .60, .5 * n0 + .5 * n5 + .22 * (1 - t)) * R.uniform(.45, .85))
for i in range(620):
    t = R.random() ** .85; py = -.82 + 1.64 * t; px = R.normal(0, .13 + .25 * t) * (1 - .25 * t * t); s = np.exp(R.normal(-4.75, .50)) * (.8 + .7 * t); e = R.uniform(1.05, 2.2); q = np.arctan2(px, py + 1.9) + R.normal(0, .3); c, k = np.cos(q), np.sin(q)
    u = (X - px) * c - (Y - py) * k; v = (X - px) * k + (Y - py) * c; f = np.maximum(f, np.exp(-((u / s) ** 2 + (v / (s * e)) ** 2) ** 1.4) * R.uniform(.45, 1))
f = np.maximum(f, .34 * (.35 + .65 * n0) * np.exp(-(X / (.24 + .24 * np.clip(up, 0, 1))) ** 2) * sm(0, .28, up) * sm(1.0, .40, up))
T[7] = (fade(np.clip(f, 0, 1)), X, Y)
T[10] = (np.clip(np.exp(-(X / (.16 + .5 * np.clip(Y * .5 + .5, 0, 1))) ** 2 * 6) * sm(-1, -.2, Y) * sm(1, .86, Y), 0, 1), X, Y)
f = np.zeros((N, N))
for i in range(9):
    an = i / 9 * 2 * np.pi + R.uniform(-.25, .25); p = np.zeros(2); d = np.array([np.cos(an), np.sin(an)]); st = R.uniform(.09, .13)
    for k in range(8):
        an2 = R.normal(0, .6); e = np.array([d[0] * np.cos(an2) - d[1] * np.sin(an2), d[0] * np.sin(an2) + d[1] * np.cos(an2)]); q = p + e * st; ab = q - p; tt = np.clip(((X - p[0]) * ab[0] + (Y - p[1]) * ab[1]) / (ab @ ab), 0, 1); dd = np.hypot(X - p[0] - ab[0] * tt, Y - p[1] - ab[1] * tt); w = .016 * (1 - k / 9); f = np.maximum(f, np.exp(-(dd / w) ** 2) + .35 * np.exp(-(dd / (w * 4)) ** 2)); p = q
T[11] = (fade(np.clip(f + np.exp(-r * r * 40), 0, 1)), X, Y)
nz = gaussian_filter(R.random((N, N)), 7, mode='wrap'); nz = (nz - nz.min()) / np.ptp(nz); ry = np.interp(a, np.linspace(-np.pi, np.pi, 91), np.r_[(q := R.random(90)), q[0]])
T[12] = (fade(np.clip(sm(.75, .1, r + (nz - .5) * .7) + sm(.98, .3, r + (ry - .5) * .5) * .35 * ry, 0, 1), .85), X, Y)
# foam: broken water, thick in the middle, holes of every size, threads at the edge
def fbm(f, seed, k=5):
    out = 0; amp = 1.; g = np.random.default_rng(seed)
    for i in range(k): m = f * 2 ** i + 2; c = np.linspace(.5, m - 1.5, N); out = out + amp * map_coordinates(g.random((m, m)), np.meshgrid(c, c, indexing='ij'), order=3); amp *= .55
    return (out - out.min()) / np.ptp(out)
lace = np.asarray(Image.open(sys.argv[2]).convert('L').resize((420, 420), Image.LANCZOS))[60:60 + N, 90:90 + N] / 255.; b1 = fbm(3, 73); m = sm(1.0, .22, r + (b1 - .5) * 1.0)      # (the sea's own foam: foam.py)
T[13] = (fade(np.clip(sm(1.05 - m * 1.15, 1.50 - m * 1.15, lace * .85 + .22 * b1) * (.35 + .65 * m) * (.72 + .4 * lace), 0, 1), .85), X, Y)
T[14] = (np.clip(np.exp(-((r - .84 - (n1 - .5) * .03) / .05) ** 2) * (.4 + .6 * n2) + .4 * np.exp(-((r - .54 + (n1 - .5) * .04) / .045) ** 2) * (1.1 - .8 * n2), 0, 1) * sm(1, .93, r), X, Y); T[15] = (np.clip(np.exp(-(r / .22) ** 2) * 1.3 + .3 * np.exp(-(r / .6) ** 2) * sm(1, .7, r), 0, 1), X, Y)
out = np.zeros((N * 4, N * 4, 3))
for i, (d, nx, ny) in enumerate(T): j, k = divmod(i, 4); out[j * N:(j + 1) * N, k * N:(k + 1) * N] = np.stack([d, np.clip(nx, -1, 1) * .5 + .5, np.clip(ny, -1, 1) * .5 + .5], -1)
Image.fromarray((np.clip(out, 0, 1) * 255).astype('u1')).save(sys.argv[1], quality=90, method=6)
