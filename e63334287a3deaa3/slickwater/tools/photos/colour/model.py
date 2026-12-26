# one colour for every building out of all pictures: every picture, direction and lighting sees the same few hidden numbers of a wall (z), each in its own way (A, d, noise);
# known materials are one more "picture".   model.py <picture> ... -> model.npz: c (ln R/G, ln B/G, ln brightness of the wall, linear), sd, weight for every building of D.B
import sys, numpy as np, draw as D, labels as LB
S = D.S; NB = len(D.B); K = 4; F = [5, 6, 7, 8, 9, 10]        # rg rg80 bg bg20 ng lum
def load(names):
    G = []
    for n in names:
        q = np.load(S + n + '_ft.npz')['ft']; q = q[(q[:, 12] < .6) & (q[:, 3] >= 12)]
        for way in range(4):
            for su in (0, 1):
                m = (q[:, 1] == way) & (q[:, 2] == su); r = q[m]
                if len(r) < 150: continue
                y = r[:, F].astype(np.float64); med = np.median(y, 0); mad = (np.quantile(y, .84, axis=0) - np.quantile(y, .16, axis=0)) / 2; y = np.clip(y, med - 4 * mad, med + 4 * mad); w = np.clip(r[:, 3] / 120, .12, 1.5) * np.clip(r[:, 4] / .25, .4, 1.5); G.append(dict(name='%s %s %s' % (n, 'uptown east downtown west'.split()[way], 'sun' if su else 'shade'), b=r[:, 0].astype(int), y=y, w=w))
    return G
SURE = np.array([.07, .07, .22])
def fit(G, lab, it=40, k=K, seed=0):
    rng = np.random.default_rng(seed); g = list(G)
    if lab: j = np.array(sorted(lab)); g = g + [dict(name='label', b=j, y=np.array([LB.col(lab[i][0]) for i in j]), w=np.ones(len(j)), fixed=SURE ** 2)]
    for q in g: q['d'] = np.average(q['y'], axis=0, weights=q['w']); q['A'] = rng.normal(0, .3, (q['y'].shape[1], k)) * q['y'].std(0)[:, None]; q['psi'] = q.get('fixed', q['y'].var(0) * .5 + 1e-5)
    for i in range(it):
        P = np.tile(np.eye(k), (NB, 1, 1)); h = np.zeros((NB, k))
        for q in g:
            AtP = q['A'].T / q['psi']; np.add.at(P, q['b'], q['w'][:, None, None] * (AtP @ q['A'])[None]); np.add.at(h, q['b'], q['w'][:, None] * ((q['y'] - q['d']) @ AtP.T))
        C = np.linalg.inv(P); z = np.einsum('nij,nj->ni', C, h)
        for q in g:
            zz = np.column_stack([z[q['b']], np.ones(len(q['b']))]); Szz = np.einsum('n,ni,nj->ij', q['w'], zz, zz); Szz[:k, :k] += np.einsum('n,nij->ij', q['w'], C[q['b']]); Szz += np.eye(k + 1) * 1e-3; Szy = np.einsum('n,ni,nj->ij', q['w'], zz, q['y']); B = np.linalg.solve(Szz, Szy).T; q['A'], q['d'] = B[:, :k], B[:, k]
            if 'fixed' not in q: r = q['y'] - zz @ B.T; q['psi'] = np.maximum((q['w'][:, None] * r ** 2).sum(0) / len(r) + np.einsum('n,fi,nij,fj->f', q['w'], q['A'], C[q['b']], q['A']) / len(r), 1e-5)
    return g, z, C
def tell(g, z, C): L = g[-1]; c = L['d'] + z @ L['A'].T; v = np.einsum('fi,nij,fj->nf', L['A'], C, L['A']); return c, np.sqrt(v)
def auc(a, b): r = np.argsort(np.argsort(np.concatenate([a, b]))); return (r[:len(a)].sum() - len(a) * (len(a) - 1) / 2) / (len(a) * len(b))
if __name__ == '__main__':
    G = load(sys.argv[1:]); lab = LB.labels(); seen = np.zeros(NB); 
    for q in G: np.add.at(seen, q['b'], q['w'])
    glass = {'greyglass', 'paleglass', 'aluminium', 'clearglass', 'greenglass', 'blueglass', 'blackglass', 'bronze', 'whitemetal', 'steel', 'silvermirror', 'bluemirror', 'deepblue', 'blackmetal', 'champagne', 'seagreen', 'bronzelight', 'goldglass', 'copperglass'}
    lab = {j: v for j, v in lab.items() if v[0] not in glass and seen[j] > .2}; J = np.array(sorted(lab)); print(len(G), 'groups,', int((seen > .2).sum()), 'buildings seen,', len(J), 'of them known')
    rng = np.random.default_rng(3); fold = rng.integers(0, 5, len(J)); P = np.zeros((len(J), 3)); SD = np.zeros((len(J), 3))
    for f in range(5):
        g, z, C = fit([dict(q) for q in G], {j: lab[j] for j in J[fold != f]}, 25); c, s = tell(g, z, C); P[fold == f] = c[J[fold == f]]; SD[fold == f] = s[J[fold == f]]
    Y = np.array([LB.col(lab[j][0]) for j in J]); print('left out and guessed: redness r %.2f (error %.3f of %.3f)  blueness r %.2f (%.3f of %.3f)  brightness r %.2f (%.3f of %.3f)' % tuple(v for i in range(3) for v in (np.corrcoef(P[:, i], Y[:, i])[0, 1], np.sqrt(np.mean((P[:, i] - Y[:, i]) ** 2)), Y[:, i].std())))
    nm = np.array([lab[j][0] for j in J])
    for a, b in (('red', 'limestone'), ('red', 'buff'), ('red', 'tan'), ('red', 'whitebrick'), ('red', 'marble'), ('brownstone', 'limestone'), ('red', 'brownstone'), ('buff', 'whitebrick'), ('limestone', 'buff'), ('brown', 'red'), ('brown', 'tan')):
        A, B = P[nm == a], P[nm == b]
        if len(A) > 5 and len(B) > 5: Cw = np.cov(np.vstack([A - A.mean(0), B - B.mean(0)]).T) + np.eye(3) * 1e-4; w = np.linalg.solve(Cw, A.mean(0) - B.mean(0)); print('  %s (%d) against %s (%d): %.2f' % (a, len(A), b, len(B), auc(A @ w, B @ w)))
    for a in ('red', 'orangered', 'brownstone', 'brownred', 'brown', 'tan', 'buff', 'limestone', 'whitebrick', 'marble', 'greybrick', 'concretelight'):
        if (nm == a).sum() > 5: q = P[nm == a]; print('  %-12s %4d true %s guessed %s ± %s' % (a, len(q), LB.col(a).round(2), q.mean(0).round(2), q.std(0).round(2)))
    g, z, C = fit([dict(q) for q in G], lab, 40); c, s = tell(g, z, C); np.savez(S + 'model.npz', c=c, sd=s, w=seen)
