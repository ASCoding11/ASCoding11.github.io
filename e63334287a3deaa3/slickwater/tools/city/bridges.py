# The four East River bridges as the laser scan of 2017 measured them: how high the road lies at every place, and the lanes that are really there.
#
#   python3 -B tools/city/bridges.py        writes heights and lanes of the four bridges into assets/city/roads.json (then raise VERSION in js/city/roads.js)
#
# Heights are metres over the game's streets (y 0; the river lies at -1.9) by metres along the deck from its Manhattan end; the scan's own heights were read
# off its points along the road every 20 m (tools/photos/scan.py, NOAA data set 9306) and laid on the game's flat shore at both ends. The line in plan stays.
# decks.py takes the same tables (KNOTS), so a network made from scratch gets them too. May be run again.
import json, os
import numpy as np

KNOTS = {
    'brooklyn': [(0, 0), (50, 2.0), (160, 8.0), (240, 12.2), (320, 15.6), (400, 18.9), (520, 24.9), (640, 30.4), (755, 34.6), (850, 37.6), (925, 39.2), (998, 39.8), (1071, 39.2), (1146, 37.6),
                 (1241, 34.6), (1320, 32.5), (1400, 28.9), (1480, 23.6), (1560, 18.4), (1640, 13.2), (1720, 8.8), (1820, 4.0), (1898, 1.4), (1958, 0)],
    'manhattan': [(0, 0), (92, 0.3), (160, 4.2), (262, 10.2), (362, 15.4), (422, 18.4), (482, 21.0), (522, 23.7), (562, 26.8), (602, 29.6), (642, 32.0), (682, 33.9), (722, 35.3), (762, 36.7), (802, 37.9),
                  (842, 39.2), (882, 40.5), (952, 42.3), (1022, 43.3), (1093, 43.6), (1162, 43.3), (1232, 42.1), (1322, 40.1), (1402, 37.6), (1482, 34.8), (1537, 32.4), (1602, 28.6), (1702, 22.6), (1802, 16.4),
                  (1902, 10.2), (1982, 5.6), (2052, 2.2), (2118, 0)],
    'williamsburg': [(0, 0), (60, 2.6), (200, 8.7), (400, 16.3), (600, 22.8), (760, 28.4), (800, 30.3), (840, 32.2), (880, 33.7), (920, 35.1), (960, 36.5), (1000, 37.7), (1060, 39.2), (1140, 40.5), (1221, 41.0),
                     (1302, 40.5), (1382, 39.2), (1442, 37.7), (1482, 36.5), (1522, 35.1), (1562, 33.7), (1602, 32.2), (1644, 30.2), (2250, 0)],
    'queensboro': [(0, 0), (79, 6.1), (160, 12.5), (257, 19.1), (400, 28.8), (440, 31.8), (480, 34.6), (520, 37), (560, 39), (600, 40.4), (680, 41.9), (760, 42.3), (1060, 42.3), (1120, 41.8), (1160, 40.9), (1200, 39.5),
                   (1240, 38.3), (1280, 36.6), (1320, 35.1), (1400, 32.7), (2197, 0)],
}
# the Manhattan Bridge's middle road goes through the arch on Canal Street (its middle: 1588.6, 4528.1 in the scan) and from there straight on; the line from the City's street file passed 14 m beside it
PLAN = {'manhattan': [(1512, 4492), (1565, 4509.8), (1588.6, 4528.1), (1738.5, 4643.0)]}
# metres to the right of the deck's middle on the way out of Manhattan: outbound, inbound (the lower level; upper roads, walks and tracks: js/city/eastriver.js)
LANES = {
    'brooklyn': ([4.2, 7.4, 10.6], [-7.4, -10.6]),                  # (the inner lane towards Manhattan has been the bicycles' since 2021)
    'manhattan': ([0, 3.4], [-3.4]),
    'williamsburg': ([5.9, 8.8, 12.7, 15.8], [-5.9, -8.8, -12.7, -15.8]),
    'queensboro': ([2.1, 5.6], [-2.1, -5.6]),
}


def curve(K, u):
    """a smooth line through the points that never swings past them (Fritsch and Carlson's monotone cubic)"""
    x, y = np.array(K, float).T; h = np.diff(x); d = np.diff(y) / h; m = np.zeros(len(x)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0: a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i])
    i = np.clip(np.searchsorted(x, u, 'right') - 1, 0, len(h) - 1); t = (u - x[i]) / h[i]
    return (2 * t**3 - 3 * t**2 + 1) * y[i] + (t**3 - 2 * t**2 + t) * h[i] * m[i] + (3 * t**2 - 2 * t**3) * y[i + 1] + (t**3 - t**2) * h[i] * m[i + 1]


def main():
    F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/city/roads.json'); D = json.load(open(F)); N = D['N']
    for q in D['E']:
        if q[3] != 3 or D['decks'][q[15]]['style'] not in KNOTS: continue
        st = D['decks'][q[15]]['style']; a, b, I = q[0] * 4, q[1] * 4, q[18]; P = [(N[a] / 10, N[a + 1] / 10)]
        for i in range(0, len(I), 3): P.append((P[-1][0] + I[i] / 10, P[-1][1] + I[i + 1] / 10))
        if st in PLAN: j = min(range(len(P)), key=lambda i: np.hypot(P[i][0] - PLAN[st][-1][0], P[i][1] - PLAN[st][-1][1])); P = PLAN[st] + P[j + 1:]
        P = np.array(P + [(N[b] / 10, N[b + 1] / 10)]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; L = s[-1]
        # the corners of the line in plan stay, every 18 m or so there is a point for the height
        u = [0.0]
        for c in s[1:]:
            n = max(1, round((c - u[-1]) / 18)); u += list(np.linspace(u[-1], c, n + 1)[1:])
        u = np.array(u); y = curve([(k if k < KNOTS[st][-1][0] else L, h) for k, h in KNOTS[st]], np.minimum(u, L)); X, Z = np.interp(u, s, P[:, 0]), np.interp(u, s, P[:, 1])
        R = np.round(np.column_stack([X, Z, y]) * 10).astype(int); R[0] = N[a], N[a + 1], 0; out = []
        for i in range(1, len(R) - 1): out += [int(v) for v in R[i] - R[i - 1]]
        q[18] = out; q[16], q[17] = ([round(o * 100) for o in side] for side in LANES[st]); print('%-13s %5.0f m, %3d points, top %.1f m, steepest %.1f %%' % (st, L, len(R), y.max(), 100 * np.abs(np.diff(y) / np.diff(u)).max()))
    json.dump(D, open(F, 'w'), separators=(',', ':'), ensure_ascii=False)


if __name__ == '__main__': main()
