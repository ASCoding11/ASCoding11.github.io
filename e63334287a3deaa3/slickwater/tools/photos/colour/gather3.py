# what every street front looks like in one picture, and whether the sun is on it.  gather3.py <picture> <res>  -> <picture>_px.npz: px one row a pixel that shows a front, sorted by wall
# (w wall, t 0..1 along it, y metres, s 1 in the sun, c r g b n as in the picture), blocks (x z ox oz lx lz ..), sun per block (azimuth, height)
import sys, numpy as np, time
import draw as D, sun as U
S = D.S; name, res = sys.argv[1], float(sys.argv[2]); I = np.load(S + name + '.npy', mmap_mode='r'); BK = np.load(S + name + '_lean.npz')['blocks']; t0 = time.time(); rows = []; HALF = 50.; front = (D.WF & 12) > 0; G = np.ascontiguousarray(U.dsm()); top = float(G.max()); z = np.load(S + name + '_sun.npz'); SU = z['sun']; SA = z['all']
SU = SU[(SU[:, 2] > .45) & (np.abs(SU[:, 3] - SA[1]) < .3)] if len(SU) else SU
e_ = D.W[:, 2:4] - D.W[:, :2]; L_ = np.hypot(e_[:, 0], e_[:, 1]) + 1e-6; NN = np.column_stack([e_[:, 1], -e_[:, 0]]) / L_[:, None]; suns = []
for b in BK:
    cx, cz = b[:2]; v = b[2:6]; half = HALF + 60; k = SU[np.argsort((SU[:, 0] - cx) ** 2 + (SU[:, 1] - cz) ** 2)[:1]] if len(SU) else []; az, el = (k[0][3], k[0][4]) if len(k) else (SA[1], SA[2]); suns.append((az, el))
    if not ((np.abs(D.B[:, 3] - cx) <= HALF) & (np.abs(D.B[:, 4] - cz) <= HALF)).any(): continue
    ID, Y = D.draw(cx, cz, half, res, *v); p = D.piece(I, cx, cz, half, res); w = np.maximum(ID, 0); bi = D.WB[w]; fr = (ID >= 0) & front[w] & (Y > 1.0) & (p[..., :3].max(-1) > 0); wb = np.where(ID >= 0, bi, -1); same = np.ones(ID.shape, bool)
    for a, c in ((0, 1), (0, -1), (1, 0), (-1, 0)): same &= np.roll(np.roll(wb, a, 0), c, 1) == wb        # not at a front's rim
    fr &= same & (D.B[bi, 3] >= cx - HALF) & (D.B[bi, 3] < cx + HALF) & (D.B[bi, 4] >= cz - HALF) & (D.B[bi, 4] < cz + HALF); q = np.nonzero(fr)
    if not len(q[0]): continue
    i = ID[q]; y = Y[q]; a = D.W[i]; ux = (q[1] + .5) * res + cx - half - v[0] - v[2] * y; uz = (q[0] + .5) * res + cz - half - v[1] - v[3] * y; e = a[:, 2:4] - a[:, :2]; t = ((ux - a[:, 0]) * e[:, 0] + (uz - a[:, 1]) * e[:, 1]) / (e ** 2).sum(1)
    n = NN[i]; P = np.column_stack([ux + n[:, 0] * 1.6, y, uz + n[:, 1] * 1.6]); sx, sy, sz = U.way(az, el); li = U.lit(P, G, sx, sy, sz, top).astype(bool) & ((n[:, 0] * sx + n[:, 1] * sz) > .03)
    r = np.zeros(len(i), dtype=[('w', 'i4'), ('t', 'f4'), ('y', 'f4'), ('s', 'u1'), ('c', 'u1', 4)]); r['w'] = i; r['t'] = t; r['y'] = y; r['s'] = li; r['c'] = p[q]; rows.append(r)
R = np.concatenate(rows); R = R[np.argsort(R['w'], kind='stable')]; np.savez(S + name + '_px.npz', px=R, blocks=BK, suns=np.array(suns)); print(name, len(R), 'pixels of', len(np.unique(R['w'])), 'walls of', len(np.unique(D.WB[R['w']])), 'buildings; in the sun %.0f%%' % (R['s'].mean() * 100), '%.0f s' % (time.time() - t0))
