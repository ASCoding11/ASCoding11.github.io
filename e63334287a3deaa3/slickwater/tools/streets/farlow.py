"""assets/streets/far.low.webp: far.webp at half the size, shown until the full one is in (after the title). Run it after far.py.   python3 farlow.py   (numpy, pillow)
Each picture keeps as much leaf as the full one has: a plain average would thin the trees out."""
import os
import numpy as np
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'streets'); C = 96; CUT = 102
a = np.asarray(Image.open(os.path.join(D, 'far.webp')).convert('RGB')).astype(float); h = a.shape[0] // 3; col, nor, cut = a[:h], a[h:2 * h], a[2 * h:, :, 0]
four = lambda x: x.reshape(x.shape[0] // 2, 2, x.shape[1] // 2, 2, -1); w = cut[..., None] + 1
c2 = four(col * w).sum((1, 3)) / four(w).sum((1, 3)); n2 = four(nor).mean((1, 3)); m2 = four(cut[..., None]).mean((1, 3))[..., 0]; K = C // 2
for y in range(0, m2.shape[0], K):
    for x in range(0, m2.shape[1], K):
        q = m2[y:y + K, x:x + K]; share = (cut[y * 2:y * 2 + C, x * 2:x * 2 + C] >= CUT).mean(); t = np.quantile(q, 1 - share) if share else CUT; m2[y:y + K, x:x + K] = np.minimum(255, q * min(3, CUT / max(t, 1)))
o = np.vstack([c2, n2, np.repeat(m2[..., None], 3, 2)]); Image.fromarray(np.clip(o + .5, 0, 255).astype(np.uint8)).save(os.path.join(D, 'far.low.webp'), quality=72, method=6); print(o.shape, os.path.getsize(os.path.join(D, 'far.low.webp')) // 1024, 'KB')
