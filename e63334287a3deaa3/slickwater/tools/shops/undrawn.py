"""The shops of assets/city/shops.bin that nobody sees: a hand-made building stands there and has none of its own on that side. For undrawn.js, which measures the walls.

  python3 -B tools/shops/undrawn.py WORK      reads WORK/drawn.json (drawn.js), writes WORK/undrawn.json, says how many there are"""
import sys, os, json, math, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import build as B
G = collections.defaultdict(list)
for x, z, nx, nz, k, w in json.load(open(B.W + '/drawn.json')): G[int(x // 20), int(z // 20)].append((x, z, w))
def seen(x, z): return any(math.hypot(a - x, b - z) < 4 + w / 2 for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b, w in G[int(x // 20) + i, int(z // 20) + j])
out = []
for i, f in enumerate(B.FR):
    if not (-1180 < f.z < 5950 and -1300 < f.x < 2420): continue   # (Manhattan below 60th Street, as drawn.js)
    q = B.lay(f, i)
    if not q: continue
    u = 0; pl = []; n = sum(w for k, w, s in q[0]) or 1
    for k, w, s in q[0]: pl.append((k, round(u / n * f.L, 1), round(w / n * f.L, 1), s[4] if s else '')); u += w
    shops = [p for p in pl if p[0] not in ('none', 'door', 'lobby', 'empty')]; known = sum(p[3] in 'ro' for p in shops)
    if not shops: continue
    hid = [p for p in shops if not seen(f.x0 + f.dx * (p[1] + p[2] / 2), f.z0 + f.dz * (p[1] + p[2] / 2))]
    if len(hid) < len(shops): continue
    out.append(dict(i=i, st=f.raw, x0=f.x0, z0=f.z0, x1=f.x1, z1=f.z1, L=f.L, gh=f.gh, H=f.H, known=known, shops=pl))
json.dump(out, open(B.W + '/undrawn.json', 'w')); c = collections.Counter(); [c.update({o['st']: len([p for p in o['shops'] if p[3]])}) for o in out]
print(len(out), 'fronts,', sum(o['known'] for o in out), 'known places,', c.most_common(40))
