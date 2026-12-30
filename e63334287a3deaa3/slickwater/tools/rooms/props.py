"""Scanned things for the rooms: fetches Poly Haven models (CC0) and turns them into what bake.py needs.

  python props.py WORK                  everything in PAGES (skips what is already there)
  python props.py WORK garage           one page again

Each model is thinned to `tris` triangles and its pictures are laid into sheets of 2048 x 2048 shared by a theme, so a whole room draws
in one call. Writes WORK/props/<model>.npz (P, N, U in page coordinates, I, base colour) and assets/rooms/tex/p_<page><sheet>.{2048,1024,512}.webp
(colour, alpha: cut-outs) and .nr.webp (red, green: normal; blue: roughness; alpha: 64 + metal * 191).
Needs: pip install bpy numpy pillow (Python 3.13).
"""
import sys, os, json, re, urllib.request, concurrent.futures as cf
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../assets/rooms/tex')
WORK = sys.argv[1] if len(sys.argv) > 1 else '/tmp/rooms'
# page: [(model, triangles, size of its picture: 1024 512 256)]
PAGES = json.load(open(os.path.join(HERE, 'props.json')))

def get(url, to):
    if os.path.exists(to) and os.path.getsize(to): return to
    os.makedirs(os.path.dirname(to), exist_ok=True)
    for k in range(4):
        try:
            r = urllib.request.Request(url, headers={'User-Agent': 'asset-fetch/1.0'}); d = urllib.request.urlopen(r, timeout=60).read(); open(to + '.part', 'wb').write(d); os.replace(to + '.part', to); return to
        except Exception as e: err = e
    raise err

def fetch(name):
    d = f'{WORK}/src/{name}'; j = json.load(open(get(f'https://api.polyhaven.com/files/{name}', f'{d}/files.json'))); g = j['gltf']['1k']['gltf']
    get(g['url'], f'{d}/{name}.gltf')
    for k, v in g['include'].items(): get(v['url'], f'{d}/{k}')
    return name

def convert(name, tris):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{WORK}/src/{name}/{name}.gltf')
    ob = [o for o in bpy.data.objects if o.type == 'MESH']; total = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in ob); k = min(1, tris / total)
    P, N, U, I, M, n0 = [], [], [], [], [], 0; mats = []
    for o in ob:
        if k < 0.98 and len(o.data.polygons) > 40:
            m = o.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-5; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = k; m.use_collapse_triangulate = True
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; e.calc_loop_triangles(); w = np.array(o.matrix_world)
        nl = len(e.loops); vi = np.empty(nl, int); e.loops.foreach_get('vertex_index', vi); co = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]
        no = np.empty(nl * 3); e.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3); uv = np.zeros(nl * 2)
        if e.uv_layers.active: e.uv_layers.active.data.foreach_get('uv', uv)
        uv = uv.reshape(-1, 2); T = np.empty(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('loops', T); mi = np.empty(len(e.loop_triangles), int); e.loop_triangles.foreach_get('material_index', mi)
        co = co @ w[:3, :3].T + w[:3, 3]; no = no @ np.linalg.inv(w[:3, :3]); no /= np.maximum(np.linalg.norm(no, axis=1, keepdims=True), 1e-9)
        for s in range(max(1, len(o.material_slots))):
            nm = o.material_slots[s].material.name if o.material_slots else '-'
            if nm not in mats: mats.append(nm)
        lut = [mats.index(s.material.name) for s in o.material_slots] or [mats.index('-')]
        P.append(co); N.append(no); U.append(uv); I.append(T.reshape(-1, 3) + n0); M.append(np.array(lut)[np.minimum(mi, len(lut) - 1)]); n0 += nl
    P, N, U, I, M = map(np.concatenate, (P, N, U, I, M)); sw = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); P, N = sw(P), sw(N)   # (Blender's z up to ours)
    if np.linalg.det(np.eye(3)) and len(I): pass
    tex = {}   # which pictures each material uses, from the glTF
    g = json.load(open(f'{WORK}/src/{name}/{name}.gltf')); im = lambda t: g['images'][g['textures'][t['index']].get('source', 0)]['uri'] if t else None
    for m in g.get('materials', []):
        p = m.get('pbrMetallicRoughness', {}); tex[m['name']] = [im(p.get('baseColorTexture')), im(m.get('normalTexture')), im(p.get('metallicRoughnessTexture')), m.get('alphaMode', 'OPAQUE'), p.get('baseColorFactor', [1, 1, 1, 1])]
    return P, N, U, I, M, [tex.get(m, tex[list(tex)[0]] if tex else None) for m in mats], total

def one(a): name, tris = a; r = convert(name, tris); return name, r

def page(pg, L):
    with cf.ThreadPoolExecutor(12) as ex: list(ex.map(fetch, [m[0] for m in L]))
    import multiprocessing as mp
    with mp.get_context('spawn').Pool(3, maxtasksperchild=4) as pool: got = dict(pool.map(one, [(m[0], m[1]) for m in L], chunksize=1))
    S = 2048; col, nr = [], []; free = {1024: [], 512: [], 256: [], 128: []}
    def take(s):   # (a page is as many sheets as it needs)
        if s > 1024: l = len(col); col.append(Image.new('RGBA', (S, S), (90, 90, 90, 255))); nr.append(Image.new('RGBA', (S, S), (128, 128, 180, 64))); return (0, 0, l)
        if not free[s]: x, y, l = take(s * 2); free[s] = [(x, y, l), (x + s, y, l), (x, y + s, l), (x + s, y + s, l)]
        return free[s].pop(0)
    jobs = []
    for name, tris, size in L:
        P, N, U, I, M, tex, total = got[name]; big = np.bincount(M, minlength=len(tex)); seen = {}
        for mi, t in enumerate(tex):
            key = json.dumps(t); jobs.append((-(size if big[mi] > 0.12 * len(I) or len(tex) == 1 else max(128, size // 2)), name, mi, t, key))
    jobs.sort(key=lambda j: j[0]); rect = {}
    for s, name, mi, t, key in jobs:
        s = -s; k = (name, key)
        if k not in rect:
            x, y, l = take(s); rect[k] = (x, y, s, l); d = f'{WORK}/src/{name}/'; op = lambda f, c: Image.open(d + f).convert(c).resize((s, s), Image.LANCZOS)
            c = op(t[0], 'RGBA') if t and t[0] else Image.new('RGBA', (s, s), tuple(int(255 * max(0, v) ** (1 / 2.2)) for v in (t[4] if t else [.5, .5, .5])[:3]) + (255,))
            if not t or t[3] == 'OPAQUE': c.putalpha(255)
            n = op(t[1], 'RGB') if t and t[1] else Image.new('RGB', (s, s), (128, 128, 255)); a = op(t[2], 'RGB') if t and t[2] else Image.new('RGB', (s, s), (255, 140, 0))
            r, g, _ = n.split(); ao, ro, me = a.split(); ca = np.asarray(c).astype(float); f = np.asarray(ao).astype(float)[..., None] / 255; ca[..., :3] *= 0.35 + 0.65 * f; c = Image.fromarray(ca.clip(0, 255).astype(np.uint8), 'RGBA')
            col[l].paste(c, (x, y)); nr[l].paste(Image.merge('RGBA', (r, g, ro, me.point(lambda v: 64 + round(v / 85) * 63))), (x, y))
        rect[(name, mi)] = rect[k]
    big = np.stack([np.asarray(c.convert('RGB')).astype(np.float32) / 255 for c in col])
    os.makedirs(f'{WORK}/props', exist_ok=True)
    for name, tris, size in L:
        P, N, U, I, M, tex, total = got[name]; ntri = I.shape[0]; k = I.reshape(-1); mt = np.repeat(M, 3); P, N, U = P[k], N[k], U[k].copy(); u = U.reshape(-1, 3, 2); u -= np.floor(u.min(1, keepdims=True) + 1e-4)
        over = (u.max((1, 2)) > 1.02).mean(); U = u.reshape(-1, 2).clip(0.004, 0.996); R = np.array([rect[(name, m)] for m in range(len(tex))], float)[mt]; V = np.stack([(R[:, 0] + U[:, 0] * R[:, 2]) / S, (R[:, 1] + (1 - U[:, 1]) * R[:, 2]) / S], 1)
        key = np.round(np.concatenate([P * 4000, N * 60, V * 8192, R[:, 3:]], 1)).astype(int); _, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); px = (V[ix] * S).astype(int).clip(0, S - 1); sh = R[ix, 3].astype(int); base = big[sh, px[:, 1], px[:, 0]] ** 2.2
        np.savez(f'{WORK}/props/{name}.npz', P=P[ix], N=N[ix], U=V[ix], I=inv.reshape(-1, 3), C=base, L=sh, page=pg)
        lo, hi = P.min(0), P.max(0); print(f'{pg:8} {name:32} {total:6} -> {ntri:5} tris {len(ix):5} v  size {np.round(hi - lo, 2)} from {np.round(lo, 2)}' + (f'  UV OVER {over:.2f}' if over > .01 else ''), flush=True)
    os.makedirs(OUT, exist_ok=True)
    print(pg, len(col), 'sheets')
    for l in range(len(col)):
        for s in (2048, 1024, 512):
            col[l].resize((s, s), Image.LANCZOS).save(f'{OUT}/p_{pg}{l}.{s}.webp', quality=80, method=5, exact=True)
            if s == 1024: nr[l].resize((s, s), Image.LANCZOS).save(f'{OUT}/p_{pg}{l}.{s}.nr.webp', quality=80, method=5, exact=True, alpha_quality=20)   # the game asks for the relief at 1024 and at no other size (Pool in js/rooms.js)
if __name__ == '__main__':
    for pg, L in PAGES.items():
        if len(sys.argv) > 2 and pg not in sys.argv[2:]: continue
        if len(sys.argv) <= 2 and all(os.path.exists(f'{WORK}/props/{m[0]}.npz') for m in L): continue
        page(pg, L)
