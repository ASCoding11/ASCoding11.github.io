"""Times Square's street floors: tools/shops/square.json, which build.py puts into assets/city/shops.bin with those of floors.py. The big buildings there have a street
floor of screens.js, dealt from thirty adverts; this hangs the shops that belong there a hand's breadth before it, as high as it is (the look of the buildings, their
screens and marquees above it stay as they are).

  python3 -B tools/shops/square.py WORK      reads WORK/square.json (square.js) and WORK/undrawn.json (undrawn.py)"""
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); W = sys.argv[1]; OUT = 0.24; out = []; long = 0
E = [(q['L'][i:i + 4], q['y1']) for q in json.load(open(W + '/square.json')) for i in range(0, len(q['L']) - 2, 2)]
for f in json.load(open(W + '/undrawn.json')):
    A, B = (f['x1'], f['z1']), (f['x0'], f['z0']); best = None   # (from its left end)
    for e, h in E:
        l = math.hypot(e[2] - e[0], e[3] - e[1])
        if l < 3: continue
        dx, dz = (e[2] - e[0]) / l, (e[3] - e[1]) / l; at = lambda p: ((p[0] - e[0]) * dx + (p[1] - e[1]) * dz, (p[0] - e[0]) * -dz + (p[1] - e[1]) * dx); a, b = at(A), at(B)
        if b[0] < a[0] or max(abs(a[1]), abs(b[1])) > 1.4 or a[0] < -2 or b[0] > l + 2: continue
        d = max(abs(a[1]), abs(b[1]))
        if best is None or d < best[0]: best = d, e, h, l, dx, dz, a[0], b[0]
    if not best or f['L'] < 5 or best[2] < 3.6: continue
    d, e, h, l, dx, dz, u, v = best; u = -OUT * 0.8 if u < 1 else u; v = l + OUT * 0.8 if v > l - 1 else v; p = lambda u: [round(e[0] + dx * u - dz * OUT, 2), round(e[1] + dz * u + dx * OUT, 2)]
    out.append(p(u) + p(v) + [round(h, 1), round(f['H']), None, 1]); long += v - u
# the ones made before stay while the wall they hang on is still there (undrawn.py lists only walls that are still bare)
def on(q):
    m = ((q[0] + q[2]) / 2, (q[1] + q[3]) / 2)
    for e, h in E:
        l = math.hypot(e[2] - e[0], e[3] - e[1]) or 1; dx, dz = (e[2] - e[0]) / l, (e[3] - e[1]) / l; ox, oz = m[0] - e[0], m[1] - e[1]
        if -1 < ox * dx + oz * dz < l + 1 and abs(ox * -dz + oz * dx) < .6 and abs((q[2] - q[0]) * dz - (q[3] - q[1]) * dx) < .6 and abs(h - q[4]) < .3: return True
near = lambda q, l: any(abs(q[0] + q[2] - p[0] - p[2]) < 5 and abs(q[1] + q[3] - p[1] - p[3]) < 5 for p in l)
for q in json.load(open(HERE + '/square.json')) if os.path.exists(HERE + '/square.json') else []:
    if near(q, out): continue
    if on(q): out.append(q); long += math.hypot(q[2] - q[0], q[3] - q[1])
    else: print('no wall any more', q[:5])
# left out by hand: half a front on 11 Times Square's round corner, whose name was cut off by its neighbour
NO = {(-255.47, 297.05)}; out = [q for q in out if (q[0], q[1]) not in NO]
json.dump(sorted(out), open(HERE + '/square.json', 'w'), separators=(',', ':')); print(len(out), 'street floors,', round(long), 'm')
