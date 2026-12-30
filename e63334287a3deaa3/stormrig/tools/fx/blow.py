"""assets/fx/blow.webp: what a blow leaves in stone. Two of them side by side, 512 x 512 each: a hollow of broken faces, plates started loose round it, cracks
running out of it and fresh powder. Red and green: which way the surface leans (the game lights it: js/fx.js, F.mark), blue: darker (cracks) or lighter (powder)
than the stone it is in. Half grey in all three = untouched.
python3 tools/fx/blow.py [out.webp] [preview.png]"""
import os, sys, math, numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, zoom

N, S = 512, 3; M = N * S


def noise(f, r, m=M):
    """smooth noise, about f waves across, spread about 1"""
    k = max(4, int(f * 2)); a = zoom(r.standard_normal((k + 3, k + 3)), (m / k), order=3)[:m, :m]; return (a - a.mean()) / a.std()


def blow(seed):
    r = np.random.default_rng(seed); g = (np.arange(M) + .5) / M * 2 - 1; X, Y = np.meshgrid(g, -g); R = np.hypot(X, Y); A = np.arctan2(Y, X)
    # the rim of the hollow is not round
    ph = r.uniform(0, 6.28, 5); rim = lambda a: .25 + .045 * np.sin(2 * a + ph[0]) + .035 * np.sin(3 * a + ph[1]) + .025 * np.sin(5 * a + ph[2])
    # pieces: small in the middle, large further out
    n = 900; q = r.uniform(0, 1, n) ** 1.55 * 1.15; t = r.uniform(0, 6.283, n); C = np.column_stack([q * np.cos(t), q * np.sin(t)]); keep = [0]
    for i in range(1, n):
        if np.min(np.hypot(*(C[keep] - C[i]).T)) > .028 + .13 * q[i]: keep.append(i)
    C = C[keep]; q = q[keep]; t = t[keep]; n = len(C)
    w1, w2 = noise(9, r) * .012 + noise(26, r) * .005, noise(9, r) * .012 + noise(26, r) * .005; d, idx = cKDTree(C).query(np.column_stack([(X + w1).ravel(), (Y + w2).ravel()]), k=1); idx = idx.reshape(M, M)
    out = q < rim(t); near = (~out) & (q < rim(t) * 2.0); dep = np.where(out, -.10 * (1 - (q / rim(t)) ** 2) - .012 - r.uniform(0, .05, n), np.where(near, r.uniform(-.006, .010, n), 0))
    tx, ty = r.normal(0, 1, n), r.normal(0, 1, n); k = np.where(out, .38, np.where(near, .045, 0)); tx, ty = tx * k, ty * k; tx = np.where(out, tx + C[:, 0] * .35, tx); ty = np.where(out, ty + C[:, 1] * .35, ty)
    H = dep[idx] + tx[idx] * (X - C[idx, 0]) + ty[idx] * (Y - C[idx, 1]); hole = gaussian_filter(out[idx].astype(float), 1.2); H += hole * (noise(40, r) * .0045 + noise(110, r) * .0022)
    # cracks: out from the rim, in straight pieces with kinks, some with a branch; and a few across, from one to the next
    im = Image.new('L', (M, M)); D = ImageDraw.Draw(im); px = lambda x, y: ((x + 1) / 2 * M, (1 - y) / 2 * M); ends = []

    def run(x, y, a, L, w, lev):
        s, tr = 0, []; head = a
        while s < L:
            st = r.uniform(.03, .085); head += r.normal(0, .42); home = math.atan2(y, x) if lev == 0 else a; head += .45 * math.remainder(home - head, 2 * math.pi)
            nx, ny = x + math.cos(head) * st, y + math.sin(head) * st; ww = w * (1 - .85 * s / L) * r.uniform(.7, 1.25); D.line([px(x, y), px(nx, ny)], fill=255, width=max(1, round(ww * M / 2))); x, y = nx, ny; s += st; tr.append((x, y))
            if lev < 2 and s < L * .75 and r.random() < (.24 if lev == 0 else .10): run(x, y, head + r.choice([-1, 1]) * r.uniform(.45, .95), (L - s) * r.uniform(.4, .8), ww * .6, lev + 1)
        return tr
    na = 9; a0 = r.uniform(0, 6.28)
    for i in range(na):
        a = a0 + (i + r.uniform(-.32, .32)) * 6.283 / na; c = rim(a) * .82; ends.append((a, run(c * math.cos(a), c * math.sin(a), a, r.uniform(.22, .66), .011, 0)))
    for i in range(na):
        (a, p), (b, q_) = ends[i], ends[(i + 1) % na]; m = min(len(p), len(q_))
        if m < 2 or r.random() < .25: continue
        j = r.integers(0, m); x, y = p[j]; u, v = q_[min(len(q_) - 1, j + r.integers(0, 2))]; pts = [(x, y)] + [(x + (u - x) * f + r.normal(0, .014), y + (v - y) * f + r.normal(0, .014)) for f in (.28, .52, .78)] + [(u, v)]
        for e in range(4): D.line([px(*pts[e]), px(*pts[e + 1])], fill=255, width=max(1, round(.0042 * M / 2 * r.uniform(.5, 1.2))))
    cr = np.asarray(im, float) / 255; H -= gaussian_filter(cr, 1.6) * .012
    H = gaussian_filter(H, 1.3); gy, gx = np.gradient(H, 2 / M); fade = np.clip((1 - R) / .12, 0, 1); fade = fade * fade * (3 - 2 * fade)
    # how much light gets down there; fresh faces, each its own; powder in rays round it
    ao = np.clip((gaussian_filter(H, M * .018) - H) * 26, 0, 1); face = r.uniform(.1, .62, n)[idx] * hole; ray = .5 + .5 * np.interp(A, np.linspace(-np.pi, np.pi, 200), np.convolve(np.r_[r.standard_normal(200)] , np.ones(5) / 2.2, 'same'))
    rm = rim(A); dust = np.exp(-np.clip((R - rm) / .17, 0, 9) ** 1.2) * (1 - hole) * np.clip(.42 + .20 * noise(14, r) + .22 * noise(46, r) + .32 * (ray - .5), 0, 1.1)
    L = face + dust * .85 - ao * .95 * hole - ao * .35; L = L * (1 - cr) - cr * 1.0
    o = np.stack([-gx * .55 * fade, -gy * -.55 * fade, L * fade], -1); o[..., 1] = gy * .55 * fade; o = np.clip(o * .5 + .5, 0, 1); return o.reshape(N, S, N, S, 3).mean((1, 3))


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', '..', 'assets', 'fx', 'blow.webp'); seeds = [int(v) for v in os.environ.get('SEEDS', '3,8').split(',')]
    P = np.concatenate([blow(s) for s in seeds], 1); Image.fromarray((P * 255 + .5).astype(np.uint8)).save(out, quality=88, method=6); print(out, os.path.getsize(out))
    if len(sys.argv) > 2:
        q = np.asarray(Image.open(out).convert('RGB'), float) / 255 * 2 - 1; r = np.random.default_rng(1); base = .36 + .04 * np.tile(noise(20, r, 512), (1, len(seeds))) + .03 * np.tile(noise(90, r, 512), (1, len(seeds)))
        lit = 1 + 1.1 * (q[..., 0] * -.35 + q[..., 1] * .9); v = base * np.clip(lit, .15, 2.2) * np.where(q[..., 2] < 0, 1 + q[..., 2] * .9, 1 + q[..., 2] * .8); Image.fromarray((np.clip(v, 0, 1) ** (1 / 1.6) * 255).astype(np.uint8)).save(sys.argv[2])
