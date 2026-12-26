# From the measurements to chances: how likely each of the game's materials (js/city/walls.js) would look the way the photographs show a building.
import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import sys, re, math, json, numpy as np
G = GAME + ''
MAT = {m[1]: m[2] for m in re.finditer(r"^    '(\w+): \w+ \| (#\w+) \|", open(G + 'js/city/walls.js').read(), re.M)}
GLASS = 'bronze bronzelight blackglass blackmetal greyglass aluminium steel whitemetal champagne greenglass seagreen blueglass deepblue paleglass clearglass silvermirror bluemirror goldglass copperglass'.split()
WALLS = [m for m in MAT if m not in GLASS]; NAMES = list(MAT)
ip = lambda x, p: float(np.interp(x, [a for a, b in p], [b for a, b in p]))
def mean(h):   # what the standardised features of a wall of this colour are: redness, blueness, lightness, near infrared (points: the classes I named by eye on 237 buildings)
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5)); a, c, l = math.log(r / g), math.log(b / g), (r * .3 + g * .59 + b * .11) / 255
    z = ip(a, [(-.1, -1.1), (0, -.9), (.0095, -.8), (.03, -.5), (.057, -.37), (.125, .43), (.27, 1.5), (.5, 1.95), (.7, 2.2)])
    return [z, ip(c, [(-.4, -.95), (-.24, -.75), (-.18, -.6), (-.13, .25), (-.05, .8), (0, 1.3), (.1, 1.8)]), ip(l, [(.1, -1.6), (.2, -1.15), (.32, -.95), (.4, -.5), (.55, -.05), (.6, .05), (.74, .54), (.82, .75), (.95, .95)]), ip(z, [(-1, -.75), (-.4, -.5), (.43, 0), (1.5, 1), (2, 1.1)])]
MU = np.array([mean(MAT[m]) for m in NAMES]); SD0 = np.array([.35, .5, .45, .45]); N1 = np.array([.12, .28, .16, .33]); N2 = np.array([.08, .1, .08, .14])
SHADE = [.33, .3, .3, .3]   # (in the shade the colours lie closer together: this much of the difference is left)
def loglik(o):
    """o = [n, W, z x 4 in the sun, n, W, z x 4 in the shade] -> one log likelihood a material"""
    out = np.zeros(len(NAMES))
    for part, k in ((o[:6], 1.), (o[6:], 0.)):
        n, W, z = part[0], part[1], np.asarray(part[2:6], float)
        if n < 1 or W < (.15 if k else .08): continue
        if k: mu = MU; sd = SD0 + np.stack([.2 * np.maximum(0, MU[:, 0]), *(0 * MU[:, 0],) * 3], 1); v = sd ** 2 + N1 / n + N2 / W
        else: mu = MU * SHADE; v = (SD0 * .5) ** 2 + .5 / n + .05 / W
        q = -.5 * ((z - mu) ** 2 / v + np.log(v)); q = q.sum(1) * .75; w = -.5 * (z ** 2 / 1.44 + math.log(1.44)); w = w.sum() * .75
        out += np.logaddexp(q + math.log(.88), w + math.log(.12))
    return out
def table(names):
    import pool, draw as D
    n = len(D.B); T = np.zeros((n, 12))
    for su, c in ((1, 0), (0, 6)):
        W, Z, Q = pool.z(names, (su,))
        for q in Q: np.add.at(T[:, c], q[3], 1)
        T[:, c + 1] = W; T[:, c + 2] = (Z[:, 0] + Z[:, 1]) / 2; T[:, c + 3] = (Z[:, 2] + Z[:, 3]) / 2; T[:, c + 4] = Z[:, 5]; T[:, c + 5] = Z[:, 4]
    return T
CLASS = {**{m: 'R' for m in 'red darkred orangered salmon brownred maroon paintred redsandstone granitered corten'.split()}, **{m: 'B' for m in 'brown darkbrown brownstone brownlight ironbrown'.split()}, **{m: 'T' for m in 'tan ochre lightbrown pinkbeige sandstone terratan irontan precast precastpink paintyellow granitepink buff'.split()},
  **{m: 'P' for m in 'cream limestone limegrey marble travertine terracream ironcream stuccobeige paintcream concretelight granitelight'.split()}, **{m: 'W' for m in 'whitebrick paintwhite terrawhite ironwhite stuccowhite panelwhite'.split()}, **{m: 'G' for m in 'greybrick greyglazed granite irongrey concrete concretedark stuccogrey paintgrey panelgrey limedark granitemauve'.split()}, **{m: 'D' for m in 'blackbrick paintdark ironblack paneldark graniteblack zinc'.split()}}
if __name__ == '__main__':
    import eyelab, eyelab2, labels as LB, draw as D
    T = table(sys.argv[1:]); np.save(D.S + 'seen.npy', T); print('measured in the sun', (T[:, 1] > .15).sum(), 'in the shade only', ((T[:, 1] <= .15) & (T[:, 7] > .08)).sum()); K = 'RBTPWGD'; idx = {k: [i for i, m in enumerate(NAMES) if CLASS.get(m) == k] for k in K}
    prior = dict(R=.32, B=.1, T=.25, P=.2, W=.06, G=.05, D=.02)
    for title, L, which in (('eye, first set', eyelab.rows(), 0), ('eye, second set', eyelab2.LAB, 0), ('the same, from their shady sides alone', {**eyelab.rows(), **eyelab2.LAB}, 1)):
        C = np.zeros((7, 7), int)
        for j, k in L.items():
            t = T[j].copy()
            if which: t[:6] = 0
            else: t[6:] = 0
            if (t[1] < .15 and not which) or (t[7] < .08 and which): continue
            l = loglik(t); p = np.array([prior[q] * np.exp(l[idx[q]]).mean() for q in K]); C[K.index(k), p.argmax()] += 1
        print(title); print('     ' + '   '.join(K)); [print('  ' + k, ' '.join('%3d' % v for v in C[i])) for i, k in enumerate(K)]; print('  right %.2f' % (np.trace(C) / C.sum()), 'or a neighbouring colour %.2f' % ((np.trace(C) + sum(C[K.index(a), K.index(b)] + C[K.index(b), K.index(a)] for a, b in ('RB', 'TP', 'PW', 'WG', 'GP', 'BD', 'TB'))) / C.sum()))
