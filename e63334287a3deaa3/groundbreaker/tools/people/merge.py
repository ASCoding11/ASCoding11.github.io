"""One figure's head and hair on another's body:  python merge.py <raw folder> <body kind> <head kind> <out kind>
The two were bound to the same 67 joints, so only the head's place has to be moved. The skin of the body's own neck and open collar is kept
where the new head does not cover it, dyed to an undershirt."""
import json, os, sys
import numpy as np
from PIL import Image
RAW, BK, HK, OUT = sys.argv[1:5]
def load(k):
    r = json.load(open(f'{RAW}/{k}/raw.json')); b = open(f'{RAW}/{k}/raw.bin', 'rb').read(); ms = []
    for m in r['meshes']:
        n = m['n']; a = m['at']; f = lambda q, w, t='f4': np.frombuffer(b, t, n * w, a[q]).reshape(-1, w).copy()
        ms.append((m['name'], dict(pos=f('pos', 3), nrm=f('nrm', 3), uv=f('uv', 2), mat=f('mat', 4), jnt=f('jnt', 4, 'u4'), wgt=f('wgt', 4)), np.frombuffer(b, 'u4', m['tris'] * 3, a['idx']).reshape(-1, 3).astype(int)))
    return r, ms
rb, mb = load(BK); rh, mh = load(HK); ib, ih = (Image.open(f'{RAW}/{k}/color.webp').convert('RGBA') for k in (BK, HK)); nb, nh = (Image.open(f'{RAW}/{k}/normal.webp').convert('RGB') for k in (BK, HK))
P = lambda r, n: np.array(r['P'][[j['name'] for j in r['joints']].index(n)]); move = P(rb, 'Head') - P(rh, 'Head')
bs, hs = rb.get('split'), rh.get('split'); hx = hs[0]                                 # where the body tile ends, as a fraction of each atlas
hw = ih.size[0] - int(hx * ih.size[0]); hh = ih.size[1]; W, H = ib.size[0] + hw, max(ib.size[1], hh)
im = Image.new('RGBA', (W, H)); im.paste(ib, (0, 0)); im.paste(ih.crop((ih.size[0] - hw, 0, ih.size[0], hh)), (ib.size[0], 0)); nm = Image.new('RGB', (W // 2, H // 2), (128, 128, 255)); nm.paste(nb, (0, 0)); nm.paste(nh.crop((nh.size[0] - hw // 2, 0, nh.size[0], hh // 2)), (ib.size[0] // 2, 0))
parts = {'Body': [], 'Hair': []}
for name, A, t in mb:
    if name != 'Body': continue
    onhead = (A['uv'][t][:, :, 0] > bs[0]).all(1); keep = ~onhead | (A['pos'][t][:, :, 1] < P(rb, 'neck_01')[1] + .015).all(1); t = t[keep]
    A['uv'] = A['uv'] * [ib.size[0] / W, ib.size[1] / H]; col = np.unique(t[(A['pos'][t][:, :, 1] > 0).all(1) & onhead[keep]]); A['uv'][col] = [(W - 2.5) / W, (H - 2.5) / H]; A['mat'][col] = [0, .1, 0, 0]; parts['Body'].append((A, t))
d = np.array(im); d[-6:, -6:] = [64, 44, 80, 255]; im = Image.fromarray(d)
for name, A, t in mh:
    if name == 'Body': t = t[(A['uv'][t][:, :, 0] > hx).all(1)]
    A['pos'] += move; A['uv'] = np.column_stack([(ib.size[0] + (A['uv'][:, 0] - hx) * ih.size[0]) / W, A['uv'][:, 1] * hh / H]); parts[name].append((A, t))
out = f'{RAW}/{OUT}'; os.makedirs(out, exist_ok=True); r = dict(rb); r['kind'] = OUT; r['eyes'] = rh['eyes']; r['meshes'] = []; blob = b''
for name, ps in parts.items():
    if not ps: continue
    off = 0; idx = []; q = []
    for A, t in ps: use = np.unique(t); m = np.full(len(A['pos']), -1); m[use] = np.arange(len(use)) + off; idx.append(m[t]); q.append({k: v[use] for k, v in A.items()}); off += len(use)
    at = {}
    for k, ty in (('pos', 'f4'), ('nrm', 'f4'), ('uv', 'f4'), ('mat', 'f4'), ('jnt', 'u4'), ('wgt', 'f4')): at[k] = len(blob); blob += np.concatenate([p[k] for p in q]).astype(ty).tobytes()
    at['idx'] = len(blob); I = np.concatenate(idx); blob += I.astype('u4').tobytes(); r['meshes'].append({'name': name, 'n': off, 'tris': len(I), 'at': at})
open(out + '/raw.bin', 'wb').write(blob); json.dump(r, open(out + '/raw.json', 'w')); im.save(out + '/color.webp', quality=86, method=6, exact=True); nm.save(out + '/normal.webp', quality=80); print(OUT, W, H, [(m['name'], m['n'], m['tris']) for m in r['meshes']], 'moved', move.round(3))
