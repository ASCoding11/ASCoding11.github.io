"""The one small tiling texture every rig, machine and prop shares: R scratches, G large blotches, B fine grain, A runs and
streaks.   python wear.py <out.webp> [size]"""
import sys
import numpy as np
from PIL import Image, ImageDraw
out = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 512; rng = np.random.default_rng(11)
fx, fy = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); f = np.hypot(fx, fy)
def band(lo, hi, slope, sx=1., sy=1.):
    g = np.hypot(fx * sx, fy * sy); a = np.where((g > lo) & (g < hi), 1 / np.maximum(g, 1) ** slope, 0); x = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * a).real; return (x - x.mean()) / x.std()
def norm(x, lo, hi): return np.clip((x - lo) / (hi - lo), 0, 1)
S = 3; im = Image.new('L', (N * S, N * S), 0); d = ImageDraw.Draw(im)
for i in range(620):
    x, y = rng.random(2) * N * S; a = rng.choice([rng.normal(.5, .5), rng.random() * 3.1416]); L = rng.exponential(28) * S + 6; c = int(60 + 195 * rng.random() ** 2); w = 1 if rng.random() < .8 else 2; bend = rng.normal(0, .12); p = []
    for k in range(7): p.append((x + np.cos(a + bend * k) * L * k / 6, y + np.sin(a + bend * k) * L * k / 6))
    for ox in (-N * S, 0, N * S):
        for oy in (-N * S, 0, N * S): d.line([(q[0] + ox, q[1] + oy) for q in p], fill=c, width=w)
R = np.asarray(im.resize((N, N), Image.LANCZOS), float) / 255
big = band(1, 60, 1.35); mid = band(6, 160, 1.0); G = norm(big + .45 * mid, -2.1, 2.1); B = norm(band(30, N, .35), -3, 3); st = band(2, 160, 1.0, sx=.16, sy=1.); A = norm(st + .5 * band(1, 20, 1.2), -2.2, 2.4)
Image.fromarray((np.dstack([np.clip(R * 1.5, 0, 1), G, B, A]) * 255).astype('u1'), 'RGBA').save(out, quality=82, method=6, exact=True, alpha_quality=80)
import os; print(out, os.path.getsize(out) // 1024, 'KB')
