"""The bicycle path of West Street from Chambers Street to Battery Place, read off the game's own ground (the City's planimetric map: a strip of its own beside the road).
  node kinds.js <folder>; python3 -B bikeway.py <folder>      (numpy)      prints B for js/city/bikeway.js
Each line across, every 4 m of z: z, then x of the bed's edge at the road, of the path's east and west edge, and of the far bed's west edge (all in decimetres). Last in each piece: how far it goes on over the corner's sidewalk to the curb, uptown and downtown. Noise of the half-metre grid is ironed out."""
import json, os, sys
import numpy as np
D = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); G = json.load(open(os.path.join(H, '..', '..', 'assets', 'city', 'roads.json')))
KI = json.load(open(os.path.join(D, 'kinds.json'))); KM = np.memmap(os.path.join(D, 'kinds.bin'), np.uint8, 'r').reshape(-1, 512, 512)
def kind(x, z): t = KI.get('%d_%d' % (x // 256, z // 256)); return 255 if t is None else int(KM[t, int(z % 256 * 2), int(x % 256 * 2)])
N, W = G['N'], G['names']; E = [[(N[e[k] * 4] / 10, N[e[k] * 4 + 1] / 10) for k in (0, 1)] for e in G['E'] if W[e[2]] == 'West St']
def mid(z):
    X = [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) for a, b in E if min(a[1], b[1]) <= z <= max(a[1], b[1]) and abs(a[1] - b[1]) > 1 and max(a[0], b[0]) < 640]
    return sum(X) / len(X) if X else None
M = {z: mid(z) for z in range(5076, 6436, 4)}; HAVE = [z for z in M if M[z] is not None]
def across(z):
    """from the middle of the highway westwards: past its downtown road, then the first strip of path 3 to 6.7 m wide"""
    X = np.arange(np.interp(z, HAVE, [M[h] for h in HAVE]), -1e4, -.25)[:260]; K = [kind(x, z + .25) for x in X]; i = 0
    while i < len(K) and K[i] != 0: i += 1
    r = []
    while i < len(K):
        j = i
        while j < len(K) and K[j] == K[i]: j += 1
        r.append((K[i], X[i] + .125, X[j - 1] - .125)); i = j
    for q in range(1, len(r)):
        if r[q][0] == 5 and 3 <= r[q][1] - r[q][2] <= 6.7:
            e = r[q - 1][1] if r[q - 1][0] == 3 else r[q][1]; w = r[q + 1][2] if q + 1 < len(r) and r[q + 1][0] == 3 else r[q][2]
            return [e, r[q][1], r[q][2], max(w, r[q][2] - 7)]
    return None
S, cur = [], []
for z in np.arange(5080, 6432, 4.):
    a = across(z); jump = a and cur and abs(a[1] - cur[-1][2] - 1.1) > 2.6
    if (not a or jump) and cur: S.append(cur); cur = []
    if a: cur.append([z] + a)
S = [s for s in S + [cur] if len(s) > 3]
for i in range(len(S) - 1, 0, -1):        # one piece where it only swerves
    if S[i][0][0] - S[i - 1][-1][0] < 5: S[i - 1] += S.pop(i)
def curb(a, b):
    """metres from the end line b on, away from a, over the corner's sidewalk to the curb"""
    x, z, u, v = (b[2] + b[3]) / 2, b[0], (b[2] + b[3] - a[2] - a[3]) / 2, b[0] - a[0]; l = np.hypot(u, v); d = 0
    while d < 26 and kind(x + u / l * d, z + v / l * d) not in (0, 2): d += .25
    return d if d < 26 else 0
out = []
for s in S:
    a = np.array(s); b = a.copy(); n = len(a)
    for i in range(n):                    # a straight line through five neighbours
        k = slice(max(0, i - 3), i + 4) if np.abs(np.diff(a[max(0, i - 3):i + 4, 2])).max() < 2.4 else slice(i, i + 1)
        if k.stop == i + 1: continue
        for c in range(1, 5): p = np.polyfit(a[k, 0], a[k, c], 1); b[i, c] = np.polyval(p, a[i, 0])
    keep = [0]                            # only the lines where something bends
    while keep[-1] < n - 1:
        i = keep[-1]; j = n - 1
        while j > i + 1 and np.abs(b[i:j + 1, 1:] - (b[i, 1:] + (b[j, 1:] - b[i, 1:]) * ((b[i:j + 1, 0] - b[i, 0]) / (b[j, 0] - b[i, 0]))[:, None])).max() > .3: j -= 1
        keep.append(j)
    out.append([[int(round(v * 10)) for v in b[i]] for i in keep] + [[int(curb(b[min(3, n - 1)], b[0]) * 10), int(curb(b[-min(4, n)], b[-1]) * 10)]])
print('[' + ',\n    '.join(json.dumps(o, separators=(',', ':')) for o in out) + ']')
