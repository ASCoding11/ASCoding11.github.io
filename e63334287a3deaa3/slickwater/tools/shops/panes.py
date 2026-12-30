"""Shops and lit halls behind the street-floor windows of hand-made buildings that are still black: tools/shops/panes.json, which build.py adds to the `bays` of
assets/city/shops.bin (js/city/shops.js hangs them up like the lines of its list OWN). bays.py measures walls from outside; this knows the windows from the building's own file (panes.js).

  python3 -B tools/shops/panes.py WORK      (WORK/panes.json from panes.js, WORK/drawn.json from drawn.js: what hangs there already)

A shop is only what the lists know within 11 m of it. Where they know nothing there is a lit hall, no made-up shop, and in a narrow gap between shops too: the house's own door is there. On the side streets the first 16 m from the corner count."""
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import build as B, bays as Y
MAIN = {'5av', 'broadway', '7av', '8av', 'w42st', 'e42st'}
FILES = set('chelseatall garmenttall garment downtownoffice downtownmarks downtownbway fidi midwest midwest2 midwest3 midwest4 midwest5 midwest10 chelsea-herald chelsea-more chelsea-tall chelsea-sky chelsea-street chelsea-photo sidestreets downtownmore downtown eastsidelofts mideast-towers mideast-5th eastsidetowers eastsidefifth'.split())   # the others hang shops of their own
NOT = (Y.NOT - {'gdBn1372b'}) | set('wall1 broadway1 broadway61 bigStore martinique unionSouth1 fifth500 bergdorf fultonHall'.split())   # done by hand (OWN in shops.js), or never: the glass of the great stone houses downtown is dark by day, and lit rooms behind it (tried) looked false
NO = [[-259, 1344]]   # looked at and refused: [x, z] of the middle of a line
SKIP = ('garage', 'office', 'none', 'clinic', 'school', 'gym', 'theatre', 'hotel', 'lobby', 'door', 'empty', 'autobody')
def mid(q): return (q[0] + q[2]) / 2, (q[1] + q[3]) / 2
def main():
    work = sys.argv[1]; W = json.load(open(work + '/panes.json')); D = [q for q in json.load(open(work + '/drawn.json')) if q[4] not in ('none', 'door', 'lobby', 'empty')]
    old = json.load(open(HERE + '/panes.json')) if os.path.exists(HERE + '/panes.json') else []; HAVE = [q[:4] for q in Y.OWN] + [q[:4] for q in Y.FL] + [q[:4] for q in json.load(open(HERE + '/bays.json'))]
    D = [q for q in D if not any(Y.on(q[0], q[1], o) for o in old)]   # (its own lines of last time are dealt anew)
    F = [f for f in B.FR if f.name in MAIN and f.x0 < 3000 and f.z0 > -1150]; ends = [(e, f) for f in F for e in ((f.x0, f.z0), (f.x1, f.z1))]; out = []; done = []
    C = {(round(e[0] / 5) + i, round(e[1] / 5) + j) for e, _ in ends for i in (-1, 0, 1) for j in (-1, 0, 1)}   # (squares of 5 m round the corners)
    G = F + [g for g in B.FR if g.x0 < 3000 and g.L < 400 and g.name not in MAIN and ((round(g.x0 / 5), round(g.z0 / 5)) in C or (round(g.x1 / 5), round(g.z1 / 5)) in C) and any(math.hypot(e[0] - x, e[1] - z) < 4 for e, _ in ends for x, z in ((g.x0, g.z0), (g.x1, g.z1)))]   # the great streets, and the fronts round their corners
    S = {}; DR = {}
    for g in G:
        for u in range(0, int(g.L) + 41, 40): S.setdefault((round((g.x0 + g.dx * min(u, g.L)) / 40), round((g.z0 + g.dz * min(u, g.L)) / 40)), []).append(g)
    for q in D: DR.setdefault((round(q[0] / 40), round(q[1] / 40)), []).append(q)
    def around(H, m): return [g for i in (-1, 0, 1) for j in (-1, 0, 1) for g in H.get((round(m[0] / 40) + i, round(m[1] / 40) + j), ())]
    def far(m, f): a = (m[0] - f.x) * f.dz - (m[1] - f.z) * f.dx; b = (m[0] - f.x) * f.dx + (m[1] - f.z) * f.dz; return abs(a) + max(0, abs(b) - f.L / 2)
    for w in sorted(W, key=lambda w: (w['l'], w['r'], -w['h'])):
        (ax, az), (bx, bz) = w['l'], w['r']; L = math.hypot(bx - ax, bz - az); dx, dz = (bx - ax) / L, (bz - az) / L; bay = (L - 2 * w['e']) / w['n']; pane = bay * w['s']
        if w['file'] not in FILES or w['id'] in NOT or w['h'] < 2.2 or w['y'] > 1.4 or pane < 1.2: continue
        m = mid((ax, az, bx, bz)); q = [f for f in around(S, m) if abs(f.dx * dx + f.dz * dz) > .94]
        if not q: continue
        f = min(q, key=lambda f: far(m, f)); off = abs((m[0] - f.x) * f.dz - (m[1] - f.z) * f.dx); along = abs((m[0] - f.x) * f.dx + (m[1] - f.z) * f.dz)
        if off > 3 or along > f.L / 2 + 3 or id(f) in B.CIVIC: continue
        near = None if f in F else [e for e, g in ends if min(math.hypot(e[0] - f.x0, e[1] - f.z0), math.hypot(e[0] - f.x1, e[1] - f.z1)) < 4]
        if near == []: continue
        def free(i):
            u = w['e'] + (i + .5) * bay; x, z = ax + dx * u, az + dz * u
            if near is not None and min(math.hypot(x - e[0], z - e[1]) for e in near) > 16: return False
            if any(Y.on(x, z, q) for q in HAVE) or any(math.hypot(x - a, z - b) < .8 for a, b in done): return False
            return not any(abs((q[0] - x) * dz - (q[1] - z) * dx) < 2.5 and abs((q[0] - x) * dx + (q[1] - z) * dz) < q[5] / 2 + .4 and abs(q[2] * dz - q[3] * dx) > .9 for q in around(DR, (x, z)))
        runs = []; cur = []
        for i in range(w['n'] + 1):
            if i < w['n'] and free(i): cur.append(i)
            elif cur: runs.append(cur); cur = []
        kn = [(q[0], B.K[q[1]][0], f.x0 + f.dx * q[2], f.z0 + f.dz * q[2]) for q in f.cand if q[4] != 'u' and B.K[q[1]][3] != 2 and q[0] > 1.05 and B.K[q[1]][0] not in SKIP]
        for r in runs:
            u0, u1 = w['e'] + r[0] * bay, w['e'] + (r[-1] + 1) * bay; P = [ax + dx * u0, az + dz * u0, ax + dx * u1, az + dz * u1]; n = len(r); k = max(1, round((u1 - u0) / 8)); k = min(k, n); T = []
            for j in range(k):
                x, z = P[0] + (P[2] - P[0]) * (j + .5) / k, P[1] + (P[3] - P[1]) * (j + .5) / k
                q = sorted((q for q in kn if q[1] not in T and math.hypot(q[2] - x, q[3] - z) < 11), key=lambda q: math.hypot(q[2] - x, q[3] - z) - 3 * q[0]); T.append(q[0][1] if q else 'lobby')
            if r[0] > 0 and r[-1] < w['n'] - 1 and u1 - u0 < 7: T = ['lobby']   # (a gap that was left between shops: the house's own door)
            if any(math.hypot(mid(P)[0] - a, mid(P)[1] - b) < 3 for a, b in NO): continue
            h = min(w['h'], 4.6); arch = round(min(pane / 2, h - 2), 2) if w['k'] == 5 and w['h'] < 4.7 else 0
            out.append([round(v, 2) for v in P] + [n, 0, round(w['s'], 3), round(w['y'], 2), round(h, 2), 0.06, arch, [], ' '.join(T), 0 if set(T) == {'lobby'} else round(w['y'] + h + .72, 2), w['id']])
            done += [(ax + dx * (w['e'] + (i + .5) * bay), az + dz * (w['e'] + (i + .5) * bay)) for i in r]
    json.dump(sorted(out, key=lambda q: q[:4]), open(HERE + '/panes.json', 'w'), separators=(',', ':'))
    import collections; c = collections.Counter(t for q in out for t in q[12].split()); print(len(out), 'pieces of wall at', len({q[14] for q in out}), 'buildings:', sum(c.values()) - c['lobby'], 'shops,', c['lobby'], 'halls')
if __name__ == '__main__': main()
