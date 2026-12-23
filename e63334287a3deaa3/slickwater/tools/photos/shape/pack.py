# 5. the blocks as one small file in the repo (blocks.npz), so that the city can be exported again without the scan:
#    python3 -B pack.py <shape.pkl>           writes blocks.npz
#    python3 -B pack.py <shape.pkl> back      makes shape.pkl out of it for tools/city/stage2d.py; the same with tanks.npy beside it, for tools/city/style.py
import os, sys, pickle; import numpy as np
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blocks.npz')
def pack(f):
    ids = []; nb = []; h = []; nr = []; n = []; org = []; pts = []
    for i, B in pickle.load(open(f, 'rb')).items():     # heights in 5 cm, outlines in 1/64 m, each point from the one before
        o = [round(v * 4) for v in B[0][1][0]]; ids.append(int(i)); nb.append(len(B)); org.append(o); p, q = o[0] * 16, o[1] * 16
        for y, ring, holes in B:
            h.append(round(y * 20)); nr.append(1 + len(holes))
            for r in [ring, *holes]:
                n.append(len(r))
                for x, z in r: a, b = round(x * 64), round(z * 64); pts.append((a - p, b - q)); p, q = a, b
    P = np.array(pts); assert abs(P).max() < 32768 and max(nb + n) < 256
    t = os.path.join(os.path.dirname(os.path.abspath(f)), 'tanks.npy'); T = np.load(t)[:, :5] if os.path.exists(t) else np.zeros((0, 5))      # x, z, the roof there, top, radius
    np.savez_compressed(F, ids=np.array(ids, np.int32), blocks=np.array(nb, np.uint8), org=np.array(org, np.int16), h=np.array(h, np.uint16), rings=np.array(nr, np.uint8), n=np.array(n, np.uint8), x=P[:, 0].astype(np.int16), z=P[:, 1].astype(np.int16), tanks=np.round(T * 100).astype(np.int32))
    print(len(ids), 'buildings', len(h), 'blocks', len(T), 'tanks', os.path.getsize(F), 'bytes')
def back():
    D = np.load(F); out = {}; b = r = p = 0; X, Z = D['x'].astype(int), D['z'].astype(int); H, NR, N = (D[k].astype(int) for k in ('h', 'rings', 'n'))
    for i, k, o in zip(D['ids'].tolist(), D['blocks'].tolist(), D['org'].tolist()):
        m = int(N[r:r + int(NR[b:b + k].sum())].sum()); x = (np.cumsum(X[p:p + m]) + o[0] * 16) / 64; z = (np.cumsum(Z[p:p + m]) + o[1] * 16) / 64; p += m; at = 0; B = []
        for _ in range(k):
            R = []
            for _ in range(NR[b]): e = int(N[r]); R.append(np.stack([x[at:at + e], z[at:at + e]], 1).round(3).tolist()); at += e; r += 1
            B.append([H[b] / 20, R[0], R[1:]]); b += 1
        out[str(i)] = B
    return out, D['tanks'] / 100
if __name__ == '__main__':
    if sys.argv[2:] == ['back']:
        out, T = back(); pickle.dump(out, open(sys.argv[1], 'wb')); np.save(os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])), 'tanks.npy'), T); print(len(out), 'buildings', len(T), 'tanks')
    else: pack(sys.argv[1])
