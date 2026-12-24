# where the walls of the drive come close to a lane:   python wallsvs.py   (from the game folder)
import json, sys, numpy as np, importlib.util, os
sp = importlib.util.spec_from_file_location('drive', 'tools/city/drive.py'); D = importlib.util.module_from_spec(sp); sys.argv = ['drive.py', 'x']; sp.loader.exec_module(D)
from scipy.spatial import cKDTree
J = json.load(open('assets/city/roads.json')); N = np.array(J['N'], float).reshape(-1, 4)[:, :2] / 10
def pts(k):
    e = J['E'][k]; a = N[e[0]]; q = e[18]; deck = e[3] == 3; st = 3 if deck else 2; P = [a]; p = a.copy()
    for i in range(0, len(q), st): p = p + np.array(q[i:i + 2]) / 10; P.append(p.copy())
    P.append(N[e[1]]); P = np.array(P); side = e[19] if len(e) > 19 else 0; return P[side & 1:len(P) - (side >> 1)]
def dense(P, d=.5):
    l = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; s = np.arange(0, l[-1], d); return np.c_[np.interp(s, l, P[:, 0]), np.interp(s, l, P[:, 1])]
T = []; K = []
box = (1800, 2050, -1200, 1600), (2600, 3060, 2300, 4460)
for k, e in enumerate(J['E']):
    if e[4] != 1 or e[3] == 3: continue
    P = pts(k)
    if not any((P[:, 0].max() > b[0]) & (P[:, 0].min() < b[1]) & (P[:, 1].max() > b[2]) & (P[:, 1].min() < b[3]) for b in box): continue
    keep = np.r_[True, np.hypot(*np.diff(P, axis=0).T) > .05]; P = P[keep]
    if len(P) < 2: print('short', k); continue
    for o in e[16] + e[17]:
        q = dense(D.beside(P, o / 100)); T.append(q); K += [(k, o)] * len(q)
T = np.vstack(T); tree = cKDTree(T); W, own = D.lay(json.load(open(D.DATA))) if False else (None, None)
import re
t = open('js/city/drivedata.js').read(); m = re.search(r'D\.walls = \[(.*?)\];', t, re.S); walls = json.loads('[' + m.group(1) + ']')
for i, w in enumerate(walls):
    P = np.cumsum(np.array(w[3:], float).reshape(-1, 2), axis=0) / 100; q = dense(P); d, j = tree.query(q); run = None
    for n in range(len(q) + 1):
        c = n < len(q) and d[n] < 1.6
        if c and run is None: run = n
        if not c and run is not None:
            a = d[run:n]; ks = {}
            for jj in j[run:n]: ks[K[jj]] = ks.get(K[jj], 0) + 1
            print(i, w[0], w[1], 'm %.0f-%.0f' % (run / 2, n / 2), 'at (%.0f,%.0f)' % tuple(q[run + int(a.argmin())]), 'closest %.2f' % a.min(), sorted(ks.items(), key=lambda v: -v[1])[:4]); run = None
