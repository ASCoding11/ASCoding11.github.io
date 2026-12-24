#!/usr/bin/env python3
"""Takes the parks' fences, low rails and balusters out of the subway's stairs: the map draws a stair's own railing as a fence, and streets/subway.json
stands a whole stair there. Run after bake.py, and whenever assets/streets/subway.json changes (from the game's folder; running it twice changes nothing).

  python3 -B tools/parks/stairs.py [look]     look: only says what it would take out"""
import glob, json, math, os, sys
SIDE, END, STEP = 0.35, 1.4, 0.1
d = json.load(open('assets/streets/subway.json')); E = []
for i in range(0, len(d['e']), 7):
    x, z, yaw, l, w, k, t = d['e'][i:i + 7]
    if k & 7 == 0 and w < 50: E.append((x / 20, z / 20, math.sin(math.radians(yaw)), math.cos(math.radians(yaw)), l / 20 + END, w / 20 + SIDE, d['t'][t]))
for f in sorted(glob.glob('assets/parks/*.json')):
    text = open(f).read(); j = json.loads(text)
    if not isinstance(j, dict) or 'l' not in j or 'b' not in j: continue
    b = j['b']; near = [e for e in E if b[0] - 9 < e[0] < b[2] + 9 and b[1] - 9 < e[1] < b[3] + 9]; out = []; said = {}
    if not near: continue
    for l in j['l']:
        q = l[4]
        if l[0] not in ('fence', 'low', 'bal'): out.append(l); continue
        run, runs, hit = [], [], False
        def keep(p):
            if not run or math.dist(run[-1], p) > 0.02: run.append(p)
        def end():
            if len(run) > 1 and sum(math.dist(a, c) for a, c in zip(run, run[1:])) > 2.5: runs.append(run[:])
            run.clear()
        P = [(b[0] + q[i] / 100, b[1] + q[i + 1] / 100) for i in range(0, len(q) - 1, 2)]
        ring = next((e for e in near if l[0] == 'fence' and sum(math.dist(a, c) for a, c in zip(P, P[1:])) < 4 * (e[4] + e[5]) + 5 and max(math.dist(p, e[:2]) for p in P) < e[4] + e[5] + 2), None)
        if ring: said[ring[6]] = said.get(ring[6], 0) + sum(math.dist(a, c) for a, c in zip(P, P[1:])); continue   # (all of it is that stair's railing, a metre or two off)
        for A, B in zip(P, P[1:]):
            n = max(1, math.ceil(math.dist(A, B) / STEP)); last = None
            for i in range(n + 1):
                p = (A[0] + (B[0] - A[0]) * i / n, A[1] + (B[1] - A[1]) * i / n); inside = None
                for e in near:
                    u, v = p[0] - e[0], p[1] - e[1]
                    if abs(u * e[3] - v * e[2]) < e[5] and abs(u * e[2] + v * e[3]) < e[4]: inside = e; break
                if inside:
                    if last: keep(last)
                    end(); hit = True; last = None; said[inside[6]] = said.get(inside[6], 0) + STEP
                else:
                    if last is None or i == n: keep(p)
                    last = p
        end()
        if not hit: out.append(l); continue
        for r in runs: out.append(l[:4] + [[round(v) for p in r for v in ((p[0] - b[0]) * 100, (p[1] - b[1]) * 100)]] + l[5:])
    if said:
        print(os.path.basename(f), ', '.join('%s: %.1f m' % s for s in said.items()))
        if 'look' not in sys.argv: j['l'] = out; open(f, 'w').write(json.dumps(j, separators=(',', ':')) + ('\n' if text.endswith('\n') else ''))
