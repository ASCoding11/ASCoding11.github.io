#!/usr/bin/env python3
"""Mara's jacket all one brown.   python tools/people/jacket.py [out.glb]      (needs numpy, scipy and Pillow; run last, once)

The jacket came with pale worn patches of nearly the colour of her skin, so from behind it read as a bare, dirty back. Only the broad light and dark of the
cloth is evened here: the folds, seams, stitches and pockets are finer than that and stay as they are."""
import io, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as blur
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cheeks import glb, pack, webp

HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '../../assets/people/mara.glb')
CLOTH = [[(362, 0), (664, 0), (712, 0), (716, 262), (664, 270), (1024, 270), (1024, 530), (742, 530), (712, 560), (712, 804), (312, 804), (312, 560), (282, 530), (0, 530), (0, 270), (300, 270), (308, 0)]]      # back, sleeves and front in the 1024 square of the body
SKIN = [(448, 455), (572, 455), (566, 482), (546, 500), (534, 548), (526, 660), (500, 660), (480, 548), (474, 500), (456, 482)]                                                             # the throat and the shirt under it
BROWN = np.array([60, 43, 35.])                                                                                                                                                             # what most of the cloth is already

def even(c):
    m = Image.new('L', (1024, 1024)); d = ImageDraw.Draw(m)
    for q in CLOTH: d.polygon(q, fill=255)
    d.polygon(SKIN, fill=0); m = np.array(m) / 255.; a = c[:1024, :1024, :3].astype(float); w = blur(m, 9) + 1e-3
    low = np.stack([blur(a[..., k] * m, 9) / w for k in range(3)], 2); near = np.clip(low, BROWN * .75, None)
    k = (BROWN / near) ** .9; out = a * k; mean = out.mean(2, keepdims=True); tint = BROWN / BROWN.mean()
    out = .55 * out + .45 * mean * tint; s = blur(m, 1.5)[..., None]; c = c.copy(); c[:1024, :1024, :3] = np.clip(a * (1 - s) + out * s, 0, 255).astype(np.uint8); return c

if __name__ == '__main__':
    j, data = glb(SRC); ex = j['asset'].setdefault('extras', {}); parts = []
    if ex.get('jacket'): sys.exit('already done')
    for v in j['bufferViews']:
        e = v.get('extensions', {}).get('EXT_meshopt_compression'); t = e if e else v
        if t['buffer'] == 0: o = t.get('byteOffset', 0); parts.append([t, data[o:o + t['byteLength']]])
    v = j['bufferViews'][next(i['bufferView'] for i in j['images'] if i['name'] == 'color')]; p = next(p for p in parts if p[0] is v)
    C = even(np.asarray(Image.open(io.BytesIO(p[1])).convert('RGB'))); was = len(p[1]); p[1] = webp(C, 86); ex['jacket'] = 1
    pack(sys.argv[1] if len(sys.argv) > 1 else SRC, j, sorted(parts, key=lambda p: p[0].get('byteOffset', 0))); print(was // 1024, 'KB before,', len(p[1]) // 1024, 'after')
