"""Shared by the four builders: the raw file pack.mjs reads, and the folder of the world kit (geo.py, bits.py)."""
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../world', HERE + '/../people']
class Raw:
    def __init__(s, name, **k): s.name = name; s.man = dict(name=name, meshes=[], joints=[], extra={}, **k); s.blob = b''
    def mesh(s, name, pos, nrm, uv, col, idx, mat=None, jnt=None, wgt=None, **k):
        r = dict(name=name, n=len(pos), at={}, **k)
        for a, v, t in (('pos', pos, 'f4'), ('nrm', nrm, 'f4'), ('uv', uv, 'f4'), ('col', col, 'f4'), ('mat', mat, 'f4'), ('jnt', jnt, 'f4'), ('wgt', wgt, 'f4'), ('idx', idx, 'u4')):
            if v is None: continue
            v = np.asarray(v).astype(t); r['at'][a] = [len(s.blob), int(v.size)]; s.blob += v.tobytes()
        s.man['meshes'].append(r)
    def world(s, name, M, ao, jnt=None, wgt=None, **k):
        """a mesh of geo.py's kind (surface, tint, wet, glow on every corner)"""
        s.mesh(name, M.v, M.n, M.uv, np.column_stack([np.clip(M.c, 0, 1), np.clip(ao, 0, 1)]), M.t, np.column_stack([M.l, np.clip(M.w, 0, 1) * 255, np.clip(M.g, 0, 1) * 255, np.zeros(len(M.v))]), jnt, wgt, tiles=32, **k)
    def write(s, d): os.makedirs(d, exist_ok=True); open(f'{d}/{s.name}.raw.bin', 'wb').write(s.blob); json.dump(s.man, open(f'{d}/{s.name}.raw.json', 'w'), default=float); print(s.name, [(m['name'], m['at']['idx'][1] // 3) for m in s.man['meshes']])
