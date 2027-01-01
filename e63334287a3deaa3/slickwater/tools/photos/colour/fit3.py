# any camera: for every 100 m the four best leans (free in both directions), each with its shift.  fit3.py <picture> <res> -> <picture>_fit3.npz  peaks [block][4][ox oz lx lz score], blocks x z base n
import sys, numpy as np, time
from fitlib import *
name, res = sys.argv[1], float(sys.argv[2]); I = np.load(S + name + '.npy', mmap_mode='r'); X0, Z0 = -1500., -1300.; t0 = time.time(); g, gx, gz, st = edges(I, res); h_, hx, hz, s1 = edges(I, res, 1.2); rng = np.random.default_rng(2); L1 = np.arange(-.63, .631, .03); O1 = np.array([-2., 0., 2.])
G1 = np.stack(np.meshgrid(L1, L1, O1, O1, indexing='ij'), -1).reshape(-1, 4)[:, [2, 3, 0, 1]]; nl = len(L1); PK = []; BL = []
for cz in np.arange(-1250, 7100, 100.):
    for cx in np.arange(-1450, 2850, 100.):
        u, v = int((cx - 90 - X0) / st), int((cz - 90 - Z0) / st); w = int(180 / st); q = g[max(0, v):v + w, max(0, u):u + w]
        if q.size == 0 or (q > 0).mean() < .7: continue
        P = tops(cx, cz, 95)
        if len(P) < 700: continue
        P = P[rng.permutation(len(P))]; s = score(P[:1300], hx, hz, s1, X0, Z0, G1).reshape(nl, nl, 9); sm = s.max(2); base = float(np.median(s)); pk = []; m = sm.copy()
        for _ in range(4):
            i, j = np.unravel_index(int(np.argmax(m)), m.shape)
            if m[i, j] <= 0: break
            k = int(np.argmax(s[i, j])); v_ = np.array([O1[k // 3], O1[k % 3], L1[i], L1[j]]); m[max(0, i - 2):i + 3, max(0, j - 2):j + 3] = -1
            for so, sl in ((1., .015), (.5, .006)):
                a = np.arange(-1, 2) if so == 1. else np.arange(-2, 3); G = np.stack(np.meshgrid(v_[0] + a * so, v_[1] + a * so, v_[2] + a * sl, v_[3] + a * sl, indexing='ij'), -1).reshape(-1, 4); r = score(P[:4500], gx, gz, st, X0, Z0, G); e = int(np.argmax(r)); v_ = G[e]
            pk.append([*v_, float(r[e])])
        while len(pk) < 4: pk.append([0, 0, 0, 0, 0])
        PK.append(pk); BL.append([cx, cz, base, len(P)])
np.savez(S + name + '_fit3.npz', peaks=np.array(PK), blocks=np.array(BL)); P = np.array(PK); B_ = np.array(BL); r = P[:, 0, 4] / B_[:, 2]; print(name, len(B_), 'blocks %.0f s' % (time.time() - t0), 'peak over base', np.round(np.quantile(r, [.1, .3, .5, .7, .9]), 2))
