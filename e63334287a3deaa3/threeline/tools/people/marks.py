"""Paints the small marks out of finished people:  python3 marks.py <file.glb>...
The workwear of the library carries a little red maker's tag, and its doctor's card a red cross and a hospital's name.
Nobody here may carry a badge or a brand, so the tags become cloth and the card becomes a plain blue stripe. all.sh runs
this on everyone it makes; a person with nothing to paint out is left as it is, and so is one already painted."""
import io, json, os, struct, sys
import numpy as np
from PIL import Image

TAG = (861, 129, 879, 152)                                   # the tag at the hip, on everything made from Construction_Male
MARKS = {'benny': [('cloth', TAG), ('cloth', (658, 579, 670, 600))], 'brute': [('cloth', TAG), ('cloth', (658, 579, 670, 600))],
         'clipper2': [('cloth', TAG), ('cloth', (577, 718, 590, 742))], 'mum': [('card', (582, 14, 615, 44))]}


def red(a): return (a[..., 0] > 95) & (a[..., 0] > a[..., 1] * 1.9) & (a[..., 0] > a[..., 2] * 1.9)


def paint(a, how, b):
    x0, y0, x1, y1 = b; p = a[y0:y1, x0:x1, :3].astype(np.float32)
    if not red(p).any(): return False
    if how == 'card':
        p[:] = (222, 226, 230); p[3:9, 2:-2] = (64, 120, 168); p[14:16, 2:-2] = p[20:22, 2:-2] = (150, 158, 166)
    else:                                                    # from the cloth to its left to the cloth to its right
        l = a[y0:y1, x0 - 2:x0, :3].astype(np.float32).mean(1); r = a[y0:y1, x1:x1 + 2, :3].astype(np.float32).mean(1); t = np.linspace(0, 1, x1 - x0)[None, :, None]
        p[:] = l[:, None] * (1 - t) + r[:, None] * t
    a[y0:y1, x0:x1, :3] = np.clip(p, 0, 255).astype(np.uint8); return True


def main(path):
    name = os.path.splitext(os.path.basename(path))[0]
    if name not in MARKS: return
    g = open(path, 'rb').read(); n = struct.unpack('<I', g[12:16])[0]; j = json.loads(g[20:20 + n]); body = g[28 + n:]
    at = j['images'][0]['bufferView']
    places = [v.get('extensions', {}).get('EXT_meshopt_compression', v) for v in j['bufferViews']]
    data = [body[p.get('byteOffset', 0):p.get('byteOffset', 0) + p['byteLength']] if p['buffer'] == 0 else None for p in places]
    a = np.array(Image.open(io.BytesIO(data[at]))); done = [paint(a, how, b) for how, b in MARKS[name]]
    if not any(done): print(name, 'nothing to paint out'); return
    o = io.BytesIO(); Image.fromarray(a).save(o, 'WEBP', quality=86, method=6); data[at] = o.getvalue(); out = b''
    for p, d in zip(places, data):
        if d is None: continue
        out += b'\0' * (-len(out) % 4); p['byteOffset'] = len(out); p['byteLength'] = len(d); out += d
    out += b'\0' * (-len(out) % 4); j['buffers'][0]['byteLength'] = len(out)
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    open(path, 'wb').write(struct.pack('<4sIII4s', b'glTF', 2, 28 + len(t) + len(out), len(t), b'JSON') + t + struct.pack('<I4s', len(out), b'BIN\0') + out)
    print(name, sum(done), 'marks painted out,', len(g), '->', 28 + len(t) + len(out), 'bytes')


for f in sys.argv[1:]: main(f)
