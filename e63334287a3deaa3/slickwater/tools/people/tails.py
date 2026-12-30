"""Seats ponytails and buns on the head, straight in the packed people (assets/people/*.glb).

groom.py stood the knot 12 mm outside the scalp, but the hair around it is drawn as short fur that ends well inside
that, so every ponytail and bun hung in the air behind the head with daylight in front of it. This moves what hangs
from the knot (HairT, and HairT1 for far away) in until it is rooted in the hair one sees, and keeps the rest of a
ponytail clear of the head, the neck and the collar. It measures the gap in the finished file, so it goes
last, after cheeks.py, on every body built anew; it marks the file and skips it the next time.

    python tails.py medicf nyf18        in place
    python tails.py --all               everybody who has a ponytail or a bun
    OUT=/tmp/x python tails.py medicf   somewhere else
Needs numpy and meshoptimizer (pip).
"""
import glob
import os
import sys

import meshoptimizer as mo
import numpy as np

from cheeks import PEOPLE, glb, pack, sm

FUR = .005     # the fur one sees ends about this far inside the outermost hair of the mesh
ROOT = .005    # how deep a ponytail's root sits in it
CLEAR = .004   # how near a ponytail may hang to the head, the neck and the collar
BUNIN = .62    # a bun's middle stands this much of its radius out of the hair

mo.encode_vertex_version(0)     # (EXT_meshopt_compression knows only the first form)


def read(j, data, acc):
    """An accessor of three plain numbers, and the view it lies in."""
    a = j['accessors'][acc]; v = j['bufferViews'][a['bufferView']]; e = v['extensions']['EXT_meshopt_compression']
    assert a['componentType'] == 5126 and a['type'] == 'VEC3' and e['byteStride'] == 12 and not a.get('byteOffset')
    o = e.get('byteOffset', 0); r = mo.decode_vertex_buffer(e['count'], 12, data[o:o + e['byteLength']]).view(np.uint32).reshape(-1, 3)
    if e.get('filter') == 'EXPONENTIAL':
        x = r.view(np.int32); return (np.exp2((x >> 24).astype(float)) * ((x << 8) >> 8)), a, v
    assert e.get('filter', 'NONE') == 'NONE'
    return r.view(np.float32).astype(float), a, v


def back(at, pts):
    """How far back (toward -z) the head, neck and collar reach at the heights `at`."""
    mid = pts[(np.abs(pts[:, 0]) < .022) & (pts[:, 2] < .02)]
    r = np.array([max([-p[2] for p in mid[np.abs(mid[:, 1] - y) < .012]] or [-9.]) for y in at])
    return np.maximum(r, np.maximum(np.roll(r, 1), np.roll(r, -1)))


def move(T, hair, body, bun):
    """The way each height of what hangs from the knot goes: (heights from the top down, metres toward the head)."""
    if bun:
        c = (T.min(0) + T.max(0)) / 2; R = (T.max(0) - T.min(0))[:2].mean() / 2; d = np.sort(np.linalg.norm(hair - c, axis=1))[:12].mean()
        return None, d + FUR - R * BUNIN
    root = T.reshape(-1, 18, 3)[:, :2].reshape(-1, 3).mean(0); d = np.sort(np.linalg.norm(hair - root, axis=1))[:4].mean()
    ys = np.arange(T[:, 1].max() + .01, T[:, 1].min() - .02, -.01); wall = np.maximum(back(ys, hair) - FUR, back(ys, body))
    inner = np.array([np.percentile(-T[np.abs(T[:, 1] - y) < .012][:, 2], 12) if (np.abs(T[:, 1] - y) < .012).sum() > 8 else np.nan for y in ys])
    ok = ~np.isnan(inner); inner = np.interp(np.arange(len(ys)), np.flatnonzero(ok), inner[ok])
    m0 = d + FUR + ROOT; t = root[1] - ys; want = m0 + .012 * sm(.01, .06, t)      # (the bow it stands out in is a little shallower too)
    m = np.where(t < .012, m0, np.minimum(want, inner - wall - CLEAR))
    m = np.maximum(m, -.02); p = np.pad(m, 2, 'edge'); m = sum(p[i:len(p) - 4 + i] * w for i, w in enumerate((.1, .2, .4, .2, .1)))
    return ys, m


def one(name, out):
    path = os.path.join(PEOPLE, name + '.glb'); j, data = glb(path); ex = j['asset'].setdefault('extras', {})
    mesh = {m['name']: m['primitives'][0]['attributes']['POSITION'] for m in j['meshes']}
    if 'HairT' not in mesh: return
    if ex.get('tails'): return print(name, 'already seated')
    T = read(j, data, mesh['HairT'])[0]; hair = read(j, data, mesh['Hair'])[0]
    body = read(j, data, mesh['Body'])[0]
    if -T[:, 2].min() - .02 < -hair[:, 2].min() or np.ptp(T[:, 0]) > .12: return print(name, 'hangs loose, nothing to seat')
    bun = np.ptp(T[:, 1]) < .10; ys, m = move(T, hair, body, bun)
    parts = []
    for v in j['bufferViews']:
        e = v.get('extensions', {}).get('EXT_meshopt_compression'); t = e if e else v
        if t['buffer'] == 0: o = t.get('byteOffset', 0); parts.append([t, data[o:o + t['byteLength']]])
    for k in ('HairT', 'HairT1'):
        p, a, v = read(j, data, mesh[k]); p = p.copy()
        p[:, 2] += m if bun else np.interp(-p[:, 1], -ys, m)
        p = (np.round(p * 16384) / 16384).astype(np.float32); e = v['extensions']['EXT_meshopt_compression']; e.pop('filter', None)
        next(q for q in parts if q[0] is e)[1] = mo.encode_vertex_buffer(p, len(p), 12)
        a['min'] = [float(x) for x in p.min(0)]; a['max'] = [float(x) for x in p.max(0)]
    ex['tails'] = 1
    pack(os.path.join(out, name + '.glb'), j, sorted(parts, key=lambda p: p[0].get('byteOffset', 0)))
    print(name, 'bun' if bun else 'ponytail', 'in by', '%.1f cm' % (100 * m) if bun else ' '.join('%.1f' % (100 * x) for x in m) + ' cm from the top down')


if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if a != '--all'] or sorted(os.path.basename(f)[:-4] for f in glob.glob(PEOPLE + '/*.glb'))
    for a in names: one(a, os.environ.get('OUT', PEOPLE))
