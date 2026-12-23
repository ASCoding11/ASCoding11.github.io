# how sure may the likelihood be: log loss of the eye labels for several tempers and outlier shares, sun only / shade only / both
import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import sys, math, numpy as np; sys.path.insert(0, GAME + 'tools/looks')
import seen as M, eyelab, eyelab2, draw as D
import importlib.util; sp = importlib.util.spec_from_file_location('old', WORK + 'seen.py'); O = importlib.util.module_from_spec(sp); sp.loader.exec_module(O)
T = np.load(D.S + 'seen.npy'); L = {**eyelab.rows(), **eyelab2.LAB}; K = 'RBTPWGD'; idx = {k: [i for i, m in enumerate(M.NAMES) if O.CLASS.get(m) == k] for k in K}; prior = np.array([.32, .1, .25, .2, .06, .05, .02])
def ll(t, lit, temper, out, wide=1.2):
    n, w, z = t[0], t[1], t[2:]
    if lit: mu = M.MU; sd = M.SD + np.stack([.2 * np.maximum(0, M.MU[:, 0])] + [0 * M.MU[:, 0]] * 3, 1); v = sd ** 2 + M.N1 / n + M.N2 / w
    else: mu = M.MU * M.DIM; v = (M.SD * .5) ** 2 + .5 / n + .05 / w
    q = (-.5 * ((z - mu) ** 2 / v + np.log(v))).sum(1) * temper; a = (-.5 * (z ** 2 / wide ** 2 + math.log(wide ** 2))).sum() * temper
    return np.logaddexp(q + math.log(1 - out), a + math.log(out))
for lit, c, wmin in ((1, 0, .15), (0, 6, .08)):
    for temper in (.4, .6, .8, 1, 1.3):
        for out in (.02, .06, .12):
            s = []; 
            for j, k in L.items():
                t = T[j, c:c + 6]
                if t[0] < 1 or t[1] < wmin: continue
                l = ll(t, lit, temper, out); p = np.array([prior[i] * np.exp(l[idx[q]] - l.max()).mean() for i, q in enumerate(K)]); p /= p.sum(); s.append(math.log(p[K.index(k)] + 1e-9))
            print('sun' if lit else 'shade', temper, out, 'log loss %.3f' % -np.mean(s), '(prior alone %.3f)' % -np.mean([math.log(prior[K.index(k)]) for k in L.values()]), len(s)) if out == .06 or temper == .8 else None
