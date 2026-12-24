"""Sea foam seen from above, a picture that tiles (the sea's white water, and tile 13 of the particles' sheet). python foam.py <out.webp>
Foam does not lie in a net. Water wells up in patches of every size and pushes it aside, it gathers where the patches meet, tears there, and is drawn
out. So that is what happens here: some millions of flecks are carried by just such a flow, some go and new ones come, and where they lie is the picture."""
import sys, numpy as np
from PIL import Image
N = 512; R = np.random.default_rng(3); P = 2_600_000
class Patch:
    def __init__(s): s.r = float(np.clip(7 * (1 - R.random()) ** (-1 / 1.75), 7, 62)); s.x, s.y = R.random(2) * N; s.t = 0.; s.life = R.uniform(7, 20) * (s.r / 24) ** .5; s.k = R.uniform(.5, 1.25); s.a = R.uniform(0, np.pi); s.e = R.uniform(1., 1.9)
def blur(a, s): k = np.fft.fftfreq(N); return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (k[:, None] ** 2 + k[None] ** 2))).real.astype('f4')
def swirl(s, k): p = blur(R.standard_normal((N, N)), s); p /= p.std(); gy, gx = np.gradient(p); return gy * k * s, -gx * k * s
def flow(B):
    vx = np.zeros((N, N), 'f4'); vy = np.zeros_like(vx)
    for b in B:
        w = int(b.r * 2.3); ix = np.arange(int(b.x) - w, int(b.x) + w + 1); iy = np.arange(int(b.y) - w, int(b.y) + w + 1); dx = (ix - b.x)[None].astype('f4'); dy = (iy - b.y)[:, None].astype('f4'); c, s = np.cos(b.a), np.sin(b.a)
        u = (dx * c + dy * s) / b.e ** .5; v = (-dx * s + dy * c) * b.e ** .5; g = np.exp(-(u * u + v * v) / (b.r * b.r) * 1.15) * b.k * np.sin(np.pi * min(1, b.t / b.life)) * (b.r / 24) ** .35 * 2.1 / b.r; at = np.ix_(iy % N, ix % N); vx[at] += dx * g; vy[at] += dy * g
    return vx, vy
def at(F, x, y):
    x0 = np.floor(x).astype('i4'); y0 = np.floor(y).astype('i4'); fx = x - x0; fy = y - y0; x0 %= N; y0 %= N; x1 = (x0 + 1) % N; y1 = (y0 + 1) % N; a = F.ravel(); return (a[y0 * N + x0] * (1 - fx) + a[y0 * N + x1] * fx) * (1 - fy) + (a[y1 * N + x0] * (1 - fx) + a[y1 * N + x1] * fx) * fy
B = []; area = 0
while area < 1.45 * N * N: b = Patch(); b.t = R.uniform(0, b.life); B.append(b); area += np.pi * b.r * b.r * .8
x, y = (R.random((2, P)) * N).astype('f4')
for i in range(52):
    if i % 9 == 0: c1, c2 = swirl(26, .55), swirl(9, .42)
    vx, vy = flow(B); vx += c1[0] + c2[0]; vy += c1[1] + c2[1]; x += at(vx, x, y) + R.normal(0, .15, P).astype('f4'); y += at(vy, x, y) * 1.12 + R.normal(0, .15, P).astype('f4'); x %= N; y %= N
    j = R.integers(0, P, int(P * .016)); x[j], y[j] = R.random((2, len(j))) * N
    for b in B: b.t += 1
    B = [b if b.t <= b.life else Patch() for b in B]
d = blur(np.bincount((y.astype('i8') % N) * N + x.astype('i8') % N, minlength=N * N).reshape(N, N), .75)
r = np.argsort(np.argsort(d.ravel())).reshape(N, N) / d.size            # four tenths of it clear water, and from there up to white by rank: how much is covered is up to the shader
Image.fromarray((np.clip((r - .42) / .58, 0, 1) ** .78 * 255).astype('u1')).save(sys.argv[1], quality=80, method=6)
