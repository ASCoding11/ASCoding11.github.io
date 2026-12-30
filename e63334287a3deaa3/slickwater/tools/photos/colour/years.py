# year, record's id, class, floors of every building of D.B, from the pipeline's records -> years.npz
import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import pickle, numpy as np, draw as D
from scipy.spatial import cKDTree
S = D.S; T = cKDTree(D.B[:, 3:5]); R = os.environ['CITY'] + '/'; A = pickle.load(open(R + 'all.pkl', 'rb')); L = pickle.load(open(R + 'looks.pkl', 'rb')); n = len(D.B)
Y = np.zeros(n, int); I = np.zeros(n, np.int64); C = np.full(n, '  ', dtype='U2'); NF = np.zeros(n); best = np.full(n, 9.); M = np.full(n, -1); FM = np.full(n, -1); SRC = np.zeros(n, int)
for i, o in enumerate(A):
    d, j = T.query((o['cx'], o['cz']))
    if d < best[j] and d < 6 and abs(o['hm'] - D.B[j, 5]) < 12: best[j] = d; Y[j] = o['yr'] or 0; I[j] = i; C[j] = (o['cls'] or '  ')[:2]; NF[j] = o['nf'] or 0; l = L.get(o['id']); M[j] = l['mat'] if l else -1; FM[j] = l['form'] if l else -1; SRC[j] = 1 if o['lpc'] else 2 if o['fisp'] else 3
print('found', (best < 9).sum(), 'of', n, 'with a year', (Y > 0).sum()); t = D.B[:, 7].astype(int) - 8; g = best < 9; print('the material in the tile is the record\'s in', (t[g] == M[g]).mean()); np.savez(S + 'years.npz', y=Y, i=I, c=C, nf=NF, m=M, f=FM, src=SRC, d=best)
