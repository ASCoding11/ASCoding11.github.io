# from the four peaks of every 100 m to one smooth lean and shift: smooth3.py <picture> <res> -> <picture>_lean.npz blocks [x z ox oz lx lz frame score]
import sys, numpy as np
from fitlib import *
name, res = sys.argv[1], float(sys.argv[2]); z = np.load(S + name + '_fit3.npz'); PK = z['peaks']; BL = z['blocks']; n = len(BL); w = np.clip(PK[:, :, 4] / BL[:, 2:3] - 1.12, 0, 1.6); w[np.abs(PK[:, :, 2:4]).max(2) > .6] = 0; X = BL[:, :2]
D = np.hypot(X[:, None, 0] - X[None, :, 0], X[:, None, 1] - X[None, :, 1]); NB = [np.nonzero((D[i] < 260) & (D[i] > 1))[0] for i in range(n)]; pick = np.argmax(w, 1); sup = np.zeros((n, 4))
for it in range(6):          # a peak counts as much as its neighbours' chosen peaks agree with it
    for i in range(n):
        nb = NB[i]; q = PK[nb, pick[nb], 2:4]; wq = w[nb, pick[nb]]
        for k in range(4): sup[i, k] = w[i, k] * .6 + (wq * np.exp(-((q - PK[i, k, 2:4]) ** 2).sum(1) / (2 * .03 ** 2))).sum() if w[i, k] > 0 else 0
    new = np.argmax(sup, 1); ch = (new != pick).sum(); pick = new
    if not ch: break
L = PK[np.arange(n), pick]; W1 = w[np.arange(n), pick]; good = (sup[np.arange(n), pick] > 1.1) & (W1 > 0); print(name, n, 'blocks', int(good.sum()), 'agree with their neighbours; first peak taken in', int((pick[good] == 0).sum()))
I = np.load(S + name + '.npy', mmap_mode='r'); g, gx, gz, st = edges(I, res); X0, Z0 = -1500., -1300.; out = []; res_ = []
for i in range(n):
    # the neighbours of the same frame: those whose lean a plane through them explains; the plane read at the block
    nb = np.nonzero((D[i] < 420) & good)[0]
    if len(nb) < 4: continue
    c = L[i, 2:4] if good[i] else np.median(L[nb[np.argsort(D[i, nb])[:5]], 2:4], 0); s = nb[np.hypot(*(L[nb, 2:4] - c).T) < .075]
    if len(s) < 4: continue
    for _ in range(3):
        A = np.column_stack([np.ones(len(s)), (X[s] - X[i]) / 1000]); ww = np.sqrt(W1[s] * np.exp(-(D[i, s] / 260) ** 2) + 1e-4)[:, None]; R = np.diag([0, .6, .6]); C = np.linalg.solve(A.T @ (A * ww ** 2) + R * .15, A.T @ (L[s, 2:4] * ww ** 2)); e = np.hypot(*(L[s, 2:4] - A @ C).T); k = e < max(.025, 2.2 * np.median(e))
        if k.sum() < 4: break
        s = s[k]
    ln = C[0]; res_.append(np.hypot(*(L[i, 2:4] - ln)) if good[i] else np.nan); P = tops(X[i, 0], X[i, 1], 80)
    if len(P) < 300: P = tops(X[i, 0], X[i, 1], 120)
    ox = oz = 0.
    for r_, s_ in ((3., .75), (.75, .25)):
        o = np.arange(-r_, r_ + .01, s_); d = np.array([-.006, 0, .006]) if r_ < 1 else np.zeros(1); G = np.stack(np.meshgrid(ox + o, oz + o, d, d, indexing='ij'), -1).reshape(-1, 4); q = score(P, gx, gz, st, X0, Z0, np.column_stack([G[:, 0], G[:, 1], ln[0] + G[:, 2], ln[1] + G[:, 3]])) - .006 * np.hypot(G[:, 0], G[:, 1]); j = int(np.argmax(q)); ox, oz = G[j, :2]; dl = G[j, 2:]
    out.append((X[i, 0], X[i, 1], ox, oz, ln[0] + dl[0], ln[1] + dl[1], len(s), q[j]))
o = np.array(out)
for i in range(len(o)):
    q = (np.hypot(o[:, 0] - o[i, 0], o[:, 1] - o[i, 1]) < 230) & (np.hypot(o[:, 4] - o[i, 4], o[:, 5] - o[i, 5]) < .08); med = np.median(o[q, 2:4], 0)
    if np.hypot(*(o[i, 2:4] - med)) > 1.3: o[i, 2:4] = med
np.savez(S + name + '_lean.npz', blocks=o); r = np.array(res_); r = r[~np.isnan(r)]; print(name, len(o), 'blocks; own peak off the smooth one by', np.round(np.quantile(r, [.5, .8, .95]), 3), '; shift', np.round(np.quantile(o[:, 2], [.1, .5, .9]), 2), np.round(np.quantile(o[:, 3], [.1, .5, .9]), 2), '; lean', np.round(np.quantile(np.hypot(o[:, 4], o[:, 5]), [.1, .5, .9]), 2))
