# Which hand-made fronts have another colour than the photographs from the air show? (tools/looks/seen.txt: about 11,600 buildings read, most of them from 14th to 59th Street and in the south)
#   OUT=/tmp/near.json Q=low node tests/play.js tools/landmarks/near.js          every hand-made building's wall colours, drawn from your own tree (needs a server on the repo's root)
#   python3 -B tools/looks/check.py /tmp/near.json [part of a landmark's name ... | x0 z0 x1 z1] [--all]
# One line a building, the surest first: how many times likelier the photographs are with the best colour than with ours · landmark · its point · height · our main wall colour toward the
# streets (what an eye would call it) -> what the photographs say (up to three colours, with their share) and a material of js/city/walls.js for it, with its #colour. "sun": a wall was seen in the sun, else only in the
# shade, which is right far less often. Read from the side in the sun nine in ten come out right or as the neighbouring colour (tan for pale stone, brown for red), so look at
#   python3 tools/photos/air.py house <x> <z> out.jpg          before you repaint a building you know; for the plain ones by the dozen trust the list.
import sys, os, re, glob, math, collections
import numpy as np
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE + '/../../'; sys.path[:0] = [ROOT + 'tools/landmarks', HERE]
import tile, nearwalls as fronts, seen
A = [a for a in sys.argv[2:] if a != '--all']; box = [float(a) for a in A] if len(A) == 4 and all(re.fullmatch(r'-?[\d.]+', a) for a in A) else None; F = fronts.Fronts(sys.argv[1]); R = list(seen.rows()); T = cKDTree([r[1] for r in R]); out = []; n = 0
W8 = {'red': 9, 'darkred': 4, 'orangered': 4, 'brownred': 4, 'salmon': 1, 'brown': 3, 'brownstone': 3, 'brownlight': 2, 'tan': 7, 'lightbrown': 3, 'ochre': 1, 'buff': 7, 'cream': 2, 'limestone': 4, 'limegrey': 4, 'pinkbeige': 2, 'whitebrick': 3, 'greybrick': 3, 'concrete': 1, 'granite': 1, 'paintwhite': 1, 'paintgrey': 1, 'blackbrick': .6}; J = [seen.NAMES.index(m) for m in W8]; PR = np.log(np.array(list(W8.values())) / sum(W8.values()))
MAT = [(m, fronts.lab(seen.MAT[m])) for m in seen.KIND]
def name(h): c = fronts.lab(h); return seen_kind[seen.KIND[min(MAT, key=lambda q: np.linalg.norm(c - q[1]))[0]]]
seen_kind = ('red', 'brown', 'tan', 'pale', 'white', 'grey', 'dark')
for f in glob.glob(ROOT + 'assets/city/t/*.bin'):
    tx, tz = map(int, os.path.basename(f)[:-4].split('_')); t = tile.load(tx, tz); at = 0; o = np.array([tx * 256 + 128., tz * 256 + 128.])
    if box and (o[0] + 128 < box[0] or o[0] - 128 > box[2] or o[1] + 128 < box[1] or o[1] - 128 > box[3]): continue
    for b in range(len(t['bI'])):
        nw = int(t['bC'][b][0]); s = slice(at, at + nw); at += nw; c = t['bX'][b] / 64. + o
        if box and not (box[0] <= c[0] <= box[2] and box[1] <= c[1] <= box[3]): continue
        d, i = T.query(c)
        if d > 5: continue
        q = F.at(c, t['wX'][s] / 64. + np.r_[o, o], t['wY'][s] / 64., t['wF'][s].ravel())
        if not q or q[2] > .6 or A and not box and not any(a.lower() in q[0][4].lower() for a in A): continue
        n += 1; H = t['bH'][b][1] / 64.; sun, shade = R[i][2:]; l = seen.loglik(sun, shade, H > 30)[J]; mine = seen.loglik(sun, shade, H > 30, np.array([seen.looks(q[1])]))[0]; p = l + PR; p = np.exp(p - p.max()); p /= p.sum(); K = collections.Counter()
        for m, v in zip(W8, p): K[seen_kind[seen.KIND[m]]] += v
        k = name(q[1]); g = K.most_common(3); best = max((m for m in W8 if seen_kind[seen.KIND[m]] == g[0][0]), key=lambda m: p[list(W8).index(m)]); out.append((l.max() - mine, K[k], q[0][4], c, H, q[1], k, g, best, 'sun' if sun else 'shade'))
bad = [r for r in out if r[0] > 1.6 and r[1] < .15]; bad.sort(key=lambda r: -r[0])
for r in out if '--all' in sys.argv else bad: print('%5.0f x  %-22s %8.1f,%-8.1f h %3.0f  %s %-6s -> %-34s %s %s  %s' % (min(9999, math.exp(r[0])), r[2][:22], *r[3], r[4], r[5], r[6], ' '.join('%s %.0f%%' % (a, 100 * v) for a, v in r[7] if v > .1), r[8], seen.MAT[r[8]], r[9]))
print(len(bad), 'of', n, 'hand-made buildings that the photographs show have another colour there')
c = collections.Counter((r[6], r[7][0][0]) for r in out if r[9] == 'sun'); print('ours -> photographs, seen in the sun:', ', '.join('%s-%s %d' % (*k, v) for k, v in c.most_common(24)))
