# The point a building goes by (bX in the tiles): the landmarks' cuts name buildings by it, so it must never move again, whatever happens to the walls.
# Up to December 2026 it was worked out from the walls (the mean of their first corners); this takes it from those tiles, once: -> anchor.pkl {(id, x, z of the footprint's middle, rounded): (x, z)}
import sys, glob, os, pickle, collections
import numpy as np
from common import *
from codec import dec
OLD = 'old_repo/t'
T = collections.defaultdict(list)
for f in glob.glob('bt/*.pkl'):
    for b in pickle.load(open(f, 'rb')): T[(int(b['cx'] // 256), int(b['cz'] // 256))].append(b)
OUT = {}; st = collections.Counter(); far = []
for key, bl in T.items():
    bl = sorted(bl, key=lambda b: (round(b['cz'] / 40), b['cx'])); f = '%s/%d_%d.bin' % (OLD, *key)
    if not os.path.exists(f): st['no old tile'] += len(bl); continue
    t = dec(open(f, 'rb').read())[1]; ox, oz = key[0] * 256 + 128, key[1] * 256 + 128; at = 0; A = []; H = t['bH'][:, 1] / 64.
    for b in range(len(t['bI'])):
        n = int(t['bC'][b][0]); A.append(t['wX'][at:at + n, :2].astype(float).mean(0) / 64 + [ox, oz] if n else [np.nan, np.nan]); at += n
    A = np.array(A).reshape(-1, 2); N = np.array([[b['cx'], b['cz']] for b in bl]); hN = np.array([b['h'] for b in bl]); n, m = len(A), len(N)
    if n == m: pair = [(i, i) for i in range(n)]
    else:   # a few were taken out or put in: line both lists up
        D = np.hypot(A[:, None, 0] - N[None, :, 0], A[:, None, 1] - N[None, :, 1]); D = np.where(np.isnan(D), 15., np.minimum(D, 60.)) + np.minimum(np.abs(H[:, None] - hN[None]), 20.); C = np.zeros((n + 1, m + 1)); C[:, 0] = np.arange(n + 1) * 45.; C[0] = np.arange(m + 1) * 45.
        for i in range(n):
            for j in range(m): C[i + 1, j + 1] = min(C[i, j] + D[i, j], C[i, j + 1] + 45., C[i + 1, j] + 45.)
        i, j, pair = n, m, []
        while i and j:
            if abs(C[i, j] - C[i - 1, j - 1] - D[i - 1, j - 1]) < 1e-6: pair.append((i - 1, j - 1)); i -= 1; j -= 1
            elif abs(C[i, j] - C[i - 1, j] - 45.) < 1e-6: i -= 1
            else: j -= 1
        st['lined up'] += 1
    for i, j in pair:
        if np.isnan(A[i, 0]): st['had no walls'] += 1; continue
        b = bl[j]; d = float(np.hypot(*(A[i] - N[j])))
        if d > 60: st['too far, left out'] += 1; continue
        OUT[(b['id'], round(b['cx']), round(b['cz']))] = (float(A[i, 0]), float(A[i, 1])); st['taken'] += 1; r = (b['poly'].area ** .5) if b.get('poly') is not None else 20
        if d > max(12, r * .9): far.append((round(d), key, i, j, b['id'], round(b['cx']), round(b['cz']), round(H[i], 1), round(b['h'], 1)))
print(dict(st)); far.sort(reverse=True); print(len(far), 'far from the middle'); print(far[:40])
pickle.dump(OUT, open('anchor.pkl', 'wb'))
