"""Street floors for the hand-made buildings that have none: tools/shops/floors.json, which build.py puts into assets/city/shops.bin (`floors`) and houses() in
js/city/shopfront.js into the city: a wall of the tile again, with glass, doors, signs and gates like any other shopfront, a hand's breadth before the building's own.

  python3 -B tools/shops/floors.py WORK/undrawn.json ...     (undrawn.py, undrawn.js)

WING are office blocks that keep their own doors and canopy: shops only in the flat glass to either side (the last number in their line: from, to in metres from
the left end, where no shop comes; shopfront.js leaves out the ones that would stand there).

Only where the building's skin is flat along the City's line (so it has no columns, arcade or steps there), and never on a building that people know by its
street floor: ANY are the rows and lofts built by the hundred, ONE the single buildings chosen by hand, both by their name in RP.Landmarks."""
import sys, os, json, re, statistics
HERE = os.path.dirname(os.path.abspath(__file__))
ANY = re.compile(r'(dlofts|lofts|rows|oldRows|vblock)\d+$')
NEW = re.compile(r'(ft[a-z]+\d+w?|cwBn\d+|vbig\d+|w52_31|green388w|gcS)$')   # downtown's houses from their own measures: as strict as for the single ones. (Most of the Lower East Side's, lenew…, have names and doors of their own: the few that haven't are in ONE)
ONE = set('''restaurantRow mima west42 penn1 americas1221 s1177 sixth1230 e59_200 eighth700 osborne s1166 park2 hudson675 circleSquare fifth200 lex750 s1095 fifth666 fifth425 zeckendorf lex731 manhattanWest1
 newYorker americas1335 manhattanPlaza w57_140 mall33 s1185 fifth500 chambers273 park425 rodin east45 seventh787 meader154 s1120 siegel stuyTown67 stuyTown68 stuyTown69 bank14West recruiting east48 fifth727 fifth365 park30 third780 atelier columbus2 eighth34 w250_55
 demarest broadway1717 s1345 greenwich310 martinique gemTower fifth510 madison383 madisonOne broadway770 shelton hotelLexington elevenTimes west57_217 w57_130 s1133 greenwich sixth378 homeLife canal54 seventhS115 hudsonSq7 s1155 heraldGlass
 redCorner14 park500 park300 bleecker65 third797 secondAve189 unPlaza845 splitHotel hudson513 greenwich643 cps240 seventhS137 gerard fifth520 fifth2 aeolian fifth600 fifth400 canal254 leonard108 canal241 prospectTower pennSouth2
 seventhS156 seventhS179 seventhS82 threeTimes haleMeridian gilsey harvard fifth70 fifth401 fifth111 leonard56 broadway901 lincolnBuilding bway831 bway827 rooseveltBuilding lex541 pj lenew10_38_0 lenew11_30_1 lenew13_28_4 lenew13_35_1 lenew14_36_2 lenew14_30_0 mott25 bowery130 commodore bowery58 copper herald'''.split())
LOW = {'herald': 3.9}   # (its awnings hang from there)
# measured by eye and from the buildings' own files: long flat glass that bends a little or stands off the City's line [left x, z, right x, z, height of the floor, of the house, [from, to] without shops]; the length must be the front's in the City's list
HAND = [[956.4, 222.12, 1038.5, 222.12, 4.6, 90, [[25, 31], [36, 46], [51, 57]]],   # 42nd beside the terminal: the glass hotel, its three doors left alone (mideast-towers.js)
        [568.6, 702.9, 568.5, 664.6, 4.6, 191, [[0, 4], [14, 20]]]]   # Fifth and 37th
NOT = {'vblock36', 'lofts331', 'christopher70'}   # a garage's sign over the shop; a wall across it; a street floor of its own on all sides
out = []; seen = set()
# buildings that keep their own doors and get shops only in the flat glass to either side (chosen by eye, from pictures)
WING = set('''s1177 americas1335 s1120 bofa mall33 broadway280 s1166 s1155 s1133 s1345 americas32 west57_217 broadway770 houston250 parkSouth200 collegeHotel madisonRoosevelt mima west34_50'''.split())
def wings(f, any=False):   # the places along the front, in metres from its left end, where something of the building's own stands out; None if there is too little left
    o = f['o']; n = len(o[0]); g = sorted(x for r in o[1:4] for x in r if x is not None)
    if len(g) < 0.6 * 3 * n: return None
    m = statistics.median(g); bad = [sum(r[i] is None for r in o) > 2 or max([r[i] for r in o if r[i] is not None] or [9]) > m + 0.22 for i in range(n)]
    if (f['x1'] - f['x0']) * f['n'][1] - (f['z1'] - f['z0']) * f['n'][0] < 0: bad.reverse()   # (measured from the other end)
    if re.match(r'(s1\d{3}|americas1335)$', f['lm']) and 30 < f['L'] < 100:   # (Sixth Avenue's towers have a canopy over the doors in the middle, higher up than is measured)
        c = n / 2; bad = [b or abs(i + 0.5 - c) < (22 if f['lm'][0] == 'a' else 15) for i, b in enumerate(bad)]
    G = []
    for i, b in enumerate(bad):
        if not b: continue
        if G and i * 0.5 - G[-1][1] < 9: G[-1][1] = i * 0.5 + 0.5
        else: G.append([i * 0.5, i * 0.5 + 0.5])
    if sum(p[2] for p in f['shops'] if p[0] != 'none') < 0.7 * f['L'] or sum(b - a for a, b in G) > 0.55 * f['L'] or len(G) > 3 or abs(m) > 1.2: return None
    return m, [[round(max(0, a - 0.5), 1), round(b + 0.5, 1)] for a, b in G]
for a in sys.argv[1:]:
    for f in json.load(open(a)):
        if 'o' not in f or not f['known'] or f['L'] < 3.5 or f['i'] in seen or not f['lm'] or not (ANY.match(f['lm']) or NEW.match(f['lm']) or f['lm'] in ONE or f['lm'] in WING): continue
        if f['lm'] in NOT or re.match(r'(rows|oldRows)', f['lm']) and not re.search(r'Av|Broadway', f['st']): continue   # (row houses on side streets have stoops)
        if f['lm'] in WING:
            w = wings(f)
            if w:
                seen.add(f['i']); nx, nz = f['n']; o = w[0] + 0.24; L, R = (f['x0'], f['z0']), (f['x1'], f['z1'])
                if (R[0] - L[0]) * nz - (R[1] - L[1]) * nx < 0: L, R = R, L
                out.append([round(L[0] + nx * o, 2), round(L[1] + nz * o, 2), round(R[0] + nx * o, 2), round(R[1] + nz * o, 2), round(min(4.6, max(3.6, f['gh'])), 1), round(f['H'])] + ([w[1]] if w[1] else []))
            continue
        if sum(p[2] for p in f['shops'] if p[0] != 'none') < 0.7 * f['L']: continue   # mostly plain wall: the building's own glass is better
        v = [x for r in f['o'][1:4] for x in r]; g = sorted(x for x in v if x is not None)
        if os.environ.get('WHY') and f['lm'] in os.environ['WHY'].split(): print(f['lm'], f['st'], f['L'], len(g)/len(v), sorted(g)[int(len(g)*.1)], sorted(g)[int(len(g)*.9)], sorted(set(round(x,1) for r in f['o'] for x in r if x is not None))[-4:])
        if len(g) < 0.88 * len(v): continue
        lo, hi = g[int(len(g) * .1)], g[int(len(g) * .9)]; m = statistics.median(g)
        kit = ANY.match(f['lm'])
        if hi - lo > (0.36 if kit else 0.2) or abs(m) > 1.2: continue   # (the kit's shallow pilasters may go behind the new wall)
        nx, nz = f['n']; o = max(m, hi) + 0.05
        if kit: o = max(o, 0.34 if f['lm'].startswith('dlofts') else 0.38)   # (their own names stand 0.2 m out, their lamps 0.3, the villages' house numbers 0.35)
        q = [x for r in f['o'] for x in r if x is not None]
        if sum(x > o + 0.1 for x in q) > 0.015 * len(q): continue   # stoops, loading docks, awnings, hoods and columns of its own would stand in the shops
        seen.add(f['i'])
        L, R = (f['x0'], f['z0']), (f['x1'], f['z1'])
        if (R[0] - L[0]) * nz - (R[1] - L[1]) * nx < 0: L, R = R, L   # (its left end first, as you stand before it)
        out.append([round(L[0] + nx * o, 2), round(L[1] + nz * o, 2), round(R[0] + nx * o, 2), round(R[1] + nz * o, 2), round(min(4.6, max(3.6, LOW.get(f['lm'], f['gh']))), 1), round(f['H'])])
out += HAND
# the floors made before stay: undrawn.py lists only what has none yet (start with an empty floors.json to make them all again)
# looked at and refused: shops at the bottom of a back court, and the triangle's cigar shop, which has its own front
NO = [[984, 3439], [94, 3493], [796, 2759], [18, 3088], [868, 2516], [698, 3434], [1476, 2472], [1702, 3105]]   # (the last: old names in stone over it)
mid = lambda q: ((q[0] + q[2]) / 2, (q[1] + q[3]) / 2)
out += [q for q in json.load(open(HERE + '/floors.json')) if not any(abs(mid(q)[0] - mid(o)[0]) < 4 and abs(mid(q)[1] - mid(o)[1]) < 4 for o in out)]
out = [q for q in out if not any(abs(mid(q)[0] - x) < 2 and abs(mid(q)[1] - z) < 2 for x, z in NO)]
json.dump(sorted(out), open(HERE + '/floors.json', 'w'), separators=(',', ':')); print(len(out), 'street floors')
