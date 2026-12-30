"""Shops between the piers of hand-made buildings: tools/shops/bays.json, which build.py puts into assets/city/shops.bin (`bays`) and js/city/shops.js hangs up like the
lines of its own list OWN: a lit window with goods, a door, a board with a name. For walls that are not flat enough for a street floor (floors.py) but have flat bays.

  python3 -B tools/shops/bays.py WORK      (WORK/undrawn.json as undrawn.py and undrawn.js leave it)

The trade of each comes from the place the lists know nearest to it. On the side streets the first 16 m from the corner get shops too. The middle of a front stays free: that is where the house's own doors are."""
import sys, os, json, math, re, statistics
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import build as B
ENDS = []; STREETS = {'5 Av', 'Broadway', '7 Av', '8 Av', 'E 42 St', 'W 42 St', 'Fulton St'}
# never: public buildings, clubs, churches, the station and halls, whose street floor people know
NOT = set('seventh787 seventh745 elevenTimes vblock1260 vblock1204 lenew-3_14_0 lestoop50 seventhS174 rows323 rows735 vblock994 rows614 seventhS48 bway750 carmineBaths joyce broadway1515 vanguard bway670 bway700 carnegie redSteps recruiting patrolBooth garden savingsBank bank14West rows3041 pennSouth pennSouth1 pennStation gdBn1372b mcgraw slabs605 grandCentral unLibrary library internationalBuilding universityClub marbleChurch flatiron rooseveltBuilding dailyNews substation42 saks theatreRow manhattanPlaza bandHotel demarest usrubber columbus10 graceBuilding fultonHall federalPlaza trinityTwin1 trinityTwin2 broadway195 bigStore greenwich martinique toyTower rows2666 enX453 fifth727 aeolian winterGardenTheatre lofts586 vblock276 bway817 vblock913 vbig37 vbig33 vbig67 prospectTower tudorTower fifth521 oculus wtc2low ftann26 vblock935 vblock74 west42'.split())
ROUND = {'theatreRow'}   # of these only what lies round the corner
NO = [[0, 2913.5], [26, -1043], [956.6, 3287], [1090.2, 222.1], [1095.7, 222.7], [899.4, 2604.5], [922.6, 3394.8], [946.6, 3398], [957.7, 3239]]   # looked at and refused: [x, z] of the middle of a line
src = open(B.ROOT + '/js/city/shops.js').read(); TIERS = set(re.findall(r"(\w+): '", re.search(r'var TIERS = \{(.*?)\};', src, re.S)[1]))
OWN = [list(map(float, m)) for m in re.findall(r'\[(-?[\d.]+), (-?[\d.]+), (-?[\d.]+), (-?[\d.]+), \d+, ', src)]
# rows of shops with their own names, their rooms lit by shops.js (V.bigShops, chelsea-big.js): nothing goes over them
import glob
OWN += [list(map(float, m)) for p in glob.glob(B.ROOT + '/js/city/landmarks/chelsea-*.js') for m in re.findall(r'hops\(k, \[(-?[\d.]+), (-?[\d.]+)\], \[(-?[\d.]+), (-?[\d.]+)\], \[', open(p).read())]
FL = json.load(open(HERE + '/floors.json')); mid = lambda q: ((q[0] + q[2]) / 2, (q[1] + q[3]) / 2)
def on(x, z, q): l = math.hypot(q[2] - q[0], q[3] - q[1]) or 1; dx, dz = (q[2] - q[0]) / l, (q[3] - q[1]) / l; u = (x - q[0]) * dx + (z - q[1]) * dz; return -1 < u < l + 1 and abs((x - q[0]) * dz - (z - q[1]) * dx) < 2.5
def runs(f):   # the flat pieces: [from, to, how far out], in metres from (x0, z0)
    R = []; cur = []
    for i in range(len(f['o'][0]) + 1):
        c = [r[i] for r in f['o'][1:4]] if i < len(f['o'][0]) else [None]
        if None not in c and max(c) - min(c) < .15 and -1.5 < c[0] < 2.1 and (not cur or abs(statistics.median(c) - cur[-1][1]) < .12): cur.append((i, statistics.median(c))); continue
        if len(cur) >= 6: R += cutup(cur)
        cur = [(i, statistics.median(c))] if None not in c else []
    return R
def cutup(cur):   # a wall that runs at a slant to the City's line: pieces of 8 m at most, each with its own two ends
    if abs(cur[0][1] - cur[-1][1]) < .12: o = max(q[1] for q in cur); return [[cur[0][0] * .5 + .15, cur[-1][0] * .5 + .35, o, o]]
    n = max(1, round(len(cur) / 14)); out = []
    for i in range(n):
        p = cur[i * len(cur) // n:(i + 1) * len(cur) // n]; a, b = p[0], p[-1]; bulge = max([q[1] - (a[1] + (b[1] - a[1]) * (q[0] - a[0]) / max(1, b[0] - a[0])) for q in p]); 
        if len(p) >= 6 and bulge < .15: out.append([a[0] * .5 + .15, b[0] * .5 + .35, a[1] + bulge, b[1] + bulge])
    return out
def corner(f):   # where a side street's front meets one of the STREETS: 0 its first end, 1 its other end
    for j, e in enumerate(((f['x0'], f['z0']), (f['x1'], f['z1']))):
        if any(math.hypot(e[0] - a, e[1] - b) < 4 for a, b in ENDS): return j
    return None
def free(R, L):   # without the house's own doors
    if L < 14: return R
    if len(R) >= 5: k = min(R, key=lambda r: abs(r[0] + r[1] - L)); return [r for r in R if r is not k]
    out = []
    for a, b, o, p in R:
        q = lambda u: o + (p - o) * (u - a) / (b - a)
        if a < L / 2 - 2 and b > L / 2 + 2: out += [[a, L / 2 - 3, o, q(L / 2 - 3)], [L / 2 + 3, b, q(L / 2 + 3), p]]
        else: out.append([a, b, o, p])
    return [r for r in out if r[1] - r[0] > 2.6]
def main():
    out = []; U = json.load(open(sys.argv[1] + '/undrawn.json'))
    ENDS.extend(e for q in B.FR if q.name in ('5av', 'broadway', '7av', '8av', 'w42st', 'e42st') for e in ((q.x0, q.z0), (q.x1, q.z1)))
    for f in U:
        main = f['st'] in STREETS and f['lm' if 'lm' in f else 'st'] not in ROUND; c = None if main else corner(f)
        if not main and c is None or 'o' not in f or main and not f['known'] or not f['lm'] or f['lm'] in NOT or re.sub(r'\d$', '', f['lm']) in TIERS or f['lm'] in TIERS: continue
        m = mid([f['x0'], f['z0'], f['x1'], f['z1']])
        if m[1] < -1150 or any(math.hypot(m[0] - a, m[1] - b) < 4 for a, b in map(mid, FL)): continue
        F = min(B.FR, key=lambda q: math.hypot(q.x - m[0], q.z - m[1]) + abs(q.L - f['L']))
        if id(F) in B.CIVIC: continue
        dx, dz = (f['x1'] - f['x0']) / f['L'], (f['z1'] - f['z0']) / f['L']; nx, nz = f['n']; gh = min(4.6, max(4.0, f['gh'])); last = None
        kn = [(w, B.K[k][0], F.x0 + F.dx * at, F.z0 + F.dz * at) for w, k, at, nm, s, no in F.cand if s != 'u' and B.K[k][3] != 2 and w > 1.05 and B.K[k][0] not in ('garage', 'office', 'none', 'gym', 'clinic', 'school')]
        R = free(runs(f), f['L']) if main else []
        if not main:
            for a, b, o, p in runs(f):
                q = lambda u: o + (p - o) * (u - a) / (b - a); a2, b2 = (a, min(b, 16)) if c == 0 else (max(a, f['L'] - 16), b)
                if b2 - a2 > 2.6: R.append([a2, b2, q(a2), q(b2)])
        for a, b, o, o2 in R:
            n = max(1, round((b - a) / 3.2)); t = []; m2 = max(1, round((b - a) / 7.5))
            P = [f['x0'] + dx * a + nx * o, f['z0'] + dz * a + nz * o, f['x0'] + dx * b + nx * o2, f['z0'] + dz * b + nz * o2]; cx, cz = mid(P)
            if any(on(cx, cz, q) for q in OWN): continue
            if (P[2] - P[0]) * nz - (P[3] - P[1]) * nx < 0: P = P[2:] + P[:2]   # (its left end first, as you stand before it)
            for j in range(m2):
                x, z = P[0] + (P[2] - P[0]) * (j + .5) / m2, P[1] + (P[3] - P[1]) * (j + .5) / m2; q = sorted(kn, key=lambda q: math.hypot(q[2] - x, q[3] - z) - q[0])
                k = q[0][1] if q and math.hypot(q[0][2] - x, q[0][3] - z) < 14 else 'cafe clothes bank deli pharmacy'.split()[int(B.h(round(x), round(z), 5) * 5)]
                if k in t or k == last:   # (the same shop does not stand twice side by side)
                    k = next((w[1] for w in q if w[1] not in t and w[1] != last and math.hypot(w[2] - x, w[3] - z) < 16), None) or next(w for w in ('cafe', 'clothes', 'deli') if w not in t and w != last)
                t.append(k); last = k
            if any(math.hypot(cx - x, cz - z) < 2 for x, z in NO): continue
            out.append([round(v, 2) for v in P] + [n, 0.05, 0.94, 0.35, round(gh - 1.4, 2), 0.06, 0, [], ' '.join(t), gh, f['lm']])
    # what was made before stays (undrawn.py no longer lists those walls), but for what is refused above
    old = json.load(open(HERE + '/bays.json')) if os.path.exists(HERE + '/bays.json') else []
    for q in old:
        m = mid(q)
        if q[14] in NOT or any(math.hypot(m[0] - x, m[1] - z) < 2 for x, z in NO) or any(on(*mid(p), q) or on(*m, p) for p in out) or any(on(*m, p) for p in OWN) or any(math.hypot(m[0] - a, m[1] - b) < 4 for a, b in map(mid, FL)): continue
        out.append(q)
    json.dump(sorted(out, key=lambda q: q[:4]), open(HERE + '/bays.json', 'w'), separators=(',', ':')); print(len(out), 'pieces of wall at', len({q[14] for q in out}), 'buildings')
if __name__ == '__main__': main()
