"""The strip between the cheek and the ear, on every face.

The skin picture is painted from one photograph of the front of the face, laid over plain skin toward the ears. On the
viewer's right that seam came out smeared: folds in front of the ear, a dark patch on the jaw, on a few faces specks of
coloured noise. The other side of the same picture is clean, and the two sides of a head line up when one is turned over,
ears included. So the bad strip is taken from the good side, matched to the light on its own cheek, with a soft edge.
The bump picture gets the same strip (turned over, so its left-right slope changes sign).
The dark patch past the outer end of a brow, on either side, goes the same way (temple).

    python cheeks.py nyf01 nym19 ...     mends assets/people/<name>.glb
    python cheeks.py --all               every body that has not been mended yet
    OUT=folder python cheeks.py ...      writes there and leaves the game's own files alone

Eyes, nose, mouth, beard, moustache, the eye and teeth squares and the hair painted on the scalp are not touched. A mended
file says so in its header (asset.extras.cheeks), so a second run does nothing to it. Run it after build.py and pack.mjs."""
import glob
import io
import json
import os
import struct
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PEOPLE = os.path.join(HERE, '..', '..', 'assets', 'people')
LEFT = {'nyf16', 'nym20'}   # the smear is on the viewer's left on these
GLINT = {'nyf12', 'nym20', 'marksman'}   # a pink or green shine in the photograph that no skin has


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, r):
    q = int(np.ceil(r * 3)); k = np.exp(-.5 * (np.arange(-q, q + 1) / r) ** 2); k /= k.sum()
    for ax in (0, 1):
        p = [(0, 0)] * a.ndim; p[ax] = (q, q); b = np.pad(a, p, 'edge'); o = 0
        for i, v in enumerate(k): o = o + v * np.take(b, np.arange(i, i + a.shape[ax]), ax)
        a = o
    return a.astype('float32')


def mend(h, nrm):
    """h: the head's square of the skin picture; nrm: the same square of the bump picture."""
    n = h.shape[0]; h = h.astype('float32'); L = h[:, ::-1]
    y, x = np.mgrid[0:n, 0:n]; x = (x + .5) / n; y = (y + .5) / n
    xb = .665 - .135 * sm(.52, .70, y)      # where the photograph starts to smear: further in along the jaw
    m = sm(-.005, .045, x - xb) * (1 - sm(.845, .885, x)) * sm(.27, .33, y) * (1 - sm(.76, .825, y))   # the eye's square starts at .83
    skin = np.median(h[int(.80 * n):int(.86 * n), int(.3 * n):int(.7 * n)].reshape(-1, 3), 0).mean()
    dark = lambda a: sm(.30, .55, 1 - blur(a, n / 256).mean(2) / skin)
    hr, hl = dark(h), dark(L); far = sm(0, .05, x - .70)
    keep = hr * (hl > .2) * far             # painted hair on both sides stays as it is
    only = hl * (hr < .2) * far             # hair the clean side has and this one has not stays out
    m = m * (1 - np.clip(blur(np.maximum(keep, only), n / 170), 0, 1))
    band = ((x > xb - .07) & (x < xb - .005)).astype('float32'); w = np.maximum(band.sum(1), 1); d = np.zeros_like(h)
    k = np.exp(-.5 * (np.arange(-n // 6, n // 6 + 1) / (n * .04)) ** 2); k /= k.sum()
    for c in range(3):                      # the light on this cheek against the other, row by row, fading toward the ear
        r = ((h - L)[..., c] * band).sum(1) / w; r = np.convolve(np.pad(r, len(k) // 2, 'edge'), k, 'valid')[:n]
        d[..., c] = np.clip(r, -26, 26)[:, None] * np.exp(-np.maximum(x - xb, 0) / .07)
    out = h + (L + d - h) * m[..., None]
    q = nrm.shape[0]; N = nrm.astype('float32'); M = N[:, ::-1].copy(); M[..., 0] = 255 - M[..., 0]
    s = n / q; at = np.clip(((np.arange(q) + .5) * s).astype(int), 0, n - 1); mm = m[at][:, at][..., None]
    return np.clip(out + .5, 0, 255).astype('uint8'), np.clip(N + (M - N) * mm + .5, 0, 255).astype('uint8')


def temple(h, nrm):
    """The dark patch the photograph left past the end of a brow. Where the other temple is lighter that spot
    comes from there, turned over; what is dark on both sides is lifted to the skin above and below it."""
    n = h.shape[0]; h = h.astype('float32'); y, x = np.mgrid[:n, :n]; x = (x + .5) / n; y = (y + .5) / n
    N = nrm.astype('float32'); flat = lambda a: np.concatenate([255 - a[:, ::-1, :1], a[:, ::-1, 1:]], 2)
    mid = lambda a, y0, y1: np.median(a[int(y0 * n):int(y1 * n), int(.63 * n):int(.69 * n)], (0, 1))
    spot = sm(.622, .642, x) * (1 - sm(.71, .76, x)) * sm(.255, .29, y) * (1 - sm(.385, .43, y)); up = sm(.26, .42, y)[..., None]
    at = ((np.arange(N.shape[0]) + .5) * n / N.shape[0]).astype(int); sides = []
    for h, N in ((h, N), (h[:, ::-1], flat(N))):
        L, M = h[:, ::-1], flat(N); a, b = ((mid(h, *r) - mid(L, *r)).clip(-26, 26) for r in ((.21, .26), (.42, .47)))
        L = L + a + (b - a) * up          # the light on this temple against the other, above and below the patch
        m = spot * blur(sm(4, 12, blur(L - h, n / 128).mean(2)), n / 128); o = h + (L - h) * m[..., None]
        low = blur(o, n / 100); a, b = (low[int(v * n)][None] for v in (.25, .43)); skin = a + (b - a) * up
        d = blur(sm(8, 22, (skin - low).mean(2)), n / 128) * spot
        sides.append((o * (1 + (np.clip(skin / np.maximum(low, 1), 1, 3) - 1) * (.85 * d)[..., None]), N + (M - N) * m[at][:, at][..., None]))
    (h, N), (g, G) = sides; k = (x > .5)[..., None]
    h = np.where(k, h, g[:, ::-1]); N = np.where(k[at][:, at], N, flat(G))
    return np.clip(h + .5, 0, 255).astype('uint8'), np.clip(N + .5, 0, 255).astype('uint8')


def glint(h):
    """Pull a pink or green shine on the skin back to the skin's own colour; how light it is stays."""
    h = h.astype(np.float32); n = h.shape[0]; y, x = np.mgrid[:n, :n].astype(np.float32) / n
    face = sm(.24, .29, x) * (1 - sm(.71, .76, x)) * sm(.20, .25, y) * (1 - sm(.72, .77, y))
    lips = (1 - sm(.09, .12, np.abs(x - .5))) * sm(.55, .58, y) * (1 - sm(.71, .74, y)); face *= 1 - lips
    s = h.sum(2) + 1; red, green = blur(h[..., 0] / s, n / 256), blur(h[..., 1] / s, n / 256)
    ok = face > .9; line = np.polyfit(red[ok], green[ok], 1)
    for _ in range(3):                      # the line skin lies on, from pale to ruddy, without the shine
        d = green - np.polyval(line, red); lim = 2.5 * 1.48 * np.median(np.abs(d[ok])); k = ok & (np.abs(d) < lim)
        line = np.polyfit(red[k], green[k], 1)
    d = np.abs(green - np.polyval(line, red)); u = 1.48 * np.median(d[ok])
    m = (blur(sm(2.2 * u, 4 * u, d), n / 170) * 1.6).clip(0, 1) * face
    mr, mg = np.median(red[k]), np.median(green[k]); lum = h @ np.float32([.3, .59, .11])
    own = np.stack([mr, mg, 1 - mr - mg]).astype(np.float32); own = own / (own @ np.float32([.3, .59, .11]))
    return np.clip(h + (lum[..., None] * own - h) * m[..., None], 0, 255).astype(np.uint8)


def webp(a, q):
    f = io.BytesIO(); Image.fromarray(a).save(f, 'WEBP', quality=q, method=6); return f.getvalue()


def glb(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; o = 20 + n
    return json.loads(b[20:20 + n]), b[o + 8:o + 8 + struct.unpack('<I', b[o:o + 4])[0]]


def pack(path, j, parts):
    """parts: the bytes of every view into the file's own buffer, in the order they lie there."""
    out = bytearray()
    for v, data in parts:
        while len(out) % 4: out.append(0)
        v['byteOffset'] = len(out); v['byteLength'] = len(data); out += data
    while len(out) % 4: out.append(0)
    j['buffers'][0]['byteLength'] = len(out)
    t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(out)) + struct.pack('<II', len(t), 0x4E4F534A) + t)
        f.write(struct.pack('<II', len(out), 0x004E4942) + out)


def one(name, out):
    path = os.path.join(PEOPLE, name + '.glb'); j, data = glb(path); ex = j['asset'].setdefault('extras', {})
    if ex.get('cheeks'): return print(name, 'already mended')
    pic = {i['name']: i['bufferView'] for i in j['images']}
    if not {'color', 'normal'} <= set(pic): return print(name, 'has no skin picture')
    parts = []                              # (where the size and place are written, bytes)
    for v in j['bufferViews']:
        e = v.get('extensions', {}).get('EXT_meshopt_compression'); t = e if e else v
        if t['buffer'] == 0: o = t.get('byteOffset', 0); parts.append([t, data[o:o + t['byteLength']]])
    get = lambda k: next(p for p in parts if p[0] is j['bufferViews'][pic[k]])
    C, N = (np.asarray(Image.open(io.BytesIO(get(k)[1])).convert('RGB')).copy() for k in ('color', 'normal'))
    w = C.shape[1] - 1024; q = N.shape[1] * w // C.shape[1]; flip = name.split('_')[0] in LEFT
    c, n = C[:w, 1024:], N[:q, N.shape[1] - q:]
    turn = lambda a, bump: np.concatenate([255 - a[:, ::-1, :1], a[:, ::-1, 1:]], 2) if bump else a[:, ::-1]
    if flip: c, n = turn(c, 0), turn(n, 1)
    c, n = mend(c, n)
    if flip: c, n = turn(c, 0), turn(n, 1)
    if name.split('_')[0] in GLINT: c = glint(c)
    c, n = temple(c, n)
    C[:w, 1024:] = c; N[:q, N.shape[1] - q:] = n
    was = sum(len(get(k)[1]) for k in ('color', 'normal'))
    get('color')[1] = webp(C, 84); get('normal')[1] = webp(N, 80); ex['cheeks'] = 1
    pack(os.path.join(out, name + '.glb'), j, sorted(parts, key=lambda p: p[0].get('byteOffset', 0)))
    print(name, 'mended,', was // 1024, 'KB of pictures before,', sum(len(get(k)[1]) for k in ('color', 'normal')) // 1024, 'after')


if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if a != '--all'] or sorted(os.path.basename(f)[:-4] for f in glob.glob(PEOPLE + '/*.glb'))
    for a in names: one(a, os.environ.get('OUT', PEOPLE))
