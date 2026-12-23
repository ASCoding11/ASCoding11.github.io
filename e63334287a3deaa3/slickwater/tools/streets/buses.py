"""Bus lanes that are red in life and were not in ours, seen on the government's aerial photos of 2023 (tools/photos/air.py above). Changes assets/streets/paint.json.

    python3 -B buses.py          after paint.py, lanes.py and widths.py; a second run changes nothing

Madison Avenue from 42nd to 59th: the double lane is red. 42nd Street from Tenth to Third: red along both curbs, but not coloured beside Bryant Park.
57th Street from Eighth to Second Avenue: the same.
Also Herald Square's broad crossing of 34th Street, which the City's outlines lack.
"""
import json, os
H = os.path.dirname(os.path.abspath(__file__)); F = H + '/../../assets/streets/paint.json'
D = json.load(open(H + '/../../assets/city/roads.json')); P = json.load(open(F)); R = {r[0]: r for r in P['R']}; N = D['N']; n = 0
ISLAND = {2410: ({1: 830, -1: 1070}, {1: 140, -1: -80})}          # (from Tenth to Dyer Avenue an island lies in the middle; measured on the ground of the tiles)
def side(i, g, kind):
    """the half of a two-way street on one side (g 1 right, -1 left): a bus lane along the curb, one or two lanes beside it"""
    e = D['E'][i]; r = R.get(i)
    if not r: a, b = e[:2]; r = R[i] = [i, round((N[a * 4] + N[b * 4]) / 2), round((N[a * 4 + 1] + N[b * 4 + 1]) / 2), [], [], 0, 0, []]; P['R'].append(r)
    W = {1: 0, -1: 0}
    W[1] = e[6]; W[-1] = e[5]; mid = next((b[1] for b in r[7] if b[0] == 2), None)
    if i in ISLAND: W, mid = ISLAND[i]; mid = mid[g]
    if mid is None: mid = round((W[1] - W[-1]) / 2); r[7].append([2, mid, 42, 0])
    r[7] = [b for b in r[7] if b[0] == 2 or (b[1] - mid) * g < 0]; w = (W[g] - 320) - mid * g; l = [mid + g * w / 2] if w < 560 else [mid + g * w / 4, mid + g * w * .75]; l = [round(v) for v in l]
    r[7] += [[kind, g * (W[g] - 160), 320, g], [0, g * (W[g] - 320), 20, 0]] + [[17, v, 210, 0] for v in l] + ([[1, round(mid + g * w / 2), 13, 0]] if len(l) > 1 else [])
    if g > 0: r[3] = l; r[6] = 0
    else: r[4] = l; r[5] = 0
for i, e in enumerate(D['E']):
    if D['names'][e[2]] == 'Madison Av' and i in R and -10500 < N[e[0] * 4 + 1] < 2500:
        for b in R[i][7]:
            if b[0] == 25: b[0] = 20; n += 1
have = lambda i, g: i in R and any(b[0] in (20, 25) and b[3] == g for b in R[i][7])
for i, g, k in ((2410, 1, 20), (2410, -1, 20), (7628, 1, 20), (7628, -1, 20), (644, 1, 20), (8054, -1, 20), (8106, -1, 20), (1862, -1, 25), (9502, 1, 20), (5096, 1, 20), (7789, 1, 20), (10691, 1, 20)):
    if not have(i, g): side(i, g, k); n += 1
for i in (9561, 1201, 8535, 5425, 6541, 3612, 236, 3348, 6559):                 # 57th Street from Eighth to Second Avenue: red along both curbs
    for g in (1, -1):
        if not have(i, g): side(i, g, 20); n += 1
for i in (8106, 9502, 5096, 7789, 10691):
    for b in R[i][7]:
        if b[0] == 25: b[0] = 20; n += 1
# Eleventh Avenue from 37th to 43rd Street: one lane each side of a long island where cars have two; measured on the ground of the tiles
def wear(l): return [[17, v, 210, 0] for v in l]
for i, f, r, pl, pr, B in (
    (1142, [], [640, 330, -205, -540], 0, 912, [[1, 485, 13, 0], [0, 800, 10, 0], [1, -372, 13, 0], [21, -850, 250, -1]]),
    (10228, [], [725, 405, -250, -645], -935, 1010, [[1, 565, 13, 0], [0, 885, 10, 0], [1, -447, 13, 0], [0, -815, 10, 0]]),
    (591, [], [710, 390, -195, -535], 0, 1030, [[1, 550, 13, 0], [0, 870, 10, 0], [1, -365, 13, 0]]),
    (364, [640, 960], [-215, -550], -990, 0, [[1, 800, 13, 0], [1, -382, 13, 0], [0, -725, 10, 0]]),
    (5150, [410, 730], [-245, -580], -960, 1050, [[1, 570, 13, 0], [0, 900, 10, 0], [1, -412, 13, 0], [0, -755, 10, 0]])):
    new = [i, R[i][1], R[i][2], f, r, pl, pr, wear(f + r) + B]
    if R[i] != new: R[i][:] = new; n += 1
for q in ([2435, 8707, 2435, 8866, 1, 66], [2502, 8707, 2502, 8866, 0, 66], [2569, 8707, 2569, 8866, 0, 66], [2652, 8707, 2652, 8866, 0, 46]):
    if q not in P['X']: P['X'].append(q); n += 1
json.dump(P, open(F, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'changes')
