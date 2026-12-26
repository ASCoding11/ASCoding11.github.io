"""Streets of two ways whose two directions lie on top of each other: where the City's table of street widths has a gap (West 106th Street: 3.75 m, on the
ground it is 18 with an island down the middle), both lanes were put in the middle and cars met head on. This finds every such piece, measures the roadway on
the tiles' own ground, and gives each direction its own half: beside the island if there is one, with parked cars at the curb where there is room.
  node -e "require('./tools/yards/ground.js')('<cache>')"      the ground as one picture (a minute; only after the tiles changed)
  python3 -B tools/streets/widths.py <cache> [write]            writes roads.json and paint.json: raise VERSION in js/city/roads.js and ?v= in js/city/paint.js"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(HERE, '../city/lanes.py')).read().split('done=[];')[0]; WR = 'write' in sys.argv[2:]
exec(compile(src.replace("os.path.abspath(__file__)", "os.path.join(%r, '../city/x')" % HERE), 'lanes.py', 'exec'))
n = 0; cm = lambda l: [int(round(o * 100)) for o in l]
for i, e in enumerate(E):
    if e[3] != 0 or e[4] != 1: continue
    q = REC.get(i); fl, rl = (q[3], q[4]) if q else (e[16], e[17])
    if not fl or not rl or min(fl) - max(rl) > 250: continue
    c, L, P = cross(e); road = (c == 0).mean(1); isl = ((c == 8) | (c == 4) | (c == 2)).mean(1); ok = road + isl > .6; m = len(OFF) // 2; j = [k for k in range(m - 8, m + 9) if ok[k]]
    if not j or L < 14: continue
    a = b = min(j, key=lambda k: abs(k - m))
    while a > 0 and ok[a - 1]: a -= 1
    while b < len(OFF) - 1 and ok[b + 1]: b += 1
    # the curbs themselves count as island above: take them off again
    while a < b and road[a] < .5: a += 1
    while b > a and road[b] < .5: b -= 1
    l, r = OFF[a] - .25, OFF[b] + .25; w = r - l
    if w < 6 or w > 26 or 'Transverse' in nm[e[2]] or 'Bridge' in nm[e[2]] or 'FDR' in nm[e[2]]: continue
    mid = [k for k in range(a, b + 1) if isl[k] > .12]; mid = [k for k in mid if abs(OFF[k] - (l + r) / 2) < 3]; il, ir = (OFF[mid[0]] - .25, OFF[mid[-1]] + .25) if mid else ((l + r) / 2,) * 2
    def half(x0, x1, side):
        """lanes from the middle x0 out to the curb x1, and whether cars are parked there"""
        s = abs(x1 - x0); pk = 2.3 if s >= 5.3 else 0; k = 2 if s - pk >= 6.4 else 1; lw = min(3.6, (s - pk) / k); return [x0 + side * lw * (u + .5) for u in range(k)], pk > 0
    f, pr = half(ir, r, 1); rr, pl = half(il, l, -1); al = f + rr
    if min(abs(r - ir), abs(il - l)) < 2.7: f, pr = half((l + r) / 2, r, 1); rr, pl = half((l + r) / 2, l, -1); al = f + rr
    v = min(share(c, o) for o in al)
    if v < .75: print('  left  %5d %-20s %6.0f,%6.0f on the road %.2f' % (i, nm[e[2]][:20], *P.mean(0), v)); continue
    B = [[1, int(round(50 * (u + t))), 13, 0] for s in (sorted(f), sorted(rr)) for u, t in zip(s, s[1:])] + [[17, u, 192, 1] for u in cm(f)] + [[17, u, 192, -1] for u in cm(rr)]
    if min(f) - max(rr) < 4.6: B.append([2, int(round(50 * (min(f) + max(rr)))), 42, 0])
    if pl: B.append([0, int(round(100 * (l + 2.4))), 10, 0])
    if pr: B.append([0, int(round(100 * (r - 2.4))), 10, 0])
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; mx, mz = (np.interp(d[-1] / 2, d, P[:, k]) for k in (0, 1)); keep = [u for u in (q[7] if q else []) if u[0] >= 20 and u[0] != 27 and min(abs(u[1] / 100 - o) for o in al) > u[2] / 200 + 1.1]
    new = [i, int(round(mx * 10)), int(round(mz * 10)), cm(f), cm(rr), int(round(100 * (l + 1.18))) if pl else 0, int(round(100 * (r - 1.18))) if pr else 0, B + keep]
    print('%5d %-20s %6.0f,%6.0f %4.0f m  f %s r %s -> f %s r %s  curbs %.1f %.1f%s parked %d%d' % (i, nm[e[2]][:20], mx, mz, L, fl, rl, new[3], new[4], l, r, ' island %.1f %.1f' % (il, ir) if mid else '', pl, pr)); n += 1
    e[5], e[6], e[7], e[16], e[17] = int(round(-100 * l)), int(round(100 * r)), pl | pr * 2, new[3], new[4]
    if q: q[:] = new
    else: PA['R'].append(new)
# Eleventh into Twelfth Avenue by West 22nd Street: two pieces of the northbound side with six lanes where the street before and after has three; they lay across the southbound one
for i, lanes, wl, wr in ((6459, [-360, 0, 360], 560, 531), (10748, [-247, 104, 454], 456, 640)):
    if E[i][16] != lanes: print('%5d %-20s %s -> %s' % (i, nm[E[i][2]], E[i][16], lanes)); E[i][5], E[i][6], E[i][16] = wl, wr, lanes; n += 1
print(n, 'pieces')
if WR:
    PA['R'].sort(key=lambda q: q[0]); open(A + 'city/roads.json', 'w').write(json.dumps(D, separators=(',', ':'), ensure_ascii=False)); open(A + 'streets/paint.json', 'w').write(json.dumps(PA, separators=(',', ':'), ensure_ascii=False)); print('written')
