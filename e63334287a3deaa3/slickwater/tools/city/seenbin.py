# assets/city/seen.bin: buildings whose material or form is put right after the tiles were made, laid over them as they load (city.js, worker.js,
# far.js), so that one small file changes instead of forty megabytes of tiles.
#
#   python3 -B tools/looks/looks.py <folder> <all.pkl> --no-photos; mv <folder>/looks.pkl <folder>/plain.pkl; python3 -B tools/looks/looks.py <folder> <all.pkl>
#   OUT=/tmp/near.json Q=low node tests/play.js tools/landmarks/near.js
#   python3 -B tools/city/seenbin.py <all.pkl> <plain.pkl> <looks.pkl> <near.json> [-v]        (without pickles, "-", only the hand-made houses' far colours are made anew)
#
# 1. From tools/looks/looks.py, which weighs the City's records against photographs from the air, and from every fixes/*.json entry without `tiers` that names
#    a `mat` or a `form`: those win. This alone also goes to tools/looks/measured.bin, which tools/landmarks/tile.py lays over the tiles for whoever makes fronts from them.
# 2. A building that a hand-made one stands for up close (landmarks.js, `local`) takes the colour of that one's street fronts, so that it doesn't change its colour as you walk away.
# Both are one gzip file; for every tile with changes: int8 x, int8 z, uint32 bytes, then 5 bytes a building: its number in the tile (uint16), tint, form, seed (bits 0-1 which trim, 2-3 how dark).
import sys, os, re, glob, gzip, json, math, pickle, struct
import numpy as np
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE + '/../../'; sys.path[:0] = [HERE, ROOT + 'tools/landmarks', ROOT + 'tools/looks']
import tile, nearwalls as fronts, seen
from fixes import FORMS, MATS
P = sys.argv[1:5]; V = '-v' in sys.argv; F = fronts.Fronts(P[3]); ML = {m: fronts.lab(seen.MAT[m]) for m in seen.NAMES if m not in seen.GLASS}; MASON = re.compile('red|brick|brown|tan$|buff|cream$|ochre|salmon|maroon|stone$|lime|marble|granite|travertine|precast|terra|stucco|concrete')
def near(h): c = fronts.lab(h); return min(ML, key=lambda m: np.linalg.norm(c - ML[m]) + (0 if MASON.search(m) else 3))
if P[0] != '-':
    A = pickle.load(open(P[0], 'rb')); L0, L = (pickle.load(open(f, 'rb')) for f in P[1:3]); T = cKDTree([(o['cx'], o['cz']) for o in A]); BB = np.array([o['poly'].bounds for o in A]); fix = [q for f in sorted(glob.glob(HERE + '/fixes/*.json')) for q in json.load(open(f)) if 'at' in q and not q.get('tiers') and ('mat' in q or 'form' in q)]
    X = cKDTree([q['at'] for q in fix]); new = cKDTree([q['at'] for f in glob.glob(HERE + '/fixes/*.json') for q in json.load(open(f)) if q.get('tiers')])
else: old = tile.over()
used = set(); one = b''; two = b''; n = m = k1 = k2 = far = 0
# 3. The roofs of what the landmarks that stand for good (not `local`) stand in for, so that theirs get the same cover and colour: a tile of its own, 127,127, twelve bytes a roof:
#    int16 x and z (1/4 m), uint16 height (1/16 m), uint16 m2, cover, colour. (The others get them with their tile: worker.js, tops)
BIG = [q for q in F.N if not q[6]]; BT = cKDTree([q[:2] for q in BIG]); tops = b''
def roofs(t, b, r, v, i, o):
    out = b''
    for q in range(r, r + int(t['bC'][b][1])):
        nv, ni = (int(w) for w in t['rC'][q]); X = t['rX'][v:v + nv] / 64.; I = t['rI'].reshape(-1)[i:i + ni].reshape(-1, 3); v += nv; i += ni
        if not ni: continue
        a = X[I]; w = np.abs((a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 2, 0] - a[:, 0, 0]) * (a[:, 1, 1] - a[:, 0, 1])) / 2; s = w.sum()
        if s > 12: c = (a.mean(1) * w[:, None]).sum(0) / s + o; out += struct.pack('<hhHH4B', round(c[0] * 4), round(c[1] * 4), min(65535, round(float(t['rY'].reshape(-1)[q]) / 4)), min(65535, round(s)), *(int(w) for w in t['rK'][q]))
    return out
for tx, tz in sorted(tuple(map(int, os.path.basename(f)[:-4].split('_'))) for f in glob.glob(ROOT + 'assets/city/t/*.bin')):
    t = tile.load(tx, tz, bare=True); e1 = e2 = b''; o = np.array([tx * 256 + 128., tz * 256 + 128.]); at = r0 = v0 = i0 = 0
    for b in range(len(t['bI'])):
        nw = int(t['bC'][b][0]); W, Y, wF = t['wX'][at:at + nw] / 64. + np.r_[o, o], t['wY'][at:at + nw] / 64., t['wF'][at:at + nw].ravel(); at += nw
        nr = int(t['bC'][b][1]); c = t['bX'][b] / 64. + o
        nv = int(t['rC'][r0:r0 + nr, 0].sum()); X_ = np.concatenate([t['rX'][v0:v0 + nv].reshape(-1, 2) / 64. + o, W[:, :2], W[:, 2:]])
        if any(np.hypot(*(np.array(BIG[i][:2]) - c)) < BIG[i][2] for i in BT.query_ball_point(c, 60)): tops += roofs(t, b, r0, v0, i0, o)
        v0 += int(t['rC'][r0:r0 + nr, 0].sum()); i0 += int(t['rC'][r0:r0 + nr, 1].sum()); r0 += nr; was = tuple(int(v) for v in t['bI'][b][[1, 0, 2]]); t2, f2, g2 = tint, form, fl = was
        if P[0] == '-': t2, f2, g2 = old.get((tx, tz), {}).get(b, was)
        else:
            any_ = X.query_ball_point(c, .15); q = np.array(T.query_ball_point(c, 80)); sure = 0       # (whose outline is it? the point a building goes by can lie well away from its middle)
            if len(q) and len(X_):
                (x0, z0), (x1, z1) = X_.min(0), X_.max(0); w = BB[q]; both = np.clip(np.minimum(w[:, 2], x1) - np.maximum(w[:, 0], x0), 0, None) * np.clip(np.minimum(w[:, 3], z1) - np.maximum(w[:, 1], z0), 0, None)
                same = both / ((w[:, 2] - w[:, 0]) * (w[:, 3] - w[:, 1]) + (x1 - x0) * (z1 - z0) - both + 1e-6); i = q[same.argmax()]; sure = same.max()
            for w in any_:
                used.add(w); q = fix[w]
                if 'mat' in q: t2 = MATS.index(q['mat']) + 8
                if 'form' in q: f2 = FORMS.index(q['form'])
                g2 = (q['dice'] << 4 if 'dice' in q else g2 & 240) | q.get('trim', g2) & 3 | (q.get('dark', g2 >> 2) & 3) << 2       # (dice, 0 to 15: which bays have balconies, and of what)
            if not any_ and new.query(c)[0] > .15 and (sure > .85 or sure > .5 and abs(A[i]['hm'] - t['bH'][b][0] / 64.) < 12) and A[i]['id'] in L:
                l = L[A[i]['id']]
                if tint - 8 == L0[A[i]['id']]['mat'] and (l['mat'] != tint - 8 or form == 14 and l['form'] != 14):        # (the building of this record, and something new)
                    t2 = l['mat'] + 8; f2 = l['form'] if form in (1, 5, 14, 22) else form; g2 = g2 & ~15 | l['trim'] & 3 | (l['dark'] & 3) << 2
        if (t2, f2, g2) != was:
            if V: print('%.0f,%.0f' % tuple(c), 'h %.0f' % (t['bH'][b][0] / 64.), 'form', FORMS[form], FORMS[f2], 'mat', MATS[tint - 8] if tint > 7 else tint, MATS[t2 - 8], 'trim and dark', fl & 15, g2 & 15)
            e1 += struct.pack('<HBBB', b, t2, f2, g2); n += 1
        q = F.at(c, W, Y, wF)
        if q and q[0][6]:
            far += 1
            if q[2] < .6: t2 = MATS.index(near(q[1])) + 8; f2 = f2 if FORMS[f2] not in ('glass', 'grid', 'ribbon') else 11 if q[2] > .45 else 9
            elif FORMS[f2] not in ('glass', 'ribbon', 'grid', 'slabs', 'decks', 'wtc', 'cast iron'): f2 = 11; t2 = MATS.index('greyglass') + 8
        if (t2, f2, g2) != was: e2 += struct.pack('<HBBB', b, t2, f2, g2); m += 1
    if e1: one += struct.pack('<bbI', tx, tz, len(e1)) + e1; k1 += 1
    if e2: two += struct.pack('<bbI', tx, tz, len(e2)) + e2; k2 += 1
two += struct.pack('<bbI', 127, 127, len(tops)) + tops; print(len(tops) // 12, 'roofs of the landmarks that stand for good')
for f, z in ((ROOT + 'tools/looks/measured.bin', one), (ROOT + 'assets/city/seen.bin', two)):
    if z is one and P[0] == '-': continue
    open(f, 'wb').write(gzip.compress(z, 9, mtime=0)); print(os.path.relpath(f, ROOT), os.path.getsize(f), 'bytes')
print(n, 'buildings in', k1, 'tiles with another material than in the tiles; for the game', m, 'in', k2, ';', far, 'that a hand-made one stands for up close; fixes used', len(used), 'of', len(fix) if P[0] != '-' else '-'); P[0] != '-' and [print('not found:', q['name'], q['at']) for i, q in enumerate(fix) if i not in used]
