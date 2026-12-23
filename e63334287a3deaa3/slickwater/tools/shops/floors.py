"""Street floors for the hand-made buildings that have none: tools/shops/floors.json, which build.py puts into assets/city/shops.bin (`floors`) and houses() in
js/city/shopfront.js into the city: a wall of the tile again, with glass, doors, signs and gates like any other shopfront, a hand's breadth before the building's own.

  python3 -B tools/shops/floors.py WORK/undrawn.json ...     (undrawn.py, undrawn.js)

Only where the building's skin is flat along the City's line (so it has no columns, arcade or steps there), and never on a building that people know by its
street floor: ANY are the rows and lofts built by the hundred, ONE the single buildings chosen by hand, both by their name in RP.Landmarks."""
import sys, os, json, re, statistics
HERE = os.path.dirname(os.path.abspath(__file__))
ANY = re.compile(r'(dlofts|lofts|rows|oldRows|vblock)\d+$')
ONE = set('''restaurantRow mima west42 penn1 americas1221 s1177 sixth1230 e59_200 eighth700 osborne s1166 park2 hudson675 circleSquare fifth200 lex750 s1095 fifth666 fifth425 zeckendorf lex731 manhattanWest1
 newYorker americas1335 manhattanPlaza w57_140 mall33 s1185 fifth500 chambers273 park425 rodin east45 seventh787 meader154 s1120 siegel stuyTown67 stuyTown68 stuyTown69 bank14West recruiting east48 fifth727 fifth365 park30 third780 atelier columbus2 eighth34 w250_55
 demarest broadway1717 s1345 greenwich310 martinique gemTower fifth510 madison383 madisonOne broadway770 shelton hotelLexington elevenTimes west57_217 w57_130 s1133 greenwich sixth378 homeLife canal54 seventhS115 hudsonSq7 s1155 heraldGlass
 redCorner14 park500 park300 bleecker65 third797 secondAve189 unPlaza845 splitHotel hudson513 greenwich643 cps240 seventhS137 gerard fifth520 fifth2 aeolian fifth600 fifth400 canal254 leonard108 canal241 prospectTower pennSouth2
 seventhS156 seventhS179 seventhS82 threeTimes haleMeridian gilsey harvard fifth70 fifth401 fifth111 leonard56 broadway901 lincolnBuilding bway831 bway827 rooseveltBuilding lex541 pj mott25 bowery130 commodore bowery58 copper'''.split())
NOT = {'vblock36', 'lofts331'}   # a garage's sign over the shop; a wall across it
out = []; seen = set()
for a in sys.argv[1:]:
    for f in json.load(open(a)):
        if 'o' not in f or not f['known'] or f['L'] < 3.5 or f['i'] in seen or not f['lm'] or not (ANY.match(f['lm']) or f['lm'] in ONE): continue
        if f['lm'] in NOT or re.match(r'(rows|oldRows)', f['lm']) and not re.search(r'Av|Broadway', f['st']): continue   # (row houses on side streets have stoops)
        if sum(p[2] for p in f['shops'] if p[0] != 'none') < 0.7 * f['L']: continue   # mostly plain wall: the building's own glass is better
        v = [x for r in f['o'][1:4] for x in r]; g = sorted(x for x in v if x is not None)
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
        out.append([round(L[0] + nx * o, 2), round(L[1] + nz * o, 2), round(R[0] + nx * o, 2), round(R[1] + nz * o, 2), round(min(4.6, max(3.6, f['gh'])), 1), round(f['H'])])
json.dump(sorted(out), open(HERE + '/floors.json', 'w'), separators=(',', ':')); print(len(out), 'street floors')
