"""The file of a room (assets/rooms/<id>.bin), read and written for every tool here:  h, A = packs.read(path) · packs.write(path, h, A)      (A: name -> bytes, in the order they lie in the file)
  gzip( u32 length + JSON head + the arrays head.a names as [name, where, bytes, how], each on a multiple of 4 ).
Gzip finds little in rows of corners as the card wants them. So an array lies in the file turned round, which is as long and loses nothing, and js/rooms.js (undo) turns it back. `how` has a letter for every number in
a row (left out: it lies as it is). The first of every row come first, then the second of every row ...; b: a byte as it is, d: a byte less the row before's, s and i: 2 and 4 bytes less the row before's, with the
sign in the lowest bit, and first the low byte of all rows, then the next. Alone it packs again what is there:   python3 tools/rooms/packs.py [id ...]"""
import glob, gzip, json, os, sys
import numpy as np
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'rooms'); SIZE = dict(b=1, d=1, s=2, i=4)
HOW = dict(env='dddd', V='ssssbbbbssbbbbbbbbbbbb', **{k: 'ssssbbbbssssbbbb' for k in 'SOPKD'}, **{k + e: 'i' for k in 'SOPKDV' for e in 'il'})   # (aP four, aN, aUV two, aLm two, aT · V has aA and aB for aLm)
def turn(b, how):
    n = sum(SIZE[c] for c in how); w = np.frombuffer(b, np.uint8).reshape(-1, n); o = 0; out = []
    for c in how:
        z = SIZE[c]; f = w[:, o:o + z]; o += z
        if z > 1: v = np.ascontiguousarray(f).view(f'<i{z}')[:, 0]; d = v.copy(); d[1:] -= v[:-1]; f = ((d << 1) ^ (d >> (8 * z - 1))).view(np.uint8).reshape(-1, z)
        elif c == 'd': d = f.copy(); d[1:] -= f[:-1]; f = d
        out.append(f.T.tobytes())
    return b''.join(out)
def back(b, how):
    n = sum(SIZE[c] for c in how); p = np.frombuffer(b, np.uint8).reshape(n, -1); w = np.empty((p.shape[1], n), np.uint8); o = 0
    for c in how:
        z = SIZE[c]; f = np.ascontiguousarray(p[o:o + z].T)
        if z > 1: v = f.view(f'<u{z}')[:, 0]; f = np.cumsum((v >> 1) ^ (0 - (v & 1)), dtype=f'<u{z}').view(np.uint8).reshape(-1, z)
        elif c == 'd': f = np.cumsum(f, 0, dtype=np.uint8)
        w[:, o:o + z] = f; o += z
    return w.tobytes()
def read(path):
    raw = gzip.open(path).read(); n = int.from_bytes(raw[:4], 'little'); h = json.loads(raw[4:4 + n]); n += 4; A = {}
    for k, o, l, *how in h['a']: d = raw[n + o:n + o + l]; A[k] = back(d, how[0]) if how else d
    return h, A
def write(path, h, A):
    h['a'] = []; body = b''
    for k, d in A.items(): how = HOW.get(k) if len(d) else None; h['a'].append([k, len(body), len(d)] + ([how] if how else [])); body += (turn(d, how) if how else bytes(d)) + b'\0' * (-len(d) % 4)
    j = json.dumps(h, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); z = gzip.compress(len(j).to_bytes(4, 'little') + j + body, 9, mtime=0); open(path, 'wb').write(z); return len(z)
if __name__ == '__main__':
    for p in sorted(glob.glob(OUT + '/*.bin')):
        if sys.argv[1:] and os.path.basename(p)[:-4] not in sys.argv[1:]: continue
        h, A = read(p); was = os.path.getsize(p); now = write(p, h, A); h2, A2 = read(p); assert h2 == h and A2 == A and list(A2) == list(A), p; print(f"  {h['id']}: {was // 1024} -> {now // 1024} KB", flush=True)
