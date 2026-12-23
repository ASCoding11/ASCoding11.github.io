# the city's walls and roofs south of 61st Street out of the game's tiles -> geom.npz: walls [n, 6] x0 z0 x1 z1 y0 y1, wall's building; buildings: tile x, z, number, middle, height, form, tint; roofs as triangles
import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import sys, glob, re, numpy as np, os
G = GAME + ''; sys.path.insert(0, G + 'tools/landmarks'); import tile
S = WORK + ''
W, WB, WF, B, RT, RB = [], [], [], [], [], []; nb = 0
for f in sorted(glob.glob(tile.D + '*.bin')):
    tx, tz = map(int, re.findall(r'(-?\d+)_(-?\d+)\.bin', f)[0])
    if tz < -5 or tz > 27 or tx < -7 or tx > 11: continue
    t = tile.load(tx, tz)
    if 'wX' not in t or not len(t['bI']): continue
    ox, oz = tx * 256 + 128, tz * 256 + 128; aw = ry = rv = ri = 0
    for b in range(len(t['bI'])):
        nw, nr = t['bC'][b]; w = t['wX'][aw:aw + nw] / 64. + [ox, oz, ox, oz]; y = t['wY'][aw:aw + nw] / 64.
        W.append(np.hstack([w, y])); WB += [nb] * nw; WF.append(t['wF'][aw:aw + nw].reshape(-1)); aw += nw
        for k in range(nr):
            n, m = t['rC'][ry + k]; yy = t['rY'].reshape(-1)[ry + k] / 64.; p = t['rX'][rv:rv + n] / 64. + [ox, oz]; ix = t['rI'].reshape(-1)[ri:ri + m]
            if m and ix.max() < n:
                q = p[ix].reshape(-1, 6); RT.append(np.hstack([q, np.full((len(q), 1), yy)])); RB += [nb] * len(q)
            rv += n; ri += m
        ry += nr; B.append([tx, tz, b, *(t['bX'][b] / 64. + [ox, oz]), t['bH'][b][0] / 64., t['bI'][b][0], t['bI'][b][1], t['bI'][b][3]]); nb += 1
W = np.vstack(W).astype(np.float32); B = np.array(B, np.float64); RT = np.vstack(RT).astype(np.float32)
np.savez(S + 'geom.npz', W=W, WB=np.array(WB, np.int32), WF=np.concatenate(WF).astype(np.uint8), B=B, RT=RT, RB=np.array(RB, np.int32)); print(W.shape, B.shape, RT.shape, B[:3])
