"""Takes the scanned things back out of the finished rooms, so that a room can be baked again without fetching them: python3 unprop.py [diner bank ...]
Every room's script is run with things of no shape, which says what stands where and in which order; the pack holds their corners in the same order,
in runs that no triangle crosses. A run goes to the call it stands nearest to, the order kept; what comes out is turned and scaled back and written to
WORK/props/<name>.npz as props.py would have (positions to 2 mm; the colour C, only used for bounced light, from the sheet's picture).
A thing used more than once must come out the same every time: the best one is kept and the others are held against it."""
import sys, gzip, json, importlib, types, os, math
from kit import *
from PIL import Image
OUT = os.path.join(HERE, '../../assets/rooms'); SHIPPED = os.environ.get('PACKS', OUT)
V = np.dtype([('p', '<i2', 3), ('l', 'u1'), ('g', 'u1'), ('n', 'i1', 4), ('uv', '<u2', 2), ('t', 'u1', 4), ('a', 'u1', 4), ('b', 'u1', 4)])
KNOWN = {}                                             # name -> [(quality, dict)]
def pack(id):
    raw = gzip.decompress(open(f'{SHIPPED}/{id}.bin', 'rb').read()); n = int.from_bytes(raw[:4], 'little'); head = json.loads(raw[4:4 + n]); A = {k: raw[4 + n + a:4 + n + a + b] for k, a, b in head['a']}
    return head, np.frombuffer(A['V'], V), np.frombuffer(A['Vi'], np.uint32).reshape(-1, 3).astype(int)
def calls(id):
    """what the script stands where: name, the turn, the place, scale, and the part it belongs to"""
    C = []
    def lib(R, name):
        k = KNOWN.get(name)
        if k: return dict(k[0][1], page=k[0][1]['page'])
        P = np.array([[-.2, 0, -.2], [.2, 0, .2], [0, .6, 0]]); return dict(P=P, N=np.tile([0., 1, 0], (3, 1)), U=np.zeros((3, 2)), I=np.array([[0, 1, 2]]), C=np.ones((3, 3)) * .5, L=np.zeros(3, int), page='home')
    def prop(R, name, x, y, z, yaw=0, s=1, solid=None, cover=False, tilt=0, roll=0, tint=(1, 1, 1), glow=0, see=False, foot=True, sy=None):
        ct, st, cr, sr = math.cos(tilt), math.sin(tilt), math.cos(roll), math.sin(roll); q = rot(yaw) @ np.array([[1, 0, 0], [0, ct, -st], [0, st, ct]]) @ np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
        m = R.M[-1]; C.append(dict(name=name, Q=m[:3, :3] @ q, at=R._p((x, y, z)), s=np.array([s, sy or s, s], float), foot=foot, flat=abs(tilt) + abs(roll) < 1e-6, part=R.cur))
    was = Room.lib, Room.prop; Room.lib, Room.prop = lib, prop
    try: R = importlib.import_module(f'rooms.{id}').make()
    finally: Room.lib, Room.prop = was
    return R, [C[i] for i in sorted(range(len(C)), key=lambda i: C[i]['part'])]
def out(id):
    head, v, I = pack(id)
    if not len(v): return print(f'{id}: nothing')
    R, C = calls(id); R_ = head['parts']; n = len(v)
    lo, hi = I.min(1), I.max(1); d = np.zeros(n + 1, int); np.add.at(d, lo + 1, 1); np.add.at(d, hi + 1, -1); cut = np.flatnonzero(np.cumsum(d)[:n] == 0); cut = np.append(cut, n)   # a cut at k: no triangle has corners on both sides
    # the part each corner belongs to, from the ranges of the index
    part = np.zeros(n, int)
    for i, p in enumerate(R_):
        if 'V' in p: a, b = p['V']; part[I.reshape(-1)[a:a + b]] = i
    piv = np.array([p.get('at', (0, 0, 0)) for p in R_], float); rs = np.array([rot(p.get('yaw', 0)) for p in R_]); P = np.einsum('nij,nj->ni', rs[part], v['p'] / 512.) + piv[part]; N = np.einsum('nij,nj->ni', rs[part], v['n'][:, :3] / 127.)
    m = len(cut) - 1; K = len(C); mid = np.array([P[cut[j]:cut[j + 1]].mean(0) for j in range(m)]); w = np.diff(cut); pp = part[cut[:-1]]
    cost = np.stack([(np.hypot(mid[:, 0] - c['at'][0], mid[:, 2] - c['at'][2]) + .3 * np.abs(mid[:, 1] - c['at'][1])) * w + 1e9 * (pp != c['part']) for c in C]); S = np.concatenate([np.zeros((K, 1)), np.cumsum(cost, 1)], 1)
    cnt = [len(KNOWN[c['name']][0][1]['P']) if c['name'] in KNOWN else 0 for c in C]; best = np.full((K + 1, m + 1), np.inf); best[0, 0] = 0; frm = np.zeros((K + 1, m + 1), int); where = {int(c): j for j, c in enumerate(cut)}
    for i in range(K):
        if cnt[i]:                                     # one we have already: its length is known
            for j in np.flatnonzero(np.isfinite(best[i])):
                e = where.get(int(cut[j]) + cnt[i])
                if e is not None and best[i, j] + S[i, e] - S[i, j] < best[i + 1, e]: best[i + 1, e] = best[i, j] + S[i, e] - S[i, j]; frm[i + 1, e] = j
        else:
            a = best[i] - S[i]; run, at = np.inf, 0
            for e in range(1, m + 1):
                if a[e - 1] < run: run, at = a[e - 1], e - 1
                if run + S[i, e] < best[i + 1, e]: best[i + 1, e] = run + S[i, e]; frm[i + 1, e] = at
    if not np.isfinite(best[K, m]): return print(f'{id}: FAIL the runs do not add up ({m} runs, {K} things)')
    e, ends = m, []
    for i in range(K, 0, -1): j = frm[i, e]; ends.append((j, e)); e = j
    for c, (j, e) in zip(C, ends[::-1]):
        a, b = cut[j], cut[e]; t = I[(I[:, 0] >= a) & (I[:, 0] < b)] - a; q = P[a:b] - c['at']; up = float(P[a:b, 1].min() - c['at'][1]) if c['foot'] else 0.
        r = (q @ c['Q']) / c['s']; nn = N[a:b] @ c['Q']; sh = [head['sheets'][k] for k in v['l'][a:b]]; pg = sh[0].rstrip('0123456789'); L = np.array([int(k[len(pg):]) for k in sh]) if all(k.startswith(pg) for k in sh) else None
        ok = abs(up) < .008 and L is not None; big = np.ptp(r, axis=0)
        print(f"{'ok  ' if ok else 'FAIL'} {id} {c['name']}: {b - a} corners, {len(t)} triangles, {big[0]:.2f} x {big[1]:.2f} x {big[2]:.2f} m, foot {up * 1000:+.0f} mm")
        if ok: KNOWN.setdefault(c['name'], []).append(((not c['foot'], c['flat'], float(c['s'][0])), dict(P=r, N=nn / np.linalg.norm(nn, axis=1).clip(1e-6)[:, None], U=v['uv'][a:b] / 65535., I=t, L=L, page=pg), id))
        if ok: KNOWN[c['name']].sort(key=lambda k: k[0], reverse=True)
def write():
    os.makedirs(f'{WORK}/props', exist_ok=True); pics = {}
    for name, L in sorted(KNOWN.items()):
        g = L[0][1]; far = 0
        for _, o, id in L[1:]:
            if len(o['P']) != len(g['P']): print(f'FAIL {name}: {len(o["P"])} corners in {id}, {len(g["P"])} in {L[0][2]}'); continue
            d = (o['P'] - o['P'].mean(0)) - (g['P'] - g['P'].mean(0)); far = max(far, float(np.abs(d).max()))
        if far > .012: print(f'FAIL {name}: {far * 1000:.0f} mm apart between ' + ' '.join(k[2] for k in L))
        C = np.zeros((len(g['P']), 3))
        for s in np.unique(g['L']):
            k = f"{g['page']}{s}"
            if k not in pics: pics[k] = np.asarray(Image.open(f'{OUT}/tex/p_{k}.512.webp').convert('RGB').resize((128, 128), Image.BOX)) / 255.
            a = pics[k]; i = g['L'] == s; C[i] = a[(g['U'][i, 1] * 127.99).astype(int).clip(0, 127), (g['U'][i, 0] * 127.99).astype(int).clip(0, 127)] ** 2.2
        np.savez(f'{WORK}/props/{name}.npz', P=g['P'], N=g['N'], U=g['U'], I=g['I'], C=C, L=g['L'], page=g['page'])
    print(f'{len(KNOWN)} things written')
if __name__ == '__main__':
    ids = sys.argv[1:] or sorted(f[:-4] for f in os.listdir(SHIPPED) if f.endswith('.bin'))
    for id in ids:
        try: out(id)
        except Exception as e: print(f'FAIL {id}: {type(e).__name__} {e}')
    write()
