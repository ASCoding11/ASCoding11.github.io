#!/usr/bin/env python3
"""The laser scan and our own buildings beside each other, from straight above, with their heights written on: what has to change in a building made by hand?

    OUT=<file> Q=low node tests/play.js tools/landmarks/heights.js                   ours (run it again after a change)
    python3 -B tools/landmarks/beside.py <file> <out.png> <name> <x> <z> <half> [<name> <x> <z> <half> ...]

Left the scan of 2017, right ours (black: nothing made by hand there); numbers: the middle height of every flat piece over 25 m2. Uptown is up."""
import gzip, os, sys, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'photos')); import scan
F, OUT = sys.argv[1:3]; b = np.frombuffer(gzip.open(F + '.bin').read(), np.uint16)[:4400 * 8500].reshape(8500, 4400) / 50.; A = sys.argv[3:]; ROWS = []
def pieces(T, r):
    h, w = T.shape; own = np.zeros((h, w), bool); out = []
    for j in range(h):
        for i in range(w):
            if own[j, i] or np.isnan(T[j, i]) or T[j, i] < 4: continue
            st = [(j, i)]; own[j, i] = True; C = []
            while st:
                a, c = st.pop(); C.append((a, c))
                for y, x in ((a - 1, c), (a + 1, c), (a, c - 1), (a, c + 1)):
                    if 0 <= y < h and 0 <= x < w and not own[y, x] and abs(T[y, x] - T[a, c]) < .4: own[y, x] = True; st.append((y, x))
            if len(C) * r * r > 25: C = np.array(C); m = C.mean(0); k = C[np.argmin(((C - m) ** 2).sum(1))]; out.append((float(np.median(T[C[:, 0], C[:, 1]])), k[1], k[0]))
    return out
for n, x, z, half in zip(A[::4], *[map(float, A[i::4]) for i in (1, 2, 3)]):
    P = scan.points(x - half, z - half, x + half, z + half); T = scan.heights(P, x - half, z - half, x + half, z + half, 1.); j, i = int(z - half + 1300), int(x - half + 1500); k = int(2 * half); O = b[max(0, j):j + k, max(0, i):i + k]; hi = max(20, np.nanpercentile(T, 99.5)); s = 560 / k; im = Image.new('RGB', (1130, 584)); d = ImageDraw.Draw(im)
    for q, G in enumerate((T, np.where(O > 0, O, np.nan))):
        c = scan.colour(G / hi); c[np.isnan(G)] = 0; im.paste(Image.fromarray(c.astype(np.uint8)).resize((int(G.shape[1] * s), int(G.shape[0] * s)), Image.NEAREST), (q * 570, 24))
        for v, u, w in pieces(G, 1.): t = '%.0f' % v; X, Y = q * 570 + (u + .5) * s - 8, 24 + (w + .5) * s - 6; d.rectangle((X - 1, Y, X + 6 * len(t) + 1, Y + 11), fill=(0, 0, 0)); d.text((X, Y), t, fill=(255, 255, 255))
        for g in range(0, k + 1, 20): d.line((q * 570 + g * s, 24, q * 570 + g * s, 30), fill=(255, 255, 255)); d.line((q * 570, 24 + g * s, q * 570 + 6, 24 + g * s), fill=(255, 255, 255))
    d.text((4, 4), '%s  x %.0f to %.0f, z %.0f to %.0f (a mark every 20 m)   left: scan 2017, right: ours' % (n, x - half, x + half, z - half, z + half), fill=(255, 255, 0)); ROWS.append(im)
W = 2 if len(ROWS) > 1 else 1; I = Image.new('RGB', (1130 * W, 584 * -(-len(ROWS) // W)))
for i, r in enumerate(ROWS): I.paste(r, (i % W * 1130, i // W * 584))
I.save(OUT)
