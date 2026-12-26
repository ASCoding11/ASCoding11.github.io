#!/usr/bin/env python3
"""The road out of the Holland Tunnel: the City's network begins it at the footbridge, 100 m after it has come up beside Canal Street, and guesses its lanes.

    python3 tools/streets/rotary.py       (after canal.py; as often as you like; then raise VERSION in js/city/roads.js and paint.json's in js/city/paint.js)

Adds the two pieces from the top of the ramp to there (roads.json) and gives those up to Exit 1 and round the bend their real lanes (paint.json), read off the State of
New Jersey's aerial pictures of 2023. The roadway itself: STRIP in js/city/worker.js; lines, hatching, bridges and signs: js/city/rotary.js.
"""
import json, math, os
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../'); FR, FP = B + 'assets/city/roads.json', B + 'assets/streets/paint.json'
R = json.load(open(FR)); P = json.load(open(FP)); N = R['N']; NAME = R['names'].index('Holland Tunnel Exit'); START = (3489, 42956)
old = next(i for i, e in enumerate(R['E']) if e[2] == NAME and abs(N[e[0] * 4] - 3749) < 3 and abs(N[e[0] * 4 + 1] - 43896) < 3)
def piece(a, b, mid, wl, wr, f):
    e = list(R['E'][old]); e[0], e[1], e[5], e[6], e[16], e[17] = a, b, wl, wr, f, []; x, z = N[a * 4], N[a * 4 + 1]; e[18] = []
    for u, v in mid: u, v = round(u * 10), round(v * 10); e[18] += [u - x, v - z]; x, z = u, v
    return e
if not any(abs(N[e[0] * 4] - START[0]) < 3 and abs(N[e[0] * 4 + 1] - START[1]) < 3 for e in R['E'] if e[2] == NAME):
    k = R['E'][old][0]; n = len(N) // 4; N += [START[0], START[1], N[k * 4 + 2], N[k * 4 + 3], 3843, 43510, N[k * 4 + 2], N[k * 4 + 3]]
    R['E'].append(piece(n, n + 1, [(355.6, 4300), (362.2, 4307.2), (368.9, 4314.4), (373.3, 4321), (378.7, 4330.6), (382.4, 4341)], 520, 560, [-200, 220]))
    R['E'].append(piece(n + 1, k, [(383.9, 4361), (382.1, 4374), (379, 4383)], 640, 740, [-410, 50, 480])); json.dump(R, open(FR, 'w'), separators=(',', ':'), ensure_ascii=False)
new = [i for i, e in enumerate(R['E']) if e[2] == NAME and N[e[0] * 4 + 1] < 43700 and N[e[0] * 4] < 3900]; assert len(new) == 2, new
LANES = {new[0]: [-200, 220], new[1]: [-410, 50, 480], old: [-480, -40, 380]}
def named(name, x, z, f):
    i = next(i for i, e in enumerate(R['E']) if R['names'][e[2]] == name and abs(N[e[0] * 4] - x) < 3 and abs(N[e[0] * 4 + 1] - z) < 3 and i not in LANES); LANES[i] = f
named('Holland Tunnel Exit 1', 3504, 44088, [-250, 110]); named('Holland Tunnel Exit 1', 3297, 44127, [-250, 105]); named('Holland Tunnel Exit 1', 3081, 44193, [-259, 115]); named('Holland Tunnel Exit 1', 2754, 44199, [-259, 115])
named('Holland Tunnel Exit', 3504, 44088, [-230, 170]); named('Holland Tunnel Exit', 3339, 44218, [-410, 0, 440])
at = {r[0]: k for k, r in enumerate(P['R'])}
for i, f in LANES.items():
    e = R['E'][i]; x, z = N[e[0] * 4], N[e[0] * 4 + 1]; p = [(x, z)]
    for k in range(0, len(e[18]) - 1, 2): x += e[18][k]; z += e[18][k + 1]; p.append((x, z))
    p.append((N[e[1] * 4], N[e[1] * 4 + 1])); s = sum(map(math.dist, p, p[1:])) / 2
    for a, b in zip(p, p[1:]):
        d = math.dist(a, b)
        if s <= d: m = [round(a[j] + (b[j] - a[j]) * s / d) for j in (0, 1)]; break
        s -= d
    q = [i, *m, f, [], 0, 0, [[1, (f[j] + f[j + 1]) // 2, 13, 0] for j in range(len(f) - 1)]]
    if i in at: P['R'][at[i]] = q
    else: P['R'].append(q)
json.dump(P, open(FP, 'w'), separators=(',', ':'), ensure_ascii=False); print('pieces', sorted(LANES), len(R['E']), 'in all')
