#!/usr/bin/env python3
"""Manhattan's edge for js/shore.js, from the finished map picture (assets/city/map.png, 4 m a dot).
Run from the slickwater folder: python3 tools/action/shore.py   (needs Pillow; again whenever map.png changes)
P: points along the water, about 40 m apart. L: dry places on a pier, below 59th Street, to be set down on."""
from collections import deque
from PIL import Image
X0, Z0, PX, SEED, SOUTH = -1792, -5376, 4, (1010, 1700), -1250
im = Image.open('assets/city/map.png'); w, h = im.size; d = im.tobytes()
at = lambda x, z: ((z - Z0) // PX) * w + (x - X0) // PX
land = bytearray(w * h); s = at(*SEED); land[s] = 1; q = deque([s])
while q:
    c = q.popleft(); x = c % w
    for n in ((c - 1) if x else c, (c + 1) if x < w - 1 else c, c - w, c + w):
        if 0 <= n < w * h and not land[n] and d[n] != 0: land[n] = 1; q.append(n)
def thin(cells, gap):
    grid, out = {}, []
    for x, z in cells:
        a, b = int(x // gap), int(z // gap)
        if any((x - u) ** 2 + (z - v) ** 2 < gap * gap for i in (-1, 0, 1) for j in (-1, 0, 1) for u, v in grid.get((a + i, b + j), ())): continue
        grid.setdefault((a, b), []).append((x, z)); out.append((x, z))
    return out
edge, dry = [], []
for j in range(3, h - 3):
    for i in range(3, w - 3):
        c = j * w + i
        if not land[c]: continue
        x, z = X0 + i * PX + 2, Z0 + j * PX + 2
        if any(d[n] == 0 for n in (c - 1, c + 1, c - w, c + w)): edge.append((x, z))
        elif d[c] == 8 and z > SOUTH and all(land[c + a + b * w] for a in (-2, -1, 0, 1, 2) for b in (-2, -1, 0, 1, 2)): dry.append((x, z))
P, L = thin(edge, 40), thin(dry, 150)
f = lambda n, a: '  S.%s = [%s];' % (n, ','.join('%d,%d' % p for p in a))
src = open('js/shore.js').read(); a, b = src.index('  // <baked>') , src.index('  // </baked>')
open('js/shore.js', 'w').write(src[:a] + '  // <baked>\n' + f('P', P) + '\n' + f('L', L) + '\n' + src[b:])
print(len(P), 'points,', len(L), 'landings, land', sum(land) * 16 / 1e6, 'km2'); print(L)
