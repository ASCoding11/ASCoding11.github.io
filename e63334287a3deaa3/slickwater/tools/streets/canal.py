#!/usr/bin/env python3
"""Canal Street's lanes on either side of the hatching that divides it: seven pieces whose middle line lay in the wrong half.

    python3 tools/streets/canal.py && python3 tools/streets/yellow.py       (after paint.py; as often as you like)

Read off the State of New Jersey's aerial pictures of 2023 (Greenwich Street to Sixth Avenue) and the State of New York's of 2024 (Baxter to the
Bowery), and fitted between the curbs and the painted islands of the City's outlines. All of them run west in roads.json, so + is the uptown side.
"""
import json, os
import numpy as np, shapely.geometry as sg
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../'); R = json.load(open(B + 'assets/city/roads.json')); N = np.array(R['N']).reshape(-1, 4) / 10; F = B + 'assets/streets/paint.json'; P = json.load(open(F))
dash = lambda *o: [[1, v, 13, 0] for v in o]
edge = lambda *o: [[0, v, 10, 0] for v in o]
# piece: where it begins and ends (m), lanes west, lanes east, parked cars left and right (cm to the right of the middle), lines
SET = {
    1986: ((32.6, -13.6), [470, 780], [-30, -390, -750], 0, 0, dash(625, -210, -570)),
    4668: ((108.2, 32.6), [260, 600], [-160, -490, -820], 0, 0, [[2, 70, 42, 0]] + dash(430, -325, -655)),
    3714: ((222.2, 190.4), [50, 400], [-588, -912], 0, 0, dash(225, -750)),
    7279: ((371.5, 222.2), [150, 480], [-490, -830], 0, 775, dash(315, -660) + edge(655)),
    6378: ((483.6, 371.5), [300, 610, 910], [-200, -560], -900, 0, dash(455, 760, -380) + edge(-760)),
    4762: ((1311.1, 1234.7), [290, 640], [-360, -720], -1040, 930, dash(465, -540) + edge(805, -915)),
    3471: ((1468.4, 1383.4), [200, 540], [-440, -780], -1110, 860, dash(370, -610) + edge(730, -975))}
at = {r[0]: k for k, r in enumerate(P['R'])}
for i, (x, f, r, pl, pr, b) in SET.items():
    e = R['E'][i]; assert R['names'][e[2]] == 'Canal St' and abs(N[e[0]][0] - x[0]) < .2 and abs(N[e[1]][0] - x[1]) < .2, 'roads.json has other numbers now: %d' % i
    p = [N[e[0]][:2]]; c = np.round(p[0] * 10)
    for k in range(0, len(e[18]), 2): c = c + e[18][k:k + 2]; p.append(c / 10)
    p.append(N[e[1]][:2]); m = sg.LineString(p).interpolate(.5, normalized=True); q = [i, int(m.x * 10), int(m.y * 10), f, r, pl, pr, b]
    if i in at: P['R'][at[i]] = q
    else: P['R'].append(q)
json.dump(P, open(F, 'w'), separators=(',', ':')); print(len(SET), 'pieces,', len(P['R']), 'in all')
